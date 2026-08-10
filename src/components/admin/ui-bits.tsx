import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  icon,
  hint,
  accent,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: string;
  accent?: "primary" | "warning" | "success" | "navy";
}) {
  const tone = {
    primary: "bg-primary/10 text-primary",
    warning: "bg-warning/15 text-warning",
    success: "bg-success/15 text-success",
    navy: "bg-brand-navy/10 text-brand-navy dark:bg-white/10 dark:text-foreground",
  }[accent ?? "navy"];

  return (
    <Card className="flex flex-row items-center gap-4 p-5 shadow-elevated">
      <div className={cn("grid size-11 shrink-0 place-items-center rounded-xl", tone)}>{icon}</div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="truncate text-2xl font-semibold text-foreground">{value}</p>
        {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </Card>
  );
}

export function StatusBadge({ status }: { status?: string | undefined }) {
  const map: Record<string, string> = {
    ativo: "bg-success/15 text-success",
    ACTIVE: "bg-success/15 text-success",
    RECEIVED: "bg-success/15 text-success",
    CONFIRMED: "bg-success/15 text-success",
    verified: "bg-success/15 text-success",
    active: "bg-success/15 text-success",
    published: "bg-success/15 text-success",
    aguardando_aprovacao: "bg-warning/15 text-warning",
    PENDING: "bg-warning/15 text-warning",
    PENDING_PAYMENT: "bg-warning/15 text-warning",
    pending: "bg-warning/15 text-warning",
    reviewed: "bg-primary/10 text-primary",
    dismissed: "bg-muted text-muted-foreground",
    pausado: "bg-muted text-muted-foreground",
    hidden: "bg-muted text-muted-foreground",
    unverified: "bg-muted text-muted-foreground",
    rejeitado: "bg-destructive/15 text-destructive",
    excluido: "bg-destructive/15 text-destructive",
    blocked: "bg-destructive/15 text-destructive",
    EXPIRED: "bg-destructive/15 text-destructive",
  };
  const labels: Record<string, string> = {
    reviewed: "Aprovada",
    dismissed: "Descartada",

    ativo: "Ativo",
    aguardando_aprovacao: "Aguardando aprovação",
    pausado: "Pausado",
    rejeitado: "Rejeitado",
    excluido: "Excluído",
    active: "Ativo",
    blocked: "Bloqueado",
    pending: "Pendente",
    verified: "Verificado",
    unverified: "Não verificado",
    published: "Publicada",
    hidden: "Oculta",
  };
  const key = status ?? "";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        map[key] ?? "bg-muted text-muted-foreground",
      )}
    >
      {labels[key] ?? (key || "—")}
    </span>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <div className="p-10 text-center text-sm text-muted-foreground">{message}</div>;
}

export function Avatar({
  src,
  name,
  size = 36,
}: {
  src?: string | undefined;
  name?: string | undefined;
  size?: number;
}) {
  const initial = (name ?? "").trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-brand-navy/10 text-xs font-semibold text-brand-navy dark:bg-white/10 dark:text-foreground"
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt={name ? `Foto de ${name}` : "Foto de perfil"}
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
