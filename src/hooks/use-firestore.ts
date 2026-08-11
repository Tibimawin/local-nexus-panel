import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { collection, onSnapshot } from "firebase/firestore";
import { toast } from "sonner";
import { fetchAll, patchDoc, createDoc, deleteDocument } from "@/lib/firestore";
import { getFirebase } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

/** Live collection: initial fetch + realtime Firestore updates. */
export function useCollection<T>(name: string) {
  const { configured, isAdmin } = useAuth();
  const qc = useQueryClient();
  const enabled = configured && isAdmin;

  const query = useQuery({
    queryKey: ["col", name],
    queryFn: () => fetchAll<T>(name),
    enabled,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!enabled) return;
    let unsub: (() => void) | undefined;
    try {
      const { db } = getFirebase();
      unsub = onSnapshot(
        collection(db, name),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) })) as T[];
          qc.setQueryData(["col", name], rows);
        },
        () => undefined,
      );
    } catch {
      /* configuração ausente */
    }
    return () => unsub?.();
  }, [enabled, name, qc]);

  return query;
}

export function usePatch(name: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      patchDoc(name, id, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["col", name] });
      toast.success("Atualizado com sucesso");
    },
    onError: (e: Error) => toast.error(e.message || "Falha ao atualizar"),
  });
}

export function useCreate(name: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => createDoc(name, data),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["col", name] });
      toast.success("Criado com sucesso");
    },
    onError: (e: Error) => toast.error(e.message || "Falha ao criar"),
  });
}

export function useDelete(name: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteDocument(name, id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["col", name] });
      toast.success("Excluído com sucesso");
    },
    onError: (e: Error) => toast.error(e.message || "Falha ao excluir"),
  });
}
