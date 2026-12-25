"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Printer,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  formatDate,
  formatPrice,
  getOrderStatusLabel,
  getStyleLabel,
} from "@/lib/format";
import { ConsumerStudyAnswer, Locale, Order } from "@/types/store";

function getCongratsMessage(
  motivation: ConsumerStudyAnswer["motivation"] | undefined,
  locale: Locale
) {
  const messages: Record<
    ConsumerStudyAnswer["motivation"],
    { frTitle: string; frBody: string; enTitle: string; enBody: string }
  > = {
    style_quotidien: {
      frTitle: "Votre nouveau basique d'atelier est en route !",
      frBody:
        "Merci d'avoir choisi ZAMBIA STORE pour élever votre vestiaire quotidien. Votre pièce a été pensée pour durer saison après saison.",
      enTitle: "Your new everyday atelier piece is on its way!",
      enBody:
        "Thank you for choosing ZAMBIA STORE to elevate your daily wardrobe. Crafted to last season after season.",
    },
    cadeau: {
      frTitle: "Un cadeau unique qui fera sensation !",
      frBody:
        "Bravo pour cette attention personnalisée. Nous préparons chaque détail avec le plus grand soin pour offrir une belle surprise.",
      enTitle: "A thoughtful personalized gift!",
      enBody:
        "We're preparing every detail with extra care to make this gift unforgettable.",
    },
    qualite_matiere: {
      frTitle: "Félicitations pour votre exigence textile !",
      frBody:
        "Vous faites le choix d'un coton au grammage vérifié et d'une coupe maîtrisée. Vous sentirez la différence dès le premier porté.",
      enTitle: "Cheers to textile craftsmanship!",
      enBody:
        "You chose verified-weight cotton and tailored drape. You'll feel the difference from the very first wear.",
    },
    edition_limitee: {
      frTitle: "Bienvenue dans le cercle Capsule ZAMBIA !",
      frBody:
        "Votre sélection fait partie de nos créations validées en série maîtrisée. Merci de valoriser le design indépendant.",
      enTitle: "Welcome to the ZAMBIA Capsule circle!",
      enBody:
        "Your pick belongs to our curated limited runs. Thank you for supporting independent design.",
    },
    decouverte_marque: {
      frTitle: "Bienvenue dans la communauté ZAMBIA STORE !",
      frBody:
        "Merci pour votre confiance dès cette première découverte. Profitez du code ZAMBIA10 sur votre prochaine commande.",
      enTitle: "Welcome to the ZAMBIA STORE community!",
      enBody:
        "Thank you for trusting us on your first order. Enjoy code ZAMBIA10 on your next visit.",
    },
  };

  if (!motivation) {
    return locale === "fr"
      ? {
          title: "Félicitations pour votre commande ZAMBIA STORE !",
          body: "Votre commande est bien confirmée. Notre atelier prépare votre pièce avec le plus grand soin.",
        }
      : {
          title: "Congratulations on your ZAMBIA STORE order!",
          body: "Your order is confirmed. Our atelier is preparing your piece with care.",
        };
  }

  const m = messages[motivation];
  return {
    title: locale === "fr" ? m.frTitle : m.enTitle,
    body: locale === "fr" ? m.frBody : m.enBody,
  };
}

function getPaymentMethodLabel(method: Order["paymentMethod"], locale: Locale): string {
  const isFr = locale === "fr";
  switch (method) {
    case "stripe":
      return isFr ? "Carte bancaire (Stripe)" : "Credit / Debit Card (Stripe)";
    case "feexpay_momo":
      return isFr ? "Mobile Money (FeexPay)" : "Mobile Money (FeexPay)";
    case "bank_transfer_demo":
      return isFr ? "Virement bancaire" : "Bank Transfer";
    case "mobile_money_demo":
      return "Mobile Money";
    default:
      return isFr ? "Carte bancaire" : "Card";
  }
}

export default function ConfirmationPage() {
  const params = useParams();
  const token = String(params?.token || "");
  const { locale, settings } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/orders?token=${encodeURIComponent(token)}`);
        if (res.ok) {
          const data = await res.json();
          setOrder(data.order);
        }
      } finally {
        setLoading(false);
      }
    }
    if (token) load();
  }, [token]);

  const handleDownloadReceipt = () => {
    if (!order) return;
    const payLabel = getPaymentMethodLabel(order.paymentMethod, locale);
    const rowsHtml = order.items
      .map(
        (i) => `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e4e4e7;">
            <strong>${i.productTitle}</strong><br/>
            <span style="font-size:12px;color:#71717a;">${i.size} · ${i.colorName} · ${i.material}${
              i.customPrintText ? ` · Personnalisation : "${i.customPrintText}"` : ""
            }</span>
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #e4e4e7;text-align:center;">${i.quantity}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e4e4e7;text-align:right;font-weight:700;">${(
            (i.unitPriceCents * i.quantity) /
            100
          ).toFixed(2)} €</td>
        </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <title>Facture ${order.reference} — ${settings.storeName}</title>
