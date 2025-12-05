// firebase.ts
import { initializeApp, getApp, getApps } from "firebase/app";
import {
  getFirestore,
  initializeFirestore,
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  getDocs
} from "firebase/firestore";

import {
  getAuth,
  initializeAuth,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User,
} from "firebase/auth";
import type { Auth } from "firebase/auth";

import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";

// ====== CONFIG DARI FILE KAMU ======
const firebaseConfig = {
  apiKey: "AIzaSyBjB__2fuhPAUhSfPo_86X0zHq9KXcPdzQ",
  authDomain: "chatapp-d7f9d.firebaseapp.com",
  projectId: "chatapp-d7f9d",
  storageBucket: "chatapp-d7f9d.appspot.com",
  messagingSenderId: "579601698766",
  appId: "1:579601698766:web:ad712090a7333ec638659f",
};
// ===================================

const apps = getApps();
const app = apps.length ? getApp() : initializeApp(firebaseConfig);

// Init Auth with explicit in-memory persistence to silence RN AsyncStorage warning.
let auth: Auth;
try {
  auth = initializeAuth(app, { persistence: inMemoryPersistence });
} catch (e) {
  // If already initialized (fast refresh), fall back to existing instance.
  auth = getAuth(app);
}

// Force long-polling untuk React Native supaya koneksi Firestore stabil.
let db;
try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
  });
} catch (e) {
  db = getFirestore(app);
}
const storage = getStorage(app);

export const messagesCollection = collection(db, "messages");

export {
  auth,
  db,
  storage,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  getDocs,
  ref,
  uploadBytes,
  getDownloadURL,
};

export type { User };
