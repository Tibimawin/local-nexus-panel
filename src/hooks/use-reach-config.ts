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
      console.log("Fetching reach-config from Firestore...");
      const raw = await fetchDoc<Partial<ReachConfig>>(REACH_COLLECTION, REACH_DOC);
      console.log("Raw reach-config from Firestore:", raw);
      return setReachConfig(raw);
    },
    enabled,
    staleTime: 5000, // Reduced from Infinity to allow refresh if needed
  });

  useEffect(() => {
    if (!enabled) return;
    let unsub: (() => void) | undefined;
    try {
      const { db } = getFirebase();
      const docRef = doc(db, REACH_COLLECTION, REACH_DOC);
      console.log("Setting up snapshot for:", REACH_COLLECTION, REACH_DOC);
      
      unsub = onSnapshot(
        docRef,
        (snap) => {
          if (snap.exists()) {
            console.log("Reach config updated from Firestore:", snap.data());
            const next = setReachConfig(snap.data() as Partial<ReachConfig>);
            qc.setQueryData(["reach-config"], next);
          } else {
            console.log("Reach config doc does not exist, using defaults");
            const next = setReachConfig(DEFAULT_REACH_CONFIG);
            qc.setQueryData(["reach-config"], next);
          }
        },
        (error) => {
          console.error("Firestore snapshot error for reach-config:", error);
        }
      );
    } catch (err) {
      console.error("Error setting up Firestore listener:", err);
    }
    return () => unsub?.();
  }, [enabled, qc]);

  return { config: mergeReachConfig(query.data), isLoading: query.isLoading };
}

export function useSaveReachConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (config: ReachConfig) => {
      // Garantir que todos os campos sejam números válidos antes de salvar
      const cleanConfig = {
        tierBonus: {
          normal: Number(config.tierBonus.normal) || 0,
          destaque: Number(config.tierBonus.destaque) || 0,
          super_destaque: Number(config.tierBonus.super_destaque) || 0,
        },
        boostPoints: Number(config.boostPoints) || 0,
        penaltyPoints: {
          incompleto: Number(config.penaltyPoints.incompleto) || 0,
          duplicado: Number(config.penaltyPoints.duplicado) || 0,
          spam: Number(config.penaltyPoints.spam) || 0,
        },
        reportPenalty: Number(config.reportPenalty) || 0,
        reportPenaltyMax: Number(config.reportPenaltyMax) || 0,
      };
      
      return saveDoc(REACH_COLLECTION, REACH_DOC, cleanConfig as unknown as Record<string, unknown>);
    },
    onSuccess: (result, config) => {
      console.log("Save successful:", result);
      setReachConfig(config);
      qc.setQueryData(["reach-config"], config);
      qc.invalidateQueries({ queryKey: ["reach-config"] });
      toast.success("Parâmetros do algoritmo salvos e refletidos no app");
    },
    onError: (e: Error) => {
      console.error("Erro ao salvar configuração do algoritmo:", e);
      toast.error(e.message || "Falha ao salvar parâmetros. Verifique sua conexão.");
    },
  });
}
