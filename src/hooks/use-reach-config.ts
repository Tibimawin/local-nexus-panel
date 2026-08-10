import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { doc, onSnapshot } from "firebase/firestore";
import { toast } from "sonner";
import { getFirebase } from "@/lib/firebase";
import { fetchDoc, saveDoc } from "@/lib/firestore";
import { useAuth } from "@/lib/auth-context";
import {
  DEFAULT_REACH_CONFIG,
  mergeReachConfig,
  setReachConfig,
  type ReachConfig,
} from "@/lib/reach";

export const REACH_COLLECTION = "settings";
export const REACH_DOC = "reach_algorithm";

/** Configuração do algoritmo de alcance, ao vivo do Firestore. */
export function useReachConfig() {
  const { configured, isAdmin } = useAuth();
  const qc = useQueryClient();
  const enabled = configured && isAdmin;

  const query = useQuery({
    queryKey: ["reach-config"],
    queryFn: async () => {
      const raw = await fetchDoc<Partial<ReachConfig>>(REACH_COLLECTION, REACH_DOC);
      return setReachConfig(raw);
    },
    enabled,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (!enabled) return;
    let unsub: (() => void) | undefined;
    try {
      const { db } = getFirebase();
      unsub = onSnapshot(
        doc(db, REACH_COLLECTION, REACH_DOC),
        (snap) => {
          const next = setReachConfig(
            snap.exists() ? (snap.data() as Partial<ReachConfig>) : DEFAULT_REACH_CONFIG,
          );
          qc.setQueryData(["reach-config"], next);
        },
        () => undefined,
      );
    } catch {
      /* configuração ausente */
    }
    return () => unsub?.();
  }, [enabled, qc]);

  return { config: mergeReachConfig(query.data), isLoading: query.isLoading };
}

export function useSaveReachConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (config: ReachConfig) =>
      saveDoc(REACH_COLLECTION, REACH_DOC, config as unknown as Record<string, unknown>),
    onSuccess: (_r, config) => {
      setReachConfig(config);
      qc.setQueryData(["reach-config"], config);
      toast.success("Parâmetros do algoritmo salvos");
    },
    onError: (e: Error) => toast.error(e.message || "Falha ao salvar parâmetros"),
  });
}
