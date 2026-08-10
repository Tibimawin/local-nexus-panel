import { initializeApp, deleteApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

export const FIREBASE_CONFIG_KEY = "classificados_admin_firebase_config";

export const emptyConfig: FirebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

export function readConfig(): FirebaseConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(FIREBASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FirebaseConfig;
    if (!parsed?.apiKey || !parsed?.projectId) return null;
    return { ...emptyConfig, ...parsed };
  } catch {
    return null;
  }
}

export function saveConfig(config: FirebaseConfig) {
  window.localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config));
  reset();
}

export function clearConfig() {
  window.localStorage.removeItem(FIREBASE_CONFIG_KEY);
  reset();
}

let cached: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;

function reset() {
  if (cached) {
    void deleteApp(cached.app).catch(() => undefined);
    cached = null;
  }
}

export function isConfigured() {
  return readConfig() !== null;
}

export function getFirebase() {
  if (cached) return cached;
  const config = readConfig();
  if (!config) throw new Error("Firebase não configurado");
  const existing = getApps().find((a) => a.name === "admin-panel");
  const app = existing ?? initializeApp(config, "admin-panel");
  cached = { app, auth: getAuth(app), db: getFirestore(app) };
  return cached;
}
