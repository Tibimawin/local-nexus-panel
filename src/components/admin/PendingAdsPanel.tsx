import { useState } from "react";
import { Check, Clock, ImageOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/admin/ui-bits";
import { useCollection, usePatch } from "@/hooks/use-firestore";
import { formatDate, toDate } from "@/lib/firestore";
import type { AdDoc } from "@/lib/types";

export function PendingAdsPanel() {
  const ads = useCollection<AdDoc>("ads");
  const patchAd = usePatch("ads");
  const [rejecting, setRejecting] = useState<AdDoc | null>(null);
  const [reason, setReason] = useState("");

  const pending = [...(ads.data ?? [])]
    .filter((a) => a.status === "aguardando_aprovacao")
    .sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));

  return (
    <Card className="border-destructive/40 shadow-elevated">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Clock className="size-5 text-destructive" /> Anúncios pendentes de aprovação
          </CardTitle>
          <CardDescription>
            Revise as informações antes de liberar o anúncio na Home do app.
          </CardDescription>
        </div>
        <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-destructive px-2.5 py-1 text-sm font-semibold text-destructive-foreground">
          {pending.length}
        </span>
      </CardHeader>
      <CardContent className="p-0">
        {pending.length === 0 ? (
          <EmptyState message="Nenhum anúncio aguardando aprovação." />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Foto</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead>Anunciante</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.map((ad) => (
                  <TableRow key={ad.id}>
                    <TableCell>
                      {ad.photos?.[0] ? (
                        <img
                          src={ad.photos[0]}
                          alt={`Foto principal de ${ad.title ?? "anúncio"}`}
                          loading="lazy"
                          className="size-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="grid size-12 place-items-center rounded-lg bg-muted text-muted-foreground">
                          <ImageOff className="size-4" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate font-medium">
                      {ad.title ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ad.advertiserName ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ad.categoryName ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(ad.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() =>
                            patchAd.mutate({ id: ad.id, data: { status: "ativo", rejectionReason: "" } })
                          }
                        >
                          <Check className="size-4" /> Aprovar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setReason("");
                            setRejecting(ad);
                          }}
                        >
                          <X className="size-4" /> Rejeitar
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeitar anúncio</DialogTitle>
            <DialogDescription>
              Informe o motivo da rejeição — ele será exibido ao anunciante.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ex.: fotos de baixa qualidade, descrição incompleta..."
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={!reason.trim()}
              onClick={() => {
                if (!rejecting) return;
                patchAd.mutate({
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
    </Card>
  );
}
