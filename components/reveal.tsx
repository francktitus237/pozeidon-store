"use client";

import { useLayoutEffect, useRef } from "react";

interface Props {
  children: React.ReactNode;
  /** Délai en ms avant l'apparition */
  delay?: number;
  className?: string;
}

/**
 * Animation d'apparition au scroll (IntersectionObserver).
 * Le contenu est TOUJOURS visible dans le HTML (SSR) — la classe qui
 * cache + révèle n'est ajoutée que côté client. Sans JS ou avec un JS
 * lent, la page s'affiche immédiatement au lieu de rester blanche.
 */
export function Reveal({ children, delay = 0, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.add("reveal-init");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          el.classList.add("reveal-in");
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${className ?? ""}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
