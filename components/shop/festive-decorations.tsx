"use client";

// Décorations de fin d'année : neige qui tombe + guirlande lumineuse.
// Activées automatiquement du 15 décembre au 6 janvier, invisibles sinon.
// Désactivées si l'utilisateur préfère réduire les animations.

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";

const FLAKES = 50;
const BULBS = 28;
const BULB_COLORS = ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#ec4899"];
const FIREWORK_DOTS = 10;
const FIREWORK_COLORS = ["#fbbf24", "#f59e0b", "#ffffff", "#f472b6"];

function inFestiveSeason(d = new Date()) {
  const month = d.getMonth(); // 0 = janvier, 11 = décembre
  const day = d.getDate();
  return (month === 11 && day >= 15) || (month === 0 && day <= 6);
}

// Black Friday : du vendredi qui suit le 4e jeudi de novembre
// (Thanksgiving US) jusqu'au Cyber Monday — 4 jours, chaque année.
function inBlackFriday(d = new Date()) {
  if (d.getMonth() !== 10) return false;
  const y = d.getFullYear();
  const first = new Date(y, 10, 1);
  const offset = (4 - first.getDay() + 7) % 7; // 4 = jeudi
  const thanksgiving = 1 + offset + 21; // 4e jeudi
  const day = d.getDate();
  return day >= thanksgiving + 1 && day <= thanksgiving + 4;
}

// Message commercial selon la date — pensé e-commerce :
// urgence livraison avant Noël, puis vœux de fin d'année.
function festiveMessage(d = new Date()): string | null {
  const m = d.getMonth();
  const day = d.getDate();
  const year = d.getFullYear();
  if (m === 11 && day < 22) {
    const left = 22 - day;
    return `🎁 Noël : commandez avant le 22/12 à 18 h pour être livré sous le sapin — plus que ${left} jour${left > 1 ? "s" : ""} !`;
  }
  if (m === 11 && day <= 24) {
    return "🎄 Dernières heures : commandez avant 18 h pour une livraison avant Noël !";
  }
  if (m === 11 && day === 25) {
    return "🎄 Toute l'équipe Pozeidon Engineering vous souhaite un Joyeux Noël !";
  }
  if (m === 11) {
    return "🎆 Bonnes fêtes de fin d'année — la boutique reste ouverte pour vos commandes.";
  }
  if (m === 0 && day === 1) {
    return `🎆 Bonne année ${year} ! Meilleurs vœux de la part de Pozeidon Engineering.`;
  }
  return `✨ Bonne année ${year} — merci pour votre confiance, la boutique est ouverte.`;
}

// Badge saisonnier sur les fiches produits : « Black Friday » en
// novembre, « Idée cadeau » pendant la période de Noël.
export function GiftBadge() {
  const [mode, setMode] = useState<"bf" | "gift" | null>(null);
  useEffect(
    () => setMode(inBlackFriday() ? "bf" : inFestiveSeason() ? "gift" : null),
    []
  );
  if (!mode) return null;
  return mode === "bf" ? (
    <Badge className="bg-neutral-950 text-amber-400 hover:bg-neutral-950">
      ⚡ Black Friday
    </Badge>
  ) : (
    <Badge className="bg-red-600 text-white hover:bg-red-600">
      🎁 Idée cadeau
    </Badge>
  );
}

// Chapeau de Noël posé sur le logo — saison Noël uniquement
// (retiré dès le 26/12 : les vœux du Nouvel An restent sobres).
export function SantaHat() {
  const [show, setShow] = useState(false);
  useEffect(
    () => setShow(inFestiveSeason() && !isNewYearPeriod()),
    []
  );
  if (!show) return null;
  return (
    <span
      aria-hidden
      className="absolute -top-2 left-1/2 -translate-x-1/2 -rotate-12 drop-shadow-md"
    >
      <svg width="30" height="26" viewBox="0 0 32 30" fill="none">
        {/* bonnet rouge tombant vers la droite */}
        <path
          d="M5 21 C5 11 12 4 22 5 C26 5.5 28 8 27 11 C23 9 17 11 14 21 Z"
          fill="#dc2626"
        />
        {/* pli du bonnet */}
        <path
          d="M14 21 C17 11 23 9 27 11 L25 14 C22 13 18 15 16 21 Z"
          fill="#b91c1c"
        />
        {/* pompon blanc */}
        <circle cx="27" cy="10" r="4" fill="#ffffff" stroke="#e2e8f0" />
        {/* bordure blanche */}
        <rect x="1" y="19" width="20" height="9" rx="4.5" fill="#ffffff" stroke="#e2e8f0" />
      </svg>
    </span>
  );
}

// Période « Nouvel An » : du 26/12 au 6/01 — style vœux élégant
// (navy + doré) au lieu du bandeau commercial de Noël.
function isNewYearPeriod(d = new Date()) {
  const m = d.getMonth();
  const day = d.getDate();
  return (m === 11 && day >= 26) || (m === 0 && day <= 6);
}

