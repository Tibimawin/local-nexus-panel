export type UserDoc = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  role?: "user" | "advertiser" | "admin";
  status?: "active" | "blocked";
  createdAt?: unknown;
};

export type AdvertiserDoc = {
  id: string;
  userId?: string;
  professionalName?: string;
  companyName?: string;
  cpfCnpj?: string;
  description?: string;
  whatsapp?: string;
  city?: string;
  stateUf?: string;
  neighborhood?: string;
  coverageArea?: string;
  planName?: string;
  status?: "active" | "blocked";
  avatarOrLogoUrl?: string;
  avatarUrl?: string;
  documentUrl?: string;
  isVerified?: boolean;
  verificationStatus?: "pending" | "verified" | "unverified";
};

export type AdStatus = "ativo" | "aguardando_aprovacao" | "pausado" | "rejeitado" | "excluido";

export type AdDoc = {
  id: string;
  advertiserId?: string;
  advertiserName?: string;
  title?: string;
  description?: string;
  categoryId?: string;
  categoryName?: string;
  subcategory?: string;
  price?: number;
  isQuoteOnly?: boolean;
  city?: string;
  stateUf?: string;
  stateName?: string | undefined;
  neighborhood?: string;
  whatsapp?: string;
  photos?: string[];
  status?: AdStatus;
  rejectionReason?: string;
  isPromoted?: boolean;
  promotionTier?: "normal" | "destaque" | "super_destaque";
  boostPoints?: number;
  penaltyFlags?: string[];
  reportsCount?: number;
  reachScore?: number;
  viewsCount?: number;

  whatsappClicksCount?: number;
  createdAt?: unknown;
};

export type CategoryDoc = {
  id: string;
  name?: string;
  icon?: string;
  order?: number;
  status?: "active" | "hidden";
  subcategories?: string[];
};

export type SubscriptionDoc = {
  id: string;
  advertiserId?: string;
  planId?: string;
  planName?: string;
  startDate?: unknown;
  expirationDate?: unknown;
  status?: "ACTIVE" | "EXPIRED" | "PENDING_PAYMENT";
};

export type PaymentDoc = {
  id: string;
  advertiserId?: string;
  planId?: string;
  amount?: number;
  paymentMethod?: string;
  asaasPaymentId?: string;
  status?: "RECEIVED" | "CONFIRMED" | "PENDING";
  createdAt?: unknown;
};

export type ReviewDoc = {
  id: string;
  userId?: string;
  userName?: string;
  advertiserId?: string;
  adId?: string;
  rating?: number;
  comment?: string;
  replyFromAdvertiser?: string;
  status?: "published" | "hidden";
  createdAt?: unknown;
};

export type ReportDoc = {
  id: string;
  adId?: string;
  adTitle?: string;
  advertiserId?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  userAvatarUrl?: string;
  reason?: string;
  details?: string;
  status?: "pending" | "in_review" | "reviewed" | "dismissed";
  resolutionReason?: string;
  createdAt?: unknown;
};

export type PlanBenefits = {
  verifiedBadge?: boolean;
  highlightedSearch?: boolean;
  unlimitedPhotos?: boolean;
  prioritySupport?: boolean;
  noAds?: boolean;
  analyticsStats?: boolean;
  mapVisibility?: boolean;
  searchPriority?: boolean;
  completeReports?: boolean;
};

export type PlanDoc = {
  id: string;
  name?: string;
  price?: number;
  durationDays?: number;
  adsLimit?: number;
  photosLimit?: number;
  benefits?: PlanBenefits;
  isActive?: boolean;
  order?: number;
};

export type NotificationDoc = {
  id: string;
  title?: string;
  body?: string;
  type?: "alert" | "offer" | "update";
  audience?: "all" | "individual";
  targetUserId?: string;
  targetUserName?: string;

  sentBy?: string;
  createdAt?: unknown;
};

export type NotificationTemplateDoc = {
  id: string;
  name?: string;
  title?: string;
  body?: string;
  type?: "alert" | "offer" | "update";
  variables?: string[];
  createdAt?: unknown;
};

