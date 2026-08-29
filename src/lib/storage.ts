import { supabase } from './supabase';
import { ProjectType, Client } from './types';

export interface UserProfileData {
  fullName: string;
  email: string;
  phone: string;
  profession: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  avatarUrl?: string;
  plan: 'free' | 'pro' | 'enterprise';
}

// Supabase Storage Bucket name for 3D GLB models and textures
export const SUPABASE_BUCKET_NAME = 'custom-cad-objects';

// IndexedDB Manager for local zero-latency caching
const DB_NAME = 'WebCADProDB';
const DB_VERSION = 1;
const STORE_NAME = 'custom_library_items';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Uploads a 3D GLB file or Texture image to Supabase Storage Bucket 'custom-cad-objects'
 * Returns the public HTTP URL of the uploaded file.
 */
export async function uploadToSupabaseBucket(
  fileOrBlobOrDataUrl: File | Blob | string,
  fileName: string
): Promise<string | null> {
  try {
    let blob: Blob;
    if (typeof fileOrBlobOrDataUrl === 'string') {
      if (!fileOrBlobOrDataUrl.startsWith('data:')) return fileOrBlobOrDataUrl; // Already an HTTP URL
      const res = await fetch(fileOrBlobOrDataUrl);
      blob = await res.blob();
    } else {
      blob = fileOrBlobOrDataUrl;
    }

    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id || 'public';
    const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${userId}/${Date.now()}_${cleanName}`;

    const { data, error } = await supabase.storage
      .from(SUPABASE_BUCKET_NAME)
      .upload(filePath, blob, {
        cacheControl: '3600',
        upsert: true,
        contentType: blob.type || 'application/octet-stream'
      });

    if (error) {
      console.warn('Supabase storage upload notice:', error.message);
      return null;
    }

    const { data: publicData } = supabase.storage
      .from(SUPABASE_BUCKET_NAME)
      .getPublicUrl(data.path);

    return publicData?.publicUrl || null;
  } catch (err) {
    console.warn('Supabase upload exception:', err);
    return null;
  }
}

/**
 * Saves custom imported 3D item:
 * 1. Uploads heavy GLB 3D files to Supabase Storage Bucket 'custom-cad-objects'
 * 2. Saves to IndexedDB local cache
 * 3. Syncs with Supabase custom_cad_objects table if logged in
 */
export async function saveCustomItemToDB(item: any): Promise<void> {
  // Upload GLB DataURL to Supabase Storage Bucket if present
  if (item.glbModelUrl && item.glbModelUrl.startsWith('data:')) {
    const publicUrl = await uploadToSupabaseBucket(item.glbModelUrl, `${item.label || 'model'}.glb`);
    if (publicUrl) {
      item.glbModelUrl = publicUrl;
    }
  }

  // Save to IndexedDB
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    await new Promise<void>((resolve, reject) => {
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB save notice:', err);
  }

  // Sync to Supabase Database table if logged in
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await supabase.from('custom_cad_objects').upsert({
        id: item.id,
        user_id: session.user.id,
        label: item.label,
        category: item.category,
        base_tool: item.baseTool,
        glb_model_url: item.glbModelUrl,
        dimensions: item.dimensions,
        color: item.color
      });
    }
  } catch (e) {
    // Ignore if table not created yet
  }

  // Sync light metadata to localStorage with quota protection
  try {
    const saved = localStorage.getItem('webcad_custom_imported_items');
    const items = saved ? JSON.parse(saved) : [];
    const updated = [...items.filter((i: any) => i.id !== item.id), item];
    localStorage.setItem('webcad_custom_imported_items', JSON.stringify(updated));
  } catch (quotaErr) {
    try {
      const lightItem = { ...item, glbModelUrl: item.glbModelUrl?.startsWith('data:') ? undefined : item.glbModelUrl };
      const saved = localStorage.getItem('webcad_custom_imported_items');
      const items = saved ? JSON.parse(saved) : [];
      const updated = [...items.filter((i: any) => i.id !== item.id), lightItem];
      localStorage.setItem('webcad_custom_imported_items', JSON.stringify(updated));
    } catch (e) {}
  }
}

/**
 * Loads custom imported 3D items from Supabase Storage / Database and IndexedDB
 */
export async function getCustomItemsFromDB(): Promise<any[]> {
  let cloudItems: any[] = [];

  // Try loading from Supabase Database if logged in
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data, error } = await supabase
        .from('custom_cad_objects')
        .select('*')
        .eq('user_id', session.user.id);

      if (!error && data && data.length > 0) {
        cloudItems = data.map((d: any) => ({
          id: d.id,
          label: d.label,
          category: d.category,
          baseTool: d.base_tool,
          glbModelUrl: d.glb_model_url,
          dimensions: d.dimensions,
          color: d.color
        }));

        // Cache cloud items into IndexedDB
        cloudItems.forEach((cItem) => {
          saveCustomItemToDB(cItem).catch(() => {});
        });
      }
    }
  } catch (err) {
    console.warn('Supabase DB fetch notice:', err);
  }

  // Read from IndexedDB
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const localItems = await new Promise<any[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    if (cloudItems.length > 0) {
      // Merge cloud and local items without duplicates
      const mergedMap = new Map<string, any>();
      localItems.forEach((i) => mergedMap.set(i.id, i));
      cloudItems.forEach((i) => mergedMap.set(i.id, i));
      return Array.from(mergedMap.values());
    }

    if (localItems && localItems.length > 0) return localItems;
  } catch (err) {
    console.warn('IndexedDB read notice:', err);
  }

  try {
    const saved = localStorage.getItem('webcad_custom_imported_items');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

/**
 * Deletes custom item from Supabase Database and IndexedDB
 */
export async function deleteCustomItemFromDB(id: string): Promise<void> {
  // Delete from Supabase Database
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await supabase.from('custom_cad_objects').delete().eq('id', id).eq('user_id', session.user.id);
    }
  } catch (e) {}

  // Delete from IndexedDB
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    await new Promise<void>((resolve, reject) => {
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB delete notice:', err);
  }

  // Delete from localStorage
  try {
    const saved = localStorage.getItem('webcad_custom_imported_items');
    if (saved) {
      const items = JSON.parse(saved);
      const updated = items.filter((i: any) => i.id !== id);
      localStorage.setItem('webcad_custom_imported_items', JSON.stringify(updated));
    }
  } catch (e) {}
}

export interface SavedUserProject {
  id: string;
  name: string;
  description?: string;
  projectType?: ProjectType;
  clientId?: string;
  clientName?: string;
  updatedAt: string;
  area: number;
  roomsCount: number;
  data: any;
  inPortfolio?: boolean;
}

/**
 * Calculates project area and room count from CAD JSON data
 */
export function calculateProjectStats(cadData: any): { area: number; roomsCount: number } {
  let area = 0;
  let roomsCount = 0;

  // 1. Calculate from floor polygons (rooms, decks, paved areas)
  if (Array.isArray(cadData?.floors) && cadData.floors.length > 0) {
    roomsCount = cadData.floors.length;
    area = cadData.floors.reduce((acc: number, f: any) => {
      if (typeof f.area === 'number' && f.area > 0) {
        return acc + f.area;
      }
      if (f.x1 !== undefined && f.x2 !== undefined && f.y1 !== undefined && f.y2 !== undefined) {
        return acc + Math.abs((f.x2 - f.x1) * (f.y2 - f.y1));
      }
      if (Array.isArray(f.points) && f.points.length >= 3) {
        let pArea = 0;
        for (let i = 0; i < f.points.length; i++) {
          const j = (i + 1) % f.points.length;
          pArea += f.points[i].x * f.points[j].y;
          pArea -= f.points[j].x * f.points[i].y;
        }
        return acc + Math.abs(pArea) / 2;
      }
      return acc;
    }, 0);
  }

  // 2. If no floors or area is 0, compute from wall chains (closed rooms or overall boundary)
  if (area === 0 && Array.isArray(cadData?.chains) && cadData.chains.length > 0) {
    let closedChainArea = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let validPtsCount = 0;

    cadData.chains.forEach((chain: any) => {
      if (Array.isArray(chain) && chain.length >= 3) {
        const first = chain[0];
        const last = chain[chain.length - 1];
        const isClosed = Math.hypot(first.x - last.x, first.y - last.y) < 0.5 || chain.length >= 4;

        if (isClosed) {
          let cArea = 0;
          for (let i = 0; i < chain.length; i++) {
            const j = (i + 1) % chain.length;
            cArea += chain[i].x * chain[j].y;
            cArea -= chain[j].x * chain[i].y;
          }
          closedChainArea += Math.abs(cArea) / 2;
        }

        chain.forEach((p: any) => {
          if (p && typeof p.x === 'number' && typeof p.y === 'number') {
            minX = Math.min(minX, p.x);
            maxX = Math.max(maxX, p.x);
            minY = Math.min(minY, p.y);
            maxY = Math.max(maxY, p.y);
            validPtsCount++;
          }
        });
      }
    });

    if (closedChainArea > 0) {
      area = closedChainArea;
      if (roomsCount === 0) roomsCount = cadData.chains.length;
    } else if (validPtsCount > 2 && maxX > minX && maxY > minY) {
      area = (maxX - minX) * (maxY - minY);
      if (roomsCount === 0) roomsCount = 1;
    }
  }

  return {
    area: Math.round(area * 10) / 10,
    roomsCount: Math.max(1, roomsCount)
  };
}

/**
 * Saves project to User Profile (localStorage & Supabase user_projects table)
 */
export async function saveUserProjectToStorage(
  projectName: string,
  cadData: any,
  projectId?: string,
  inPortfolio?: boolean
): Promise<SavedUserProject> {
  const stats = calculateProjectStats(cadData);
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const id = projectId || `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  // Preserve existing inPortfolio state if not explicitly passed
  let isPublic = inPortfolio;
  let existingClient: { clientId?: string; clientName?: string } = {};
  if (isPublic === undefined || !cadData?.clientId) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const projectsKey = session?.user?.id ? `webcad_user_projects_${session.user.id}` : 'webcad_user_projects';
      const saved = localStorage.getItem(projectsKey);
      if (saved) {
        const existingList: SavedUserProject[] = JSON.parse(saved);
        const match = existingList.find((p) => p.id === id || p.name === projectName);
        if (match) {
          if (isPublic === undefined) isPublic = match.inPortfolio;
          existingClient = { clientId: match.clientId, clientName: match.clientName };
        }
      }
    } catch (e) {}
  }

  const projectRecord: SavedUserProject = {
    id,
    name: projectName || 'Projeto WebCAD',
    description: cadData?.description,
    projectType: cadData?.projectType,
    clientId: cadData?.clientId || existingClient.clientId,
    clientName: cadData?.clientName || existingClient.clientName,
    updatedAt: dateStr,
    area: stats.area,
    roomsCount: stats.roomsCount,
    data: cadData,
    inPortfolio: isPublic ?? false
  };

  // 1. Save to localStorage (user-scoped key)
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const projectsKey = session?.user?.id ? `webcad_user_projects_${session.user.id}` : 'webcad_user_projects';
    const saved = localStorage.getItem(projectsKey);
    const projects: SavedUserProject[] = saved ? JSON.parse(saved) : [];
    const updated = [projectRecord, ...projects.filter((p) => p.id !== id && p.name !== projectName)];
    localStorage.setItem(projectsKey, JSON.stringify(updated));
  } catch (err) {
    console.warn('localStorage save project notice:', err);
  }

  // 2. Save/Sync to Supabase user_projects table if authenticated
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const payload: any = {
      id: projectRecord.id,
      name: projectRecord.name,
      area: projectRecord.area,
      rooms_count: projectRecord.roomsCount,
      data: cadData,
      in_portfolio: projectRecord.inPortfolio ?? false,
      updated_at: now.toISOString()
    };
    if (session?.user?.id) {
      payload.user_id = session.user.id;
    }
    const { error } = await supabase.from('user_projects').upsert(payload, { onConflict: 'id' });
    if (error && error.message?.includes('in_portfolio')) {
      delete payload.in_portfolio;
      await supabase.from('user_projects').upsert(payload, { onConflict: 'id' });
    }
  } catch (err) {
    console.warn('Supabase user_projects save notice:', err);
  }

  return projectRecord;
}

