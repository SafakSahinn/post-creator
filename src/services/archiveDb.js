/**
 * IndexedDB Tabanlı Arşiv Deposu
 * Görsellerin (Base64 / Blobs) localStorage kota sınırlarına takılmadan
 * kullanıcının yerel tarayıcısında güvenle saklanmasını sağlar.
 */

const DB_NAME = 'lore_magazine_db';
const DB_VERSION = 1;
const STORE_NAME = 'archives';

let cachedDbPromise = null;

function openDb() {
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => { cachedDbPromise = null; };
      db.onversionchange = () => {
        db.close();
        cachedDbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      cachedDbPromise = null;
      reject(request.error);
    };
    request.onblocked = () => {
      cachedDbPromise = null;
      reject(new Error('IndexedDB başka bir sekme tarafından kilitli.'));
    };
  });
  return cachedDbPromise;
}

export async function getAllArchivesFromDb() {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const results = req.result || [];
        // En yeniden en eskiye sırala (geçersiz tarih NaN korumalı)
        results.sort((a, b) => (Date.parse(b?.createdAt) || 0) - (Date.parse(a?.createdAt) || 0));
        resolve(results);
      };
      req.onerror = () => reject(req.error || new Error('IndexedDB okuma hatası'));
      tx.onerror = () => reject(tx.error || new Error('IndexedDB işlem hatası'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB işlemi iptal edildi'));
    });
  } catch (err) {
    console.warn('IndexedDB okunamadı, localStorage deneniyor:', err);
    try {
      const saved = localStorage.getItem('lore_archives');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }
}

export async function saveArchiveToDb(item) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(item);
    tx.oncomplete = () => resolve(item);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB yazma hatası'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB işlemi iptal edildi'));
  });
}

export async function batchSaveArchivesToDb(items) {
  if (!items || items.length === 0) return items;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve(items);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB toplu yazma hatası'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB toplu yazma iptal edildi'));
  });
}

export async function deleteArchiveFromDb(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB silme hatası'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB silme iptal edildi'));
  });
}

export async function clearAllArchivesFromDb() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error('IndexedDB temizleme hatası'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB temizleme iptal edildi'));
  });
}
