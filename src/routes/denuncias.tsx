import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Flag, ShieldX, Trash2, Check, ImageOff } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { Avatar, EmptyState, KpiCard, StatusBadge } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCollection, usePatch } from "@/hooks/use-firestore";
import { formatCurrency, formatDate, toDate } from "@/lib/firestore";
import type { AdDoc, AdvertiserDoc, ReportDoc, UserDoc } from "@/lib/types";

export const Route = createFileRoute("/denuncias")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Central de Denúncias | Painel Classificados" },
      {
        name: "description",
        content:
          "Analise denúncias enviadas pelos usuários, bania anúncios irregulares ou descarte relatos improcedentes.",
      },
      { property: "og:title", content: "Central de Denúncias | Painel Classificados" },
      { property: "og:description", content: "Moderação das denúncias dos usuários do app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  const advertisers = useCollection<AdvertiserDoc>("advertisers");
  const patchReport = usePatch("reports");
  const patchAd = usePatch("ads");
  const [status, setStatus] = useState<ReportDoc["status"] | "all">("pending");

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

  const advertisersById = useMemo(() => {
    const map = new Map<string, AdvertiserDoc>();
    (advertisers.data ?? []).forEach((a) => map.set(a.id, a));
    return map;
  }, [advertisers.data]);

  const all = reports.data ?? [];
  const list = [...all]
    .filter((r) => status === "all" || (r.status ?? "pending") === status)
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));

  const countBy = (s: string) => all.filter((r) => (r.status ?? "pending") === s).length;

  const banAd = (r: ReportDoc) => {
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
            label="Anúncios banidos"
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
            <Select value={status || "all"} onValueChange={(v) => setStatus(v as any)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pendentes</SelectItem>
                <SelectItem value="in_review">Em análise</SelectItem>
                <SelectItem value="reviewed">Resolvidas</SelectItem>
                <SelectItem value="dismissed">Rejeitadas</SelectItem>
                <SelectItem value="all">Todas</SelectItem>
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="space-y-4">
            {list.length === 0 ? (
              <EmptyState message="Nenhuma denúncia encontrada." />
            ) : (
              list.map((r) => {
                const ad = r.adId ? adById.get(r.adId) : undefined;
                const reporter = r.userId ? userById.get(r.userId) : undefined;
                const reporterName = r.userName ?? reporter?.name;
                const adPhoto = ad?.photos?.[0];
                const advertiser = ad?.advertiserId ? advertisersById.get(ad.advertiserId) : undefined;
                const adDisplayPhoto = adPhoto || advertiser?.avatarOrLogoUrl || advertiser?.avatarUrl;
                const pending = (r.status ?? "pending") === "pending";
                return (
                  <div
                    key={r.id}
                    className="grid gap-4 rounded-xl border border-border bg-muted/20 p-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)_auto]"
                  >
                    <div className="flex gap-3">
                      {adDisplayPhoto ? (
                        <img
                          src={adDisplayPhoto}
                          alt={`Foto do anúncio ${r.adTitle ?? ad?.title ?? ""}`}
                          loading="lazy"
                          className="size-20 shrink-0 rounded-lg border border-border object-cover"
                        />
                      ) : (
                        <div className="grid size-20 shrink-0 place-items-center rounded-lg border border-border bg-muted text-muted-foreground">
                          <ImageOff className="size-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          Anúncio denunciado
                        </p>
                        <p className="truncate font-medium text-foreground">
                          {r.adTitle ?? ad?.title ?? r.adId ?? "—"}
                        </p>
                        <p className="text-sm font-semibold text-primary">
                          {ad?.isQuoteOnly ? "Sob orçamento" : formatCurrency(ad?.price)}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {ad?.advertiserName ?? "—"}
                          {ad?.status ? ` · ${ad.status}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="min-w-0 space-y-2">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={r.userAvatarUrl ?? reporter?.avatarUrl}
                          name={reporterName ?? reporter?.email}
                          size={40}
                        />
                        <div className="min-w-0">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                            Denunciante
                          </p>
                          <p className="truncate font-medium text-foreground">
                            {reporterName ?? r.userId ?? "—"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {r.userEmail ?? reporter?.email ?? "—"}
                          </p>
                        </div>
                      </div>
                      <div className="rounded-lg border border-border bg-background p-3">
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          Motivo
                        </p>
                        <p className="text-sm font-medium text-foreground">{r.reason ?? "—"}</p>
                        {r.details && (
                          <p className="mt-1 text-sm text-muted-foreground">{r.details}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-start justify-between gap-3 lg:items-end">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={r.status ?? "pending"} />
                        <span className="text-xs text-muted-foreground">
                          {formatDate(r.createdAt)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {r.status !== "reviewed" && (
                          <Button variant="success" size="sm" onClick={() => banAd(r)}>
                            <Trash2 className="size-4" /> Banir anúncio (Resolver)
                          </Button>
                        )}
                        {r.status === "pending" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              patchReport.mutate({ id: r.id, data: { status: "in_review" } })
                            }
                          >
                            <Flag className="size-4" /> Em análise
                          </Button>
                        )}
                        {r.status !== "dismissed" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() =>
                              patchReport.mutate({ id: r.id, data: { status: "dismissed" } })
                            }
                          >
                            <ShieldX className="size-4" /> Rejeitar
                          </Button>
                        )}
                      </div>
                      {r.status === "reviewed" && (
                        <span className="inline-flex items-center gap-1 text-xs text-success font-medium">
                          <Check className="size-3" /> Resolvida
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