/**
 * Toggles the public portfolio status of a project.
 */
export async function toggleProjectPortfolioStatus(
  projectId: string,
  inPortfolio: boolean
): Promise<SavedUserProject | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const projectsKey = session?.user?.id ? `webcad_user_projects_${session.user.id}` : 'webcad_user_projects';
    const saved = localStorage.getItem(projectsKey);
    const projects: SavedUserProject[] = saved ? JSON.parse(saved) : [];
    let updatedProj: SavedUserProject | null = null;
    let found = false;

    const updatedList = projects.map((p) => {
      if (p.id === projectId || p.name === projectId) {
        found = true;
        updatedProj = { ...p, inPortfolio };
        return updatedProj;
      }
      return p;
    });

    if (!found) {
      updatedProj = {
        id: projectId,
        name: projectId.startsWith('proj_') ? 'Projeto CAD' : projectId,
        data: {},
        area: 60,
        roomsCount: 3,
        updatedAt: new Date().toLocaleDateString('pt-BR'),
        inPortfolio
      };
      updatedList.push(updatedProj);
    }

    localStorage.setItem(projectsKey, JSON.stringify(updatedList));

    try {
      if (session?.user && updatedProj) {
        const proj = updatedProj as SavedUserProject;
        await supabase
          .from('user_projects')
          .update({ in_portfolio: inPortfolio, updated_at: new Date().toISOString() })
          .eq('id', proj.id)
          .eq('user_id', session.user.id);
      }
    } catch (e) {
      console.warn('Error syncing toggle to Supabase:', e);
    }

    return updatedProj;
  } catch (err) {
    console.warn('Error toggling portfolio status:', err);
    return null;
  }
}

