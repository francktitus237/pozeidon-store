"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Smartphone,
  XCircle,
} from "lucide-react";

// Écran d'attente du paiement en ligne (Fapshi) sur la page de
// confirmation : le client voit « confirmez sur votre téléphone » pendant
// que le serveur interroge Fapshi toutes les 5 s (3 min max), puis le
// résultat en direct — payé, échoué ou expiré.
const MAX_POLLS = 36; // 36 × 5 s = 3 min

const RESULTS: Record<
  string,
  { text: string; hint: string; className: string }
> = {
  paid: {
    text: "Paiement confirmé !",
    hint: "Votre commande est validée et payée. Merci pour votre achat.",
    className: "border-stock-in/40 bg-stock-in/10 text-stock-in",
  },
  failed: {
    text: "Le paiement a échoué",
    hint: "Solde insuffisant ou demande refusée. Votre commande reste enregistrée — contactez-nous sur WhatsApp pour la régler.",
    className: "border-stock-out/30 bg-stock-out/10 text-stock-out",
  },
  expired: {
    text: "La demande a expiré",
    hint: "Vous n'avez pas confirmé à temps. Votre commande reste enregistrée — contactez-nous sur WhatsApp pour la régler.",
    className: "border-stock-out/30 bg-stock-out/10 text-stock-out",
  },
};

export function PaymentStatus({ orderNumber }: { orderNumber: string }) {
  const [status, setStatus] = useState("pending");
  const [elapsed, setElapsed] = useState(0);
  const polls = useRef(0);

  useEffect(() => {
    const tick = setInterval(() => setElapsed((s) => s + 1), 1000);
    const timer = setInterval(async () => {
      polls.current += 1;
      if (polls.current > MAX_POLLS) {
        clearInterval(timer);
        return;
      }
      try {
        const res = await fetch(
          `/api/paiements/statut?numero=${encodeURIComponent(orderNumber)}`
        );
        const json = (await res.json()) as { status?: string };
        if (json.status && json.status !== "none" && json.status !== "pending") {
          setStatus(json.status);
          clearInterval(timer);
          clearInterval(tick);
        }
      } catch {
        // réseau intermittent — on retente au prochain tick
      }
    }, 5000);
    return () => {
      clearInterval(timer);
      clearInterval(tick);
    };
  }, [orderNumber]);

  if (status === "pending") {
    const mm = String(Math.floor(elapsed / 60)).padStart(1, "0");
    const ss = String(elapsed % 60).padStart(2, "0");
    return (
      <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 p-6 text-center">
        <span className="relative flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-sky-400/40" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-navy-900 text-white">
            <Smartphone className="h-7 w-7" />
          </span>
        </span>
        <div>
          <p className="font-semibold text-navy-900">
            En attente de votre confirmation
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Une demande de paiement a été envoyée sur votre téléphone.
            <br />
            Composez votre code PIN pour valider.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>
            Vérification en cours… {mm}:{ss}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Ne fermez pas cette page — la confirmation est automatique.
        </p>
      </div>
    );
  }

  const r = RESULTS[status] ?? RESULTS.failed;
  const Icon = status === "paid" ? CheckCircle2 : XCircle;
  return (
    <div
      className={`mt-6 flex flex-col items-center gap-2 rounded-xl border p-6 text-center ${r.className}`}
    >
      <Icon className="h-12 w-12" />
      <p className="font-semibold">{r.text}</p>
      <p className="text-sm opacity-90">{r.hint}</p>
    </div>
  );
}
