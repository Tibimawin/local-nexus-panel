import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Check,
  Eye,
  MoreHorizontal,
  Search,
  Star,
  Trash2,
  X,
  MessageCircle,
  BarChart3,
  Rocket,
  ShieldAlert,
  Flag,
  Plus,
  Edit,
} from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { LocationSelectors } from "@/components/admin/LocationSelectors";


import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { EmptyState, StatusBadge } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { useCollection, useCreate, usePatch } from "@/hooks/use-firestore";
import { useReachConfig } from "@/hooks/use-reach-config";
import { formatCurrency, formatDate } from "@/lib/firestore";
import type { AdDoc, AdvertiserDoc, CategoryDoc } from "@/lib/types";
import {
  PENALTY_FLAGS,
  PENALTY_LABEL,
  TIER_LABEL,
  computeReach,
  getTier,
  penaltyPoints,
  reachTone,
  type PenaltyFlag,
  type PromotionTier,
} from "@/lib/reach";
import { cn } from "@/lib/utils";


export const Route = createFileRoute("/anuncios")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Gestão de Anúncios | Painel Classificados" },
      {
        name: "description",
        content: "Aprove, rejeite, destaque e modere os anúncios da plataforma Classificados Locais.",
      },
      { property: "og:title", content: "Gestão de Anúncios | Painel Classificados" },
      { property: "og:description", content: "Moderação e aprovação de anúncios." },
    ],
  }),
  component: () => (
    <AdminGuard>
      <AdsPage />
    </AdminGuard>
  ),
});

const STATUSES = ["ativo", "aguardando_aprovacao", "pausado", "rejeitado", "excluido"] as const;