/**
 * Retrieves a public project by ID for public viewer mode
 */
export async function getPublicProjectById(id: string): Promise<SavedUserProject | null> {
  // 1. Try local storage
  try {
    const saved = localStorage.getItem('webcad_user_projects');
    if (saved) {
      const projects: SavedUserProject[] = JSON.parse(saved);
      const found = projects.find((p) => p.id === id);
      if (found) return found;
    }
  } catch (e) {}

  // 2. Try Supabase
  try {
    const { data, error } = await supabase
      .from('user_projects')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (!error && data) {
      return {
        id: data.id,
        name: data.name,
        updatedAt: new Date(data.updated_at).toLocaleDateString('pt-BR'),
        area: data.area || 0,
        roomsCount: data.rooms_count || 0,
        data: typeof data.data === 'string' ? JSON.parse(data.data) : (data.data || {}),
        inPortfolio: data.in_portfolio ?? data.data?.inPortfolio ?? false
      };
    }
  } catch (e) {}

  return null;
}

/**
 * Retrieves all user projects from Supabase & localStorage
 */
export async function getUserProjectsFromStorage(): Promise<SavedUserProject[]> {
  let cloudProjects: SavedUserProject[] = [];

  // Try fetching from Supabase Database if logged in or querying public portfolio
  try {
    const { data: { session } } = await supabase.auth.getSession();
    let query = supabase.from('user_projects').select('*');
    if (session?.user) {
      query = query.eq('user_id', session.user.id);
    } else {
      query = query.eq('in_portfolio', true);
    }
    const { data, error } = await query.order('updated_at', { ascending: false });

    if (!error && data && data.length > 0) {
      cloudProjects = data.map((d: any) => {
        const rawData = typeof d.data === 'string' ? JSON.parse(d.data) : (d.data || {});
        const stats = calculateProjectStats(rawData);
        const area = (typeof d.area === 'number' && d.area > 0) ? d.area : stats.area;
        const roomsCount = (typeof d.rooms_count === 'number' && d.rooms_count > 0) ? d.rooms_count : stats.roomsCount;
        return {
          id: d.id,
          name: d.name,
          updatedAt: new Date(d.updated_at).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          area,
          roomsCount,
          data: rawData,
          inPortfolio: d.in_portfolio ?? false
        };
      });
    }
  } catch (err) {
    console.warn('Supabase fetch projects notice:', err);
  }

  // Read local projects (user-scoped key — never bleed across users)
  let localProjects: SavedUserProject[] = [];
  try {
    const { data: { session: sessionForLocal } } = await supabase.auth.getSession();
    const projectsKey = sessionForLocal?.user?.id
      ? `webcad_user_projects_${sessionForLocal.user.id}`
      : 'webcad_user_projects';
    const saved = localStorage.getItem(projectsKey);
    if (saved) {
      const parsed: SavedUserProject[] = JSON.parse(saved);
      localProjects = parsed
        .filter((p) =>
          p.id !== 'proj_residencial_01' &&
          p.id !== 'proj_sobrado_3d' &&
          p.name !== 'Projeto Residencial 01' &&
          p.name !== 'Sobrado Moderno 3D'
        )
        .map((lp) => {
          const stats = calculateProjectStats(lp.data || {});
          return {
            ...lp,
            area: (typeof lp.area === 'number' && lp.area > 0) ? lp.area : stats.area,
            roomsCount: (typeof lp.roomsCount === 'number' && lp.roomsCount > 0) ? lp.roomsCount : stats.roomsCount
          };
        });
      if (localProjects.length !== parsed.length) {
        localStorage.setItem(projectsKey, JSON.stringify(localProjects));
      }
    }
  } catch (err) {}

  // Sync local-only projects to Supabase if logged in
  // Only upsert projects that don't already exist in Supabase (cloud is authoritative)
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user && localProjects.length > 0) {
      const cloudIds = new Set(cloudProjects.map((p) => p.id));
      const onlyLocal = localProjects.filter((lp) => !cloudIds.has(lp.id));
      for (const lp of onlyLocal) {
        await supabase.from('user_projects').upsert({
          id: lp.id,
          user_id: session.user.id,
          name: lp.name,
          area: lp.area,
          rooms_count: lp.roomsCount,
          data: lp.data || {},
          in_portfolio: lp.inPortfolio ?? false,
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' });
      }
    }
  } catch (e) {}

  // Merge cloud & local projects (deduplicate strictly by ID, cloud has priority)
  const map = new Map<string, SavedUserProject>();

  cloudProjects.forEach((p) => {
    if (p.id !== 'proj_residencial_01' && p.id !== 'proj_sobrado_3d' && p.name !== 'Projeto Residencial 01' && p.name !== 'Sobrado Moderno 3D') {
      // Cloud data has accurate inPortfolio from database
      map.set(p.id, p);
    }
  });

  localProjects.forEach((lp) => {
    if (lp.id !== 'proj_residencial_01' && lp.id !== 'proj_sobrado_3d' && lp.name !== 'Projeto Residencial 01' && lp.name !== 'Sobrado Moderno 3D') {
      const existingKey = Array.from(map.keys()).find(
        (k) => k === lp.id || map.get(k)?.name === lp.name
      );
      if (existingKey) {
        // Cloud record exists: use cloud's inPortfolio (authoritative), merge other local fields
        const existing = map.get(existingKey)!;
        map.set(existingKey, {
          ...existing,
          ...lp,
          name: existing.name || lp.name,
          // Cloud inPortfolio is authoritative — don't override from local
          inPortfolio: existing.inPortfolio
        });
      } else {
        // Only in local, use local inPortfolio
        map.set(lp.id, lp);
      }
    }
  });

  return Array.from(map.values());
}

