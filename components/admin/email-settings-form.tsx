"use client";

import { useTransition, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  sendTestEmail,
  updateEmailConfig,
} from "@/features/admin/settings-actions";
import type { EmailConfig } from "@/lib/settings";

export function EmailSettingsForm({ config }: { config: EmailConfig }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [testTo, setTestTo] = useState(config.smtpUser);
  const [testResult, setTestResult] = useState<string | null>(null);

  function sendTest() {
    startTransition(async () => {
      const r = await sendTestEmail(testTo);
      setTestResult(
        r.ok ? "Email de test envoyé — vérifiez la boîte (et les spams)." : r.error ?? "Échec"
      );
    });
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    startTransition(async () => {
      await updateEmailConfig({
        resendApiKey: String(d.get("resendApiKey") ?? ""),
        fromEmail: String(d.get("fromEmail") ?? ""),
        smtpHost: String(d.get("smtpHost") ?? ""),
        smtpPort: Number(d.get("smtpPort")) || 465,
        smtpUser: String(d.get("smtpUser") ?? ""),
        smtpPass: String(d.get("smtpPass") ?? ""),
        orderConfirmationEnabled: d.get("enabled") === "on",
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="rounded-lg border bg-sky-50/60 p-4">
        <p className="mb-3 text-sm font-medium text-navy-900">
          Envoi via Gmail (recommandé)
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="e-smtp-user" className="text-sm font-medium">
              Adresse Gmail
            </label>
            <Input
              id="e-smtp-user"
              name="smtpUser"
              type="email"
              defaultValue={config.smtpUser}
              placeholder="votre@gmail.com"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="e-smtp-pass" className="text-sm font-medium">
              Mot de passe d&apos;application
            </label>
            <Input
              id="e-smtp-pass"
              name="smtpPass"
              type="password"
              defaultValue={config.smtpPass}
              placeholder="xxxx xxxx xxxx xxxx"
              autoComplete="off"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="e-smtp-host" className="text-sm font-medium">
              Serveur SMTP
            </label>
            <Input
              id="e-smtp-host"
              name="smtpHost"
              defaultValue={config.smtpHost}
              placeholder="smtp.gmail.com"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="e-smtp-port" className="text-sm font-medium">
              Port
            </label>
            <Input
              id="e-smtp-port"
              name="smtpPort"
              type="number"
              defaultValue={config.smtpPort}
              placeholder="465"
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Le mot de passe d&apos;application se crée sur
          myaccount.google.com → Sécurité → Mots de passe des applications
          (validation en 2 étapes requise). Ce n&apos;est PAS votre mot de
          passe Gmail habituel.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="e-key" className="text-sm font-medium">
            Clé API Resend <span className="font-normal text-muted-foreground">(alternative)</span>
          </label>
          <Input
            id="e-key"
            name="resendApiKey"
            type="password"
            defaultValue={config.resendApiKey}
            placeholder="re_xxxxxxxxxxxx"
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="e-from" className="text-sm font-medium">
            Adresse d&apos;expédition
          </label>
          <Input
            id="e-from"
            name="fromEmail"
            type="email"
            defaultValue={config.fromEmail}
            placeholder="boutique@votre-domaine.com"
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          name="enabled"
          defaultChecked={config.orderConfirmationEnabled}
          className="h-4 w-4 accent-navy-900"
        />
        Envoyer un email de confirmation au client à chaque commande (s&apos;il
        a renseigné un email)
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={pending}
          className="bg-navy-900 text-white hover:bg-navy-700"
        >
          {pending ? "Enregistrement…" : saved ? "Enregistré ✓" : "Enregistrer"}
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 border-t pt-4">
        <div className="flex min-w-52 flex-1 flex-col gap-1.5">
          <label htmlFor="e-test" className="text-sm font-medium">
            Tester l&apos;envoi
          </label>
          <Input
            id="e-test"
            type="email"
            value={testTo}
            onChange={(e) => setTestTo(e.target.value)}
            placeholder="destinataire@email.com"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={pending || !testTo}
          onClick={sendTest}
        >
          {pending ? "Envoi…" : "Envoyer un test"}
        </Button>
        {testResult && (
          <p className="w-full text-sm text-muted-foreground">{testResult}</p>
        )}
      </div>
    </form>
  );
}
