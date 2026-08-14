import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  Timestamp,
} from "firebase/firestore";
import { getFirebase } from "./firebase";

export async function fetchAll<T>(name: string): Promise<T[]> {
  const { db } = getFirebase();
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) })) as T[];
}

export async function patchDoc(name: string, id: string, data: Record<string, unknown>) {
  const { db } = getFirebase();
  await updateDoc(doc(db, name, id), data);
}

export async function createDoc(name: string, data: Record<string, unknown>) {
  const { db } = getFirebase();
  await addDoc(collection(db, name), data);
}

export async function deleteDocument(name: string, id: string) {
  const { db } = getFirebase();
  await deleteDoc(doc(db, name, id));
}

export function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "object" && value !== null && "seconds" in value) {
    return new Date((value as { seconds: number }).seconds * 1000);
  }
  if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function formatDate(value: unknown) {
  const d = toDate(value);
  return d ? d.toLocaleDateString("pt-BR") : "—";
}

export function formatCurrency(value?: number) {
  return (value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export async function fetchDoc<T>(name: string, id: string): Promise<T | null> {
  const { db } = getFirebase();
  const snap = await getDoc(doc(db, name, id));
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as object) } as T) : null;
}

export async function saveDoc(name: string, id: string, data: Record<string, unknown>) {
  const { db } = getFirebase();
  const docRef = doc(db, name, id);
  console.log(`Saving document ${name}/${id}:`, data);
  try {
    await setDoc(docRef, data, { merge: true });
    console.log(`Document ${name}/${id} saved successfully`);
  } catch (error) {
    console.error(`Error saving document ${name}/${id}:`, error);
    throw error;
  }
}
