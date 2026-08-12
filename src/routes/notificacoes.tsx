import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { 
  Bell, 
  Send, 
  Megaphone, 
  Sparkles, 
  RefreshCw, 
  Edit, 
  Trash2, 
  Copy, 
  Layout, 
  CheckCircle2, 
  AlertTriangle, 
  X,
  Plus,
  Settings2,
  Variable,
  Eye
} from "lucide-react";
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
import { useCollection, useCreate, usePatch, useDelete } from "@/hooks/use-firestore";
import { formatDate, toDate } from "@/lib/firestore";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import type { NotificationDoc, NotificationTemplateDoc } from "@/lib/types";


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

const NOTIFICATION_TEMPLATES = [
  {
    id: "welcome",
    label: "Boas-vindas",
    title: "Bem-vindo ao Classificados Locais! 👋",
    body: "Estamos felizes em ter você aqui. Explore as melhores ofertas da sua região agora mesmo!",
    type: "update" as const,
    icon: <Sparkles className="size-3" />,
  },
  {
    id: "promo",
    label: "Promoção Premium",
    title: "🔥 30% OFF no Plano Premium!",
    body: "Destaque seus anúncios e venda mais rápido. Desconto válido apenas para este final de semana!",
    type: "offer" as const,
    icon: <Megaphone className="size-3" />,
  },
  {
    id: "maintenance",
    label: "Manutenção",
    title: "Aviso de Manutenção Programada 🛠️",
    body: "O aplicativo passará por uma breve manutenção hoje às 23h. Agradecemos a compreensão.",
    type: "alert" as const,
    icon: <AlertTriangle className="size-3" />,
  },
  {
    id: "verification",
    label: "Selo de Verificação",
    title: "Ganhe mais confiança com o Selo de Verificação! ✅",
    body: "Anunciantes verificados vendem até 3x mais. Solicite o seu agora no perfil.",
    type: "update" as const,
    icon: <CheckCircle2 className="size-3" />,
  },
];

function NotificationsPage() {
  const notifications = useCollection<NotificationDoc>("notifications");
  const create = useCreate("notifications");
  const update = usePatch("notifications");
  const remove = useDelete("notifications");
  const { profile } = useAuth();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<NonNullable<NotificationDoc["type"]>>("offer");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const list = [...(notifications.data ?? [])].sort(
    (a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0),
  );

  const applyTemplate = (tpl: (typeof NOTIFICATION_TEMPLATES)[0]) => {
    setTitle(tpl.title);
    setBody(tpl.body);
    setType(tpl.type);
    setEditingId(null);
    toast.success(`Modelo "${tpl.label}" aplicado!`);
  };

  const clearForm = () => {
    setTitle("");
    setBody("");
    setType("offer");
    setEditingId(null);
  };

  const handleEdit = (n: NotificationDoc) => {
    setTitle(n.title ?? "");
    setBody(n.body ?? "");
    setType(n.type ?? "offer");
    setEditingId(n.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleResend = (n: NotificationDoc) => {
    setTitle(n.title ?? "");
    setBody(n.body ?? "");
    setType(n.type ?? "offer");
    setEditingId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast.info("Dados carregados para reenvio");
  };

  const handleDelete = () => {
    if (!deletingId) return;
    remove.mutate(deletingId, {
      onSuccess: () => {
        setDeletingId(null);
        toast.success("Notificação excluída com sucesso");
      },
    });
  };

  const save = () => {
    if (editingId) {
      update.mutate(
        {
          id: editingId,
          data: {
            title: title.trim(),
            body: body.trim(),
            type,
          },
        },


        {
          onSuccess: () => {
            clearForm();
            toast.success("Notificação atualizada!");
          },
        },
      );
    } else {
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
            clearForm();
            toast.success("Notificação enviada!");
          },
        },
      );
    }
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
          <Card className="shadow-elevated relative">
            {editingId && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
                onClick={clearForm}
              >
                <X className="size-4" />
              </Button>
            )}
            <CardHeader>
              <CardTitle>{editingId ? "Editar Notificação" : "Nova notificação global"}</CardTitle>
              <CardDescription>
                {editingId 
                  ? "Atualize o conteúdo da notificação selecionada."
                  : "O registro é salvo na coleção notifications e exibido no app."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Layout className="size-4" /> Modelos Rápidos
                </Label>
                <div className="flex flex-wrap gap-2">
                  {NOTIFICATION_TEMPLATES.map((tpl) => (
                    <Button
                      key={tpl.id}
                      variant="outline"
                      size="sm"
                      className="text-xs h-8 gap-1.5"
                      onClick={() => applyTemplate(tpl)}
                    >
                      {tpl.icon}
                      {tpl.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2">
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
                variant={editingId ? "default" : "brand"}
                className="w-full"
                disabled={!title.trim() || !body.trim() || create.isPending || update.isPending}
                onClick={save}
              >
                {editingId ? <Edit className="size-4" /> : <Send className="size-4" />}
                {editingId ? "Salvar Alterações" : "Enviar para todos os usuários"}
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
                    <div key={n.id} className="group rounded-xl border border-border bg-muted/20 p-4 relative">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium text-foreground pr-16">{n.title ?? "—"}</p>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ${meta.className}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{n.body ?? "—"}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Megaphone className="size-3" /> {formatDate(n.createdAt)}
                          {n.sentBy ? ` · ${n.sentBy}` : ""}
                        </p>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-primary"
                            title="Reenviar (copiar dados)"
                            onClick={() => handleResend(n)}
                          >
                            <Copy className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-foreground"
                            title="Editar"
                            onClick={() => handleEdit(n)}
                          >
                            <Edit className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            title="Excluir"
                            onClick={() => setDeletingId(n.id)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir notificação?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. A notificação será removida permanentemente do histórico do painel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}

