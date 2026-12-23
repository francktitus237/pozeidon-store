// Emails transactionnels — deux transports, jamais bloquants.
// 1) SMTP (Gmail ou autre) si identifiants configurés dans Réglages.
// 2) Resend (API REST) si une clé est configurée.
// Erreurs loguées seulement : un email ne doit jamais faire échouer
// une commande ou une action admin.

import nodemailer from "nodemailer";
import { formatPrice, SITE_NAME } from "@/lib/constants";
import { getEmailConfig, type EmailConfig } from "@/lib/settings";
import { getBaseUrl } from "@/lib/site";

// SMTP si identifiants renseignés, sinon Resend si clé présente.
async function deliver(
  cfg: EmailConfig,
  to: string,
  subject: string,
  html: string
): Promise<boolean> {
  const r = await deliverVerbose(cfg, to, subject, html);
  return r.ok;
}

// Même envoi mais avec le détail de l'erreur — utilisé par le bouton
// « Envoyer un test » des Réglages pour diagnostiquer un échec.
export async function deliverVerbose(
  cfg: EmailConfig,
  to: string,
  subject: string,
  html: string
): Promise<{ ok: boolean; error?: string }> {
  if (cfg.smtpUser && cfg.smtpPass) return smtp(cfg, to, subject, html);
  if (cfg.resendApiKey)
    return resend(cfg.resendApiKey, cfg.fromEmail, to, subject, html);
  return { ok: false, error: "Aucun transport configuré (ni SMTP ni Resend)" };
}

// Envoi lié aux commandes : dépend de l'interrupteur admin.
async function send(to: string, subject: string, html: string) {
  const cfg = await getEmailConfig();
  if (!cfg.orderConfirmationEnabled) return false;
  return deliver(cfg, to, subject, html);
}

// Envoi marketing (newsletter, alertes stock) : dépend du transport seul,
// pas de l'interrupteur des emails de commande.
export async function sendMarketing(
  to: string,
  subject: string,
  html: string
) {
  try {
    const cfg = await getEmailConfig();
    return await deliver(cfg, to, subject, html);
  } catch {
    return false;
  }
}

async function smtp(
  cfg: EmailConfig,
  to: string,
  subject: string,
  html: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const transport = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpPort === 465,
      auth: {
        user: cfg.smtpUser,
        // Gmail affiche le mot de passe d'application avec des espaces —
        // les supprimer évite tout échec de copier-coller.
        pass: cfg.smtpPass.replace(/\s+/g, ""),
      },
    });
    await transport.sendMail({
      // Gmail impose l'expéditeur = compte authentifié.
      from: `${SITE_NAME} <${cfg.smtpUser}>`,
      to,
      subject,
      html,
    });
    return { ok: true };
  } catch (err) {
    console.error("[email] smtp error", err);
    return { ok: false, error: `SMTP ${cfg.smtpHost}:${cfg.smtpPort} — ${err instanceof Error ? err.message : String(err)}` };
  }
}

async function resend(
  apiKey: string,
  fromEmail: string,
  to: string,
  subject: string,
  html: string
) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${SITE_NAME} <${fromEmail}>`,
      to: [to],
      subject,
      html,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    console.error("[email] resend error", res.status, body);
    return { ok: false, error: `Resend ${res.status} — ${body.slice(0, 200)}` };
  }
  return { ok: true };
}

// Gabarit responsive — tableau 600px (standard email), carte blanche
// sur fond gris, en-tête navy + pied de page avec contacts.
export function shell(inner: string) {
  const base = getBaseUrl();
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${SITE_NAME}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;-webkit-text-size-adjust:100%">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(27,31,92,.08)">

  <tr><td style="background:#1B1F5C;padding:20px 28px">
    <p style="margin:0;font-family:Arial,sans-serif;font-size:18px;font-weight:bold;color:#ffffff;letter-spacing:.5px">🔱 ${SITE_NAME}</p>
    <p style="margin:4px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#93c5fd">High-Tech &amp; Internet Starlink — Cameroun</p>
  </td></tr>

  <tr><td style="padding:28px;font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1f2937">
    ${inner}
  </td></tr>

  <tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px">
    <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#64748b;text-align:center">
      ${SITE_NAME} · Douala, Cameroun<br>
      <a href="${base}" style="color:#0284c7;text-decoration:none">${base.replace(/^https?:\/\//, "")}</a>
      · <a href="${base}/contact" style="color:#0284c7;text-decoration:none">Nous contacter</a>
    </p>
    <p style="margin:10px 0 0;font-family:Arial,sans-serif;font-size:10px;color:#94a3b8;text-align:center">
      Starlink® est une marque déposée de SpaceX. ${SITE_NAME} est un revendeur indépendant.
    </p>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>`;
}

