"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { useStore } from "@/context/StoreContext";

const FAQ_ITEMS_FR = [
  {
    q: "Quels tissus et grammages utilisez-vous ?",
    a: "Nos pièces sont confectionnées en coton peigné premium de 220 g/m² à 280 g/m², lin respirant ou piqué atelier, sélectionnés pour leur tenue durable et leur confort sous climat tropical.",
  },
  {
    q: "Comment choisir la bonne coupe ou taille ?",
    a: "Chaque fiche produit propose nos coupes Classique, Col en V, Oversize ou Polo Atelier avec un guide de mensurations détaillé du XS au XXXL.",
  },
  {
    q: "Quels moyens de paiement acceptez-vous ?",
    a: "Vous pouvez régler en FCFA par Mobile Money via FeexPay (MTN, Moov, Orange, Wave selon votre pays) ou par virement bancaire UEMOA.",
  },
  {
    q: "Quels sont les délais et frais de livraison ?",
    a: "L'expédition est préparée sous 24 à 48h ouvrées. La livraison standard est à 2 000 FCFA et offerte automatiquement dès 50 000 FCFA d'achat.",
  },
  {
    q: "Comment contacter le service client ou demander un échange ?",
    a: "Notre équipe SAV vous répond sous 24h via le formulaire ci-dessous ou depuis l'espace SAV avec votre référence de commande.",
  },
];

const FAQ_ITEMS_EN = [
  {
    q: "What fabrics and weights do you use?",
    a: "Our pieces are crafted from premium combed cotton (220 gsm to 280 gsm), breathable linen, or atelier piqué, selected for lasting structure and warm-weather comfort.",
  },
  {
    q: "How do I choose the right fit or size?",
    a: "Each product page lets you pick Classic, V-Neck, Oversize, or Atelier Polo cuts with full sizing from XS to XXXL.",
  },
  {
    q: "Which payment methods do you accept?",
    a: "You can pay in FCFA via Mobile Money (FeexPay: MTN, Moov, Orange, Wave) or UEMOA bank transfer.",
  },
  {
    q: "What are the delivery times and fees?",
    a: "Orders are prepared within 24–48 business hours. Standard shipping is 2,000 FCFA and free from 50,000 FCFA.",
  },
  {
    q: "How can I contact support or request an exchange?",
    a: "Our support team replies within 24h via the contact form below or through our dedicated SAV portal.",
  },
];

export function FaqSection() {
  const { locale } = useStore();
  const isFr = locale === "fr";
  const items = isFr ? FAQ_ITEMS_FR : FAQ_ITEMS_EN;
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="bg-white py-16">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-start">
        {/* Left intro */}
        <div className="lg:col-span-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FDECE6] px-3.5 py-1.5 text-xs font-semibold text-copper-700">
            <span className="h-1.5 w-1.5 rounded-full bg-copper-600" />
            FAQ
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            {isFr ? (
              <>
                Vos <span className="text-copper-600">questions</span>
              </>
            ) : (
              <>
                Your <span className="text-copper-600">questions</span>
              </>
            )}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-600">
            {isFr
              ? "Les réponses aux questions qu'on nous pose le plus souvent."
              : "Answers to the questions we get asked most often."}
          </p>
          <Link
            href="/sav"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-obsidian-950 px-6 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-copper-600"
          >
            {isFr ? "Toutes les questions" : "All questions"}
          </Link>
        </div>

        {/* Right accordion */}
        <div className="space-y-3.5 lg:col-span-7">
          {items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl bg-white px-6 py-4 shadow-[0_10px_30px_-15px_rgba(45,25,15,0.12)] ring-1 ring-copper-500/10 transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="font-display text-sm font-semibold text-zinc-950 sm:text-base">
                    {item.q}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FDECE6] text-copper-600 transition">
                    {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                </button>
                {isOpen && (
                  <p className="mt-3 pr-10 text-xs leading-relaxed text-zinc-600 sm:text-sm">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
