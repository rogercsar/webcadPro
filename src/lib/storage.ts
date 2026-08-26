// IndexedDB Manager for heavy 3D GLB models and textures (Gigabytes storage capacity)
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

export async function saveCustomItemToDB(item: any): Promise<void> {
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
    console.warn('IndexedDB save failed, falling back to localStorage safely:', err);
  }

  // Also sync to localStorage with quota protection
  try {
    const saved = localStorage.getItem('webcad_custom_imported_items');
    const items = saved ? JSON.parse(saved) : [];
    const updated = [...items.filter((i: any) => i.id !== item.id), item];
    localStorage.setItem('webcad_custom_imported_items', JSON.stringify(updated));
  } catch (quotaErr) {
    console.warn('LocalStorage quota exceeded. Storing item without heavy data URL in localStorage.');
    try {
      const lightItem = { ...item, glbModelUrl: undefined };
      const saved = localStorage.getItem('webcad_custom_imported_items');
      const items = saved ? JSON.parse(saved) : [];
      const updated = [...items.filter((i: any) => i.id !== item.id), lightItem];
      localStorage.setItem('webcad_custom_imported_items', JSON.stringify(updated));
    } catch (e) {
      console.error('LocalStorage error ignored:', e);
    }
  }
}

export async function getCustomItemsFromDB(): Promise<any[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const items = await new Promise<any[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    if (items && items.length > 0) return items;
  } catch (err) {
    console.warn('IndexedDB read fallback:', err);
  }
  try {
    const saved = localStorage.getItem('webcad_custom_imported_items');
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    return [];
  }
}

export async function deleteCustomItemFromDB(id: string): Promise<void> {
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
    console.warn('IndexedDB delete fallback:', err);
  }

  try {
    const saved = localStorage.getItem('webcad_custom_imported_items');
    if (saved) {
      const items = JSON.parse(saved);
      const updated = items.filter((i: any) => i.id !== id);
      localStorage.setItem('webcad_custom_imported_items', JSON.stringify(updated));
    }
  } catch (e) {}
}