export interface OrderEmailPayload {
  number: string;
  customerName: string;
  email: string;
  city: string;
  district: string;
  total: number;
  deliveryFee: number;
  items: { name: string; price: number; quantity: number }[];
  paymentLabel: string;
}

export async function sendOrderConfirmationEmail(order: OrderEmailPayload) {
  try {
    const base = getBaseUrl();
    const itemRows = order.items
      .map(
        (i) =>
          `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;font-size:14px">${i.name} × ${i.quantity}</td>` +
          `<td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;font-size:14px;white-space:nowrap">${formatPrice(i.price * i.quantity)}</td></tr>`
      )
      .join("");

    const html = shell(`
        <h1 style="margin:0 0 12px;font-size:20px;color:#1B1F5C">Merci pour votre commande, ${order.customerName.split(" ")[0]} !</h1>
        <p style="margin:0 0 16px">Votre commande <strong>${order.number}</strong> a bien été enregistrée.
        ${SITE_NAME} vous contactera pour la livraison à <strong>${order.district}, ${order.city}</strong>.</p>
        <table style="width:100%;border-collapse:collapse">${itemRows}</table>
        <p style="margin:16px 0 0;font-size:14px">Livraison : ${order.deliveryFee === 0 ? "gratuite" : formatPrice(order.deliveryFee)}<br/>
        <strong style="font-size:16px">Total : ${formatPrice(order.total)}</strong><br/>Paiement : ${order.paymentLabel}</p>
        <p style="margin:20px 0 0;text-align:center">
          <a href="${base}/compte" style="display:inline-block;background:#1B1F5C;color:#ffffff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px">Suivre ma commande</a>
        </p>
        <p style="margin:16px 0 0;font-size:12px;color:#64748b;text-align:center">Numéro ${order.number} + votre numéro de téléphone.</p>`);

    await send(
      order.email,
      `Commande ${order.number} confirmée — ${SITE_NAME}`,
      html
    );
  } catch (err) {
    console.error("[email] order confirmation failed", err);
  }
}

export interface OrderStatusEmailPayload {
  number: string;
  customerName: string;
  email: string;
  city: string;
  total: number;
  paymentLabel: string;
}

const STATUS_MESSAGES: Record<string, { subject: string; line: string }> = {
  confirmed: {
    subject: "confirmée",
    line: "est <strong>confirmée</strong> ! Nous préparons votre livraison.",
  },
  preparing: {
    subject: "en préparation",
    line: "est <strong>en préparation</strong>. Livraison très bientôt — restez joignable.",
  },
  delivered: {
    subject: "livrée",
    line: "a été <strong>livrée</strong>. Merci pour votre confiance !",
  },
  cancelled: {
    subject: "annulée",
    line: "a été <strong>annulée</strong>. Contactez-nous pour toute question ou pour commander à nouveau.",
  },
};

// Email au client quand l'admin change le statut de sa commande.
export async function sendOrderStatusEmail(
  order: OrderStatusEmailPayload,
  status: string
) {
  const tpl = STATUS_MESSAGES[status];
  if (!tpl) return;
  try {
    const base = getBaseUrl();
    const html = shell(`
        <h1 style="margin:0 0 12px;font-size:20px;color:#1B1F5C">Bonjour ${order.customerName.split(" ")[0]},</h1>
        <p style="margin:0 0 16px">Votre commande <strong>${order.number}</strong> ${tpl.line}</p>
        <p style="margin:0 0 16px;font-size:14px">Total : <strong>${formatPrice(order.total)}</strong> · Paiement : ${order.paymentLabel} · Livraison : ${order.city}</p>
        <p style="margin:20px 0 0;text-align:center">
          <a href="${base}/compte" style="display:inline-block;background:#1B1F5C;color:#ffffff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:14px">Suivre ma commande</a>
        </p>
        <p style="margin:16px 0 0;font-size:12px;color:#64748b;text-align:center">Numéro ${order.number} + votre numéro de téléphone.</p>`);

    await send(
      order.email,
      `Commande ${order.number} ${tpl.subject} — ${SITE_NAME}`,
      html
    );
  } catch (err) {
    console.error("[email] status notification failed", err);
  }
}