/**
 * Deletes a project from User Profile (localStorage & Supabase user_projects table)
 */
export async function deleteUserProjectFromStorage(id: string): Promise<void> {
  // Delete from Supabase
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await supabase.from('user_projects').delete().eq('id', id).eq('user_id', session.user.id);
    } else {
      await supabase.from('user_projects').delete().eq('id', id);
    }
  } catch (e) {}

  // Delete from localStorage (user-scoped key)
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const projectsKey = session?.user?.id ? `webcad_user_projects_${session.user.id}` : 'webcad_user_projects';
    const saved = localStorage.getItem(projectsKey);
    if (saved) {
      const updated = (JSON.parse(saved) as SavedUserProject[]).filter((p) => p.id !== id);
      localStorage.setItem(projectsKey, JSON.stringify(updated));
    }
  } catch (e) {}
}

/**
 * Saves user profile to Supabase user_profiles table and localStorage
 */
export async function saveUserProfileToDatabase(profile: UserProfileData): Promise<void> {
  let finalAvatarUrl = profile.avatarUrl || '';

  // Upload base64 image file to Supabase Storage Bucket for a permanent public HTTP URL
  if (finalAvatarUrl.startsWith('data:')) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id || 'user';
      const uploadedUrl = await uploadToSupabaseBucket(
        finalAvatarUrl,
        `avatars/avatar_${userId}_${Date.now()}.png`
      );
      if (uploadedUrl) {
        finalAvatarUrl = uploadedUrl;
        profile.avatarUrl = uploadedUrl;
      }
    } catch (e) {
      console.warn('Avatar upload to Supabase Storage notice:', e);
    }
  }

  // Save to localStorage under both keys
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.id) {
      localStorage.setItem(`webcad_user_profile_${session.user.id}`, JSON.stringify(profile));
    }
    localStorage.setItem('webcad_user_profile', JSON.stringify(profile));
  } catch (e) {}

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const cleanSlug = (profile.fullName || 'user')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]/g, '_').replace(/_+/g, '_');

      const { error: upsertErr } = await supabase.from('user_profiles').upsert({
        id: session.user.id,
        slug: cleanSlug,
        full_name: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        profession: profile.profession,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        zip_code: profile.zipCode,
        avatar_url: finalAvatarUrl,
        plan: profile.plan,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });

      if (upsertErr) {
        console.warn('Upsert user_profiles notice:', upsertErr.message);
      }

      await supabase.auth.updateUser({
        data: {
          full_name: profile.fullName,
          phone: profile.phone,
          profession: profile.profession,
          avatar_url: finalAvatarUrl
        }
      }).catch(() => {});
    }
  } catch (e) {}
}

