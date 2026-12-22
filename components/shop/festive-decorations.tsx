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
        size: 2.5 + Math.random() * 4.5,
        duration: 9 + Math.random() * 11,
        delay: -Math.random() * 20,
        opacity: 0.35 + Math.random() * 0.55,
        drift: Math.random() * 80 - 40,
      })),
    []
  );

  const bulbs = useMemo(
    () =>
      Array.from({ length: BULBS }, (_, i) => ({
        id: i,
        color: BULB_COLORS[i % BULB_COLORS.length],
        delay: (i % 5) * 0.24,
      })),
    []
  );

  if (!enabled) return null;

  return (
    <>
      {/* Guirlande lumineuse sous le bandeau d'annonce */}
      <div
        aria-hidden
        className="flex justify-between gap-1 overflow-hidden bg-navy-900 px-3 py-1.5"
      >
        {bulbs.map((b) => (
          <span
            key={b.id}
            className="festive-bulb h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2"
            style={{
              backgroundColor: b.color,
              color: b.color,
              animationDelay: `${b.delay}s`,
            }}
          />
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
            className="festive-flake absolute -top-3 rounded-full bg-white"
            style={
              {
                left: `${f.left}%`,
                width: f.size,
                height: f.size,
                opacity: f.opacity,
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
