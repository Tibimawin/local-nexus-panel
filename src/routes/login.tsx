import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, LogIn, Megaphone, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Login Administrativo | Classificados Locais" },
      {
        name: "description",
        content: "Acesso restrito a administradores da plataforma Classificados Locais.",
      },
      { property: "og:title", content: "Login Administrativo | Classificados Locais" },
      { property: "og:description", content: "Acesso restrito a administradores." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn, user, isAdmin, ready, configured, signOut } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && user && isAdmin) void navigate({ to: "/", replace: true });
  }, [ready, user, isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      toast.error("Configure as credenciais do Firebase antes de entrar.");
      void navigate({ to: "/configuracoes" });
      return;
    }
    setLoading(true);
    try {
      await signIn(email, password);
      toast.success("Autenticado com sucesso");
    } catch {
      toast.error("E-mail ou senha inválidos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-brand-navy p-12 text-brand-navy-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-primary">
            <Megaphone className="size-5 text-primary-foreground" />
          </div>
          <span className="text-lg font-semibold">Classificados Locais</span>
        </div>
        <div>
          <h2 className="max-w-sm text-3xl font-bold leading-tight">
            Gerencie anúncios, anunciantes e assinaturas em um só lugar.
          </h2>
          <p className="mt-4 max-w-sm text-sm opacity-70">
            Aprovação de anúncios, selos de verificação, planos, pagamentos PIX e moderação de
            avaliações.
          </p>
        </div>
        <p className="text-xs opacity-50">Área restrita · acesso somente para administradores</p>
      </div>

      <div className="grid place-items-center bg-background px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-primary/10">
              <ShieldCheck className="size-6 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Painel Administrativo</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Entre com sua conta de administrador
            </p>
          </div>

          {user && !isAdmin && ready && (
            <div className="mb-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
              <p className="font-semibold">Acesso negado</p>
              <p className="mt-1 opacity-90">
                A conta {user.email} não possui role “admin” na coleção users.
              </p>
              <button className="mt-2 underline" onClick={() => void signOut()}>
                Sair desta conta
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@classificados.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" variant="brand" className="w-full" disabled={loading}>
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogIn className="size-4" />
              )}
              Entrar
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Não conectado ao Firebase?{" "}
            <a className="text-primary underline" href="/configuracoes">
              Configurar credenciais
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
