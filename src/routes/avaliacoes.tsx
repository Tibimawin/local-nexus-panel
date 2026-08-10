import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, EyeOff, Search, Star } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, StatusBadge } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection, usePatch } from "@/hooks/use-firestore";
import { formatDate } from "@/lib/firestore";
import type { ReviewDoc } from "@/lib/types";

export const Route = createFileRoute("/avaliacoes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Moderação de Avaliações | Painel Classificados" },
      {
        name: "description",
        content:
          "Modere avaliações de usuários e oculte conteúdo impróprio na plataforma Classificados Locais.",
      },
      { property: "og:title", content: "Moderação de Avaliações | Painel Classificados" },
      { property: "og:description", content: "Moderação de avaliações dos usuários." },
    ],
  }),
  component: () => (
    <AdminGuard>
      <ReviewsPage />
    </AdminGuard>
  ),
});

function ReviewsPage() {
  const { data, isLoading } = useCollection<ReviewDoc>("reviews");
  const patch = usePatch("reviews");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const reviews = (data ?? []).filter((r) => {
    if (status !== "all" && (r.status ?? "published") !== status) return false;
    const hay = `${r.userName ?? ""} ${r.comment ?? ""}`.toLowerCase();
    return hay.includes(search.toLowerCase());
  });

  return (
    <AdminLayout title="Moderador de Avaliações" subtitle={`${reviews.length} avaliação(ões)`}>
      <Card className="shadow-elevated">
        <CardHeader>
          <CardTitle>Avaliações dos usuários</CardTitle>
          <CardDescription>Oculte avaliações com conteúdo impróprio ou ofensivo.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar por usuário ou comentário..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="published">Publicadas</SelectItem>
                <SelectItem value="hidden">Ocultas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Nota</TableHead>
                  <TableHead>Comentário</TableHead>
                  <TableHead>Resposta do anunciante</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviews.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.userName ?? r.userId ?? "—"}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1 text-sm">
                        <Star className="size-4 fill-current text-warning" />
                        {r.rating ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[280px] text-sm text-muted-foreground">
                      {r.comment ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-[200px] text-xs text-muted-foreground">
                      {r.replyFromAdvertiser ?? "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={r.status ?? "published"} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(r.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          patch.mutate({
                            id: r.id,
                            data: { status: r.status === "hidden" ? "published" : "hidden" },
                          })
                        }
                      >
                        {r.status === "hidden" ? (
                          <>
                            <Eye className="size-4" /> Exibir
                          </>
                        ) : (
                          <>
                            <EyeOff className="size-4" /> Ocultar
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {isLoading && <EmptyState message="Carregando avaliações..." />}
            {!isLoading && reviews.length === 0 && (
              <EmptyState message="Nenhuma avaliação encontrada." />
            )}
          </div>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