export function FestiveDecorations() {
  const [enabled, setEnabled] = useState(false);

  const [message, setMessage] = useState<string | null>(null);
  const [newYear, setNewYear] = useState(false);
  const [blackFriday, setBlackFriday] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const bf = inBlackFriday();
    setBlackFriday(bf);
    setEnabled(inFestiveSeason() && !reduced);
    setMessage(inFestiveSeason() ? festiveMessage() : null);
    setNewYear(isNewYearPeriod());
  }, []);

  // Feux d'artifice : explosions de particules pendant le Nouvel An
  const [bursts, setBursts] = useState<{ id: number; left: number; top: number }[]>([]);
  useEffect(() => {
    if (!enabled || !newYear) return;
    let id = 0;
    const spawn = () => {
      const b = {
        id: id++,
        left: 5 + Math.random() * 90,
        top: 4 + Math.random() * 40,
      };
      setBursts((s) => [...s.slice(-5), b]);
      setTimeout(
        () => setBursts((s) => s.filter((x) => x.id !== b.id)),
        1900
      );
    };
    spawn();
    const t = setInterval(spawn, 4200);
    return () => clearInterval(t);
  }, [enabled, newYear]);

  const flakes = useMemo(
    () =>
      Array.from({ length: FLAKES }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        // 1 flocon sur 4 : gros et flouté (premier plan) — les autres petits et nets
        front: i % 4 === 0,
        // flocons bleus : visibles sur fond clair — blancs : sur fond foncé
        color: i % 3 === 0 ? "#94a3b8" : "#ffffff",
        size: i % 4 === 0 ? 5 + Math.random() * 4 : 2 + Math.random() * 3,
        duration: i % 4 === 0 ? 7 + Math.random() * 5 : 12 + Math.random() * 9,
        delay: -Math.random() * 20,
        opacity: i % 4 === 0 ? 0.5 + Math.random() * 0.3 : 0.3 + Math.random() * 0.45,
        drift: Math.random() * 80 - 40,
      })),
    []
  );

  // Hauteurs de suspension alternées : l'arc rend la guirlande réaliste
  const bulbs = useMemo(
    () =>
      Array.from({ length: BULBS }, (_, i) => ({
        id: i,
        color: BULB_COLORS[i % BULB_COLORS.length],
        delay: (i % 5) * 0.24,
        stem: [3, 6, 9, 6][i % 4],
      })),
    []
  );

  // Black Friday : bandeau commercial noir/ambre seul — pas de décos.
  if (blackFriday && !enabled) {
    return (
      <div className="bg-neutral-950 px-4 py-1.5 text-center text-[13px] font-bold tracking-wide text-amber-400">
        ⚡ BLACK FRIDAY — profitez de nos offres jusqu&apos;à lundi soir !
      </div>
    );
  }

  if (!enabled) return null;

  return (
    <>
      {/* Guirlande lumineuse : fil + ampoules suspendues à hauteur variable */}
      <div
        aria-hidden
        className="flex justify-between border-t border-white/10 bg-navy-900 px-3 pb-1.5 sm:px-6"
      >
        {bulbs.map((b) => (
          <span key={b.id} className="flex flex-col items-center">
            <span
              className="w-px bg-white/25"
              style={{ height: `${b.stem}px` }}
            />
            <span
              className="festive-bulb h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5"
              style={{
                backgroundColor: b.color,
                color: b.color,
                animationDelay: `${b.delay}s`,
              }}
            />
          </span>
        ))}
      </div>

      {/* Message festif : doré commercial avant Noël, navy+doré élégant pour le Nouvel An */}
      {message && (
        <div
          className={
            newYear
              ? "bg-navy-900 px-4 py-1.5 text-center text-[13px] font-semibold tracking-wide text-amber-300"
              : "bg-cta-500 px-4 py-1.5 text-center text-[13px] font-semibold text-navy-900"
          }
        >
          {message}
        </div>
      )}

      {/* Traîneau du Père Noël : saison de Noël uniquement —
          le Père Noël rentre chez lui le 26/12, place aux feux d'artifice */}
      {!newYear && (
      <div
        aria-hidden
        className="festive-sleigh pointer-events-none fixed left-0 top-[15%] z-[70] text-4xl sm:text-5xl"
      >
        {/* -scale-x-100 : les emojis regardent à gauche nativement —
            le miroir les oriente dans le sens du vol (gauche → droite),
            rennes devant et traîneau du Père Noël derrière. */}
        <span className="festive-sleigh-bob inline-flex -scale-x-100 items-end gap-0.5">
          <span>🦌</span>
          <span>🦌</span>
          <span>🛷</span>
          <span className="-ml-1">🎅</span>
        </span>
      </div>
      )}

      {/* Feux d'artifice du Nouvel An : explosions de particules dorées */}
      {newYear && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
        >
          {bursts.map((b) => (
            <div
              key={b.id}
              className="absolute"
              style={{ left: `${b.left}%`, top: `${b.top}%` }}
            >
              {Array.from({ length: FIREWORK_DOTS }, (_, d) => (
                <span
                  key={d}
                  className="firework-dot absolute h-1.5 w-1.5 rounded-full"
                  style={
                    {
                      backgroundColor:
                        FIREWORK_COLORS[b.id % 2 === 0 ? d % 2 : (d % 2) + 2],
                      color: FIREWORK_COLORS[d % FIREWORK_COLORS.length],
                      "--angle": `${d * (360 / FIREWORK_DOTS)}deg`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Neige en surcouche non interactive */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      >
        {flakes.map((f) => (
          <span
            key={f.id}
            className="festive-flake absolute -top-3 rounded-full"
            style={
              {
                left: `${f.left}%`,
                width: f.size,
                height: f.size,
                opacity: f.opacity,
                backgroundColor: f.color,
                // léger contour pour détacher le blanc sur fond clair
                boxShadow: "0 0 0 0.6px rgba(71, 85, 105, 0.4)",
                filter: f.front ? "blur(1px)" : undefined,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                "--drift": `${f.drift}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
}