/**
 * Loads user profile from Supabase user_profiles table, auth session metadata, and localStorage
 */
export async function getUserProfileFromDatabase(): Promise<UserProfileData> {
  const defaultProfile: UserProfileData = {
    fullName: 'Roger César',
    email: 'rogercsardev@gmail.com',
    phone: '65992693812',
    profession: 'Desenvolvedor de Games',
    address: 'R. Onze, 70',
    city: 'Cuiabá',
    state: 'MT',
    zipCode: '78051-420',
    plan: 'enterprise',
    avatarUrl: ''
  };

  try {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    const email = session?.user?.email || '';

    // 1. Try reading from Supabase user_profiles table if authenticated
    let dbProfile: any = null;
    if (userId) {
      try {
        const { data, error } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();
        if (!error && data) {
          dbProfile = data;
        }
      } catch (e) {}
    }

    // 2. Try reading from localStorage (both user-scoped and global keys)
    let localSaved: Partial<UserProfileData> = {};
    const keysToTry = userId ? [`webcad_user_profile_${userId}`, 'webcad_user_profile'] : ['webcad_user_profile'];
    for (const key of keysToTry) {
      try {
        const val = localStorage.getItem(key);
        if (val) {
          const parsed = JSON.parse(val);
          if (parsed && typeof parsed === 'object') {
            localSaved = { ...localSaved, ...parsed };
          }
        }
      } catch (e) {}
    }

    // 3. Auth user_metadata
    const meta = session?.user?.user_metadata || {};

    const rawFullName = dbProfile?.full_name || localSaved.fullName || meta.full_name;
    const finalFullName = (rawFullName && rawFullName !== email?.split('@')[0])
      ? rawFullName
      : (rawFullName || defaultProfile.fullName);

    const profile: UserProfileData = {
      fullName: finalFullName,
      email: dbProfile?.email || email || localSaved.email || defaultProfile.email,
      phone: dbProfile?.phone || localSaved.phone || meta.phone || defaultProfile.phone,
      profession: dbProfile?.profession || localSaved.profession || meta.profession || defaultProfile.profession,
      address: dbProfile?.address || localSaved.address || meta.address || defaultProfile.address,
      city: dbProfile?.city || localSaved.city || meta.city || defaultProfile.city,
      state: dbProfile?.state || localSaved.state || meta.state || defaultProfile.state,
      zipCode: dbProfile?.zip_code || localSaved.zipCode || meta.zipCode || defaultProfile.zipCode,
      avatarUrl: dbProfile?.avatar_url || localSaved.avatarUrl || meta.avatar_url || '',
      plan: (dbProfile?.plan || localSaved.plan || meta.plan || defaultProfile.plan) as any
    };

    // Cache to localStorage
    if (userId) {
      localStorage.setItem(`webcad_user_profile_${userId}`, JSON.stringify(profile));
    }
    localStorage.setItem('webcad_user_profile', JSON.stringify(profile));

    return profile;
  } catch (err) {
    console.warn('Error in getUserProfileFromDatabase:', err);
    return defaultProfile;
  }
}

