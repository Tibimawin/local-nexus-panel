import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Layers, Pencil, Plus, Save, Image as ImageIcon } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, KpiCard } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCollection, useCreate, usePatch } from "@/hooks/use-firestore";
import { formatCurrency } from "@/lib/firestore";
import type { PlanDoc } from "@/lib/types";

export const Route = createFileRoute("/planos")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Planos e Preços | Painel Classificados" },
      {
        name: "description",
        content:
          "Cadastre e edite os planos Básico, Profissional e Premium: preço, benefícios, limites de anúncios e fotos e duração.",
      },
      { property: "og:title", content: "Planos e Preços | Painel Classificados" },
      {
        property: "og:description",
        content: "Preços dinâmicos e benefícios dos planos do aplicativo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AdminGuard>
      <PlansPage />
    </AdminGuard>
  ),
});

type Draft = {
  name: string;
  price: string;
  durationDays: string;
  adsLimit: string;
  photosLimit: string;
  benefits: string;
  isActive: boolean;
  order: string;
};

const emptyDraft: Draft = {
  name: "",
  price: "0",
  durationDays: "30",
  adsLimit: "1",
  photosLimit: "3",
  benefits: "",
  isActive: true,
  order: "1",
};

function toDraft(p: PlanDoc): Draft {
  return {
    name: p.name ?? "",
    price: String(p.price ?? 0),
    durationDays: String(p.durationDays ?? 30),
    adsLimit: String(p.adsLimit ?? 1),
    photosLimit: String(p.photosLimit ?? 3),
    benefits: (p.benefits ?? []).join("\n"),
    isActive: p.isActive !== false,
    order: String(p.order ?? 1),
  };
}

function PlansPage() {
  const plans = useCollection<PlanDoc>("plans");
  const patch = usePatch("plans");
  const create = useCreate("plans");
  const [editing, setEditing] = useState<PlanDoc | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);

  const list = [...(plans.data ?? [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

  const set = (k: keyof Draft, v: string | boolean) => setDraft((d) => ({ ...d, [k]: v }));

  const payload = () => ({
    name: draft.name.trim(),
    price: Number(draft.price) || 0,
    durationDays: Number(draft.durationDays) || 30,
    adsLimit: Number(draft.adsLimit) || 0,
    photosLimit: Number(draft.photosLimit) || 0,
    benefits: draft.benefits
      .split("\n")
      .map((b) => b.trim())
      .filter(Boolean),
    isActive: draft.isActive,
    order: Number(draft.order) || 1,
  });

  const save = () => {
    if (editing) patch.mutate({ id: editing.id, data: payload() });
    else create.mutate(payload());
    setEditing(null);
    setCreating(false);
  };

  return (
    <AdminLayout
      title="Planos & Preços"
      subtitle="Alterações refletem instantaneamente no aplicativo"
    >
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            label="Planos cadastrados"
            value={list.length}
            icon={<Layers className="size-5" />}
            accent="navy"
          />
          <KpiCard
            label="Planos ativos"
            value={list.filter((p) => p.isActive !== false).length}
            icon={<ImageIcon className="size-5" />}
            accent="success"
          />
          <KpiCard
            label="Menor preço"
            value={formatCurrency(Math.min(...(list.length ? list.map((p) => p.price ?? 0) : [0])))}
            icon={<Save className="size-5" />}
            accent="primary"
          />
        </div>

        <Card className="shadow-elevated">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Planos disponíveis</CardTitle>
              <CardDescription>Coleção plans do Firestore, em tempo real</CardDescription>
            </div>
            <Button
              variant="brand"
              onClick={() => {
                setDraft({ ...emptyDraft, order: String(list.length + 1) });
                setCreating(true);
              }}
            >
              <Plus className="size-4" /> Novo plano
            </Button>
          </CardHeader>
          <CardContent>
            {list.length === 0 ? (
              <EmptyState message="Nenhum plano cadastrado ainda." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {list.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col rounded-xl border border-border bg-muted/20 p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-lg font-semibold text-foreground">{p.name ?? "—"}</p>
                        <p className="text-2xl font-bold text-primary">
                          {formatCurrency(p.price)}
                          <span className="text-xs font-normal text-muted-foreground">
                            {" "}
                            / {p.durationDays ?? 30} dias
                          </span>
                        </p>
                      </div>
                      <span
                        className={
                          p.isActive === false
                            ? "rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
                            : "rounded-full bg-success/15 px-2.5 py-0.5 text-xs text-success"
                        }
                      >
                        {p.isActive === false ? "Inativo" : "Ativo"}
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Até {p.adsLimit ?? 0} anúncio(s) · {p.photosLimit ?? 0} foto(s) por anúncio
                    </p>
                    <ul className="mt-3 flex-1 space-y-1 text-sm text-muted-foreground">
                      {(p.benefits ?? []).map((b, i) => (
                        <li key={i}>• {b}</li>
                      ))}
                    </ul>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      onClick={() => {
                        setDraft(toDraft(p));
                        setEditing(p);
                      }}
                    >
                      <Pencil className="size-4" /> Editar plano
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={creating || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            setEditing(null);
            setCreating(false);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar plano" : "Novo plano"}</DialogTitle>
            <DialogDescription>
              Os valores salvos aqui são usados pelo app mobile imediatamente.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pname">Nome do plano</Label>
              <Input
                id="pname"
                value={draft.name}
                placeholder="Profissional"
                onChange={(e) => set("name", e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="pprice">Preço (R$)</Label>
                <Input
                  id="pprice"
                  type="number"
                  step="0.01"
                  value={draft.price}
                  onChange={(e) => set("price", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pdur">Duração (dias)</Label>
                <Input
                  id="pdur"
                  type="number"
                  value={draft.durationDays}
                  onChange={(e) => set("durationDays", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pads">Limite de anúncios</Label>
                <Input
                  id="pads"
                  type="number"
                  value={draft.adsLimit}
                  onChange={(e) => set("adsLimit", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pphotos">Limite de fotos por anúncio</Label>
                <Input
                  id="pphotos"
                  type="number"
                  value={draft.photosLimit}
                  onChange={(e) => set("photosLimit", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pben">Benefícios (um por linha)</Label>
              <Textarea
                id="pben"
                rows={5}
                value={draft.benefits}
                placeholder={"Selo de verificação\nDestaque na busca"}
                onChange={(e) => set("benefits", e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="porder">Ordem de exibição</Label>
                <Input
                  id="porder"
                  type="number"
                  value={draft.order}
                  onChange={(e) => set("order", e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label htmlFor="pactive">Plano ativo no app</Label>
                <Switch
                  id="pactive"
                  checked={draft.isActive}
                  onCheckedChange={(v) => set("isActive", v)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditing(null);
                setCreating(false);
              }}
            >
              Cancelar
            </Button>
            <Button variant="brand" onClick={save} disabled={!draft.name.trim()}>
              <Save className="size-4" /> Salvar plano
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
