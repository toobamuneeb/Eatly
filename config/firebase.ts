import { initializeApp, getApps, getApp as getFirebaseApp } from 'firebase/app';
import { getAuth as getFirebaseAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, enableMultiTabIndexedDbPersistence, enableNetwork, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getStorage as getFirebaseStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: 'AIzaSyDTGWKw5wBo_D6EEf7jimthem56SupaABY',
  authDomain: 'review-e8836.firebaseapp.com',
  projectId: 'review-e8836',
  storageBucket: 'review-e8836.firebasestorage.app',
  messagingSenderId: '478330689903',
  appId: '1:478330689903:ios:d5a2da5d4ac90dcd5a709a',
  measurementId: 'G-DMPGHZD515',
};

let app: ReturnType<typeof initializeApp> | undefined;
let auth: ReturnType<typeof getFirebaseAuth> | undefined;
let db: ReturnType<typeof getFirestore> | undefined;
let storage: ReturnType<typeof getFirebaseStorage> | undefined;
let isFirebaseReady = false;
let initPromise: Promise<void> | undefined;

function initFirebaseSync() {
  if (isFirebaseReady) {
    return;
  }

  if (initPromise) {
    return;
  }

  try {
    console.log('Firebase: Starting lazy initialization...');
    
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getFirebaseApp();
    }
    
    if (Platform.OS === 'web') {
      auth = getFirebaseAuth(app);
      db = getFirestore(app);
      
      setTimeout(() => {
        enableMultiTabIndexedDbPersistence(db!).catch((error: any) => {
          console.warn('Firebase: Persistence error:', error.code);
        });
      }, 100);
    } else {
      try {
        auth = initializeAuth(app, {
          persistence: getReactNativePersistence(AsyncStorage)
        });
      } catch (error: any) {
        if (error.code === 'auth/already-initialized') {
          auth = getFirebaseAuth(app);
        } else {
          throw error;
        }
      }
      
      db = getFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      });
      console.log('Firebase: Firestore persistence enabled for native platform');
    }
    
    storage = getFirebaseStorage(app);
    isFirebaseReady = true;
    console.log('Firebase: Lazy initialization complete');
  } catch (error) {
    console.error('Firebase: Initialization error:', error);
  }
}

export function getApp() {
  if (!isFirebaseReady) {
    initFirebaseSync();
  }
  return app;
}

export function getAuth() {
  if (!isFirebaseReady) {
    initFirebaseSync();
  }
  return auth;
}

export function getDb() {
  if (!isFirebaseReady) {
    initFirebaseSync();
  }
  return db;
}

export function getStorage() {
  if (!isFirebaseReady) {
    initFirebaseSync();
  }
  return storage;
}

export function isReady() {
  return isFirebaseReady;
}

export async function waitForFirebase(timeout = 2000): Promise<void> {
  if (isFirebaseReady) {
    return;
  }
  
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    const checkReady = () => {
      if (isFirebaseReady) {
        resolve();
        return;
      }
      
      if (Date.now() - startTime > timeout) {
        console.warn('Firebase: Initialization timeout, proceeding anyway');
        resolve();
        return;
      }
      
      setTimeout(checkReady, 50);
    };
    
    checkReady();
  });
}

export async function ensureNetworkEnabled() {
  if (!db) {
    console.error('Firebase: Cannot enable network, Firestore not initialized');
    return false;
  }
  try {
    console.log('Firebase: Ensuring network is enabled...');
    await enableNetwork(db);
    console.log('Firebase: Network enabled successfully');
    return true;
  } catch (error: any) {
    console.error('Firebase: Error enabling network:', error);
    return false;
  }
}

export { app, auth, db, storage };
