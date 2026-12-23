import { auth } from "@/auth";
import { SITE_NAME } from "@/lib/constants";
import { deliverVerbose, shell } from "@/lib/email";
import { getEmailConfig } from "@/lib/settings";
import { NextResponse } from "next/server";

// GET /api/admin/test-email?to=x@y.z — envoie un email de test avec le
// transport configuré et renvoie le détail (transport, succès, erreur).
export async function GET(req: Request) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }

  const cfg = await getEmailConfig();
  const to =
    new URL(req.url).searchParams.get("to")?.trim() || cfg.smtpUser;
  if (!to) {
    return NextResponse.json(
      { ok: false, error: "Aucun destinataire" },
      { status: 400 }
    );
  }

  const html = shell(`
    <h1 style="margin:0 0 12px;font-size:20px;color:#1B1F5C">Test réussi ✅</h1>
    <p style="margin:0">Si vous lisez cet email, l'envoi depuis la boutique
    est correctement configuré.</p>`);

  const r = await deliverVerbose(cfg, to, `Email de test — ${SITE_NAME}`, html);

  const domain = cfg.smtpUser.includes("@")
    ? "***@" + cfg.smtpUser.split("@")[1]
    : cfg.smtpUser;
  return NextResponse.json({
    ...r,
    transport: cfg.smtpUser && cfg.smtpPass ? "smtp" : cfg.resendApiKey ? "resend" : "aucun",
    smtp: `${cfg.smtpHost}:${cfg.smtpPort}`,
    user: domain,
  });
}
