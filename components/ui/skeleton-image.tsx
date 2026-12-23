"use client";

import Image, { type ImageProps } from "next/image";
import { useLayoutEffect, useRef } from "react";

// Image avec squelette de chargement : un voile animé recouvre la zone
// tant que la photo n'est pas arrivée — les grilles ne "sautent" plus.
// À utiliser dans un conteneur `relative` avec `fill`.
// L'image est visible dans le HTML (SSR) : l'état « en chargement »
// n'est posé que par le JS — sans JS, la photo s'affiche normalement.
export function SkeletonImage({ className = "", alt, ...props }: ImageProps) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const img = imgRef.current;
    const wrap = wrapRef.current;
    if (!img || !wrap || img.complete) return;
    wrap.classList.add("skel-pending");
  }, []);

  return (
    <span ref={wrapRef} style={{ display: "contents" }}>
      <span
        aria-hidden
        className="skel-veil absolute inset-0 animate-pulse bg-sky-100 opacity-0 transition-opacity duration-500"
      />
      <Image
        ref={imgRef}
        alt={alt}
        {...props}
        onLoad={(e) => {
          wrapRef.current?.classList.remove("skel-pending");
          props.onLoad?.(e);
        }}
        className={`${className} skel-img transition-opacity duration-500`}
      />
    </span>
  );
}
