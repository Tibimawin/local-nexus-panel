import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Database, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  clearConfig,
  emptyConfig,
  readConfig,
  saveConfig,
  type FirebaseConfig,
} from "@/lib/firebase";

export const Route = createFileRoute("/configuracoes")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Configurações do Firebase | Painel Classificados" },
      {
        name: "description",
        content: "Configure as credenciais do Firebase usadas pelo painel administrativo.",
      },
      { property: "og:title", content: "Configurações do Firebase | Painel Classificados" },
      { property: "og:description", content: "Credenciais Firebase do painel administrativo." },
    ],
  }),
  component: SettingsPage,
});

const fields: { key: keyof FirebaseConfig; label: string; placeholder: string }[] = [
  { key: "apiKey", label: "API Key", placeholder: "AIza..." },
  { key: "authDomain", label: "Auth Domain", placeholder: "meu-app.firebaseapp.com" },
  { key: "projectId", label: "Project ID", placeholder: "meu-app" },
  { key: "storageBucket", label: "Storage Bucket", placeholder: "meu-app.appspot.com" },
  { key: "messagingSenderId", label: "Messaging Sender ID", placeholder: "123456789012" },
  { key: "appId", label: "App ID", placeholder: "1:1234:web:abcd" },
];

function SettingsPage() {
  const [config, setConfig] = useState<FirebaseConfig>(() => readConfig() ?? emptyConfig);

  const handleSave = () => {
    if (!config.apiKey || !config.projectId) {
      toast.error("API Key e Project ID são obrigatórios");
      return;
    }
    saveConfig(config);
    toast.success("Credenciais salvas. Recarregando o painel...");
    setTimeout(() => window.location.reload(), 700);
  };

  return (
    <AdminLayout
      title="Configurações do Firebase"
      subtitle="Conecte o painel ao mesmo projeto Firebase do aplicativo mobile"
    >
      <div className="max-w-3xl space-y-6">
        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="size-5 text-primary" /> Credenciais do projeto
            </CardTitle>
            <CardDescription>
              As credenciais ficam salvas neste navegador e são usadas para Authentication e
              Firestore.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className="space-y-2">
                <Label htmlFor={f.key}>{f.label}</Label>
                <Input
                  id={f.key}
                  value={config[f.key]}
                  placeholder={f.placeholder}
                  onChange={(e) => setConfig({ ...config, [f.key]: e.target.value })}
                />
              </div>
            ))}
            <div className="sm:col-span-2 flex flex-wrap gap-3 pt-2">
              <Button variant="brand" onClick={handleSave}>
                <Save className="size-4" /> Salvar e conectar
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  clearConfig();
                  setConfig(emptyConfig);
                  toast.success("Credenciais removidas");
                  setTimeout(() => window.location.reload(), 700);
                }}
              >
                <Trash2 className="size-4" /> Limpar
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle>Coleções esperadas no Firestore</CardTitle>
            <CardDescription>
              O painel lê e escreve nas mesmas coleções do aplicativo mobile.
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
