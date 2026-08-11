import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Search, Tags, Trash2 } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, StatusBadge } from "@/components/admin/ui-bits";
import { CATEGORY_ICONS, DynamicIcon } from "@/components/admin/IconPicker";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection, useCreate, usePatch, useDelete } from "@/hooks/use-firestore";
import type { CategoryDoc } from "@/lib/types";

export const Route = createFileRoute("/categorias")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Categorias e Subcategorias | Painel Classificados" },
      {
        name: "description",
        content:
          "Crie, edite, ordene e desative categorias e subcategorias da plataforma Classificados Locais.",
      },
      { property: "og:title", content: "Categorias e Subcategorias | Painel Classificados" },
      { property: "og:description", content: "Gestão de categorias do aplicativo." },
    ],
  }),
  component: () => (
    <AdminGuard>
      <CategoriesPage />
    </AdminGuard>
  ),
});

type Draft = { name: string; icon: string; order: string; subcategories: string };

const emptyDraft: Draft = { name: "", icon: "", order: "1", subcategories: "" };

function CategoriesPage() {
  const { data, isLoading } = useCollection<CategoryDoc>("categories");
  const patch = usePatch("categories");
  const create = useCreate("categories");
  const remove = useDelete("categories");
  const [editing, setEditing] = useState<CategoryDoc | null>(null);
  const [deleting, setDeleting] = useState<CategoryDoc | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);

  const categories = [...(data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const openEdit = (c: CategoryDoc) => {
    setDraft({
      name: c.name ?? "",
      icon: c.icon ?? "",
      order: String(c.order ?? 0),
      subcategories: (c.subcategories ?? []).join(", "),
    });
    setEditing(c);
  };

  const payload = () => ({
    name: draft.name.trim(),
    icon: draft.icon.trim(),
    order: Number(draft.order) || 0,
    subcategories: draft.subcategories
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  });

  const move = (c: CategoryDoc, dir: -1 | 1) =>
    patch.mutate({ id: c.id, data: { order: Math.max(0, (c.order ?? 0) + dir) } });

  return (
    <AdminLayout
      title="Categorias e Subcategorias"
      subtitle={`${categories.length} categoria(s) cadastrada(s)`}
    >
      <Card className="shadow-elevated">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Tags className="size-5 text-primary" /> Categorias do aplicativo
            </CardTitle>
            <CardDescription>Ordem de exibição, status e subcategorias</CardDescription>
          </div>
          <Button
            variant="brand"
            onClick={() => {
              setDraft({ ...emptyDraft, order: String(categories.length + 1) });
              setCreating(true);
            }}
          >
            <Plus className="size-4" /> Nova categoria
          </Button>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-24">Ordem</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Ícone</TableHead>
                  <TableHead>Subcategorias</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <span className="w-6 text-sm font-medium">{c.order ?? 0}</span>
                        <Button variant="ghost" size="icon" onClick={() => move(c, -1)}>
                          <ArrowUp className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => move(c, 1)}>
                          <ArrowDown className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{c.name ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <DynamicIcon name={c.icon} size={18} />
                        <span className="text-xs">{c.icon ?? "—"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[280px] text-xs text-muted-foreground">
                      {(c.subcategories ?? []).join(", ") || "—"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status ?? "active"} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            patch.mutate({
                              id: c.id,
                              data: { status: c.status === "hidden" ? "active" : "hidden" },
                            })
                          }
                        >
                          {c.status === "hidden" ? (
                            <Eye className="size-4" />
                          ) : (
                            <EyeOff className="size-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleting(c)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {isLoading && <EmptyState message="Carregando categorias..." />}
            {!isLoading && categories.length === 0 && (
              <EmptyState message="Nenhuma categoria cadastrada." />
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={creating || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar categoria" : "Nova categoria"}</DialogTitle>
            <DialogDescription>
              Separe as subcategorias por vírgula para adicionar ou remover itens.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="icon">Ícone</Label>
                <div className="grid grid-cols-6 gap-2 max-h-[200px] overflow-y-auto p-2 border border-border rounded-md">
                  {CATEGORY_ICONS.map((iconName) => (
                    <Button
                      key={iconName}
                      variant={draft.icon === iconName ? "brand" : "outline"}
                      size="icon"
                      className="size-9 shrink-0"
                      onClick={() => setDraft({ ...draft, icon: iconName })}
                      title={iconName}
                    >
                      <DynamicIcon name={iconName} size={18} />
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold">Busca manual:</span>
                  <Input
                    id="icon"
                    placeholder="Ex: wrench"
                    className="h-7 text-xs"
                    value={draft.icon}
                    onChange={(e) => setDraft({ ...draft, icon: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="order">Ordem</Label>
                <Input
                  id="order"
                  type="number"
                  value={draft.order}
                  onChange={(e) => setDraft({ ...draft, order: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subs">Subcategorias</Label>
              <Input
                id="subs"
                placeholder="Encanador, Eletricista, Pintor"
                value={draft.subcategories}
                onChange={(e) => setDraft({ ...draft, subcategories: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="brand"
              disabled={!draft.name.trim()}
              onClick={() => {
                if (editing) patch.mutate({ id: editing.id, data: payload() });
                else create.mutate({ ...payload(), status: "active" });
                setCreating(false);
                setEditing(null);
              }}
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir categoria</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir a categoria <strong>{deleting?.name}</strong>?
              Esta ação não pode ser desfeita e pode afetar os anúncios que a utilizam.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleting) {
                  remove.mutate(deleting.id);
                  setDeleting(null);
                }
              }}
            >
              Excluir permanentemente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
