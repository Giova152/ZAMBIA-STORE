"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Download,
  ExternalLink,
  Printer,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { CelebrationCard } from "@/components/CelebrationCard";
import {
  formatDate,
  formatPrice,
  getOrderStatusLabel,
  getStyleLabel,
} from "@/lib/format";
import { Locale, Order } from "@/types/store";

function escapeInvoiceHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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

function buildInvoiceHtml(
  order: Order,
  storeName: string,
  locale: Locale
): string {
  const payLabel = getPaymentMethodLabel(order.paymentMethod, locale);
  const rowsHtml = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:12px 10px;border-bottom:1px solid #e4e4e7;">
          <strong style="color:#0a0a0b;">${escapeInvoiceHtml(i.productTitle)}</strong><br/>
          <span style="font-size:12px;color:#71717a;">${escapeInvoiceHtml(i.size)} · ${escapeInvoiceHtml(
            i.colorName
          )} · ${escapeInvoiceHtml(i.material)}${
            i.customPrintText
              ? ` · Personnalisation : &laquo; ${escapeInvoiceHtml(i.customPrintText)} &raquo;`
              : ""
          }</span>
        </td>
        <td style="padding:12px 10px;border-bottom:1px solid #e4e4e7;text-align:center;">${
          i.quantity
        }</td>
        <td style="padding:12px 10px;border-bottom:1px solid #e4e4e7;text-align:right;font-weight:700;">${escapeInvoiceHtml(
          formatPrice(i.unitPriceCents * i.quantity, locale)
        )}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="${escapeInvoiceHtml(locale)}">
<head>
  <meta charset="utf-8" />
  <title>Facture ${escapeInvoiceHtml(order.reference)} — ${escapeInvoiceHtml(storeName)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #f6f3ee; padding: 28px 16px; color: #0a0a0b; }
    .invoice-card { max-width: 720px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e4e4e7; overflow: hidden; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .invoice-card { border: none; border-radius: 0; max-width: 100%; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div style="background:#0a0a0b;color:#ffffff;padding:24px 28px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:19px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;">${escapeInvoiceHtml(
          storeName
        )}</div>
        <div style="font-size:12px;color:#a1a1aa;margin-top:4px;">Facture / Reçu officiel</div>
      </div>
      <div style="text-align:right;font-size:12px;">
        <div style="font-weight:700;font-size:14px;">${escapeInvoiceHtml(order.reference)}</div>
        <div style="color:#a1a1aa;margin-top:2px;">${escapeInvoiceHtml(
          formatDate(order.createdAt, locale)
        )}</div>
      </div>
    </div>
    <div style="padding:28px;">
      <div style="display:flex;justify-content:space-between;gap:24px;flex-wrap:wrap;margin-bottom:24px;font-size:13px;">
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#71717a;">Client</div>
          <div style="font-weight:700;margin-top:4px;">${escapeInvoiceHtml(order.customerName)}</div>
          <div style="color:#52525b;">${escapeInvoiceHtml(order.customerEmail)}</div>
        </div>
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#71717a;">Livraison</div>
          <div style="margin-top:4px;color:#27272a;">${escapeInvoiceHtml(
            order.shippingAddress.line1
          )}${
            order.shippingAddress.line2
              ? `, ${escapeInvoiceHtml(order.shippingAddress.line2)}`
              : ""
          }<br/>${escapeInvoiceHtml(order.shippingAddress.postalCode)} ${escapeInvoiceHtml(
            order.shippingAddress.city
          )}, ${escapeInvoiceHtml(order.shippingAddress.country)}</div>
        </div>
        <div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#71717a;">Paiement</div>
          <div style="font-weight:700;margin-top:4px;">${escapeInvoiceHtml(payLabel)}</div>
          <div style="font-family:monospace;font-size:11px;color:#52525b;">Réf. ${escapeInvoiceHtml(
            order.paymentRef || order.reference
          )}</div>
          <div style="font-size:11px;color:#047857;font-weight:600;margin-top:2px;">${escapeInvoiceHtml(
            getOrderStatusLabel(order.status, locale)
          )}</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <thead>
          <tr style="border-bottom:2px solid #0a0a0b;text-align:left;font-size:11px;text-transform:uppercase;color:#71717a;">
            <th style="padding:10px;">Article</th>
            <th style="padding:10px;text-align:center;">Qté</th>
            <th style="padding:10px;text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="margin-top:22px;margin-left:auto;max-width:270px;font-size:13px;">
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Sous-total</span><span>${escapeInvoiceHtml(
          formatPrice(order.subtotalCents, locale)
        )}</span></div>
        ${
          order.discountCents > 0
            ? `<div style="display:flex;justify-content:space-between;padding:4px 0;color:#047857;"><span>Réduction${
                order.promoCode ? ` (${escapeInvoiceHtml(order.promoCode)})` : ""
              }</span><span>-${escapeInvoiceHtml(
                formatPrice(order.discountCents, locale)
              )}</span></div>`
            : ""
        }
        <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Livraison</span><span>${
          order.shippingCents === 0 ? "Offerte" : escapeInvoiceHtml(formatPrice(order.shippingCents, locale))
        }</span></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0 0;margin-top:6px;border-top:2px solid #0a0a0b;font-size:16px;font-weight:800;"><span>Total TTC</span><span>${escapeInvoiceHtml(
          formatPrice(order.totalCents, locale)
        )}</span></div>
      </div>
      <div class="no-print" style="margin-top:24px;text-align:right;">
        <button onclick="window.print()" style="background:#0a0a0b;color:#ffffff;border:none;border-radius:999px;padding:10px 18px;font-size:12px;font-weight:700;cursor:pointer;">Imprimer / Enregistrer en PDF</button>
      </div>
    </div>
    <div style="background:#fafafa;border-top:1px solid #f4f4f5;padding:16px 28px;font-size:11px;color:#71717a;">
      ${escapeInvoiceHtml(
        storeName
      )} — Merci pour votre confiance. Aucune donnée bancaire n'est stockée.
    </div>
  </div>
</body>
</html>`;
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

  const handleDownloadReceipt = async () => {
    if (!order) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const payLabel = getPaymentMethodLabel(order.paymentMethod, locale);

    // En-tête noir ZAMBIA STORE
    doc.setFillColor(10, 10, 11);
    doc.rect(0, 0, pageWidth, 34, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(settings.storeName.toUpperCase(), margin, 16);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(180, 180, 186);
    doc.text("Facture / Reçu officiel", margin, 23);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(order.reference, pageWidth - margin, 16, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(180, 180, 186);
    doc.text(formatDate(order.createdAt, locale), pageWidth - margin, 23, { align: "right" });

    // Informations Client / Livraison / Paiement
    let y = 46;
    const colW = contentWidth / 3;

    const drawColTitle = (title: string, x: number) => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(113, 113, 122);
      doc.text(title, x, y);
    };

    drawColTitle("CLIENT", margin);
    drawColTitle("LIVRAISON", margin + colW);
    drawColTitle("PAIEMENT", margin + colW * 2);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(10, 10, 11);
    doc.text(order.customerName, margin, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(82, 82, 91);
    doc.text(order.customerEmail, margin, y + 11);
    if (order.customerPhone) {
      doc.text(order.customerPhone, margin, y + 16);
    }

    const shipLines = [
      order.shippingAddress.line1,
      order.shippingAddress.line2 || "",
      `${order.shippingAddress.postalCode} ${order.shippingAddress.city}`,
      order.shippingAddress.country,
    ].filter(Boolean);
    doc.setTextColor(39, 39, 42);
    doc.text(shipLines, margin + colW, y + 6);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(10, 10, 11);
    doc.text(payLabel, margin + colW * 2, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(82, 82, 91);
    const refLines = doc.splitTextToSize(`Réf. ${order.paymentRef || order.reference}`, colW - 2);
    doc.text(refLines, margin + colW * 2, y + 11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(4, 120, 87);
    doc.text(
      getOrderStatusLabel(order.status, locale),
      margin + colW * 2,
      y + 11 + refLines.length * 4.5
    );

    // Tableau des articles
    y += 32;
    doc.setDrawColor(10, 10, 11);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(113, 113, 122);
    doc.text("ARTICLE", margin, y + 6);
    doc.text("QTÉ", pageWidth - margin - 34, y + 6, { align: "center" });
    doc.text("TOTAL", pageWidth - margin, y + 6, { align: "right" });

    y += 9;
    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);

    for (const item of order.items) {
      y += 6;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(10, 10, 11);
      doc.text(item.productTitle, margin, y);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.text(String(item.quantity), pageWidth - margin - 34, y, { align: "center" });
      doc.setFont("helvetica", "bold");
      doc.text(
        formatPrice(item.unitPriceCents * item.quantity, locale),
        pageWidth - margin,
        y,
        { align: "right" }
      );

      const optsText = `${item.size} · ${item.colorName} · ${item.material}${
        item.customPrintText ? ` · Personnalisation : "${item.customPrintText}"` : ""
      }`;
      const wrappedOpts = doc.splitTextToSize(optsText, contentWidth - 52);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(113, 113, 122);
      doc.text(wrappedOpts, margin, y + 4.5);

      y += 4.5 + wrappedOpts.length * 4;
      doc.setDrawColor(244, 244, 245);
      doc.line(margin, y, pageWidth - margin, y);
    }

    // Totaux
    y += 10;
    const labelX = pageWidth - margin - 62;
    const valX = pageWidth - margin;

    const drawTotalRow = (label: string, value: string, bold = false, green = false) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(bold ? 11 : 9.5);
      if (green) doc.setTextColor(4, 120, 87);
      else if (bold) doc.setTextColor(10, 10, 11);
      else doc.setTextColor(82, 82, 91);
      doc.text(label, labelX, y);
      doc.text(value, valX, y, { align: "right" });
      y += bold ? 8 : 6;
    };

    drawTotalRow("Sous-total", formatPrice(order.subtotalCents, locale));
    if (order.discountCents > 0) {
      drawTotalRow(
        `Réduction${order.promoCode ? ` (${order.promoCode})` : ""}`,
        `-${formatPrice(order.discountCents, locale)}`,
        false,
        true
      );
    }
    drawTotalRow(
      "Livraison",
      order.shippingCents === 0 ? "Offerte" : formatPrice(order.shippingCents, locale)
    );

    doc.setDrawColor(10, 10, 11);
    doc.setLineWidth(0.5);
    doc.line(labelX, y - 2, valX, y - 2);
    y += 4;
    drawTotalRow("Total TTC", formatPrice(order.totalCents, locale), true);

    // Pied de page
    const footerY = doc.internal.pageSize.getHeight() - 16;
    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.3);
    doc.line(margin, footerY - 6, pageWidth - margin, footerY - 6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(113, 113, 122);
    doc.text(
      `${settings.storeName} — Merci pour votre confiance. Aucune donnée bancaire n'est stockée.`,
      margin,
      footerY
    );

    doc.save(`Facture-${settings.storeName.replace(/\s+/g, "-")}-${order.reference}.pdf`);
  };

  const handlePrintReceipt = () => {
    if (!order) return;
    const html = buildInvoiceHtml(order, settings.storeName, locale);
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.setAttribute("aria-hidden", "true");
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        iframe.remove();
      }, 1500);
    }, 120);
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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Carte de félicitations personnalisée selon la motivation d'achat */}
      <CelebrationCard order={order} locale={locale} className="animate-slide-up" />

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
              onClick={handlePrintReceipt}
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