function AdsPage() {
  const { data, isLoading } = useCollection<AdDoc>("ads");
  const categoriesCol = useCollection<CategoryDoc>("categories");
  const advertisersCol = useCollection<AdvertiserDoc>("advertisers");
  const patch = usePatch("ads");
  const createAd = useCreate("ads");

  const { config } = useReachConfig();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [uf, setUf] = useState("all");
  const [status, setStatus] = useState("all");
  const [rejecting, setRejecting] = useState<AdDoc | null>(null);
  const [reason, setReason] = useState("");
  const [viewing, setViewing] = useState<AdDoc | null>(null);
  const [penalizing, setPenalizing] = useState<AdDoc | null>(null);
  const [sort, setSort] = useState("recentes");
  const [editing, setEditing] = useState<AdDoc | null>(null);
  const [adDraft, setAdDraft] = useState<Partial<AdDoc>>({
    status: "ativo",
    promotionTier: "normal",
    isPromoted: false,
    price: 0,
    isQuoteOnly: false,
    photos: [],
    city: "",
    stateUf: "",
    stateName: "",
  });


  /** Salva a alteração e recalcula a pontuação de alcance do anúncio. */
  const save = (ad: AdDoc, data: Record<string, unknown>) => {
    const updateData = { ...data };
    if ('stateUf' in updateData && !('stateName' in updateData)) {
      // If we are updating location via simple patch, we might need to ensure stateName isn't lost
      // but usually save() is used for status/boost/tier which don't touch location.
    }
    
    // Safety: don't allow undefined stateName
    if (updateData.stateName === undefined && ad.stateName === undefined) {
      updateData.stateName = "";
    }

    patch.mutate({
      id: ad.id,
      data: { ...updateData, reachScore: computeReach({ ...ad, ...updateData } as AdDoc, config) },
    });
  };

  const ads = data ?? [];
  const categories = useMemo(
    () => [...new Set(ads.map((a) => a.categoryName).filter(Boolean))] as string[],
    [ads],
  );
  const ufs = useMemo(
    () => [...new Set(ads.map((a) => a.stateUf).filter(Boolean))].sort() as string[],
    [ads],
  );

  const filtered = ads
    .filter((ad) => {
      if (search && !(ad.title ?? "").toLowerCase().includes(search.toLowerCase())) return false;
      if (category !== "all" && ad.categoryName !== category) return false;
      if (uf !== "all" && ad.stateUf !== uf) return false;
      if (status !== "all" && ad.status !== status) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === "alcance_desc") return computeReach(b, config) - computeReach(a, config);
      if (sort === "alcance_asc") return computeReach(a, config) - computeReach(b, config);
      if (sort === "denuncias") return (b.reportsCount ?? 0) - (a.reportsCount ?? 0);
      return 0;
    });


  const [creating, setCreating] = useState(false);

  return (
    <AdminLayout title="Gestão de Anúncios" subtitle={`${filtered.length} anúncio(s) listado(s)`}>
      <div className="mb-6 flex justify-end">
        <Button variant="brand" onClick={() => setCreating(true)}>
          <Plus className="mr-2 size-4" /> Novo Anúncio
        </Button>
      </div>
      <Card className="shadow-elevated">

        <CardContent className="space-y-4 p-4 lg:p-6">
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
            <div className="relative md:col-span-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar por título..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={uf} onValueChange={setUf}>
              <SelectTrigger>
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os estados</SelectItem>
                {ufs.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger>
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recentes">Ordem padrão</SelectItem>
                <SelectItem value="alcance_desc">Maior Alcance</SelectItem>
                <SelectItem value="alcance_asc">Menor Alcance</SelectItem>
                <SelectItem value="denuncias">Mais Denunciados</SelectItem>
              </SelectContent>
            </Select>
          </div>


          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Anúncio</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Local</TableHead>
                  <TableHead>Preço</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Pontuação de Alcance</TableHead>
                  <TableHead>Criado</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>

              </TableHeader>
              <TableBody>
                {filtered.map((ad) => (
                  <TableRow key={ad.id}>
                    <TableCell className="max-w-[240px]">
                      <div className="flex items-center gap-2">
                        {ad.isPromoted && <Star className="size-4 shrink-0 text-primary" />}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{ad.title ?? "—"}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {ad.advertiserName ?? ad.advertiserId ?? "—"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ad.categoryName ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ad.city ? `${ad.city}/${ad.stateUf ?? ""}` : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ad.isQuoteOnly ? "Orçamento" : formatCurrency(ad.price)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ad.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <ReachBadge score={computeReach(ad, config)} />
                        {(ad.reportsCount ?? 0) > 0 && (
                          <span className="flex items-center gap-1 text-xs text-destructive">
                            <Flag className="size-3" />
                            {ad.reportsCount}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {TIER_LABEL[getTier(ad)]}
                        {config.tierBonus[getTier(ad)] > 0 ? ` (+${config.tierBonus[getTier(ad)]})` : ""}
                        {(ad.boostPoints ?? 0) > 0 ? ` · boost +${ad.boostPoints}` : ""}
                        {penaltyPoints(ad, config) > 0 ? ` · −${penaltyPoints(ad, config)}` : ""}
                      </p>
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {formatDate(ad.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setViewing(ad)}>
                          <Eye className="size-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() => {
                                  setAdDraft({ ...ad, stateName: ad.stateName || "" });
                                  setEditing(ad);
                                  setCreating(true);
                                }}
                            >
                              <Edit className="size-4" /> Editar anúncio
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => save(ad, { status: "ativo" })}>
                              <Check className="size-4" /> Aprovar anúncio
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setReason("");
                                setRejecting(ad);
                              }}
                            >
                              <X className="size-4" /> Rejeitar anúncio
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                save(ad, {
                                  boostPoints: (ad.boostPoints ?? 0) + config.boostPoints,
                                })
                              }
                            >
                              <Rocket className="size-4" /> Impulsionar (+{config.boostPoints} pts)
                            </DropdownMenuItem>
                            {(["normal", "destaque", "super_destaque"] as PromotionTier[]).map(
                              (tier) => (
                                <DropdownMenuItem
                                  key={tier}
                                  disabled={getTier(ad) === tier}
                                  onClick={() =>
                                    save(ad, {
                                      promotionTier: tier,
                                      isPromoted: tier !== "normal",
                                    })
                                  }
                                >
                                  <Star className="size-4" /> Definir {TIER_LABEL[tier]}
                                  {config.tierBonus[tier] > 0 ? ` (+${config.tierBonus[tier]})` : ""}
                                </DropdownMenuItem>
                              ),
                            )}
                            <DropdownMenuItem onClick={() => setPenalizing(ad)}>
                              <ShieldAlert className="size-4" /> Penalidades e denúncias
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => save(ad, { status: "excluido" })}
                            >
                              <Trash2 className="size-4" /> Excluir anúncio
                            </DropdownMenuItem>
                          </DropdownMenuContent>

                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {!isLoading && filtered.length === 0 && (
              <EmptyState message="Nenhum anúncio encontrado com os filtros atuais." />
            )}
            {isLoading && <EmptyState message="Carregando anúncios..." />}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar anúncio</DialogTitle>
            <DialogDescription>
              Informe o motivo da rejeição de “{rejecting?.title}”. O anunciante poderá visualizar
              essa justificativa.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reason">Motivo da rejeição</Label>
            <Textarea
              id="reason"
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex.: fotos de baixa qualidade, conteúdo fora das regras..."
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={!reason.trim()}
              onClick={() => {
                if (!rejecting) return;
                patch.mutate({
                  id: rejecting.id,
                  data: { status: "rejeitado", rejectionReason: reason.trim() },
                });
                setRejecting(null);
              }}
            >
              Confirmar rejeição
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewing?.title ?? "Anúncio"}</DialogTitle>
            <DialogDescription>
              {viewing?.categoryName} {viewing?.subcategory ? `· ${viewing.subcategory}` : ""}
            </DialogDescription>
          </DialogHeader>

          {viewing && (
            <div className="space-y-5">
              {viewing.photos && viewing.photos.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {viewing.photos.map((url) => (
                    <img
                      key={url}
                      src={url}
                      alt={`Foto do anúncio ${viewing.title ?? ""}`}
                      loading="lazy"
                      className="aspect-square w-full rounded-lg border border-border object-cover"
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Sem fotos cadastradas.</p>
              )}

              <p className="text-sm text-muted-foreground">{viewing.description ?? "—"}</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoRow label="Anunciante" value={viewing.advertiserName ?? viewing.advertiserId} />
                <InfoRow label="WhatsApp" value={viewing.whatsapp} />
                <InfoRow
                  label="Localização"
                  value={[viewing.neighborhood, viewing.city, viewing.stateName]
                    .filter(Boolean)
                    .join(", ")}
                />
                <InfoRow
                  label="Preço"
                  value={viewing.isQuoteOnly ? "Somente orçamento" : formatCurrency(viewing.price)}
                />
                <InfoRow label="Status" value={viewing.status} />
                <InfoRow label="Criado em" value={formatDate(viewing.createdAt)} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-4">
                  <BarChart3 className="size-5 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Visualizações</p>
                    <p className="text-lg font-semibold">{viewing.viewsCount ?? 0}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-4">
                  <MessageCircle className="size-5 text-success" />
                  <div>
                    <p className="text-xs text-muted-foreground">Cliques no WhatsApp</p>
                    <p className="text-lg font-semibold">{viewing.whatsappClicksCount ?? 0}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={!!penalizing} onOpenChange={(o) => !o && setPenalizing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Moderação e penalidades</DialogTitle>
            <DialogDescription>
              Aplique flags a “{penalizing?.title}”. Cada flag reduz a pontuação de alcance do
              anúncio no feed do aplicativo.
            </DialogDescription>
          </DialogHeader>

          {penalizing && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-4">
                <div className="flex items-center gap-3">
                  <Flag className="size-5 text-destructive" />
                  <div>
                    <p className="text-xs text-muted-foreground">Denúncias válidas</p>
                    <p className="text-lg font-semibold">{penalizing.reportsCount ?? 0}</p>
                  </div>
                </div>
                <ReachBadge score={computeReach(penalizing, config)} />
              </div>

              {PENALTY_FLAGS.map((flag) => {
                const p = {
                  flag,
                  label: PENALTY_LABEL[flag].label,
                  hint: PENALTY_LABEL[flag].hint,
                  points: config.penaltyPoints[flag],
                };
                const flags = (penalizing.penaltyFlags ?? []) as PenaltyFlag[];
                const active = flags.includes(p.flag);
                return (
                  <div
                    key={p.flag}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {p.label} <span className="text-destructive">−{p.points} pts</span>
                      </p>
                      <p className="text-xs text-muted-foreground">{p.hint}</p>
                    </div>
                    <Button
                      variant={active ? "destructive" : "outline"}
                      size="sm"
                      onClick={() => {
                        const next = active
                          ? flags.filter((f) => f !== p.flag)
                          : [...flags, p.flag];
                        save(penalizing, { penaltyFlags: next });
                        setPenalizing({ ...penalizing, penaltyFlags: next });
                      }}
                    >
                      {active ? "Remover" : "Aplicar"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setPenalizing(null)}>
              Fechar
            </Button>
            {penalizing && (
              <Button
                variant="brand"
                onClick={() => {
                  save(penalizing, { boostPoints: (penalizing.boostPoints ?? 0) + config.boostPoints });
                  setPenalizing(null);
                }}
              >
                <Rocket className="size-4" /> Impulsionar (+{config.boostPoints})
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={creating || !!editing} onOpenChange={(o) => {
        setCreating(o);
        if (!o) {
          setEditing(null);
          setAdDraft({
            status: "ativo",
            promotionTier: "normal",
            isPromoted: false,
            price: 0,
            isQuoteOnly: false,
            photos: [],
            city: "",
            stateUf: "",
          });
        }
      }}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Anúncio" : "Criar Novo Anúncio"}</DialogTitle>
            <DialogDescription>
              {editing ? "Atualize as informações do anúncio selecionado." : "O anúncio será criado e vinculado a um anunciante existente."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Anunciante</Label>
                <Select
                  value={adDraft.advertiserId || ""}

                  onValueChange={(val) => {
                    const adv = advertisersCol.data?.find((a) => a.id === val);
                    setAdDraft((prev) => ({
                      ...prev,
                      advertiserId: val,
                      advertiserName: adv?.professionalName || adv?.companyName || "Anunciante",
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o anunciante..." />
                  </SelectTrigger>
                  <SelectContent>
                    {advertisersCol.data?.map((adv) => (
                      <SelectItem key={adv.id} value={adv.id}>
                        {adv.professionalName || adv.companyName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Categoria</Label>
                <Select
                  value={adDraft.categoryId || ""}

                  onValueChange={(val) => {
                    const cat = categoriesCol.data?.find((c) => c.id === val);
                    setAdDraft((prev) => ({
                      ...prev,
                      categoryId: val,
                      categoryName: cat?.name || "Categoria",
                      subcategory: "",
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a categoria..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesCol.data?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {adDraft.categoryId && (
              <div className="space-y-2">
                <Label>Subcategoria</Label>
                <Select
                  value={adDraft.subcategory || ""}

                  onValueChange={(val) => setAdDraft((prev) => ({ ...prev, subcategory: val }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a subcategoria..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesCol.data
                      ?.find((c) => c.id === adDraft.categoryId)
                      ?.subcategories?.map((sub) => (
                        <SelectItem key={sub} value={sub}>
                          {sub}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="create-title">Título do Anúncio</Label>
              <Input
                id="create-title"
                value={adDraft.title || ""}
                onChange={(e) => setAdDraft((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Ex: Reforma de Sofás em Geral"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-description">Descrição</Label>
              <Textarea
                id="create-description"
                rows={4}
                value={adDraft.description || ""}
                onChange={(e) => setAdDraft((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Descreva os serviços ou produtos oferecidos..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="create-price">Preço (Opcional)</Label>
                <Input
                  id="create-price"
                  type="number"
                  value={adDraft.price || ""}
                  onChange={(e) =>
                    setAdDraft((prev) => ({ ...prev, price: Number(e.target.value) }))
                  }
                  placeholder="0.00"
                  disabled={adDraft.isQuoteOnly}
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="size-4 rounded border-gray-300"
                    checked={adDraft.isQuoteOnly}
                    onChange={(e) =>
                    setAdDraft((prev) => ({
                      ...prev,
                      isQuoteOnly: e.target.checked,
                      price: e.target.checked ? 0 : (prev.price || 0),
                    }))

                    }
                  />
                  <span className="text-sm">Somente Orçamento</span>
                </label>
              </div>
            </div>

            <LocationSelectors
              uf={adDraft.stateUf || ""}
              city={adDraft.city || ""}
              onChange={(loc) => setAdDraft((prev) => ({ ...prev, city: loc.city, stateUf: loc.uf, stateName: loc.stateName || "" }))}
            />

            <div className="space-y-2">
              <Label>Imagens do Anúncio</Label>
              <ImageUploader
                images={adDraft.photos || []}
                onChange={(urls) => setAdDraft((prev) => ({ ...prev, photos: urls }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-whatsapp">WhatsApp de Contato</Label>
              <Input
                id="create-whatsapp"
                value={adDraft.whatsapp || ""}
                onChange={(e) => setAdDraft((prev) => ({ ...prev, whatsapp: e.target.value }))}
                placeholder="11999999999"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)}>
              Cancelar
            </Button>
            <Button
              variant="brand"
              disabled={
                !adDraft.title || !adDraft.advertiserId || !adDraft.categoryId || createAd.isPending || patch.isPending
              }
              onClick={() => {
                const finalAd = {
                  ...adDraft,
                  viewsCount: adDraft.viewsCount || 0,
                  whatsappClicksCount: adDraft.whatsappClicksCount || 0,
                  reportsCount: adDraft.reportsCount || 0,
                  boostPoints: adDraft.boostPoints || 0,
                  penaltyFlags: adDraft.penaltyFlags || [],
                } as any;
                
                finalAd.reachScore = computeReach(finalAd, config);
                
                if (editing) {
                  patch.mutate({ id: editing.id, data: finalAd }, {
                    onSuccess: () => {
                      setCreating(false);
                      setEditing(null);
                      setAdDraft({
                        status: "ativo",
                        promotionTier: "normal",
                        isPromoted: false,
                        price: 0,
                        isQuoteOnly: false,
                        photos: [],
                        city: "",
                        stateUf: "",
                        stateName: "",
                      });
                    }
                  });
                } else {
                  finalAd.createdAt = new Date();
                  createAd.mutate(finalAd, {
                    onSuccess: () => {
                      setCreating(false);
                      setAdDraft({
                        status: "ativo",
                        promotionTier: "normal",
                        isPromoted: false,
                        price: 0,
                        isQuoteOnly: false,
                        photos: [],
                        city: "",
                        stateUf: "",
                        stateName: "",
                      });
                    },
                  });
                }
              }}
            >
              {editing ? "Salvar Alterações" : "Criar Anúncio"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


    </AdminLayout>


  );
}

function InfoRow({ label, value }: { label: string; value?: string | number | undefined }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-medium text-foreground">{value || "—"}</p>
    </div>
  );
}

function ReachBadge({ score }: { score: number }) {
  const tone = {
    success: "bg-success/15 text-success",
    primary: "bg-primary/15 text-primary",
    warning: "bg-warning/15 text-warning",
    destructive: "bg-destructive/15 text-destructive",
  }[reachTone(score)];

  return (
    <span
      className={cn(
        "inline-flex min-w-11 justify-center rounded-full px-2 py-0.5 text-xs font-semibold",
        tone,
      )}
      title="Pontuação de alcance (0 a 100)"
    >
      {score}
    </span>
  );
}
