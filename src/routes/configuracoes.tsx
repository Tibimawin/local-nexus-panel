import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Database, ShieldCheck, AlertTriangle, RefreshCw, Loader2, Eye } from "lucide-react";
import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useCollection, usePatch } from "@/hooks/use-firestore";
import type { PlanDoc } from "@/lib/types";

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
  const plans = useCollection<PlanDoc>("plans");
  const patch = usePatch("plans");
  const [migrating, setMigrating] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(true);

  const handleMigration = async (dryRun: boolean = false) => {
    if (!plans.data || plans.data.length === 0) {
      toast.error("Nenhum plano encontrado para migrar.");
      return;
    }

    setMigrating(true);
    let count = 0;

    try {
      for (const plan of plans.data) {
        // Se benefits for um array (estrutura antiga)
        if (Array.isArray(plan.benefits)) {
          if (!dryRun) {
            const oldBenefits = plan.benefits as unknown as string[];
            const newBenefits: Record<string, boolean> = {};

            // Mapeamento simples baseado em palavras-chave para converter o texto em booleano
            const keywords: Record<string, string> = {
              "selo": "verifiedBadge",
              "verificação": "verifiedBadge",
              "destaque": "highlightedSearch",
              "busca": "highlightedSearch",
              "foto": "unlimitedPhotos",
              "ilimitada": "unlimitedPhotos",
              "suporte": "prioritySupport",
              "anúncio": "noAds",
            };

            oldBenefits.forEach(benefit => {
              const lower = benefit.toLowerCase();
              Object.entries(keywords).forEach(([key, field]) => {
                if (lower.includes(key)) {
                  newBenefits[field] = true;
                }
              });
            });

            await patch.mutateAsync({ 
              id: plan.id, 
              data: { benefits: newBenefits } 
            });
          }
          count++;
        }
      }

      if (dryRun) {
        if (count > 0) {
          toast.info(`${count} planos seriam alterados na migração.`);
        } else {
          toast.info("Nenhum plano precisa de migração.");
        }
      } else {
        if (count > 0) {
          toast.success(`${count} planos migrados com sucesso.`);
        } else {
          toast.info("Todos os planos já estão na nova estrutura.");
        }
      }
    } catch (error) {
      console.error("Erro na migração:", error);
      toast.error(dryRun ? "Erro ao analisar planos." : "Erro ao migrar alguns planos.");
    } finally {
      setMigrating(false);
    }
  };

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
              "plans",
              "reports",
              "settings",
              "notifications",
              "notification_templates",
            ].map((c) => (

              <div key={c} className="rounded-lg border border-border bg-muted/40 px-3 py-2">
                <code className="text-foreground">{c}</code>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="shadow-elevated border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="size-5 text-primary" /> Manutenção & Migração
            </CardTitle>
            <CardDescription>
              Ferramentas para atualizar a estrutura do banco de dados legado.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">Migrar Estrutura de Benefícios</p>
                <p className="text-xs text-muted-foreground">
                  Converte os benefícios de texto (array) para o novo formato de chaves booleanas.
                </p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleMigration(true)} 
                  disabled={migrating || !ready || !configured}
                >
                  {migrating ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <Eye className="mr-2 size-4" />
                  )}
                  Modo de Prévia
                </Button>
                <Button 
                  variant="brand" 
                  size="sm" 
                  onClick={() => handleMigration(false)} 
                  disabled={migrating || !ready || !configured}
                >
                  {migrating ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-2 size-4" />
                  )}
                  Executar Migração
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
