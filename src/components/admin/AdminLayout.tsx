import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Flag,
  Users,
  Megaphone,

  BadgeCheck,
  Tags,
  CreditCard,
  Star,
  Sliders,
  Layers,
  Bell,
  Settings,
  LogOut,
  Moon,
  Sun,
  ShieldAlert,
  Loader2,
  Menu,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/hooks/use-theme";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/anuncios", label: "Anúncios", icon: Megaphone },
  { to: "/denuncias", label: "Denúncias", icon: Flag },
  { to: "/anunciantes", label: "Anunciantes", icon: BadgeCheck },
  { to: "/usuarios", label: "Usuários", icon: Users },
  { to: "/categorias", label: "Categorias", icon: Tags },
  { to: "/planos", label: "Planos & Preços", icon: Layers },
  { to: "/assinaturas", label: "Assinaturas", icon: CreditCard },
  { to: "/notificacoes", label: "Notificações", icon: Bell },
  { to: "/avaliacoes", label: "Avaliações", icon: Star },
  { to: "/algoritmo", label: "Algoritmo", icon: Sliders },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;


export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { profile, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-brand-navy text-brand-navy-foreground transition-transform lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <div className="grid size-9 place-items-center rounded-lg bg-primary">
            <Megaphone className="size-5 text-primary-foreground" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">Classificados</p>
            <p className="text-xs opacity-60">Painel Admin</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {nav.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-brand-navy-foreground/75 hover:bg-white/10 hover:text-brand-navy-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <div className="mb-2 px-2 text-xs opacity-70">
            {profile?.name ?? profile?.email ?? "Administrador"}
          </div>
          <button
            onClick={() => void signOut()}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-brand-navy-foreground/80 transition-colors hover:bg-white/10"
          >
            <LogOut className="size-4" /> Sair
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card/80 px-4 backdrop-blur lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Abrir menu"
          >
            <Menu className="size-5" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-foreground">{title}</h1>
            {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Alternar tema">
            {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </header>
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const { ready, configured, user, isAdmin, signOut } = useAuth();

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!configured) {
    return (
      <CenterCard
        icon={<Settings className="size-6 text-primary" />}
        title="Conexão não configurada"
        description="As credenciais do Firebase são armazenadas com segurança no servidor. Verifique o status da conexão para continuar."
      >
        <Button asChild variant="brand">
          <Link to="/configuracoes">Ver status da conexão</Link>
        </Button>
      </CenterCard>
    );
  }

  if (!user) {
    return (
      <CenterCard
        icon={<ShieldAlert className="size-6 text-primary" />}
        title="Sessão necessária"
        description="Faça login com uma conta de administrador para acessar o painel."
      >
        <Button asChild variant="brand">
          <Link to="/login">Ir para o login</Link>
        </Button>
      </CenterCard>
    );
  }

  if (!isAdmin) {
    return (
      <CenterCard
        icon={<ShieldAlert className="size-6 text-destructive" />}
        title="Acesso negado"
        description="Esta conta não possui a permissão role: admin na coleção users."
      >
        <Button variant="outline" onClick={() => void signOut()}>
          Sair e trocar de conta
        </Button>
      </CenterCard>
    );
  }

  return <>{children}</>;
}

function CenterCard({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-elevated">
        <div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-primary/10">
          {icon}
        </div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        <div className="mt-6 flex justify-center">{children}</div>
      </div>
    </div>
  );
}
