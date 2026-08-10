import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CalendarClock, CreditCard, Pencil, Receipt } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, KpiCard, StatusBadge } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection, usePatch } from "@/hooks/use-firestore";
import { formatCurrency, formatDate, toDate } from "@/lib/firestore";
import type { AdvertiserDoc, PaymentDoc, SubscriptionDoc } from "@/lib/types";

export const Route = createFileRoute("/assinaturas")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Assinaturas e Pagamentos | Painel Classificados" },
      {
        name: "description",
        content:
          "Controle planos, vencimentos e o histórico de transações PIX (Asaas) dos anunciantes.",
      },
      { property: "og:title", content: "Assinaturas e Pagamentos | Painel Classificados" },
      { property: "og:description", content: "Planos, vencimentos e transações PIX." },
    ],
  }),
  component: () => (
    <AdminGuard>
      <SubscriptionsPage />
    </AdminGuard>
  ),
});

const PLANS = [
  { id: "basico", name: "Básico" },
  { id: "profissional", name: "Profissional" },
  { id: "premium", name: "Premium" },
];

function SubscriptionsPage() {
  const subs = useCollection<SubscriptionDoc>("subscriptions");
  const payments = useCollection<PaymentDoc>("payments");
  const advertisers = useCollection<AdvertiserDoc>("advertisers");
  const patch = usePatch("subscriptions");
  const [editing, setEditing] = useState<SubscriptionDoc | null>(null);
  const [planId, setPlanId] = useState("basico");
  const [expiration, setExpiration] = useState("");

  const nameById = useMemo(() => {
    const map = new Map<string, string>();
    (advertisers.data ?? []).forEach((a) => map.set(a.id, a.professionalName ?? a.companyName ?? a.id));
    return map;
  }, [advertisers.data]);

  const subList = subs.data ?? [];
  const payList = [...(payments.data ?? [])].sort(
    (a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0),
  );
  const received = payList
    .filter((p) => p.status !== "PENDING")
    .reduce((s, p) => s + (p.amount ?? 0), 0);

  const openEdit = (s: SubscriptionDoc) => {
    setPlanId(s.planId ?? "basico");
    const d = toDate(s.expirationDate);
    setExpiration(d ? d.toISOString().slice(0, 10) : "");
    setEditing(s);
  };

  return (
    <AdminLayout title="Assinaturas & Pagamentos" subtitle="Planos, vencimentos e transações PIX">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="Assinaturas ativas"
            value={subList.filter((s) => s.status === "ACTIVE").length}
            icon={<CreditCard className="size-5" />}
            accent="success"
          />
          <KpiCard
            label="Aguardando pagamento"
            value={subList.filter((s) => s.status === "PENDING_PAYMENT").length}
            icon={<CalendarClock className="size-5" />}
            accent="warning"
          />
          <KpiCard
            label="Total recebido"
            value={formatCurrency(received)}
            icon={<Receipt className="size-5" />}
            accent="primary"
          />
        </div>

        <Tabs defaultValue="subs">
          <TabsList>
            <TabsTrigger value="subs">Assinaturas</TabsTrigger>
            <TabsTrigger value="pay">Transações PIX</TabsTrigger>
          </TabsList>

          <TabsContent value="subs">
            <Card className="shadow-elevated">
              <CardHeader>
                <CardTitle>Assinaturas dos anunciantes</CardTitle>
                <CardDescription>
                  Altere manualmente o plano ou prorrogue o vencimento.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Anunciante</TableHead>
                        <TableHead>Plano</TableHead>
                        <TableHead>Início</TableHead>
                        <TableHead>Vencimento</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {subList.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="font-medium">
                            {nameById.get(s.advertiserId ?? "") ?? s.advertiserId ?? "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {s.planName ?? s.planId ?? "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(s.startDate)}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(s.expirationDate)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={s.status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" onClick={() => openEdit(s)}>
                              <Pencil className="size-4" /> Gerenciar
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {subs.isLoading && <EmptyState message="Carregando assinaturas..." />}
                  {!subs.isLoading && subList.length === 0 && (
                    <EmptyState message="Nenhuma assinatura encontrada." />
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pay">
            <Card className="shadow-elevated">
              <CardHeader>
                <CardTitle>Histórico de transações PIX (Asaas)</CardTitle>
                <CardDescription>Pagamentos registrados na plataforma</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>ID do pagamento</TableHead>
                        <TableHead>Anunciante</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Forma</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payList.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-mono text-xs">
                            {p.asaasPaymentId ?? p.id}
                          </TableCell>
                          <TableCell className="font-medium">
                            {nameById.get(p.advertiserId ?? "") ?? p.advertiserId ?? "—"}
                          </TableCell>
                          <TableCell>{formatCurrency(p.amount)}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {p.paymentMethod ?? "PIX"}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={p.status} />
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {formatDate(p.createdAt)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {payments.isLoading && <EmptyState message="Carregando transações..." />}
                  {!payments.isLoading && payList.length === 0 && (
                    <EmptyState message="Nenhuma transação encontrada." />
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Gerenciar assinatura</DialogTitle>
            <DialogDescription>
              Altere o plano contratado ou prorrogue a data de vencimento.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Plano</Label>
              <Select value={planId} onValueChange={setPlanId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLANS.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp">Novo vencimento</Label>
              <Input
                id="exp"
                type="date"
                value={expiration}
                onChange={(e) => setExpiration(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button
              variant="brand"
              onClick={() => {
                if (!editing) return;
                const plan = PLANS.find((p) => p.id === planId);
                patch.mutate({
                  id: editing.id,
                  data: {
                    planId,
                    planName: plan?.name ?? planId,
                    ...(expiration
                      ? {
                          expirationDate: new Date(`${expiration}T12:00:00`),
                          status: new Date(`${expiration}T12:00:00`) > new Date() ? "ACTIVE" : "EXPIRED",
                        }
                      : {}),
                  },
                });
                setEditing(null);
              }}
            >
              Salvar alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
