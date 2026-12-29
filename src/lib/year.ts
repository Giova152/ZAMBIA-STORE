"use client";

import { useEffect, useState } from "react";

/**
 * Année gravée dans le bundle au build (voir next.config.ts).
 * Sert d'état initial identique côté serveur et côté client pour éviter
 * tout décalage d'hydratation, puis l'année réelle est recalculée côté navigateur.
 */
export function getBuildYear(): number {
  const raw = process.env.NEXT_PUBLIC_BUILD_YEAR;
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  if (Number.isFinite(parsed) && parsed >= 2000 && parsed <= 2999) {
    return parsed;
  }
  return new Date().getFullYear();
}

/**
 * Retourne l'année en cours et se met à jour automatiquement au passage
 * d'une nouvelle année (même si la page est restée ouverte ou sans redéploiement).
 */
export function useCurrentYear(): number {
  const [year, setYear] = useState<number>(() => getBuildYear());

  useEffect(() => {
    const refresh = () => {
      const now = new Date().getFullYear();
      setYear((prev) => (prev === now ? prev : now));
    };
    refresh();
    const interval = window.setInterval(refresh, 60 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  return year;
}

/**
 * Remplace le jeton `{year}` et les millésimes d'édition (2025+) par l'année courante.
 * Permet aux contenus déjà enregistrés (ex. « Vestiaire Atelier 2026 ») de suivre
 * automatiquement le passage à l'année suivante.
 */
export function formatDynamicYear(text: string, year: number): string {
  if (!text) return text;
  return text
    .replace(/\{year\}/gi, String(year))
    .replace(/\b20(?:2[5-9]|[3-9]\d)\b/g, String(year));
}
