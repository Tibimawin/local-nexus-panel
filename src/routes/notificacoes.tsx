import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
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
import type { NotificationDoc, NotificationTemplateDoc, UserDoc } from "@/lib/types";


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
    body: "Estamos felizes em ter você aqui, {nome}. Explore as melhores ofertas da sua região agora mesmo!",
    type: "update" as const,
    icon: <Sparkles className="size-3" />,
    variables: ["nome"],
  },
  {
    id: "promo",
    label: "Promoção Premium",
    title: "🔥 {oferta} OFF no Plano Premium!",
    body: "Destaque seus anúncios e venda mais rápido. Desconto válido apenas para este final de semana! Veja em {link}",
    type: "offer" as const,
    icon: <Megaphone className="size-3" />,
    variables: ["oferta", "link"],
  },
  {
    id: "maintenance",
    label: "Manutenção",
    title: "Aviso de Manutenção Programada 🛠️",
    body: "O aplicativo passará por uma breve manutenção hoje às {hora}. Agradecemos a compreensão.",
    type: "alert" as const,
    icon: <AlertTriangle className="size-3" />,
    variables: ["hora"],
  },
];


function NotificationsPage() {
  const notifications = useCollection<NotificationDoc>("notifications");
  const customTemplates = useCollection<NotificationTemplateDoc>("notification_templates");
  const users = useCollection<UserDoc>("users");

  
  const createNotification = useCreate("notifications");
  const updateNotification = usePatch("notifications");
  const removeNotification = useDelete("notifications");
  
  const createTemplate = useCreate("notification_templates");
  const updateTemplate = usePatch("notification_templates");
  const removeTemplate = useDelete("notification_templates");
  
  const { profile } = useAuth();

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<NonNullable<NotificationDoc["type"]>>("offer");
  const [audience, setAudience] = useState<"all" | "individual">("all");
  const [targetUserId, setTargetUserId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);

  // States for dynamic template application
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [isVariableDialogOpen, setIsVariableDialogOpen] = useState(false);

  // States for template editor
  const [templateName, setTemplateName] = useState("");
  const [templateTitle, setTemplateTitle] = useState("");
  const [templateBody, setTemplateBody] = useState("");
  const [templateType, setTemplateType] = useState<NonNullable<NotificationDoc["type"]>>("offer");
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);

  const allTemplates = useMemo(() => {
    return [
      ...NOTIFICATION_TEMPLATES.map(t => ({ ...t, isSystem: true })),
      ...(customTemplates.data ?? []).map(t => ({ 
        ...t, 
        isSystem: false, 
        label: t.name, 
        icon: <Layout className="size-3" />,
        variables: t.variables || []
      }))
    ];
  }, [customTemplates.data]);

  const list = [...(notifications.data ?? [])].sort(
    (a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0),
  );

  const applyTemplate = (tpl: any) => {
    if (tpl.variables && tpl.variables.length > 0) {
      setSelectedTemplate(tpl);
      setVariableValues({});
      setIsVariableDialogOpen(true);
    } else {
      setTitle(tpl.title);
      setBody(tpl.body);
      setType(tpl.type);
      setEditingId(null);
      toast.success(`Modelo "${tpl.label || tpl.name}" aplicado!`);
    }
  };

  const confirmTemplateApplication = () => {
    let finalTitle = selectedTemplate.title;
    let finalBody = selectedTemplate.body;

    Object.entries(variableValues).forEach(([key, value]) => {
      const regex = new RegExp(`{${key}}`, "g");
      finalTitle = finalTitle.replace(regex, value || `{${key}}`);
      finalBody = finalBody.replace(regex, value || `{${key}}`);
    });

    setTitle(finalTitle);
    setBody(finalBody);
    setType(selectedTemplate.type);
    setEditingId(null);
    setIsVariableDialogOpen(false);
    toast.success("Modelo personalizado e aplicado!");
  };

  const clearForm = () => {
    setTitle("");
    setBody("");
    setType("offer");
    setAudience("all");
    setTargetUserId("");
    setEditingId(null);
  };


  const clearTemplateForm = () => {
    setTemplateName("");
    setTemplateTitle("");
    setTemplateBody("");
    setTemplateType("offer");
    setEditingTemplateId(null);
  };

  const handleEdit = (n: NotificationDoc) => {
    setTitle(n.title ?? "");
    setBody(n.body ?? "");
    setType(n.type ?? "offer");
    setAudience(n.audience as "all" | "individual" ?? "all");
    setTargetUserId(n.targetUserId ?? "");
    setEditingId(n.id);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleResend = (n: NotificationDoc) => {
    setTitle(n.title ?? "");
    setBody(n.body ?? "");
    setType(n.type ?? "offer");
    setAudience(n.audience as "all" | "individual" ?? "all");
    setTargetUserId(n.targetUserId ?? "");
    setEditingId(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
    toast.info("Dados carregados para reenvio");
  };

  const handleDelete = () => {
    if (!deletingId) return;
    removeNotification.mutate(deletingId, {
      onSuccess: () => {
        setDeletingId(null);
        toast.success("Notificação excluída com sucesso");
      },
    });
  };

  const handleSaveTemplate = () => {
    const variables = Array.from(new Set([
      ...(templateTitle.match(/{([^}]+)}/g) || []).map(v => v.slice(1, -1)),
      ...(templateBody.match(/{([^}]+)}/g) || []).map(v => v.slice(1, -1))
    ]));

    const data = {
      name: templateName.trim(),
      title: templateTitle.trim(),
      body: templateBody.trim(),
      type: templateType,
      variables,
      createdAt: new Date(),
    };

    if (editingTemplateId) {
      updateTemplate.mutate({
        id: editingTemplateId,
        data
      }, {
        onSuccess: () => {
          clearTemplateForm();
          toast.success("Modelo atualizado!");
        }
      });
    } else {
      createTemplate.mutate(data, {
        onSuccess: () => {
          clearTemplateForm();
          toast.success("Novo modelo criado!");
        }
      });
    }
  };

  const handleEditTemplate = (tpl: NotificationTemplateDoc) => {
    setTemplateName(tpl.name ?? "");
    setTemplateTitle(tpl.title ?? "");
    setTemplateBody(tpl.body ?? "");
    setTemplateType(tpl.type ?? "offer");
    setEditingTemplateId(tpl.id);
  };

  const save = () => {
    if (editingId) {
      updateNotification.mutate(
        {
          id: editingId,
          data: {
            title: title.trim(),
            body: body.trim(),
            type,
            audience,
            targetUserId: audience === "individual" ? targetUserId : null,
            targetUserName: audience === "individual" ? users.data?.find(u => u.id === targetUserId)?.name : null,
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
      createNotification.mutate(
        {
          title: title.trim(),
          body: body.trim(),
          type,
          audience,
          targetUserId: audience === "individual" ? targetUserId : null,
          targetUserName: audience === "individual" ? users.data?.find(u => u.id === targetUserId)?.name : null,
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

        <Tabs defaultValue="disparo" className="w-full">
          <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
            <TabsTrigger value="disparo" className="flex items-center gap-2">
              <Send className="size-4" /> Disparo
            </TabsTrigger>
            <TabsTrigger value="modelos" className="flex items-center gap-2">
              <Settings2 className="size-4" /> Gerenciar Modelos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="disparo" className="space-y-6 pt-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-elevated relative h-fit">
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
                      <Layout className="size-4" /> Modelos Disponíveis
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {allTemplates.map((tpl) => (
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
                      {allTemplates.length === 0 && (
                        <p className="text-xs text-muted-foreground italic">Nenhum modelo salvo.</p>
                      )}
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
                  <div className="grid gap-4 sm:grid-cols-2">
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
                    <div className="space-y-2">
                      <Label>Público-alvo</Label>
                      <Select value={audience} onValueChange={(v) => setAudience(v as typeof audience)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos os usuários</SelectItem>
                          <SelectItem value="individual">Usuário específico</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {audience === "individual" && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                      <Label htmlFor="targetUser">Selecionar Usuário</Label>
                      <Select value={targetUserId} onValueChange={setTargetUserId}>
                        <SelectTrigger id="targetUser">
                          <SelectValue placeholder="Escolha um usuário..." />
                        </SelectTrigger>
                        <SelectContent>
                          {users.isLoading ? (
                            <div className="p-2 text-center text-xs text-muted-foreground">Carregando usuários...</div>
                          ) : users.data?.length === 0 ? (
                            <div className="p-2 text-center text-xs text-muted-foreground">Nenhum usuário encontrado</div>
                          ) : (
                            users.data?.map((u) => (
                              <SelectItem key={u.id} value={u.id}>
                                {u.name || u.email || "Usuário sem nome"} ({u.email || "Sem e-mail"})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <Button
                    variant={editingId ? "default" : "brand"}
                    className="w-full"
                    disabled={
                      !title.trim() || 
                      !body.trim() || 
                      (audience === "individual" && !targetUserId) ||
                      createNotification.isPending || 
                      updateNotification.isPending
                    }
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
                              {n.audience === "individual" ? (
                                <span className="ml-1 text-brand font-medium">
                                  · Para: {n.targetUserName || n.targetUserId || "Usuário"}
                                </span>
                              ) : (
                                " · Para: Todos"
                              )}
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
          </TabsContent>

          <TabsContent value="modelos" className="pt-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="shadow-elevated relative h-fit">
                {editingTemplateId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
                    onClick={clearTemplateForm}
                  >
                    <X className="size-4" />
                  </Button>
                )}
                <CardHeader>
                  <CardTitle>{editingTemplateId ? "Editar Modelo" : "Criar Novo Modelo"}</CardTitle>
                  <CardDescription>
                    Crie modelos reutilizáveis. Use {"{variável}"} no título ou mensagem.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="tname">Nome do Modelo (Interno)</Label>
                    <Input
                      id="tname"
                      value={templateName}
                      placeholder="Ex: Oferta Relâmpago"
                      onChange={(e) => setTemplateName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ttitle">Título da Notificação</Label>
                    <Input
                      id="ttitle"
                      value={templateTitle}
                      placeholder="Ex: 🔥 {oferta}% de Desconto!"
                      onChange={(e) => setTemplateTitle(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tbody">Mensagem</Label>
                    <Textarea
                      id="tbody"
                      rows={4}
                      value={templateBody}
                      placeholder="Ex: Olá {nome}, use o cupom {cupom} para ganhar desconto."
                      onChange={(e) => setTemplateBody(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo Padrão</Label>
                    <Select value={templateType} onValueChange={(v) => setTemplateType(v as typeof templateType)}>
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
                  
                  <div className="p-3 bg-muted/30 rounded-lg border border-border space-y-2">
                    <Label className="text-xs flex items-center gap-1.5">
                      <Variable className="size-3" /> Dica de Variáveis
                    </Label>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                      Ao escrever texto entre chaves como <strong>{"{nome}"}</strong>, o sistema pedirá para você preencher esse valor antes de enviar a notificação.
                    </p>
                  </div>

                  <Button
                    className="w-full"
                    disabled={!templateName.trim() || !templateTitle.trim() || !templateBody.trim() || createTemplate.isPending || updateTemplate.isPending}
                    onClick={handleSaveTemplate}
                  >
                    {editingTemplateId ? <Edit className="size-4" /> : <Plus className="size-4" />}
                    {editingTemplateId ? "Atualizar Modelo" : "Salvar Modelo"}
                  </Button>
                </CardContent>
              </Card>

              <Card className="shadow-elevated h-fit">
                <CardHeader>
                  <CardTitle>Seus Modelos</CardTitle>
                  <CardDescription>Modelos personalizados salvos no sistema</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {customTemplates.data?.length === 0 ? (
                    <EmptyState message="Você ainda não criou modelos personalizados." />
                  ) : (
                    customTemplates.data?.map((tpl) => (
                      <div key={tpl.id} className="group rounded-xl border border-border bg-muted/20 p-4 relative">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium text-foreground">{tpl.name}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{tpl.title}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-foreground"
                              onClick={() => handleEditTemplate(tpl)}
                            >
                              <Edit className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              onClick={() => removeTemplate.mutate(tpl.id)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </div>
                        {tpl.variables && tpl.variables.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {tpl.variables.map(v => (
                              <span key={v} className="px-1.5 py-0.5 bg-brand/10 text-brand rounded text-[10px] font-mono">
                                {"{"}{v}{"}"}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  
                  <div className="pt-4 border-t border-border mt-4">
                    <Label className="text-xs mb-2 block font-semibold text-muted-foreground uppercase">Modelos do Sistema</Label>
                    <div className="space-y-2 opacity-70">
                      {NOTIFICATION_TEMPLATES.map(tpl => (
                        <div key={tpl.id} className="rounded-lg border border-border p-2 bg-muted/10 flex items-center justify-between">
                          <span className="text-xs">{tpl.label}</span>
                          <span className="text-[10px] text-muted-foreground">Padrão</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialog for filling variables */}
      <Dialog open={isVariableDialogOpen} onOpenChange={setIsVariableDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Variable className="size-5 text-brand" /> Personalizar Modelo
            </DialogTitle>
            <DialogDescription>
              Preencha os valores abaixo para completar a mensagem do modelo "{selectedTemplate?.label || selectedTemplate?.name}".
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {selectedTemplate?.variables?.map((variable: string) => (
              <div key={variable} className="grid gap-2">
                <Label htmlFor={`var-${variable}`} className="capitalize">
                  {variable.replace(/_/g, " ")}
                </Label>
                <Input
                  id={`var-${variable}`}
                  value={variableValues[variable] || ""}
                  onChange={(e) => setVariableValues(prev => ({ ...prev, [variable]: e.target.value }))}
                  placeholder={`Digite o valor para ${variable}...`}
                />
              </div>
            ))}
            
            <div className="mt-4 p-4 rounded-lg bg-muted border border-border">
              <Label className="text-xs flex items-center gap-1 mb-2">
                <Eye className="size-3" /> Prévia da Mensagem
              </Label>
              <div className="space-y-2">
                <p className="text-sm font-semibold">
                  {selectedTemplate?.title && (
                    Object.entries(variableValues).reduce((acc: string, [key, val]) => 
                      acc.replace(new RegExp(`{${key}}`, "g"), val || `{${key}}`), 
                      selectedTemplate.title
                    )
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {selectedTemplate?.body && (
                    Object.entries(variableValues).reduce((acc: string, [key, val]) => 
                      acc.replace(new RegExp(`{${key}}`, "g"), val || `{${key}}`), 
                      selectedTemplate.body
                    )
                  )}
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsVariableDialogOpen(false)}>Cancelar</Button>
            <Button onClick={confirmTemplateApplication}>Aplicar no Disparo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

export default NotificationsPage;
