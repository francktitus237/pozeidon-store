"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

// Affiche l'avancement du paiement en ligne (Fapshi) sur la page de
// confirmation : le client voit « confirmez sur votre téléphone », puis le
// résultat. Interroge /api/paiements/statut toutes les 5 s pendant 3 min.
const MAX_POLLS = 36; // 36 × 5 s = 3 min

const MESSAGES: Record<string, { text: string; className: string }> = {
  pending: {
    text: "📱 Validez le paiement sur votre téléphone (composez le code ou entrez votre PIN)…",
    className: "bg-sky-50 text-navy-900",
  },
  paid: {
    text: "Paiement confirmé ! Votre commande est validée et payée.",
    className: "bg-stock-in/15 text-stock-in",
  },
  failed: {
    text: "Le paiement a échoué. Votre commande reste enregistrée — contactez-nous sur WhatsApp pour la régler.",
    className: "bg-stock-out/10 text-stock-out",
  },
  expired: {
    text: "La demande de paiement a expiré. Votre commande reste enregistrée — contactez-nous sur WhatsApp pour la régler.",
    className: "bg-stock-out/10 text-stock-out",
  },
};

export function PaymentStatus({ orderNumber }: { orderNumber: string }) {
  const [status, setStatus] = useState("pending");
  const polls = useRef(0);

  useEffect(() => {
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
        }
      } catch {
        // réseau intermittent — on retente au prochain tick
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [orderNumber]);

  const m = MESSAGES[status] ?? MESSAGES.pending;
  const Icon =
    status === "paid" ? CheckCircle2 : status === "pending" ? Loader2 : XCircle;

  return (
    <div
      className={`mt-6 flex items-center justify-center gap-2 rounded-lg p-4 text-sm font-medium ${m.className}`}
    >
      <Icon
        className={`h-5 w-5 shrink-0 ${status === "pending" ? "animate-spin" : ""}`}
      />
      <p>{m.text}</p>
    </div>
  );
}
