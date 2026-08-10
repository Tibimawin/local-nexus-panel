import type { AdDoc } from "./types";

export type PromotionTier = "normal" | "destaque" | "super_destaque";

export const TIER_LABEL: Record<PromotionTier, string> = {
  normal: "Normal",
  destaque: "Destaque",
  super_destaque: "Super Destaque",
};

export type PenaltyFlag = "incompleto" | "duplicado" | "spam";

export const PENALTY_LABEL: Record<PenaltyFlag, { label: string; hint: string }> = {
  incompleto: {
    label: "Conteúdo Incompleto",
    hint: "Faltam fotos, descrição ou dados de contato.",
  },
  duplicado: {
    label: "Anúncio Duplicado",
    hint: "Mesmo anúncio publicado mais de uma vez.",
  },
  spam: {
    label: "Spam / Suspeito",
    hint: "Conteúdo enganoso, golpe ou fora das regras.",
  },
};

/** Parâmetros ajustáveis do algoritmo de alcance (editáveis no painel). */
export type ReachConfig = {
  tierBonus: Record<PromotionTier, number>;
  boostPoints: number;
  penaltyPoints: Record<PenaltyFlag, number>;
  reportPenalty: number;
  reportPenaltyMax: number;
};

export const DEFAULT_REACH_CONFIG: ReachConfig = {
  tierBonus: { normal: 0, destaque: 20, super_destaque: 40 },
  boostPoints: 30,
  penaltyPoints: { incompleto: 10, duplicado: 40, spam: 60 },
  reportPenalty: 4,
  reportPenaltyMax: 20,
};

let current: ReachConfig = DEFAULT_REACH_CONFIG;

export function getReachConfig(): ReachConfig {
  return current;
}

/** Aplica valores salvos no servidor (mescla com os padrões). */
export function setReachConfig(partial?: Partial<ReachConfig> | null) {
  current = mergeReachConfig(partial);
  return current;
}

export function mergeReachConfig(partial?: Partial<ReachConfig> | null): ReachConfig {
  const d = DEFAULT_REACH_CONFIG;
  return {
    tierBonus: { ...d.tierBonus, ...(partial?.tierBonus ?? {}) },
    boostPoints: partial?.boostPoints ?? d.boostPoints,
    penaltyPoints: { ...d.penaltyPoints, ...(partial?.penaltyPoints ?? {}) },
    reportPenalty: partial?.reportPenalty ?? d.reportPenalty,
    reportPenaltyMax: partial?.reportPenaltyMax ?? d.reportPenaltyMax,
  };
}

export const PENALTY_FLAGS: PenaltyFlag[] = ["incompleto", "duplicado", "spam"];

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** Nível de promoção do anúncio (compatível com o campo antigo isPromoted). */
export function getTier(ad: AdDoc): PromotionTier {
  if (ad.promotionTier) return ad.promotionTier;
  return ad.isPromoted ? "destaque" : "normal";
}

/** Pontuação base (0-60) vinda da qualidade e do engajamento do anúncio. */
export function baseScore(ad: AdDoc): number {
  let score = 20;
  const photos = ad.photos?.length ?? 0;
  if (photos >= 1) score += 5;
  if (photos >= 3) score += 5;
  if ((ad.description?.length ?? 0) >= 120) score += 5;
  if (ad.whatsapp) score += 5;
  if (!ad.isQuoteOnly && (ad.price ?? 0) > 0) score += 5;
  score += Math.min(10, (ad.viewsCount ?? 0) / 20);
  score += Math.min(5, (ad.whatsappClicksCount ?? 0) / 2);
  return score;
}

export function penaltyPoints(ad: AdDoc, config: ReachConfig = current): number {
  const flags = (ad.penaltyFlags ?? []) as PenaltyFlag[];
  return PENALTY_FLAGS.filter((f) => flags.includes(f)).reduce(
    (sum, f) => sum + (config.penaltyPoints[f] ?? 0),
    0,
  );
}

/** Pontuação final de alcance (0-100). */
export function computeReach(ad: AdDoc, config: ReachConfig = current): number {
  const reports = Math.min(
    config.reportPenaltyMax,
    (ad.reportsCount ?? 0) * config.reportPenalty,
  );
  return clamp(
    baseScore(ad) +
      (config.tierBonus[getTier(ad)] ?? 0) +
      (ad.boostPoints ?? 0) -
      penaltyPoints(ad, config) -
      reports,
  );
}

export function reachTone(score: number): "success" | "primary" | "warning" | "destructive" {
  if (score >= 75) return "success";
  if (score >= 50) return "primary";
  if (score >= 25) return "warning";
  return "destructive";
}
