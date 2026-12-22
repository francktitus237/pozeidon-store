"use client";

// Décorations de fin d'année : neige qui tombe + guirlande lumineuse.
// Activées automatiquement du 15 décembre au 6 janvier, invisibles sinon.
// Désactivées si l'utilisateur préfère réduire les animations.

import { useEffect, useMemo, useState } from "react";

const FLAKES = 50;
const BULBS = 28;
const BULB_COLORS = ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#ec4899"];

function inFestiveSeason(d = new Date()) {
  const month = d.getMonth(); // 0 = janvier, 11 = décembre
  const day = d.getDate();
  return (month === 11 && day >= 15) || (month === 0 && day <= 6);
}

// Chapeau de Noël posé sur le logo — affiché uniquement en saison.
export function SantaHat() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(inFestiveSeason()), []);
  if (!show) return null;
  return (
    <span
      aria-hidden
      className="absolute -top-1.5 -left-1.5 -rotate-[24deg]"
    >
      <svg width="22" height="20" viewBox="0 0 24 22" fill="none">
        {/* pointe du bonnet */}
        <path d="M4 16 L20 16 L15 4 Z" fill="#dc2626" />
        {/* pompon */}
        <circle cx="16" cy="3.5" r="3" fill="#ffffff" />
        {/* bordure blanche du bonnet */}
        <rect x="2" y="14" width="20" height="6" rx="3" fill="#ffffff" />
      </svg>
    </span>
  );
}

export function FestiveDecorations() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    setEnabled(inFestiveSeason() && !reduced);
  }, []);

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
