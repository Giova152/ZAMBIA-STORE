import React from "react";
import { ShieldCheck, Smartphone } from "lucide-react";

export function VisaBadge() {
  return (
    <span
      className="inline-flex h-7 items-center justify-center rounded-md border border-white/15 bg-white px-2 shadow-xs"
      title="Visa"
    >
      <svg width="34" height="12" viewBox="0 0 48 16" fill="none" aria-label="Visa">
        <path
          d="M19.4 1.2L16.3 14.8H12.7L15.8 1.2H19.4ZM34.5 10.1L36.4 4.8L37.5 10.1H34.5ZM38.5 14.8H41.8L38.9 1.2H35.9C35.2 1.2 34.6 1.6 34.3 2.2L28.9 14.8H32.7L33.5 12.6H38.1L38.5 14.8ZM29.1 10.4C29.1 6.8 24.1 6.6 24.1 5C24.1 4.5 24.6 4 25.6 3.9C26.1 3.8 27.6 3.8 29.2 4.5L29.8 1.6C28.9 1.3 27.8 1 26.4 1C22.8 1 20.3 2.9 20.3 5.6C20.3 7.6 22.1 8.7 23.5 9.4C24.9 10.1 25.4 10.5 25.4 11.1C25.4 12 24.3 12.4 23.3 12.4C21.6 12.4 20.6 11.9 19.8 11.6L19.2 14.6C20 15 21.5 15.3 23 15.3C26.8 15.3 29.1 13.4 29.1 10.4ZM11.8 1.2L6.2 14.8H2.3L0.1 3.7C0 3.1 -0.1 2.9 -0.5 2.7C0.4 2.2 1.8 1.6 2.9 1.3L5.6 11.2L8.9 1.2H11.8Z"
          fill="#1A1F71"
        />
      </svg>
    </span>
  );
}

export function MastercardBadge() {
  return (
    <span
      className="inline-flex h-7 items-center justify-center rounded-md border border-white/15 bg-white px-2 shadow-xs"
      title="Mastercard"
    >
      <svg width="26" height="16" viewBox="0 0 32 20" fill="none" aria-label="Mastercard">
        <circle cx="11.5" cy="10" r="7.5" fill="#EB001B" />
        <circle cx="20.5" cy="10" r="7.5" fill="#F79E1B" />
        <path
          d="M16 4.1C17.8 5.5 19 7.6 19 10C19 12.4 17.8 14.5 16 15.9C14.2 14.5 13 12.4 13 10C13 7.6 14.2 5.5 16 4.1Z"
          fill="#FF5F00"
        />
      </svg>
    </span>
  );
}

export function MobileMoneyBadge() {
  return (
    <span
      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/15 bg-white px-2.5 text-[10px] font-extrabold tracking-tight text-zinc-900 shadow-xs"
      title="Mobile Money"
    >
      <Smartphone className="h-3.5 w-3.5 text-copper-600" />
      <span>Mobile Money</span>
    </span>
  );
}

export function SslBadge() {
  return (
    <span
      className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-950/60 px-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300"
      title="Chiffrement SSL 256-bit"
    >
      <ShieldCheck className="h-3.5 w-3.5" />
      <span>SSL</span>
    </span>
  );
}
