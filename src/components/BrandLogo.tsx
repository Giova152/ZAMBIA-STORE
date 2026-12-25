import React from "react";

interface BrandLogoProps {
  storeName?: string;
  variant?: "dark" | "light";
  compact?: boolean;
}

/**
 * Logo vectoriel officiel ZAMBIA STORE :
 * Monogramme géométrique Z taillé dans un cadre losange/atelier avec filet cuivre,
 * accompagné du wordmark typographique espacé.
 */
export function BrandLogo({
  storeName = "ZAMBIA STORE",
  variant = "dark",
  compact = false,
}: BrandLogoProps) {
  const isLight = variant === "light";
  const strokeMain = isLight ? "#FFFFFF" : "#0A0A0B";
  const textClass = isLight ? "text-white" : "text-zinc-950";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Architectural octagon / diamond frame */}
        <path
          d="M11 3H25L33 11V25L25 33H11L3 25V11L11 3Z"
          stroke={strokeMain}
          strokeWidth="2"
        />
        {/* Sculpted Z monogram */}
        <path
          d="M11.5 12H24.5L11.5 24H24.5"
          stroke={strokeMain}
          strokeWidth="2.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* Signature Zambia Copper accent bar */}
        <line
          x1="14"
          y1="18"
          x2="22"
          y2="18"
          stroke="#C86D3B"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display text-sm font-bold uppercase tracking-[0.22em] sm:text-base ${textClass}`}
      >
        {storeName}
      </span>
    </span>
  );
}
