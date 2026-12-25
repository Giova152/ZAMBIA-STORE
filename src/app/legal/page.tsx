"use client";

import React from "react";
import { useStore } from "@/context/StoreContext";

export default function LegalPage() {
  const { locale, settings } = useStore();

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-obsidian-900 sm:text-4xl">
          {locale === "fr"
            ? "Informations légales, Livraison, Retours & Confidentialité"
            : "Legal Notice, Shipping, Returns & Privacy"}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          {locale === "fr"
            ? "Conditions générales de livraison, retours, confidentialité et mentions légales de la boutique officielle ZAMBIA STORE."
            : "Official shipping, returns, privacy, and legal policies of ZAMBIA STORE."}
        </p>
      </div>

      <section id="livraison" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {locale === "fr" ? "1. Livraison & Production" : "1. Shipping & Production"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-obsidian-700">
          {locale === "fr"
            ? "Livraison standard offerte dès 80 € d'achat (4,90 € en dessous). Les délais réels d'expédition et les tarifs par zone géographique seront confirmés lors du choix du prestataire logistique et print-on-demand."
            : "Standard shipping is free from €80 (€4.90 below). Final delivery times and regional rates will be confirmed with logistics and print-on-demand partners."}
        </p>
      </section>

      <section id="retours" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {locale === "fr" ? "2. Retours & Échanges" : "2. Returns & Exchanges"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-obsidian-700">
          {locale === "fr"
            ? "Vous disposez d'une garantie 30 jours satisfait ou remboursé pour demander un échange ou un remboursement sur les pièces non personnalisées via notre formulaire SAV en indiquant la référence de commande."
            : "Non-customized garments may be returned or exchanged within 14 days via our support form using your order reference."}
        </p>
      </section>

      <section id="confidentialite" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {locale === "fr" ? "3. Confidentialité & Consentement" : "3. Privacy & Consent"}
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-obsidian-700">
          <li>
            {locale === "fr"
              ? "Aucun numéro de carte bancaire n'est jamais collecté ni stocké par ZAMBIA STORE."
              : "No payment card numbers are ever collected or stored by ZAMBIA STORE."}
          </li>
          <li>
            {locale === "fr"
              ? "L'étude de consommation lors de la commande est strictement facultative et soumise à un consentement explicite."
              : "The checkout consumer study is strictly optional and requires explicit consent."}
          </li>
          <li>
            {locale === "fr"
              ? "Vous pouvez effacer vos préférences d'affichage à tout moment depuis la page d'accueil."
              : "You can clear your explicit display preferences anytime from the home page."}
          </li>
        </ul>
      </section>

      <section id="mentions" className="card-surface p-6">
        <h2 className="font-display text-xl font-bold text-obsidian-900">
          {locale === "fr" ? "4. Mentions légales" : "4. Legal Notice"}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-700">
          {settings.storeName} — Maison textile &amp; personnalisation. Contact service client :{" "}
          <span className="font-semibold">{settings.supportEmail}</span>.
        </p>
      </section>
    </div>
  );
}