function isUuid(str: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
}

/**
 * Fetches public profile and projects from Supabase database by slug, user ID or project ID
 */
export async function getPublicProfileAndProjectsBySlug(slug: string): Promise<{
  profile: UserProfileData | null;
  projects: SavedUserProject[];
}> {
  let foundProfile: UserProfileData | null = null;
  let publicProjects: SavedUserProject[] = [];

  try {
    let query = supabase.from('user_profiles').select('*');
    if (isUuid(slug)) {
      query = query.or(`slug.eq.${slug},id.eq.${slug}`);
    } else if (slug && slug !== 'public') {
      query = query.eq('slug', slug);
    }
    
    let profData: any = null;
    if (slug && slug !== 'public') {
      const res = await query.maybeSingle();
      profData = res.data;
    }

    // If not found by slug directly, check if slug matches name
    if (!profData && slug && slug !== 'public') {
      const nameQuery = slug.replace(/_/g, ' ');
      const { data: byName } = await supabase
        .from('user_profiles')
        .select('*')
        .ilike('full_name', `%${nameQuery}%`)
        .maybeSingle();
      if (byName) {
        profData = byName;
      }
    }

    // If not found by slug directly, check if slug is a projectId in user_projects
    if (!profData && slug && slug !== 'public') {
      const { data: proj } = await supabase
        .from('user_projects')
        .select('user_id')
        .eq('id', slug)
        .maybeSingle();

      if (proj?.user_id) {
        const { data: ownerProf } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', proj.user_id)
          .maybeSingle();
        profData = ownerProf;
      }
    }

    // If still not found, check logged-in session user's profile in database
    if (!profData) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        const { data: currentDbProf } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', session.user.id)
          .maybeSingle();
        profData = currentDbProf;
      }
    }

    // Fallback: If slug is 'public' or unauthenticated public view, get the latest profile in user_profiles
    if (!profData) {
      const { data: latestProf } = await supabase
        .from('user_profiles')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latestProf) {
        profData = latestProf;
      }
    }

    if (profData) {
      foundProfile = {
        fullName: profData.full_name || '',
        email: profData.email || '',
        phone: profData.phone || '',
        profession: profData.profession || '',
        address: profData.address || '',
        city: profData.city || '',
        state: profData.state || '',
        zipCode: profData.zip_code || '',
        avatarUrl: profData.avatar_url || '',
        plan: profData.plan || 'enterprise'
      };

      let projQuery = supabase.from('user_projects').select('*').eq('in_portfolio', true);
      if (profData.id) {
        projQuery = projQuery.eq('user_id', profData.id);
      }

      const { data: projData } = await projQuery.order('updated_at', { ascending: false });

      if (projData && projData.length > 0) {
        publicProjects = projData
          .filter((d: any) => d.id !== 'proj_residencial_01' && d.id !== 'proj_sobrado_3d' && d.name !== 'Projeto Residencial 01' && d.name !== 'Sobrado Moderno 3D')
          .map((d: any) => {
            const rawData = typeof d.data === 'string' ? JSON.parse(d.data) : (d.data || {});
            const stats = calculateProjectStats(rawData);
            return {
              id: d.id,
              name: d.name,
              updatedAt: new Date(d.updated_at).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
              }),
              area: (typeof d.area === 'number' && d.area > 0) ? d.area : stats.area,
              roomsCount: (typeof d.rooms_count === 'number' && d.rooms_count > 0) ? d.rooms_count : stats.roomsCount,
              data: rawData,
              inPortfolio: true
            };
          });
      }
    }
  } catch (e) {}

  // Fallback 1: Active Supabase session user metadata
  if (!foundProfile) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const u = session.user;
        const meta = u.user_metadata || {};
        foundProfile = {
          fullName: meta.full_name || u.email?.split('@')[0] || '',
          email: u.email || '',
          phone: meta.phone || '',
          profession: meta.profession || '',
          address: meta.address || '',
          city: meta.city || '',
          state: meta.state || '',
          zipCode: meta.zipCode || '',
          avatarUrl: meta.avatar_url || '',
          plan: meta.plan || 'free'
        };
      }
    } catch (e) {}
  }

  // Merge per-user localStorage cache (especially avatarUrl photo uploaded locally)
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const profileKey = session?.user?.id
      ? `webcad_user_profile_${session.user.id}`
      : null;
    const saved = profileKey ? localStorage.getItem(profileKey) : null;
    if (saved) {
      const localProf: UserProfileData = JSON.parse(saved);
      if (foundProfile) {
        foundProfile = {
          ...foundProfile,
          // Prefer Supabase/DB values but fill blanks from local cache
          avatarUrl: foundProfile.avatarUrl || localProf.avatarUrl || '',
          fullName: foundProfile.fullName || localProf.fullName || '',
          profession: foundProfile.profession || localProf.profession || '',
          phone: foundProfile.phone || localProf.phone || '',
          city: foundProfile.city || localProf.city || '',
          state: foundProfile.state || localProf.state || ''
        };
      } else {
        foundProfile = localProf;
      }
    }
  } catch (e) {}

  try {
    const local = await getUserProjectsFromStorage();
    // Only include local projects where inPortfolio is explicitly true
    const activeLocal = local.filter((lp) => lp.inPortfolio === true);
    const projMap = new Map<string, SavedUserProject>();
    publicProjects.forEach((p) => projMap.set(p.id, p));
    activeLocal.forEach((lp) => {
      const existing = projMap.get(lp.id) || Array.from(projMap.values()).find((p) => p.name === lp.name);
      if (existing) {
        projMap.set(existing.id, {
          ...existing,
          ...lp,
          data: lp.data || existing.data,
          inPortfolio: true
        });
      } else {
        projMap.set(lp.id, { ...lp, inPortfolio: true });
      }
    });
    publicProjects = Array.from(projMap.values()).filter(
      (p) => p.id !== 'proj_residencial_01' && p.id !== 'proj_sobrado_3d' && p.name !== 'Projeto Residencial 01' && p.name !== 'Sobrado Moderno 3D'
    );
  } catch (e) {}

  return { profile: foundProfile, projects: publicProjects };
}

