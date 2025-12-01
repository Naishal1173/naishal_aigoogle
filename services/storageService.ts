import { Message, PdfDocument } from '../types';

const DB_NAME = 'pdf_bot_db';
const DB_VERSION = 1;
const STORES = {
  DOCUMENTS: 'documents',
  MESSAGES: 'messages'
};

const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.DOCUMENTS)) {
        db.createObjectStore(STORES.DOCUMENTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.MESSAGES)) {
        db.createObjectStore(STORES.MESSAGES, { keyPath: 'id' });
      }
    };
  });
};

export const saveDocument = async (doc: PdfDocument): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.DOCUMENTS, 'readwrite');
    const store = tx.objectStore(STORES.DOCUMENTS);
    // Since we are single-doc mode, we can clear before adding, or just put.
    // Ideally we clear old docs if we want to enforce single doc in DB too.
    store.clear(); 
    const request = store.put(doc);
    
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const saveMessage = async (msg: Message): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORES.MESSAGES, 'readwrite');
    const store = tx.objectStore(STORES.MESSAGES);
    store.put(msg);
    
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getStoredData = async (): Promise<{ documents: PdfDocument[]; messages: Message[] }> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.DOCUMENTS, STORES.MESSAGES], 'readonly');
    const docStore = tx.objectStore(STORES.DOCUMENTS);
    const msgStore = tx.objectStore(STORES.MESSAGES);

    const docRequest = docStore.getAll();
    const msgRequest = msgStore.getAll();

    tx.oncomplete = () => {
      resolve({
        documents: docRequest.result || [],
        messages: msgRequest.result || []
      });
    };
    tx.onerror = () => reject(tx.error);
  });
};

export const clearStorage = async (): Promise<void> => {
  const db = await initDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORES.DOCUMENTS, STORES.MESSAGES], 'readwrite');
    tx.objectStore(STORES.DOCUMENTS).clear();
    tx.objectStore(STORES.MESSAGES).clear();
    
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};
