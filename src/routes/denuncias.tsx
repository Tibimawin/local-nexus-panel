import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Flag, ShieldX, Trash2, Check } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, KpiCard, StatusBadge } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { formatDate, toDate } from "@/lib/firestore";
import type { AdDoc, ReportDoc, UserDoc } from "@/lib/types";

export const Route = createFileRoute("/denuncias")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Central de Denúncias | Painel Classificados" },
      {
        name: "description",
        content:
          "Analise denúncias enviadas pelos usuários, exclua anúncios irregulares ou descarte relatos improcedentes.",
      },
      { property: "og:title", content: "Central de Denúncias | Painel Classificados" },
      { property: "og:description", content: "Moderação das denúncias dos usuários do app." },
    ],
  }),
  component: () => (
    <AdminGuard>
      <ReportsPage />
    </AdminGuard>
  ),
});

function ReportsPage() {
  const reports = useCollection<ReportDoc>("reports");
  const ads = useCollection<AdDoc>("ads");
  const users = useCollection<UserDoc>("users");
  const patchReport = usePatch("reports");
  const patchAd = usePatch("ads");
  const [status, setStatus] = useState<"pending" | "reviewed" | "dismissed" | "all">("pending");

  const adById = useMemo(() => {
    const map = new Map<string, AdDoc>();
    (ads.data ?? []).forEach((a) => map.set(a.id, a));
    return map;
  }, [ads.data]);

  const userById = useMemo(() => {
    const map = new Map<string, UserDoc>();
    (users.data ?? []).forEach((u) => map.set(u.id, u));
    return map;
  }, [users.data]);

  const all = reports.data ?? [];
  const list = [...all]
    .filter((r) => status === "all" || (r.status ?? "pending") === status)
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));

  const countBy = (s: string) => all.filter((r) => (r.status ?? "pending") === s).length;

  const approve = (r: ReportDoc) => {
    patchReport.mutate({ id: r.id, data: { status: "reviewed" } });
    if (r.adId) {
      const ad = adById.get(r.adId);
      patchAd.mutate({
        id: r.adId,
        data: {
          status: "excluido",
          reportsCount: (ad?.reportsCount ?? 0) + 1,
        },
      });
    }
  };

  return (
    <AdminLayout
      title="Central de Denúncias"
      subtitle={`${countBy("pending")} denúncia(s) pendente(s) de análise`}
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="Pendentes"
            value={countBy("pending")}
            icon={<Flag className="size-5" />}
            accent="warning"
          />
          <KpiCard
            label="Aprovadas"
            value={countBy("reviewed")}
            icon={<Trash2 className="size-5" />}
            accent="primary"
          />
          <KpiCard
            label="Descartadas"
            value={countBy("dismissed")}
            icon={<ShieldX className="size-5" />}
            accent="navy"
          />
        </div>

        <Card className="shadow-elevated">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Denúncias dos usuários</CardTitle>
              <CardDescription>Coleção reports do Firestore, em tempo real</CardDescription>
            </div>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pendentes</SelectItem>
                <SelectItem value="reviewed">Aprovadas</SelectItem>
                <SelectItem value="dismissed">Descartadas</SelectItem>
                <SelectItem value="all">Todas</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="p-0">
            {list.length === 0 ? (
              <EmptyState message="Nenhuma denúncia encontrada." />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Anúncio denunciado</TableHead>
                      <TableHead>Denunciante</TableHead>
                      <TableHead>Motivo</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {list.map((r) => {
                      const ad = r.adId ? adById.get(r.adId) : undefined;
                      const reporter =
                        r.userName ?? (r.userId ? userById.get(r.userId)?.name : undefined);
                      const pending = (r.status ?? "pending") === "pending";
                      return (
                        <TableRow key={r.id}>
                          <TableCell className="max-w-[240px]">
                            <p className="truncate font-medium">
                              {r.adTitle ?? ad?.title ?? r.adId ?? "—"}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {ad?.advertiserName ?? "—"}
                              {ad?.status ? ` · ${ad.status}` : ""}
                            </p>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {reporter ?? r.userId ?? "—"}
                          </TableCell>
                          <TableCell className="max-w-[280px] text-muted-foreground">
                            <p className="truncate">{r.reason ?? "—"}</p>
                            {r.details && (
                              <p className="truncate text-xs opacity-80">{r.details}</p>
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(r.createdAt)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={r.status ?? "pending"} />
                          </TableCell>
                          <TableCell className="text-right">
                            {pending ? (
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => approve(r)}
                                >
                                  <Trash2 className="size-4" /> Aprovar &amp; excluir anúncio
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    patchReport.mutate({ id: r.id, data: { status: "dismissed" } })
                                  }
                                >
                                  <ShieldX className="size-4" /> Descartar
                                </Button>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                <Check className="size-3" /> Analisada
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
