import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, Send, Megaphone, Sparkles, RefreshCw } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, KpiCard } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCollection, useCreate } from "@/hooks/use-firestore";
import { formatDate, toDate } from "@/lib/firestore";
import { useAuth } from "@/lib/auth-context";
import type { NotificationDoc } from "@/lib/types";

export const Route = createFileRoute("/notificacoes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Disparo de Notificações | Painel Classificados" },
      {
        name: "description",
        content:
          "Envie avisos, ofertas e atualizações do app para todos os usuários da plataforma Classificados Locais.",
      },
      { property: "og:title", content: "Disparo de Notificações | Painel Classificados" },
      { property: "og:description", content: "Avisos e ofertas globais para os usuários do app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AdminGuard>
      <NotificationsPage />
    </AdminGuard>
  ),
});

const TYPES: { value: NonNullable<NotificationDoc["type"]>; label: string }[] = [
  { value: "alert", label: "Alerta" },
  { value: "offer", label: "Oferta" },
  { value: "update", label: "Atualização do App" },
];

const TYPE_META: Record<string, { label: string; className: string }> = {
  alert: { label: "Alerta", className: "bg-warning/15 text-warning" },
  offer: { label: "Oferta", className: "bg-primary/10 text-primary" },
  update: { label: "Atualização", className: "bg-success/15 text-success" },
};

function NotificationsPage() {
  const notifications = useCollection<NotificationDoc>("notifications");
  const create = useCreate("notifications");
  const { profile } = useAuth();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<NonNullable<NotificationDoc["type"]>>("offer");

  const list = [...(notifications.data ?? [])].sort(
    (a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0),
  );

  const send = () => {
    create.mutate(
      {
        title: title.trim(),
        body: body.trim(),
        type,
        audience: "all",
        sentBy: profile?.name ?? profile?.email ?? "admin",
        createdAt: new Date(),
      },
      {
        onSuccess: () => {
          setTitle("");
          setBody("");
        },
      },
    );
  };

  return (
    <AdminLayout
      title="Disparo de Notificações"
      subtitle="Avisos e ofertas enviados para todos os usuários do app"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="Notificações enviadas"
            value={list.length}
            icon={<Bell className="size-5" />}
            accent="navy"
          />
          <KpiCard
            label="Ofertas"
            value={list.filter((n) => n.type === "offer").length}
            icon={<Sparkles className="size-5" />}
            accent="primary"
          />
          <KpiCard
            label="Atualizações"
            value={list.filter((n) => n.type === "update").length}
            icon={<RefreshCw className="size-5" />}
            accent="success"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle>Nova notificação global</CardTitle>
              <CardDescription>
                O registro é salvo na coleção notifications e exibido no app.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ntitle">Título</Label>
                <Input
                  id="ntitle"
                  value={title}
                  placeholder="🔥 Oferta de Fim de Semana!"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nbody">Mensagem</Label>
                <Textarea
                  id="nbody"
                  rows={5}
                  value={body}
                  placeholder="Assine o plano Premium com 30% de desconto até domingo."
                  onChange={(e) => setBody(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="brand"
                className="w-full"
                disabled={!title.trim() || !body.trim() || create.isPending}
                onClick={send}
              >
                <Send className="size-4" /> Enviar para todos os usuários
              </Button>
            </CardContent>
          </Card>

          <Card className="shadow-elevated">
            <CardHeader>
              <CardTitle>Histórico de disparos</CardTitle>
              <CardDescription>Últimas notificações enviadas</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {list.length === 0 ? (
                <EmptyState message="Nenhuma notificação enviada ainda." />
              ) : (
                list.slice(0, 20).map((n) => {
                  const meta = TYPE_META[n.type ?? "alert"] ?? TYPE_META["alert"]!;
                  return (
                    <div key={n.id} className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium text-foreground">{n.title ?? "—"}</p>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{n.body ?? "—"}</p>
                      <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                        <Megaphone className="size-3" /> {formatDate(n.createdAt)}
                        {n.sentBy ? ` · ${n.sentBy}` : ""}
                      </p>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
