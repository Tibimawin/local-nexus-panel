import type { AdDoc } from "./types";

export type PromotionTier = "normal" | "destaque" | "super_destaque";

export const TIER_LABEL: Record<PromotionTier, string> = {
  normal: "Normal",
  destaque: "Destaque",
  super_destaque: "Super Destaque",
};

export const TIER_BONUS: Record<PromotionTier, number> = {
  normal: 0,
  destaque: 20,
  super_destaque: 40,
};

export const BOOST_POINTS = 30;

export type PenaltyFlag = "incompleto" | "duplicado" | "spam";

export const PENALTIES: { flag: PenaltyFlag; label: string; points: number; hint: string }[] = [
  {
    flag: "incompleto",
    label: "Conteúdo Incompleto",
    points: 10,
    hint: "Faltam fotos, descrição ou dados de contato.",
  },
  {
    flag: "duplicado",
    label: "Anúncio Duplicado",
    points: 40,
    hint: "Mesmo anúncio publicado mais de uma vez.",
  },
  {
    flag: "spam",
    label: "Spam / Suspeito",
    points: 60,
    hint: "Conteúdo enganoso, golpe ou fora das regras.",
  },
];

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

export function penaltyPoints(ad: AdDoc): number {
  const flags = ad.penaltyFlags ?? [];
  return PENALTIES.filter((p) => flags.includes(p.flag)).reduce((sum, p) => sum + p.points, 0);
}

/** Pontuação final de alcance (0-100). */
export function computeReach(ad: AdDoc): number {
  const reports = Math.min(20, (ad.reportsCount ?? 0) * 4);
  return clamp(
    baseScore(ad) + TIER_BONUS[getTier(ad)] + (ad.boostPoints ?? 0) - penaltyPoints(ad) - reports,
  );
}

export function reachTone(score: number): "success" | "primary" | "warning" | "destructive" {
  if (score >= 75) return "success";
  if (score >= 50) return "primary";
  if (score >= 25) return "warning";
  return "destructive";
}
