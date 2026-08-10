import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Database, ShieldCheck, AlertTriangle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/configuracoes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Configurações da conexão | Painel Classificados" },
      {
        name: "description",
        content:
          "Status da conexão segura entre o painel administrativo e o Firebase do aplicativo.",
      },
      { property: "og:title", content: "Configurações da conexão | Painel Classificados" },
      {
        property: "og:description",
        content: "Conexão segura com o Firebase gerenciada pelo servidor.",
      },
    ],
  }),
  component: SettingsPage,
});

const secrets = [
  "FIREBASE_API_KEY",
  "FIREBASE_AUTH_DOMAIN",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_STORAGE_BUCKET",
  "FIREBASE_MESSAGING_SENDER_ID",
  "FIREBASE_APP_ID",
];

function SettingsPage() {
  const { configured, ready } = useAuth();

  return (
    <AdminLayout
      title="Configurações da conexão"
      subtitle="As credenciais ficam no servidor — nada é salvo no navegador"
    >
      <div className="max-w-3xl space-y-6">
        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" /> Conexão segura
            </CardTitle>
            <CardDescription>
              O painel carrega a configuração do Firebase diretamente do servidor a cada acesso.
              Assim o cliente pode entrar de qualquer computador ou celular, sem configurar nada.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
              {!ready ? (
                <span className="text-muted-foreground">Verificando conexão...</span>
              ) : configured ? (
                <>
                  <CheckCircle2 className="size-5 text-success" />
                  <span className="text-foreground">
                    Conectado ao Firebase com credenciais armazenadas no servidor.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="size-5 text-destructive" />
                  <span className="text-foreground">
                    Credenciais ausentes no servidor. Cadastre os segredos abaixo para ativar o
                    painel.
                  </span>
                </>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {secrets.map((s) => (
                <div key={s} className="rounded-lg border border-border bg-muted/40 px-3 py-2">
                  <code className="text-xs text-foreground">{s}</code>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="size-5 text-primary" /> Coleções esperadas no Firestore
            </CardTitle>
            <CardDescription>
              O painel lê e escreve em tempo real nas mesmas coleções do aplicativo mobile.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            {[
              "users",
              "advertisers",
              "ads",
              "categories",
              "subscriptions",
              "payments",
              "reviews",
            ].map((c) => (
              <div key={c} className="rounded-lg border border-border bg-muted/40 px-3 py-2">
                <code className="text-foreground">{c}</code>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
