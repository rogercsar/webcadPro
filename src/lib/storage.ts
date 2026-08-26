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
