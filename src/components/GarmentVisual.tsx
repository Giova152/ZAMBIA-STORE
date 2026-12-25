"use client";

import React from "react";
import { GarmentStyle, Product } from "@/types/store";

interface GarmentVisualProps {
  colorHex: string;
  style: GarmentStyle;
  motif?: Product["designMotif"];
  customText?: string;
  className?: string;
  compact?: boolean;
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.68;
}

export function GarmentVisual({
  colorHex,
  style,
  motif = "minimal",
  customText,
  className = "",
  compact = false,
}: GarmentVisualProps) {
  const light = isLightColor(colorHex);
  const ink = light ? "#1C1917" : "#FAF8F5";
  const strokeColor = light ? "rgba(24,24,27,0.18)" : "rgba(255,255,255,0.22)";
  const accent = colorHex.toUpperCase() === "#C86D3B" ? "#FAF8F5" : "#C86D3B";

  const isOversize = style === "oversize";
  const isVNeck = style === "col_v";
  const isPolo = style === "polo";

  // Silhouette path varies visibly by style
  const bodyPath = isOversize
    ? "M 85 48 L 122 36 Q 160 56 198 36 L 235 48 L 288 104 L 252 152 L 228 128 L 228 292 Q 160 298 92 292 L 92 128 L 68 152 L 32 104 Z"
    : "M 94 46 L 126 36 Q 160 54 194 36 L 226 46 L 274 96 L 244 136 L 220 116 L 220 288 Q 160 293 100 288 L 100 116 L 76 136 L 46 96 Z";

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-sand-100 to-sand-200/70 ${className}`}
    >
      <svg
        viewBox="0 0 320 320"
        className={compact ? "h-full w-full p-3" : "h-full w-full p-5"}
        role="img"
        aria-label={`Aperçu vêtement ${style}`}
      >
        <defs>
          <linearGradient id={`garment-shade-${style}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={light ? "0.22" : "0.14"} />
            <stop offset="50%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
          </linearGradient>
          <filter id="soft-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#111111" floodOpacity="0.12" />
          </filter>
        </defs>

        {/* Garment base */}
        <path
          d={bodyPath}
          fill={colorHex}
          stroke={strokeColor}
          strokeWidth="2"
          filter="url(#soft-shadow)"
        />
        {/* Fabric lighting overlay */}
        <path d={bodyPath} fill={`url(#garment-shade-${style})`} />

        {/* Collar details */}
        {isVNeck && (
          <path
            d="M 126 36 L 160 88 L 194 36"
            fill="none"
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinejoin="round"
          />
        )}
        {!isVNeck && !isPolo && (
          <path
            d="M 124 38 Q 160 62 196 38"
            fill="none"
            stroke={strokeColor}
            strokeWidth="4"
          />
        )}
        {isPolo && (
          <g>
            {/* Polo collar & placket */}
            <path
              d="M 122 36 L 146 66 L 160 54 L 174 66 L 198 36"
              fill={colorHex}
              stroke={strokeColor}
              strokeWidth="2.5"
            />
            <rect
              x="154"
              y="54"
              width="12"
              height="44"
              rx="3"
              fill={colorHex}
              stroke={strokeColor}
              strokeWidth="1.5"
            />
            <circle cx="160" cy="68" r="2.2" fill={ink} opacity="0.65" />
            <circle cx="160" cy="84" r="2.2" fill={ink} opacity="0.65" />
          </g>
        )}

        {/* Hem & sleeve stitching */}
        <line
          x1={isOversize ? "95" : "103"}
          y1={isOversize ? "282" : "279"}
          x2={isOversize ? "225" : "217"}
          y2={isOversize ? "282" : "279"}
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />

        {/* Validated Design Motifs */}
        {motif === "copper_crest" && (
          <g transform="translate(182, 102)">
            <rect
              x="0"
              y="0"
              width="24"
              height="24"
              rx="6"
              fill="none"
              stroke={accent}
              strokeWidth="2"
            />
            <path d="M 6 16 L 12 7 L 18 16 Z" fill={accent} />
          </g>
        )}

        {motif === "lusaka_lines" && (
          <g transform="translate(122, 128)" opacity="0.82">
            <line x1="0" y1="0" x2="76" y2="0" stroke={ink} strokeWidth="2.5" />
            <line x1="12" y1="10" x2="64" y2="10" stroke={accent} strokeWidth="2.5" />
            <line x1="22" y1="20" x2="54" y2="20" stroke={ink} strokeWidth="1.8" />
            <text
              x="38"
              y="39"
              textAnchor="middle"
              fontSize="9"
              letterSpacing="3"
              fontWeight="700"
              fill={ink}
            >
              KAFUE
            </text>
          </g>
        )}

        {motif === "emerald_patch" && (
          <g transform="translate(182, 104)">
            <circle cx="11" cy="11" r="11" fill="#1F4E43" stroke={ink} strokeWidth="1.5" />
            <text x="11" y="15" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FAF8F5">
              Z
            </text>
          </g>
        )}

        {motif === "atelier_back" && (
          <g transform="translate(115, 114)" opacity="0.88">
            <rect
              x="0"
              y="0"
              width="90"
              height="74"
              rx="4"
              fill="none"
              stroke={ink}
              strokeWidth="1.6"
            />
            <text
              x="45"
              y="26"
              textAnchor="middle"
              fontSize="11"
              letterSpacing="2.5"
              fontWeight="700"
              fill={ink}
            >
              ZAMBIA
            </text>
            <line x1="18" y1="36" x2="72" y2="36" stroke={accent} strokeWidth="2" />
            <text
              x="45"
              y="54"
              textAnchor="middle"
              fontSize="8.5"
              letterSpacing="2"
              fill={ink}
            >
              ATELIER 26
            </text>
          </g>
        )}

        {/* Optional user custom print text */}
        {customText?.trim() && (
          <g transform="translate(160, 212)">
            <rect
              x="-54"
              y="-14"
              width="108"
              height="24"
              rx="4"
              fill={light ? "rgba(24,24,27,0.06)" : "rgba(255,255,255,0.1)"}
            />
            <text
              x="0"
              y="2"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              letterSpacing="1.6"
              fill={ink}
            >
              {customText.trim().toUpperCase().slice(0, 18)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
