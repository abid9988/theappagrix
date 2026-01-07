import type { User } from '../types';

const DB_NAME = 'AGRIX_DB';
const DB_VERSION = 5; // Incremented to add 'lands' store
const PLANTS_STORE = 'plants';
const SENSORS_STORE = 'sensors';
const USERS_STORE = 'users';
const DIAGNOSES_STORE = 'diagnoses';
const LANDS_STORE = 'lands';

let dbPromise: Promise<IDBDatabase> | null = null;

const connectDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
      console.error('Database error:', request.error);
      reject(new Error('Database error'));
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(PLANTS_STORE)) {
        const plantStore = db.createObjectStore(PLANTS_STORE, { keyPath: 'id' });
        plantStore.createIndex('by_userId', 'userId', { unique: false });
      }
      
      if (!db.objectStoreNames.contains(SENSORS_STORE)) {
        const sensorStore = db.createObjectStore(SENSORS_STORE, { keyPath: 'id' });
        sensorStore.createIndex('by_userId', 'userId', { unique: false });
      }

      if (!db.objectStoreNames.contains(USERS_STORE)) {
        const userStore = db.createObjectStore(USERS_STORE, { keyPath: 'id' });
        userStore.createIndex('by_email', 'email', { unique: true });
      }

      if (!db.objectStoreNames.contains(DIAGNOSES_STORE)) {
        const diagStore = db.createObjectStore(DIAGNOSES_STORE, { keyPath: 'id' });
        diagStore.createIndex('by_userId', 'userId', { unique: false });
      }

      if (!db.objectStoreNames.contains(LANDS_STORE)) {
        const landStore = db.createObjectStore(LANDS_STORE, { keyPath: 'id' });
        landStore.createIndex('by_userId', 'userId', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      db.onversionchange = () => {
        db.close();
        console.warn("Database version change detected, connection closed.");
        dbPromise = null;
      };
      
      db.onclose = () => {
        console.log("Database connection closed.");
        dbPromise = null;
      };

      resolve(db);
    };
  });
};

const getDB = (): Promise<IDBDatabase> => {
  if (!dbPromise) {
    dbPromise = connectDB();
  }
  return dbPromise;
};

export const initDB = async (): Promise<boolean> => {
    try {
        await getDB();
        console.log('Database opened successfully');
        return true;
    } catch(e) {
        console.error('Database open failed', e);
        return false;
    }
};

export const add = async <T>(storeName: string, item: T): Promise<T> => {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        try {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.add(item);

            request.onsuccess = () => resolve(item);
            request.onerror = () => {
                console.error('Error adding item:', request.error);
                reject(request.error);
            };
        } catch (error) {
            reject(error);
        }
    });
};

export const put = async <T>(storeName: string, item: T): Promise<T> => {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        try {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.put(item);

            request.onsuccess = () => resolve(item);
            request.onerror = () => {
                console.error('Error updating item:', request.error);
                reject(request.error);
            };
        } catch (error) {
            reject(error);
        }
    });
};

export const deleteItem = async (storeName: string, id: string): Promise<void> => {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        try {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);
            const request = store.delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => {
                console.error('Error deleting item:', request.error);
                reject(request.error);
            };
        } catch (error) {
            reject(error);
        }
    });
};

export const getAllByUser = async <T>(storeName: string, userId: string): Promise<T[]> => {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        try {
            const transaction = db.transaction(storeName, 'readonly');
            const store = transaction.objectStore(storeName);
            const index = store.index('by_userId');
            const request = index.getAll(userId);

            request.onsuccess = () => resolve(request.result as T[]);
            request.onerror = () => {
                console.error(`Error getting all items for user ${userId}:`, request.error);
                reject(request.error);
            };
        } catch (error) {
            reject(error);
        }
    });
};

export const addMultiple = async <T>(storeName: string, items: T[]): Promise<void> => {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        try {
            const transaction = db.transaction(storeName, 'readwrite');
            const store = transaction.objectStore(storeName);

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => {
                console.error('Transaction error:', transaction.error);
                reject(transaction.error);
            };
            
            items.forEach(item => {
                store.add(item);
            });
        } catch (error) {
            reject(error);
        }
    });
};

// User specific functions
export const getUserByEmail = async (email: string): Promise<User | undefined> => {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        try {
            const transaction = db.transaction(USERS_STORE, 'readonly');
            const store = transaction.objectStore(USERS_STORE);
            const index = store.index('by_email');
            const request = index.get(email);

            request.onsuccess = () => resolve(request.result as User | undefined);
            request.onerror = () => {
                console.error('Error getting user by email:', request.error);
                reject(request.error);
            };
        } catch (error) {
            reject(error);
        }
    });
};

export const getUserById = async (id: string): Promise<User | undefined> => {
    const db = await getDB();
    return new Promise((resolve, reject) => {
        try {
            const transaction = db.transaction(USERS_STORE, 'readonly');
            const store = transaction.objectStore(USERS_STORE);
            const request = store.get(id);

            request.onsuccess = () => resolve(request.result as User | undefined);
            request.onerror = () => {
                console.error('Error getting user by id:', request.error);
                reject(request.error);
            };
        } catch (error) {
            reject(error);
        }
    });
};