</head>
<body style="font-family:Inter,system-ui,-apple-system,sans-serif;background:#f6f3ee;padding:32px 16px;color:#0a0a0b;">
  <div style="max-width:680px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden;">
    <div style="background:#0a0a0b;color:#ffffff;padding:24px 28px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:18px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;">${settings.storeName}</div>
        <div style="font-size:12px;color:#a1a1aa;margin-top:4px;">Facture / Reçu officiel</div>
      </div>
      <div style="text-align:right;font-size:12px;">
        <div style="font-weight:700;">${order.reference}</div>
        <div style="color:#a1a1aa;">${formatDate(order.createdAt, locale)}</div>
      </div>
    </div>
    <div style="padding:28px;">
      <div style="display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;margin-bottom:24px;font-size:13px;">
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#71717a;">Client</div>
          <div style="font-weight:700;margin-top:4px;">${order.customerName}</div>
          <div style="color:#52525b;">${order.customerEmail}</div>
        </div>
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#71717a;">Livraison</div>
          <div style="margin-top:4px;color:#27272a;">${order.shippingAddress.line1}${
            order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""
          }<br/>${order.shippingAddress.postalCode} ${order.shippingAddress.city}, ${
            order.shippingAddress.country
          }</div>
        </div>
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#71717a;">Paiement</div>
          <div style="font-weight:700;margin-top:4px;">${payLabel}</div>
          <div style="font-family:monospace;font-size:11px;color:#52525b;">Réf. ${order.paymentRef}</div>
          <div style="font-size:11px;color:#047857;font-weight:600;margin-top:2px;">${getOrderStatusLabel(
            order.status,
            locale
          )}</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="border-bottom:2px solid #0a0a0b;text-align:left;font-size:11px;text-transform:uppercase;color:#71717a;">
            <th style="padding:8px;">Article</th>
            <th style="padding:8px;text-align:center;">Qté</th>
            <th style="padding:8px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="margin-top:20px;margin-left:auto;max-width:260px;font-size:13px;">
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Sous-total</span><span>${(
          order.subtotalCents / 100
        ).toFixed(2)} €</span></div>
        ${
          order.discountCents > 0
            ? `<div style="display:flex;justify-content:space-between;padding:4px 0;color:#047857;"><span>Réduction</span><span>-${(
                order.discountCents / 100
              ).toFixed(2)} €</span></div>`
            : ""
        }
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Livraison</span><span>${
          order.shippingCents === 0 ? "Offerte" : `${(order.shippingCents / 100).toFixed(2)} €`
        }</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0 0;margin-top:6px;border-top:2px solid #0a0a0b;font-size:16px;font-weight:800;"><span>Total TTC</span><span>${(
          order.totalCents / 100
        ).toFixed(2)} €</span></div>
      </div>
    </div>
    <div style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 28px;font-size:11px;color:#71717a;">
      ${settings.storeName} — Merci pour votre confiance. Aucune donnée bancaire n'est stockée.
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Facture-${settings.storeName.replace(/\s+/g, "-")}-${order.reference}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm">
        Chargement de la confirmation...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card-surface p-8">
          <h1 className="font-display text-2xl font-bold text-obsidian-900">
            {locale === "fr" ? "Commande introuvable" : "Order not found"}
          </h1>
          <Link href="/catalogue" className="btn-primary mt-5">
            {locale === "fr" ? "Retour à la boutique" : "Back to store"}
          </Link>
        </div>
      </div>
    );
  }

  const congrats = getCongratsMessage(order.consumerAnswer?.motivation, locale);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Congratulations Card (Section 5.4) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-900 via-emeraldBrand-800 to-copper-700 p-8 text-white shadow-xl">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
          <CheckCircle2 className="h-3.5 w-3.5 text-copper-100" />
          {locale === "fr" ? "Carte de félicitations ZAMBIA STORE" : "ZAMBIA STORE Congratulations Card"}
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold sm:text-3xl">{congrats.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-sand-100/90">{congrats.body}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-semibold">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {order.reference}
          </span>
          <span className="rounded-full bg-white/15 px-3 py-1">
            {getOrderStatusLabel(order.status, locale)}
          </span>
        </div>
      </div>

      {/* Downloadable Receipt */}
      <div className="card-surface mt-8 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand-200 pb-5">
          <div>
            <h2 className="font-display text-xl font-bold text-obsidian-900">
              {locale === "fr" ? "Facture & Reçu officiel" : "Official Invoice & Receipt"}
            </h2>
            <p className="mt-1 text-xs text-obsidian-700/80">
              {formatDate(order.createdAt, locale)} •{" "}
              <strong className="text-obsidian-900">
                {getPaymentMethodLabel(order.paymentMethod, locale)}
              </strong>{" "}
              • Réf. <span className="font-mono">{order.paymentRef}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button type="button" onClick={handleDownloadReceipt} className="btn-secondary py-2 text-xs">
              <Download className="h-3.5 w-3.5" />
              {locale === "fr" ? "Télécharger la facture" : "Download invoice"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-secondary py-2 text-xs"
            >
              <Printer className="h-3.5 w-3.5" />
              {locale === "fr" ? "Imprimer / PDF" : "Print / PDF"}
            </button>
          </div>
        </div>

        {order.paymentMethod === "bank_transfer_demo" && order.status === "en_attente_paiement" && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 space-y-1">
            <p className="font-bold">
              {locale === "fr"
                ? "Instructions de virement bancaire"
                : "Bank transfer instructions"}
            </p>
            <p>
              IBAN : <span className="font-mono font-semibold">{settings.bankIban}</span> · BIC :{" "}
              <span className="font-mono font-semibold">{settings.bankBic}</span>
            </p>
            <p>
              {locale === "fr"
                ? `Indiquez la référence ${order.reference} en libellé du virement.`
                : `Include reference ${order.reference} in your wire transfer memo.`}
            </p>
          </div>
        )}

        <div className="mt-5 grid gap-6 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-obsidian-700/60">
              {locale === "fr" ? "Client" : "Customer"}
            </p>
            <p className="mt-1 font-semibold text-obsidian-900">{order.customerName}</p>
            <p className="text-xs text-obsidian-700">{order.customerEmail}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-obsidian-700/60">
              {locale === "fr" ? "Livraison" : "Shipping"}
            </p>
            <p className="mt-1 text-xs text-obsidian-800">
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
              <br />
              {order.shippingAddress.postalCode} {order.shippingAddress.city},{" "}
              {order.shippingAddress.country}
            </p>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-sand-200 text-obsidian-700/70">
                <th className="py-2">{locale === "fr" ? "Article" : "Item"}</th>
                <th className="py-2">{locale === "fr" ? "Options" : "Options"}</th>
                <th className="py-2 text-center">Qté</th>
                <th className="py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-200">
              {order.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-3 font-semibold text-obsidian-900">{item.productTitle}</td>
                  <td className="py-3 text-obsidian-700">
                    {item.size} • {item.colorName} • {getStyleLabel(item.style, locale)} • {item.material}
                    {item.customPrintText ? ` • "${item.customPrintText}"` : ""}
                  </td>
                  <td className="py-3 text-center font-semibold">{item.quantity}</td>
                  <td className="py-3 text-right font-semibold">
                    {formatPrice(item.unitPriceCents * item.quantity, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-5 ml-auto max-w-xs space-y-1.5 border-t border-sand-200 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-obsidian-700">{locale === "fr" ? "Sous-total" : "Subtotal"}</dt>
            <dd>{formatPrice(order.subtotalCents, locale)}</dd>
          </div>
          {order.discountCents > 0 && (
            <div className="flex justify-between text-emeraldBrand-700">
              <dt>{locale === "fr" ? "Réduction" : "Discount"}</dt>
              <dd>-{formatPrice(order.discountCents, locale)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-obsidian-700">{locale === "fr" ? "Livraison" : "Shipping"}</dt>
            <dd>
              {order.shippingCents === 0
                ? locale === "fr"
                  ? "Offerte"
                  : "Free"
                : formatPrice(order.shippingCents, locale)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-sand-200 pt-2 font-bold text-obsidian-900">
            <dt>Total TTC</dt>
            <dd>{formatPrice(order.totalCents, locale)}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-sand-200 pt-5 print:hidden">
          <Link
            href={`/suivi?token=${encodeURIComponent(order.trackingToken)}`}
            className="btn-primary text-xs"
          >
            {locale === "fr" ? "Suivre ma commande" : "Track my order"}
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link href="/catalogue" className="btn-secondary text-xs">
            {locale === "fr" ? "Continuer mes achats" : "Continue shopping"}
          </Link>
        </div>
      </div>
    </div>
  );
}
