import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import type { PublicFirebaseConfig } from "./firebase-config.functions";

export type FirebaseConfig = PublicFirebaseConfig;

let runtimeConfig: FirebaseConfig | null = null;
let cached: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;

/** Called once at boot with the configuration served by the backend. */
export function setRuntimeConfig(config: FirebaseConfig | null) {
  runtimeConfig = config;
  cached = null;
}

export function isConfigured() {
  return runtimeConfig !== null;
}

export function getFirebase() {
  if (cached) return cached;
  if (!runtimeConfig) throw new Error("Firebase não configurado no servidor");
  const existing = getApps().find((a) => a.name === "admin-panel");
  const app = existing ?? initializeApp(runtimeConfig, "admin-panel");
  cached = { app, auth: getAuth(app), db: getFirestore(app) };
  return cached;
}