/**
 * Retrieves all registered clients from Supabase or localStorage
 */
export async function getClientsFromStorage(): Promise<Client[]> {
  let clients: Client[] = [];

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        clients = data.map((c: any) => ({
          id: c.id,
          name: c.name,
          email: c.email || '',
          phone: c.phone || '',
          company: c.company || '',
          notes: c.notes || '',
          createdAt: new Date(c.created_at).toLocaleDateString('pt-BR'),
          updatedAt: c.updated_at ? new Date(c.updated_at).toLocaleDateString('pt-BR') : undefined
        }));
      }
    }
  } catch (err) {
    console.warn('Supabase clients fetch notice:', err);
  }

  // Fallback to localStorage (user-scoped — won't read another user's clients)
  if (clients.length === 0) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const clientsKey = session?.user?.id ? `webcad_clients_${session.user.id}` : null;
      const saved = clientsKey ? localStorage.getItem(clientsKey) : null;
      if (saved) {
        const localClients: Client[] = JSON.parse(saved);
        clients = localClients;
      }
    } catch (e) {}
  }

  return clients;
}

/**
 * Saves or updates a client in localStorage and Supabase
 */
export async function saveClientToStorage(clientData: {
  id?: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  notes?: string;
}): Promise<Client> {
  const id = clientData.id || `client_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-BR');

  const clientRecord: Client = {
    id,
    name: clientData.name.trim(),
    email: clientData.email?.trim() || '',
    phone: clientData.phone?.trim() || '',
    company: clientData.company?.trim() || '',
    notes: clientData.notes?.trim() || '',
    createdAt: dateStr,
    updatedAt: dateStr
  };

  // 1. Save to localStorage (user-scoped key)
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const clientsKey = session?.user?.id ? `webcad_clients_${session.user.id}` : 'webcad_clients';
    const saved = localStorage.getItem(clientsKey);
    const list: Client[] = saved ? JSON.parse(saved) : [];
    const updated = [clientRecord, ...list.filter(c => c.id !== id)];
    localStorage.setItem(clientsKey, JSON.stringify(updated));
  } catch (e) {}

  // 2. Sync to Supabase if authenticated
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await supabase.from('clients').upsert({
        id: clientRecord.id,
        user_id: session.user.id,
        name: clientRecord.name,
        email: clientRecord.email,
        phone: clientRecord.phone,
        company: clientRecord.company,
        notes: clientRecord.notes,
        updated_at: now.toISOString()
      });
    }
  } catch (e) {}

  return clientRecord;
}

/**
 * Deletes a client from localStorage and Supabase
 */
export async function deleteClientFromStorage(clientId: string): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const clientsKey = session?.user?.id ? `webcad_clients_${session.user.id}` : 'webcad_clients';
    const saved = localStorage.getItem(clientsKey);
    if (saved) {
      const list: Client[] = JSON.parse(saved);
      const updated = list.filter(c => c.id !== clientId);
      localStorage.setItem(clientsKey, JSON.stringify(updated));
    }
  } catch (e) {}

  try {
    await supabase.from('clients').delete().eq('id', clientId);
  } catch (e) {}

  return true;
}
