import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Flag, RotateCcw, Save, Sliders, Star } from "lucide-react";

import { AdminGuard, AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useReachConfig, useSaveReachConfig } from "@/hooks/use-reach-config";
import {
  DEFAULT_REACH_CONFIG,
  PENALTY_FLAGS,
  PENALTY_LABEL,
  TIER_LABEL,
  type PenaltyFlag,
  type PromotionTier,
  type ReachConfig,
} from "@/lib/reach";

export const Route = createFileRoute("/algoritmo")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Algoritmo de Alcance | Painel Classificados" },
      {
        name: "description",
        content:
          "Ajuste bônus de destaque, impulsionamento e penalidades do algoritmo de alcance sem recompilar o painel.",
      },
      { property: "og:title", content: "Algoritmo de Alcance | Painel Classificados" },
      {
        property: "og:description",
        content: "Configure pontos de destaque, impulso e penalidades dos anúncios.",
      },
    ],
  }),
  component: () => (
    <AdminGuard>
      <AlgorithmPage />
    </AdminGuard>
  ),
});

const TIERS: PromotionTier[] = ["normal", "destaque", "super_destaque"];

function AlgorithmPage() {
  const { config } = useReachConfig();
  const save = useSaveReachConfig();
  const [form, setForm] = useState<ReachConfig>(config);
  const [isModified, setIsModified] = useState(false);

  // Sync state with Firestore data only when Firestore data changes AND form is not modified
  useEffect(() => {
    if (!isModified) {
      setForm(config);
    }
  }, [config, isModified]);

  const setTier = (tier: PromotionTier, value: number) => {
    console.log(`Setting tier ${tier} to ${value}`);
    setIsModified(true);
    setForm((f) => ({
      ...f,
      tierBonus: { ...f.tierBonus, [tier]: value },
    }));
  };

  const setPenalty = (flag: PenaltyFlag, value: number) => {
    console.log(`Setting penalty ${flag} to ${value}`);
    setIsModified(true);
    setForm((f) => ({
      ...f,
      penaltyPoints: { ...f.penaltyPoints, [flag]: value },
    }));
  };

  const setGeneral = (key: keyof ReachConfig, value: number) => {
    setIsModified(true);
    setForm((f) => ({ ...f, [key]: value }));
  };

  return (
    <AdminLayout
      title="Algoritmo de Alcance"
      subtitle="Ajuste bônus e penalidades em tempo real — sem recompilar o painel"
    >
      <div className="max-w-3xl space-y-6">
        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="size-5 text-primary" /> Bônus de promoção
            </CardTitle>
            <CardDescription>
              Pontos somados à pontuação de alcance conforme o nível do anúncio.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            {TIERS.map((tier) => (
              <NumberField
                key={tier}
                id={`tier-${tier}`}
                label={TIER_LABEL[tier]}
                value={form.tierBonus[tier]}
                onChange={(v) => setTier(tier, v)}
              />
            ))}
          </CardContent>
        </Card>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sliders className="size-5 text-primary" /> Impulsionamento manual
            </CardTitle>
            <CardDescription>
              Pontos concedidos a cada clique em “Impulsionar Anúncio”.
            </CardDescription>
          </CardHeader>
          <CardContent className="max-w-xs">
            <NumberField
              id="boost"
              label="Pontos por impulso"
              value={form.boostPoints}
              onChange={(v) => setGeneral("boostPoints", v)}
            />
          </CardContent>
        </Card>

        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Flag className="size-5 text-destructive" /> Penalidades e denúncias
            </CardTitle>
            <CardDescription>
              Pontos descontados por flag de moderação e por denúncias válidas.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            {PENALTY_FLAGS.map((flag) => (
              <NumberField
                key={flag}
                id={`penalty-${flag}`}
                label={PENALTY_LABEL[flag].label}
                hint={PENALTY_LABEL[flag].hint}
                value={form.penaltyPoints[flag]}
                onChange={(v) => setPenalty(flag, v)}
              />
            ))}
            <NumberField
              id="report-penalty"
              label="Desconto por denúncia"
              value={form.reportPenalty}
              onChange={(v) => setGeneral("reportPenalty", v)}
            />
            <NumberField
              id="report-max"
              label="Desconto máximo por denúncias"
              value={form.reportPenaltyMax}
              onChange={(v) => setGeneral("reportPenaltyMax", v)}
            />
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Button 
            variant="brand" 
            disabled={save.isPending} 
            onClick={() => {
              console.log("Save button clicked, sending form:", form);
              save.mutate(form, {
                onSuccess: () => setIsModified(false)
              });
            }}
          >
            <Save className="size-4 mr-2" />
            {save.isPending ? "Salvando..." : "Salvar parâmetros"}
          </Button>
          <Button 
            variant="outline" 
            onClick={() => {
              console.log("Restoring defaults");
              setIsModified(true);
              setForm(DEFAULT_REACH_CONFIG);
            }}
          >
            <RotateCcw className="size-4 mr-2" /> Restaurar padrões
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Os valores ficam salvos no Firestore (settings/reach_algorithm) e valem imediatamente para
          o painel e para o aplicativo.
        </p>
      </div>
    </AdminLayout>
  );
}

function NumberField({
  id,
  label,
  hint,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  value: number | undefined;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={0}
        value={value === undefined ? "" : value}
        onChange={(e) => {
          const raw = e.target.value;
          const v = raw === "" ? 0 : Number(raw);
          onChange(isNaN(v) ? 0 : v);
        }}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
