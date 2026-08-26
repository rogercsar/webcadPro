import { supabase } from './supabase';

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
  updatedAt: string;
  area: number;
  roomsCount: number;
  data: any;
}

/**
 * Calculates project area and room count from CAD JSON data
 */
function calculateProjectStats(cadData: any): { area: number; roomsCount: number } {
  let area = 0;
  let roomsCount = 0;

  if (Array.isArray(cadData?.floors) && cadData.floors.length > 0) {
    roomsCount = cadData.floors.length;
    area = cadData.floors.reduce((acc: number, f: any) => acc + (f.area || 0), 0);
  } else if (Array.isArray(cadData?.chains)) {
    roomsCount = cadData.chains.length;
    area = cadData.chains.length * 15;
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
  projectId?: string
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

  const projectRecord: SavedUserProject = {
    id,
    name: projectName || 'Projeto WebCAD',
    updatedAt: dateStr,
    area: stats.area,
    roomsCount: stats.roomsCount,
    data: cadData
  };

  // 1. Save to localStorage
  try {
    const saved = localStorage.getItem('webcad_user_projects');
    const projects: SavedUserProject[] = saved ? JSON.parse(saved) : [];
    const updated = [projectRecord, ...projects.filter((p) => p.id !== id && p.name !== projectName)];
    localStorage.setItem('webcad_user_projects', JSON.stringify(updated));
  } catch (err) {
    console.warn('localStorage save project notice:', err);
  }

  // 2. Save/Sync to Supabase user_projects table if authenticated
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await supabase.from('user_projects').upsert({
        id: projectRecord.id,
        user_id: session.user.id,
        name: projectRecord.name,
        area: projectRecord.area,
        rooms_count: projectRecord.roomsCount,
        data: cadData,
        updated_at: now.toISOString()
      });
    }
  } catch (err) {
    console.warn('Supabase user_projects save notice:', err);
  }

  return projectRecord;
}

/**
 * Retrieves all user projects from Supabase & localStorage
 */
export async function getUserProjectsFromStorage(): Promise<SavedUserProject[]> {
  let cloudProjects: SavedUserProject[] = [];

  // Try fetching from Supabase Database if logged in
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      const { data, error } = await supabase
        .from('user_projects')
        .select('*')
        .eq('user_id', session.user.id)
        .order('updated_at', { ascending: false });

      if (!error && data && data.length > 0) {
        cloudProjects = data.map((d: any) => ({
          id: d.id,
          name: d.name,
          updatedAt: new Date(d.updated_at).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          area: d.area || 0,
          roomsCount: d.rooms_count || 0,
          data: d.data
        }));
      }
    }
  } catch (err) {
    console.warn('Supabase fetch projects notice:', err);
  }

  // Read local projects
  let localProjects: SavedUserProject[] = [];
  try {
    const saved = localStorage.getItem('webcad_user_projects');
    if (saved) {
      localProjects = JSON.parse(saved);
    }
  } catch (err) {}

  // Merge cloud & local projects (cloud takes priority for same id/name)
  const map = new Map<string, SavedUserProject>();
  localProjects.forEach((p) => map.set(p.name, p));
  cloudProjects.forEach((p) => map.set(p.name, p));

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
    }
  } catch (e) {}

  // Delete from localStorage
  try {
    const saved = localStorage.getItem('webcad_user_projects');
    if (saved) {
      const projects: SavedUserProject[] = JSON.parse(saved);
      const updated = projects.filter((p) => p.id !== id);
      localStorage.setItem('webcad_user_projects', JSON.stringify(updated));
    }
  } catch (e) {}
}
