/* Browser-Side Binary File Store (IndexedDB with In-Memory Fallback)
 * Stores uploaded profile images and PDF resumes as Blobs in IndexedDB
 * instead of storing large base64 strings inside localStorage.
 * Prototype limitation: files persist per browser/origin on this device only.
 */

const DB_NAME = 'pathpilot_media_db_v1';
const STORE_NAME = 'files';
const memoryFallback = new Map();

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveBinaryFile(key, fileBlob, meta = {}) {
  const record = {
    key,
    blob: fileBlob,
    name: meta.name || fileBlob.name || 'file',
    type: meta.type || fileBlob.type || 'application/octet-stream',
    size: Number(meta.size ?? fileBlob.size ?? 0),
    updatedAt: new Date().toISOString()
  };

  memoryFallback.set(key, record);

  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback remains in memoryFallback for the active session
  }

  return {
    name: record.name,
    type: record.type,
    size: record.size,
    updatedAt: record.updatedAt
  };
}

export async function getBinaryFile(key) {
  try {
    const db = await openDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (record) return record;
  } catch {
    // Fall back to memory map
  }
  return memoryFallback.get(key) || null;
}

export async function deleteBinaryFile(key) {
  memoryFallback.delete(key);
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage errors
  }
}

export function formatFileSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
