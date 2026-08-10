import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchAll, patchDoc, createDoc } from "@/lib/firestore";
import { useAuth } from "@/lib/auth-context";

export function useCollection<T>(name: string) {
  const { configured, isAdmin } = useAuth();
  return useQuery({
    queryKey: ["col", name],
    queryFn: () => fetchAll<T>(name),
    enabled: configured && isAdmin,
    staleTime: 30_000,
  });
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
