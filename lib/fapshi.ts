// Intégration Fapshi — agrégateur camerounais MTN MoMo + Orange Money.
// Une seule API pour les deux : le client reçoit une demande USSD sur son
// téléphone et confirme par PIN. Doc : docs.fapshi.com.
// Le statut se récupère par polling (endpoint /payment-status) depuis la
// page de confirmation — Fapshi ne pousse pas de webhook vers les apps
// en self-hosting de façon fiable, le polling est leur méthode documentée.

import { getBaseUrl } from "@/lib/site";
import { getPaymentConfig } from "@/lib/settings";

const BASE = "https://live.fapshi.com";

interface FapshiInitResponse {
  transId?: string;
  link?: string;
  message?: string;
}

/** Le paiement en ligne est-il configuré et actif ? */
export async function fapshiConfigured(): Promise<boolean> {
  const cfg = await getPaymentConfig();
  return !!(cfg.fapshiEnabled && cfg.fapshiApiUser && cfg.fapshiApiKey);
}

// Montant minimum Fapshi = 500 FCFA. Au-delà de ~1 000 000 le mode
// "redirect" (page hébergée) est préférable à l'USSD push.
const MIN_AMOUNT = 500;

/**
 * Envoie la demande de paiement au téléphone du client (USSD push).
 * `medium` : "mobile money" (MTN) | "orange money".
 * Renvoie { transId } à poller, ou { error } à afficher au client.
 */
export async function initiatePayment(input: {
  amount: number;
  phone: string; // chiffres, ex. 690123456 — le 237 est ajouté si absent
  email?: string | null;
  name: string;
  medium: "mobile money" | "orange money";
  orderNumber: string;
}): Promise<{ transId?: string; error?: string }> {
  const cfg = await getPaymentConfig();
  if (!cfg.fapshiEnabled || !cfg.fapshiApiUser || !cfg.fapshiApiKey) {
    return { error: "Paiement en ligne non configuré." };
  }
  if (input.amount < MIN_AMOUNT) {
    return { error: "Montant trop faible pour le paiement en ligne." };
  }

  let phone = input.phone.replace(/\D/g, "");
  if (phone.length === 9) phone = `237${phone}`;

  try {
    const res = await fetch(`${BASE}/initiate-pay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apiuser: cfg.fapshiApiUser,
        apikey: cfg.fapshiApiKey,
      },
      body: JSON.stringify({
        amount: input.amount,
        phone,
        email: input.email || undefined,
        name: input.name.slice(0, 100),
        medium: input.medium,
        redirect: `${getBaseUrl()}/commande/confirmation`,
        externalId: input.orderNumber, // retrouve la commande au retour
        message: `Commande ${input.orderNumber} — Pozeidon Engineering`,
      }),
    });
    const json = (await res.json()) as FapshiInitResponse;
    if (!res.ok || !json.transId) {
      return {
        error:
          json.message ??
          "Le service de paiement n'a pas répondu, réessayez.",
      };
    }
    return { transId: json.transId };
  } catch {
    return { error: "Service de paiement injoignable, réessayez." };
  }
}

/**
 * Statut d'une transaction : SUCCESSFUL | PENDING | FAILED | EXPIRED.
 * Renvoie null si le service ne répond pas (le client retentera).
 */
export async function paymentStatus(
  transId: string
): Promise<{ status?: string } | null> {
  const cfg = await getPaymentConfig();
  if (!cfg.fapshiEnabled || !cfg.fapshiApiUser || !cfg.fapshiApiKey)
    return null;
  try {
    const res = await fetch(`${BASE}/payment-status/${transId}`, {
      headers: { apiuser: cfg.fapshiApiUser, apikey: cfg.fapshiApiKey },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { status?: string };
    return { status: json.status };
  } catch {
    return null;
  }
}
