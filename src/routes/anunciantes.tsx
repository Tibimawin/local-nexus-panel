import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BadgeCheck, Ban, Search, ShieldCheck, ShieldX, Unlock, FileText } from "lucide-react";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { Avatar, EmptyState, StatusBadge } from "@/components/admin/ui-bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCollection, usePatch } from "@/hooks/use-firestore";
import type { AdvertiserDoc, SubscriptionDoc, UserDoc } from "@/lib/types";

export const Route = createFileRoute("/anunciantes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Anunciantes e Verificação | Painel Classificados" },
      {
        name: "description",
        content:
          "Gerencie anunciantes, aprove selos de verificação e bloqueie contas na plataforma Classificados Locais.",
      },
      { property: "og:title", content: "Anunciantes e Verificação | Painel Classificados" },
      { property: "og:description", content: "Aprovação de selos e gestão de anunciantes." },
    ],
  }),
  component: () => (
    <AdminGuard>
      <AdvertisersPage />
    </AdminGuard>
  ),
});

function AdvertisersPage() {
  const { data, isLoading } = useCollection<AdvertiserDoc>("advertisers");
  const users = useCollection<UserDoc>("users");
  const subs = useCollection<SubscriptionDoc>("subscriptions");
  const patchAdvertiser = usePatch("advertisers");
  const patchUser = usePatch("users");
  const [search, setSearch] = useState("");

  const advertisers = data ?? [];
  const pending = advertisers.filter((a) => a.verificationStatus === "pending");

  const planByAdvertiser = useMemo(() => {
    const map = new Map<string, string>();
    (subs.data ?? []).forEach((s) => {
      if (s.advertiserId && s.planName) map.set(s.advertiserId, s.planName);
    });
    return map;
  }, [subs.data]);

  const userById = useMemo(() => {
    const map = new Map<string, UserDoc>();
    (users.data ?? []).forEach((u) => map.set(u.id, u));
    return map;
  }, [users.data]);

  const filtered = advertisers.filter((a) =>
    [a.professionalName, a.companyName, a.cpfCnpj, a.city]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const accountStatus = (a: AdvertiserDoc) =>
    a.status ?? (a.userId ? userById.get(a.userId)?.status : undefined) ?? "active";

  const toggleBlock = (a: AdvertiserDoc) => {
    const next = accountStatus(a) === "blocked" ? "active" : "blocked";
    patchAdvertiser.mutate({ id: a.id, data: { status: next } });
    if (a.userId) patchUser.mutate({ id: a.userId, data: { status: next } });
  };

  return (
    <AdminLayout
      title="Anunciantes & Verificação"
      subtitle={`${advertisers.length} anunciante(s) · ${pending.length} verificação(ões) pendente(s)`}
    >
      <div className="space-y-6">
        <Card className="border-warning/40 shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-warning" /> Selos de verificação pendentes
            </CardTitle>
            <CardDescription>
              Confira o CPF/CNPJ e o documento enviado antes de aprovar o selo.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pending.length === 0 ? (
              <EmptyState message="Nenhuma solicitação pendente." />
            ) : (
              pending.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 p-4"
                >
                  <div className="flex min-w-0 gap-3">
                    <Avatar
                      src={a.avatarOrLogoUrl ?? a.avatarUrl}
                      name={a.professionalName ?? a.companyName}
                      size={48}
                    />
                    <div className="min-w-0">
                    <p className="font-medium text-foreground">{a.professionalName ?? "—"}</p>
                    <p className="text-sm text-muted-foreground">
                      {a.companyName ?? "—"} · CPF/CNPJ: {a.cpfCnpj ?? "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.city ?? "—"}
                      {a.stateUf ? `/${a.stateUf}` : ""} · {a.whatsapp ?? "—"}
                    </p>
                    {a.documentUrl && (
                      <a
                        href={a.documentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-primary underline"
                      >
                        <FileText className="size-3" /> Ver documento enviado
                      </a>
                    )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() =>
                        patchAdvertiser.mutate({
                          id: a.id,
                          data: { isVerified: true, verificationStatus: "verified" },
                        })
                      }
                    >
                      <BadgeCheck className="size-4" /> Aprovar selo verificado
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        patchAdvertiser.mutate({
                          id: a.id,
                          data: { isVerified: false, verificationStatus: "unverified" },
                        })
                      }
                    >
                      <ShieldX className="size-4" /> Recusar
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle>Todos os anunciantes</CardTitle>
            <CardDescription>Dados profissionais, plano e verificação</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Buscar por nome, documento ou cidade..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome profissional</TableHead>
                    <TableHead>Razão social / CPF-CNPJ</TableHead>
                    <TableHead>Cidade/UF</TableHead>
                    <TableHead>WhatsApp</TableHead>
                    <TableHead>Plano</TableHead>
                    <TableHead>Verificação</TableHead>
                    <TableHead>Conta</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">
                        <span className="flex items-center gap-2">
                          <Avatar
                            src={a.avatarOrLogoUrl ?? a.avatarUrl}
                            name={a.professionalName ?? a.companyName}
                          />
                          <span className="truncate">{a.professionalName ?? "—"}</span>
                          {a.isVerified && <BadgeCheck className="size-4 shrink-0 text-success" />}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        <p>{a.companyName ?? "—"}</p>
                        <p className="text-xs">{a.cpfCnpj ?? "—"}</p>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {a.city ?? "—"}
                        {a.stateUf ? `/${a.stateUf}` : ""}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{a.whatsapp ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {a.planName ?? planByAdvertiser.get(a.id) ?? "—"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={a.verificationStatus ?? "unverified"} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={accountStatus(a)} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-2">
                          {a.isVerified || a.verificationStatus === "verified" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                patchAdvertiser.mutate({
                                  id: a.id,
                                  data: { isVerified: false, verificationStatus: "unverified" },
                                })
                              }
                            >
                              <ShieldX className="size-4" /> Remover verificação
                            </Button>
                          ) : (
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() =>
                                patchAdvertiser.mutate({
                                  id: a.id,
                                  data: { isVerified: true, verificationStatus: "verified" },
                                })
                              }
                            >
                              <BadgeCheck className="size-4" /> Conceder verificação
                            </Button>
                          )}
                          <Button variant="outline" size="sm" onClick={() => toggleBlock(a)}>
                            {accountStatus(a) === "blocked" ? (
                              <>
                                <Unlock className="size-4" /> Desbloquear
                              </>
                            ) : (
                              <>
                                <Ban className="size-4" /> Bloquear
                              </>
                            )}
                          </Button>
                        </div>
                      </TableCell>

                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {isLoading && <EmptyState message="Carregando anunciantes..." />}
              {!isLoading && filtered.length === 0 && (
                <EmptyState message="Nenhum anunciante encontrado." />
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
