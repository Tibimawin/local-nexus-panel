import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Ban, Search, Unlock, UserPlus, Users, Flag, Clock } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { Avatar, EmptyState, KpiCard, StatusBadge } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection, usePatch } from "@/hooks/use-firestore";
import { formatDate, toDate } from "@/lib/firestore";
import type { AdDoc, ReportDoc, UserDoc } from "@/lib/types";

export const Route = createFileRoute("/usuarios")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Usuários e Acessos | Painel Classificados" },
      {
        name: "description",
        content:
          "Gerencie os usuários da plataforma, bloqueie ou libere contas e acompanhe o log de atividades do app.",
      },
      { property: "og:title", content: "Usuários e Acessos | Painel Classificados" },
      { property: "og:description", content: "Controle de acesso e atividade diária do app." },
    ],
  }),
  component: () => (
    <AdminGuard>
      <UsersPage />
    </AdminGuard>
  ),
});

function isToday(value: unknown) {
  const d = toDate(value);
  return !!d && d.toDateString() === new Date().toDateString();
}

function UsersPage() {
  const users = useCollection<UserDoc>("users");
  const ads = useCollection<AdDoc>("ads");
  const reports = useCollection<ReportDoc>("reports");
  const patchUser = usePatch("users");
  const [search, setSearch] = useState("");

  const list = users.data ?? [];
  const filtered = useMemo(
    () =>
      [...list]
        .filter((u) =>
          [u.name, u.email, u.phone, u.role]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort(
          (a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0),
        ),
    [list, search],
  );

  const signupsToday = list.filter((u) => isToday(u.createdAt)).length;
  const pendingAds = (ads.data ?? []).filter((a) => a.status === "aguardando_aprovacao").length;
  const pendingReports = (reports.data ?? []).filter(
    (r) => (r.status ?? "pending") === "pending",
  ).length;
  const blocked = list.filter((u) => u.status === "blocked").length;
  const adsToday = (ads.data ?? []).filter((a) => isToday(a.createdAt)).length;
  const reportsToday = (reports.data ?? []).filter((r) => isToday(r.createdAt)).length;

  return (
    <AdminLayout
      title="Usuários & Controle de Acesso"
      subtitle={`${list.length} usuário(s) · ${blocked} bloqueado(s)`}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Cadastros hoje"
            value={signupsToday}
            icon={<UserPlus className="size-5" />}
            accent="success"
          />
          <KpiCard
            label="Total de usuários"
            value={list.length}
            icon={<Users className="size-5" />}
            accent="navy"
          />
          <KpiCard
            label="Denúncias pendentes"
            value={pendingReports}
            hint={`${reportsToday} hoje`}
            icon={<Flag className="size-5" />}
            accent="warning"
          />
          <KpiCard
            label="Anúncios pendentes"
            value={pendingAds}
            hint={`${adsToday} criados hoje`}
            icon={<Clock className="size-5" />}
            accent="primary"
          />
        </div>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle>Todos os usuários</CardTitle>
            <CardDescription>
              Bloquear impede o usuário de publicar novos anúncios no app.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar por nome, e-mail ou telefone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>E-mail</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead>Perfil</TableHead>
                    <TableHead>Cadastro</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((u) => {
                    const status = u.status ?? "active";
                    return (
                      <TableRow key={u.id}>
                        <TableCell className="max-w-[220px] font-medium">
                          <span className="flex items-center gap-2">
                            <Avatar src={u.avatarUrl} name={u.name ?? u.email} />
                            <span className="truncate">{u.name ?? "—"}</span>
                          </span>
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate text-muted-foreground">
                          {u.email ?? "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{u.phone ?? "—"}</TableCell>
                        <TableCell className="capitalize text-muted-foreground">
                          {u.role ?? "user"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatDate(u.createdAt)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={status} />
                        </TableCell>
                        <TableCell className="text-right">
                          {status === "blocked" ? (
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() =>
                                patchUser.mutate({ id: u.id, data: { status: "active" } })
                              }
                            >
                              <Unlock className="size-4" /> Desbloquear
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                patchUser.mutate({ id: u.id, data: { status: "blocked" } })
                              }
                            >
                              <Ban className="size-4" /> Bloquear
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {users.isLoading && <EmptyState message="Carregando usuários..." />}
              {!users.isLoading && filtered.length === 0 && (
                <EmptyState message="Nenhum usuário encontrado." />
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
