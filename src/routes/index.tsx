import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Users,
  Store,
  Megaphone,
  Clock,
  DollarSign,
  ShieldQuestion,
  ArrowRight,
} from "lucide-react";
import {
  Line,
  LineChart,
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { PendingAdsPanel } from "@/components/admin/PendingAdsPanel";
import { EmptyState, KpiCard, StatusBadge } from "@/components/admin/ui-bits";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection } from "@/hooks/use-firestore";
import { formatCurrency, formatDate, toDate } from "@/lib/firestore";
import type { AdDoc, AdvertiserDoc, PaymentDoc, UserDoc } from "@/lib/types";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Dashboard | Painel Classificados Locais" },
      {
        name: "description",
        content:
          "Visão geral de usuários, anúncios, receita e verificações pendentes da plataforma Classificados Locais.",
      },
      { property: "og:title", content: "Dashboard | Painel Classificados Locais" },
      {
        property: "og:description",
        content: "Métricas e gráficos da plataforma de classificados.",
      },
    ],
  }),
  component: () => (
    <AdminGuard>
      <DashboardPage />
    </AdminGuard>
  ),
});

const COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function DashboardPage() {
  const users = useCollection<UserDoc>("users");
  const advertisers = useCollection<AdvertiserDoc>("advertisers");
  const ads = useCollection<AdDoc>("ads");
  const payments = useCollection<PaymentDoc>("payments");

  const adList = ads.data ?? [];
  const pendingVerification = (advertisers.data ?? []).filter(
    (a) => a.verificationStatus === "pending",
  ).length;

  const monthRevenue = useMemo(() => {
    const now = new Date();
    return (payments.data ?? [])
      .filter((p) => {
        const d = toDate(p.createdAt);
        return (
          d &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear() &&
          p.status !== "PENDING"
        );
      })
      .reduce((sum, p) => sum + (p.amount ?? 0), 0);
  }, [payments.data]);

  const lineData = useMemo(() => {
    const days: { day: string; total: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      const total = adList.filter((ad) => {
        const created = toDate(ad.createdAt);
        return created && created.toDateString() === d.toDateString();
      }).length;
      days.push({ day: label, total });
    }
    return days;
  }, [adList]);

  const pieData = useMemo(() => {
    const map = new Map<string, number>();
    adList.forEach((ad) => {
      const key = ad.categoryName ?? "Sem categoria";
      map.set(key, (map.get(key) ?? 0) + 1);
    });
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [adList]);

  const recentAds = [...adList]
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))
    .slice(0, 5);
  const recentUsers = [...(users.data ?? [])]
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0))
    .slice(0, 5);

  return (
    <AdminLayout title="Dashboard" subtitle="Visão geral da plataforma Classificados Locais">
      <div className="space-y-6">
        <PendingAdsPanel />

        {pendingVerification > 0 && (

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
            <div className="flex items-center gap-3">
              <ShieldQuestion className="size-5 text-warning" />
              <p className="text-sm font-medium text-foreground">
                {pendingVerification} solicitação(ões) de selo de verificação aguardando análise.
              </p>
            </div>
            <Button asChild size="sm" variant="brand">
              <Link to="/anunciantes">
                Analisar <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <KpiCard
            label="Usuários cadastrados"
            value={users.data?.length ?? "—"}
            icon={<Users className="size-5" />}
            accent="navy"
          />
          <KpiCard
            label="Anunciantes"
            value={advertisers.data?.length ?? "—"}
            icon={<Store className="size-5" />}
            accent="navy"
          />
          <KpiCard
            label="Anúncios ativos"
            value={adList.filter((a) => a.status === "ativo").length}
            icon={<Megaphone className="size-5" />}
            accent="success"
          />
          <KpiCard
            label="Aguardando aprovação"
            value={adList.filter((a) => a.status === "aguardando_aprovacao").length}
            icon={<Clock className="size-5" />}
            accent="warning"
          />
          <KpiCard
            label="Receita estimada do mês"
            value={formatCurrency(monthRevenue)}
            icon={<DollarSign className="size-5" />}
            accent="primary"
          />
          <KpiCard
            label="Verificações pendentes"
            value={pendingVerification}
            icon={<ShieldQuestion className="size-5" />}
            accent="warning"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-3 shadow-elevated">
            <CardHeader>
              <CardTitle>Anúncios publicados</CardTitle>
              <CardDescription>Últimos 30 dias</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={lineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    interval={4}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--color-card)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 12,
                      color: "var(--color-foreground)",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="Anúncios"
                    stroke="var(--color-primary)"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2 shadow-elevated">
            <CardHeader>
              <CardTitle>Anúncios por categoria</CardTitle>
              <CardDescription>Distribuição atual</CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              {pieData.length === 0 ? (
                <EmptyState message="Sem anúncios para exibir." />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 12,
                        color: "var(--color-foreground)",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle>Últimos anúncios criados</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {recentAds.length === 0 ? (
                <EmptyState message="Nenhum anúncio encontrado." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentAds.map((ad) => (
                      <TableRow key={ad.id}>
                        <TableCell className="max-w-[220px] truncate font-medium">
                          {ad.title ?? "—"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={ad.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatDate(ad.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle>Novos usuários</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {recentUsers.length === 0 ? (
                <EmptyState message="Nenhum usuário encontrado." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Perfil</TableHead>
                      <TableHead>Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentUsers.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="max-w-[200px] truncate font-medium">
                          {u.name ?? u.email ?? "—"}
                        </TableCell>
                        <TableCell className="capitalize text-muted-foreground">
                          {u.role ?? "user"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatDate(u.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
