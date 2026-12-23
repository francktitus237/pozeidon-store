import { db, withRetry } from "@/lib/db";
import { settings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { CONTACT } from "@/lib/constants";

// Lecture d'une ligne settings mise en cache — navigations instantanées.
// Invalidée par revalidateTag("settings") dans les actions admin.
const getSettingRow = unstable_cache(
  async (key: string): Promise<string | null> => {
    const row = await withRetry(() =>
      db.query.settings.findFirst({
        where: eq(settings.key, key),
      })
    );
    return row?.value ?? null;
  },
  ["setting-row"],
  { tags: ["settings"], revalidate: 60 }
);

export interface Announcement {
  text: string;
  link?: string;
  enabled: boolean;
  bg?: "navy" | "sky" | "cta";
}

const DEFAULT_ANNOUNCEMENT: Announcement = {
  text: "Ordinateurs neufs & occasion · Accessoires Starlink & informatique · Installation & maintenance · Livraison express Douala & Yaoundé",
  enabled: true,
  bg: "navy",
};

const BG_CLASS = {
  navy: "bg-navy-900",
  sky: "bg-sky-600",
  cta: "bg-cta-500",
};

export function getAnnouncementBg(bg?: Announcement["bg"]) {
  return BG_CLASS[bg ?? "navy"];
}

export async function getAnnouncement(): Promise<Announcement> {
  const value = await getSettingRow("announcement");
  if (!value) return DEFAULT_ANNOUNCEMENT;
  try {
    const parsed = JSON.parse(value) as Partial<Announcement>;
    return { ...DEFAULT_ANNOUNCEMENT, ...parsed };
  } catch {
    return DEFAULT_ANNOUNCEMENT;
  }
}

export interface CookieBanner {
  enabled: boolean;
  text: string;
  acceptLabel: string;
  declineLabel: string;
  policyLink?: string;
}

const DEFAULT_COOKIE_BANNER: CookieBanner = {
  enabled: true,
  text: "Ce site utilise des cookies pour améliorer votre expérience de navigation et mémoriser votre panier.",
  acceptLabel: "J'accepte",
  declineLabel: "Refuser",
};

export async function getCookieBanner(): Promise<CookieBanner> {
  const value = await getSettingRow("cookie_banner");
  if (!value) return DEFAULT_COOKIE_BANNER;
  try {
    const parsed = JSON.parse(value) as Partial<CookieBanner>;
    return { ...DEFAULT_COOKIE_BANNER, ...parsed };
  } catch {
    return DEFAULT_COOKIE_BANNER;
  }
}

// ── Contenu du site administrable (listes JSON dans la table settings) ──

export interface Realisation {
  city: string;
  label: string;
  image?: string;
}

const DEFAULT_REALISATIONS: Realisation[] = [
  { city: "Douala", label: "villa" },
  { city: "Kribi", label: "hôtel" },
  { city: "Bertoua", label: "ONG" },
  { city: "Yaoundé", label: "bureau" },
];

export interface Testimonial {
  name: string;
  rating: number;
  text: string;
}

const DEFAULT_TESTIMONIALS: Testimonial[] = [
  {
    name: "Marc T., Douala",
    rating: 5,
    text: "Installation faite en 3 heures, débit excellent. Équipe sérieuse.",
  },
  {
    name: "Aïcha N., Yaoundé",
    rating: 5,
    text: "Commande passée le lundi, matériel livré le mardi.",
  },
  {
    name: "ONG Sahel",
    rating: 4,
    text: "Bon conseil sur le choix du kit pour notre site isolé.",
  },
];

export interface Conseil {
  title: string;
  image?: string;
}

const DEFAULT_CONSEILS: Conseil[] = [
  {
    title: "Comment choisir un ordinateur d'occasion fiable ?",
    image: "/images/conseil-ordinateur.jpg",
  },
  {
    title: "Starlink ou fibre optique : que choisir au Cameroun ?",
    image: "/images/conseil-starlink.jpg",
  },
  {
    title: "Bien protéger son réseau WiFi à la maison",
    image: "/images/conseil-wifi.jpg",
  },
];

async function getJsonList<T>(
  key: string,
  defaults: T[]
): Promise<T[]> {
  try {
    const value = await getSettingRow(key);
    if (!value) return defaults;
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : defaults;
  } catch {
    return defaults;
  }
}

export function getRealisations(): Promise<Realisation[]> {
  return getJsonList("realisations", DEFAULT_REALISATIONS);
}

export function getTestimonials(): Promise<Testimonial[]> {
  return getJsonList("testimonials", DEFAULT_TESTIMONIALS);
}

export function getConseils(): Promise<Conseil[]> {
  return getJsonList("conseils", DEFAULT_CONSEILS);
}

// ── Coordonnées générales du site (éditables dans Réglages) ──

export interface ContactInfo {
  whatsapp: string;
  phone: string;
  address: string;
  hours: string;
}

const DEFAULT_CONTACT: ContactInfo = {
  whatsapp: CONTACT.whatsapp,
  phone: CONTACT.phone,
  address: CONTACT.address,
  hours: "Lun – Sam : 8h – 18h",
};

export async function getContact(): Promise<ContactInfo> {
  try {
    const value = await getSettingRow("contact");
    if (!value) return DEFAULT_CONTACT;
    const parsed = JSON.parse(value) as Partial<ContactInfo>;
    return { ...DEFAULT_CONTACT, ...parsed };
  } catch {
    return DEFAULT_CONTACT;
  }
}

// ── Publication sur les réseaux sociaux (éditable dans Réglages) ──
// Facebook Page et Instagram Business sont pilotés par la même API Meta
// (un seul Page Access Token longue durée).

export interface SocialConfig {
  metaAccessToken: string;
  facebookPageId: string;
  facebookEnabled: boolean;
  instagramUserId: string;
  instagramEnabled: boolean;
  // URLs publiques des profils — affichées comme icônes dans le footer
  facebookUrl: string;
  instagramUrl: string;
}

const DEFAULT_SOCIAL: SocialConfig = {
  metaAccessToken: "",
  facebookPageId: "",
  facebookEnabled: false,
  instagramUserId: "",
  instagramEnabled: false,
  facebookUrl: "",
  instagramUrl: "",
};

export async function getSocialConfig(): Promise<SocialConfig> {
  try {
    const value = await getSettingRow("social");
    if (!value) return DEFAULT_SOCIAL;
    const parsed = JSON.parse(value) as Partial<SocialConfig>;
    return { ...DEFAULT_SOCIAL, ...parsed };
  } catch {
    return DEFAULT_SOCIAL;
  }
}

// ── Statistiques de visite (éditable dans Réglages) ──
// Google Analytics 4 — gratuit. L'ID est au format "G-XXXXXXXXXX".

export interface AnalyticsConfig {
  gaId: string;
}

const DEFAULT_ANALYTICS: AnalyticsConfig = { gaId: "" };

export async function getAnalyticsConfig(): Promise<AnalyticsConfig> {
  try {
    const value = await getSettingRow("analytics");
    if (!value) return DEFAULT_ANALYTICS;
    const parsed = JSON.parse(value) as Partial<AnalyticsConfig>;
    return { gaId: typeof parsed.gaId === "string" ? parsed.gaId : "" };
  } catch {
    return DEFAULT_ANALYTICS;
  }
}

// ── Newsletter (éditable dans /gestion/newsletter) ──
// welcomeCode : code promo affiché au visiteur après inscription.

export interface NewsletterConfig {
  welcomeCode: string;
}

const DEFAULT_NEWSLETTER: NewsletterConfig = { welcomeCode: "" };

export async function getNewsletterConfig(): Promise<NewsletterConfig> {
  try {
    const value = await getSettingRow("newsletter");
    if (!value) return DEFAULT_NEWSLETTER;
    const parsed = JSON.parse(value) as Partial<NewsletterConfig>;
    return {
      welcomeCode:
        typeof parsed.welcomeCode === "string" ? parsed.welcomeCode : "",
    };
  } catch {
    return DEFAULT_NEWSLETTER;
  }
}

// ── Vidéo publicitaire de l'accueil (éditable dans Contenu du site) ──

export interface PromoVideo {
  url: string;
  title: string;
  enabled: boolean;
}

const DEFAULT_PROMO_VIDEO: PromoVideo = {
  url: "",
  title: "Découvrez nos services",
  enabled: false,
};

export async function getPromoVideo(): Promise<PromoVideo> {
  try {
    const value = await getSettingRow("promo_video");
    if (!value) return DEFAULT_PROMO_VIDEO;
    const parsed = JSON.parse(value) as Partial<PromoVideo>;
    return { ...DEFAULT_PROMO_VIDEO, ...parsed };
  } catch {
    return DEFAULT_PROMO_VIDEO;
  }
}

/** Extrait l'ID YouTube d'une URL, null si ce n'est pas du YouTube */
export function youtubeEmbedUrl(url: string): string | null {
  const m =
    url.match(/youtube\.com\/watch\?v=([\w-]{11})/) ??
    url.match(/youtu\.be\/([\w-]{11})/) ??
    url.match(/youtube\.com\/embed\/([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

// ── Configuration des paiements (éditable dans Réglages) ──

export interface PaymentConfig {
  momoEnabled: boolean;
  momoNumber: string;
  momoInstructions: string;
  orangeEnabled: boolean;
  orangeNumber: string;
  orangeInstructions: string;
  codEnabled: boolean;
  // Paiement en ligne via Fapshi : le client confirme par USSD/PIN sur son
  // téléphone au moment de la commande (Momo + Orange, une seule intégration).
  fapshiEnabled: boolean;
  fapshiApiUser: string;
  fapshiApiKey: string;
}

const DEFAULT_PAYMENTS: PaymentConfig = {
  momoEnabled: true,
  momoNumber: "",
  momoInstructions:
    "Notre équipe vous envoie le numéro marchand MTN après validation.",
  orangeEnabled: true,
  orangeNumber: "",
  orangeInstructions:
    "Notre équipe vous envoie le numéro marchand Orange après validation.",
  codEnabled: true,
  fapshiEnabled: false,
  fapshiApiUser: "",
  fapshiApiKey: "",
};

export async function getPaymentConfig(): Promise<PaymentConfig> {
  try {
    const value = await getSettingRow("payment_config");
    if (!value) return DEFAULT_PAYMENTS;
    const parsed = JSON.parse(value) as Partial<PaymentConfig>;
    return { ...DEFAULT_PAYMENTS, ...parsed };
  } catch {
    return DEFAULT_PAYMENTS;
  }
}

// ── Tarifs (éditable dans Réglages) ──
// Frais de livraison par ville + forfaits d'installation.

export interface InstallationOption {
  key: string;
  label: string;
  price: number | null; // null = sur devis
}

export interface TariffsConfig {
  deliveryCities: Record<string, number>;
  installation: InstallationOption[];
  // Villes où le paiement à la livraison est possible (là où on livre
  // soi-même). Ailleurs : paiement en ligne requis — on n'expédie jamais
  // un colis à un inconnu sans garantie.
  codCities: string[];
  // Accepter une ville hors liste : frais confirmés par WhatsApp.
  otherCityEnabled: boolean;
  // Délais affichés au client (local vs expédition hors ville).
  localDelay: string;
  otherDelay: string;
}

const DEFAULT_TARIFFS: TariffsConfig = {
  deliveryCities: {
    Douala: 0,
    "Yaoundé": 0,
    Kribi: 3000,
    Bafoussam: 3000,
    "Buéa": 3000,
    "Limbé": 3500,
    Dschang: 4000,
    Ebolowa: 4000,
    Bamenda: 5000,
    Bertoua: 5000,
    Ngaoundéré: 6000,
    Garoua: 7000,
    Maroua: 8000,
  },
  installation: [
    { key: "toiture_simple", label: "Toiture simple", price: 65000 },
    { key: "toiture_haute", label: "Toiture haute", price: 85000 },
    { key: "pose_sur_mat", label: "Pose sur mât", price: 120000 },
    { key: "site_professionnel", label: "Site professionnel", price: null },
  ],
  codCities: ["Douala", "Yaoundé"],
  otherCityEnabled: true,
  localDelay: "24 – 48 h",
  otherDelay: "3 – 5 jours ouvrables (expédition)",
};

export async function getTariffs(): Promise<TariffsConfig> {
  try {
    const value = await getSettingRow("tariffs");
    if (!value) return DEFAULT_TARIFFS;
    const parsed = JSON.parse(value) as Partial<TariffsConfig>;
    return {
      deliveryCities:
        parsed.deliveryCities && typeof parsed.deliveryCities === "object"
          ? parsed.deliveryCities
          : DEFAULT_TARIFFS.deliveryCities,
      installation: Array.isArray(parsed.installation) && parsed.installation.length
        ? parsed.installation
        : DEFAULT_TARIFFS.installation,
      codCities: Array.isArray(parsed.codCities)
        ? parsed.codCities
        : DEFAULT_TARIFFS.codCities,
      otherCityEnabled:
        parsed.otherCityEnabled ?? DEFAULT_TARIFFS.otherCityEnabled,
      localDelay: parsed.localDelay ?? DEFAULT_TARIFFS.localDelay,
      otherDelay: parsed.otherDelay ?? DEFAULT_TARIFFS.otherDelay,
    };
  } catch {
    return DEFAULT_TARIFFS;
  }
}

// ── Emails transactionnels (éditable dans Réglages) ──
// Deux transports possibles, SMTP d'abord si configuré :
// • Gmail SMTP — compte + mot de passe d'application (myaccount.google.com
//   → Sécurité → Mots de passe des applications, 2FA requis).
// • Resend — clé API gratuite (100 emails/jour), expéditeur vérifié sur
//   resend.com ou "onboarding@resend.dev" pour les tests.

export interface EmailConfig {
  resendApiKey: string;
  fromEmail: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  orderConfirmationEnabled: boolean;
}

const DEFAULT_EMAIL: EmailConfig = {
  resendApiKey: "",
  fromEmail: "onboarding@resend.dev",
  smtpHost: "smtp.gmail.com",
  smtpPort: 465,
  smtpUser: "",
  smtpPass: "",
  orderConfirmationEnabled: false,
};

export async function getEmailConfig(): Promise<EmailConfig> {
  // Les variables d'env (Dokploy) complètent la config en base :
  // pratique pour les secrets SMTP — rien à saisir dans l'admin.
  const envPort = Number(process.env.SMTP_PORT);
  const env: Partial<EmailConfig> = {
    ...(process.env.SMTP_HOST?.trim() && {
      smtpHost: process.env.SMTP_HOST.trim(),
    }),
    ...(envPort > 0 && { smtpPort: envPort }),
    ...(process.env.SMTP_USER?.trim() && {
      smtpUser: process.env.SMTP_USER.trim(),
    }),
    ...(process.env.SMTP_PASS?.trim() && {
      smtpPass: process.env.SMTP_PASS.trim(),
    }),
  };
  try {
    const value = await getSettingRow("email");
    const parsed = value
      ? (JSON.parse(value) as Partial<EmailConfig>)
      : {};
    return { ...DEFAULT_EMAIL, ...parsed, ...env };
  } catch {
    return { ...DEFAULT_EMAIL, ...env };
  }
}

// ── Assistant IA (éditable dans Réglages) ──
// Gemini — clé gratuite sur Google AI Studio (aistudio.google.com).

export interface AiConfig {
  geminiApiKey: string;
  // Modèles Gemini — les anciens (gemini-2.0-flash) sont retirés par Google.
  model: string;
  ttsModel: string;
  ttsVoice: string;
}

const DEFAULT_AI: AiConfig = {
  geminiApiKey: "",
  model: "gemini-3.5-flash-lite",
  ttsModel: "gemini-2.5-flash-preview-tts",
  ttsVoice: "Aoede",
};

export async function getAiConfig(): Promise<AiConfig> {
  try {
    const value = await getSettingRow("ai");
    const parsed = (value ? JSON.parse(value) : {}) as Partial<AiConfig>;
    return {
      // Priorité : Réglages admin ; sinon variable d'environnement GEMINI_API_KEY.
      geminiApiKey:
        typeof parsed.geminiApiKey === "string" && parsed.geminiApiKey
          ? parsed.geminiApiKey
          : (process.env.GEMINI_API_KEY ?? ""),
      model:
        typeof parsed.model === "string" && parsed.model
          ? parsed.model
          : (process.env.GEMINI_MODEL ?? DEFAULT_AI.model),
      ttsModel:
        typeof parsed.ttsModel === "string" && parsed.ttsModel
          ? parsed.ttsModel
          : (process.env.GEMINI_TTS_MODEL ?? DEFAULT_AI.ttsModel),
      ttsVoice:
        typeof parsed.ttsVoice === "string" && parsed.ttsVoice
          ? parsed.ttsVoice
          : (process.env.GEMINI_TTS_VOICE ?? DEFAULT_AI.ttsVoice),
    };
  } catch {
    return {
      ...DEFAULT_AI,
      geminiApiKey: process.env.GEMINI_API_KEY ?? "",
      model: process.env.GEMINI_MODEL ?? DEFAULT_AI.model,
      ttsModel: process.env.GEMINI_TTS_MODEL ?? DEFAULT_AI.ttsModel,
      ttsVoice: process.env.GEMINI_TTS_VOICE ?? DEFAULT_AI.ttsVoice,
    };
  }
}

// ── Comptes administrateurs (éditable dans Réglages) ──
// Les mots de passe sont stockés hachés (SHA-256 + sel), jamais en clair.

export interface AdminUser {
  id: string;
  username: string;
  passwordHash: string; // format "sel:hash"
  createdAt: string;
}

export async function readAdminUsers(): Promise<AdminUser[]> {
  try {
    const value = await getSettingRow("admin_users");
    if (!value) return [];
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as AdminUser[]) : [];
  } catch {
    return [];
  }
}

export async function getAdminUsers(): Promise<
  { id: string; username: string; createdAt: string }[]
> {
  const users = await readAdminUsers();
  // Ne jamais exposer les hash côté client
  return users.map(({ id, username, createdAt }) => ({
    id,
    username,
    createdAt,
  }));
}

export async function findAdminUser(
  username: string
): Promise<AdminUser | null> {
  const users = await readAdminUsers();
  return users.find((u) => u.username === username) ?? null;
}

export async function saveAdminUsers(users: AdminUser[]) {
  const { settings } = await import("@/lib/db/schema");
  await db
    .insert(settings)
    .values({ key: "admin_users", value: JSON.stringify(users) })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: JSON.stringify(users), updatedAt: new Date() },
    });
}
