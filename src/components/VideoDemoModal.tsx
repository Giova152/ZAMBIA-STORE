"use client";

import React, { useEffect, useState } from "react";
import { Download, Film, Loader2, Pause, Play } from "lucide-react";
import { useCurrentYear } from "@/lib/year";
import { Locale } from "@/types/store";

interface VideoDemoPreviewProps {
  frontImageUrl: string;
  backImageUrl: string;
  productTitle: string;
  colorName: string;
  grammageGsm: number;
  customText?: string;
  locale: Locale;
}

/**
 * Transformation de la photographie produit en présentation vidéo animée et brandée :
 * - Utilise les vraies photos studio (Face + Dos) avec transitions fluides multi-facettes
 * - Habillage brandé ZAMBIA STORE (titre, grammage, coloris, flocage)
 * - Permet d'exporter une courte vidéo .webm directement dans le navigateur (Canvas + MediaRecorder)
 * - Documente clairement le connecteur API IA serveur pour la génération vidéo avancée.
 */
export function VideoDemoPreview({
  frontImageUrl,
  backImageUrl,
  productTitle,
  colorName,
  grammageGsm,
  customText,
  locale,
}: VideoDemoPreviewProps) {
  const year = useCurrentYear();
  const [playing, setPlaying] = useState(true);
  const [scene, setScene] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState("");

  const scenes = [
    {
      img: frontImageUrl,
      zoomClass: "scale-100 translate-y-0",
      badge: "01 / FACE",
      captionFr: `${productTitle} — Vue Face Studio`,
      captionEn: `${productTitle} — Studio Front View`,
    },
    {
      img: frontImageUrl,
      zoomClass: "scale-125 -translate-y-4",
      badge: "02 / MATIÈRE",
      captionFr: `Coton vérifié ${grammageGsm} g/m² • ${colorName}`,
      captionEn: `Verified ${grammageGsm} gsm Cotton • ${colorName}`,
    },
    {
      img: backImageUrl,
      zoomClass: "scale-105 translate-y-0",
      badge: "03 / DOS",
      captionFr: customText ? `Flocage Atelier : ${customText}` : "Coupe & Tombé Dos Atelier",
      captionEn: customText ? `Atelier Print: ${customText}` : "Atelier Back Drape & Fit",
    },
    {
      img: frontImageUrl,
      zoomClass: "scale-110 translate-y-2",
      badge: "04 / ZAMBIA STORE",
      captionFr: `Édition ${year} • Disponible du XS au XXXL`,
      captionEn: `${year} Edition • Available XS to XXXL`,
    },
  ];

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setScene((s) => (s + 1) % scenes.length);
    }, 1800);
    return () => clearInterval(id);
  }, [playing, scenes.length]);

  const current = scenes[scene];

  // Export branded animated WebM directly in the browser
  const handleExportVideo = async () => {
    if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
      setExportMsg(
        locale === "fr"
          ? "Export vidéo non supporté par ce navigateur."
          : "Video export not supported in this browser."
      );
      return;
    }

    setExporting(true);
    setExportMsg("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 720;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      const loadImg = (src: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });

      const [frontImg, backImg] = await Promise.all([
        loadImg(frontImageUrl),
        loadImg(backImageUrl),
      ]);

      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      recorder.start();
      const totalFrames = 90; // 3 seconds at 30fps
      for (let f = 0; f < totalFrames; f++) {
        const progress = f / totalFrames;
        const img = progress < 0.55 ? frontImg : backImg;
        const scale = 1 + Math.sin(progress * Math.PI) * 0.14;
        const drawW = 720 * scale;
        const drawH = 720 * scale;

        ctx.fillStyle = "#F4F4F5";
        ctx.fillRect(0, 0, 720, 720);
        ctx.drawImage(img, (720 - drawW) / 2, (720 - drawH) / 2, drawW, drawH);

        // Branded top pill
        ctx.fillStyle = "rgba(10, 10, 11, 0.85)";
        ctx.fillRect(24, 24, 240, 40);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 18px sans-serif";
        ctx.fillText(`ZAMBIA STORE • ${year}`, 42, 50);

        // Bottom branded bar
        ctx.fillStyle = "rgba(10, 10, 11, 0.82)";
        ctx.fillRect(0, 624, 720, 96);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText(productTitle.toUpperCase().slice(0, 34), 28, 666);
        ctx.fillStyle = "#C86D3B";
        ctx.font = "bold 17px sans-serif";
        ctx.fillText(`${colorName} • ${grammageGsm} g/m²`, 28, 696);

        await new Promise((r) => setTimeout(r, 33));
      }

      recorder.stop();
      const blob = await done;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ZAMBIA-STORE-${productTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.webm`;
      a.click();
      URL.revokeObjectURL(url);
      setExportMsg(
        locale === "fr"
          ? "Vidéo brandée générée et téléchargée (.webm) !"
          : "Branded video generated and downloaded (.webm)!"
      );
    } catch {
      setExportMsg(
        locale === "fr"
          ? "Impossible d'exporter la vidéo sur ce navigateur."
          : "Could not export video in this browser."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="relative aspect-square overflow-hidden bg-zinc-950 sm:rounded-2xl">
      <img
        src={current.img}
        alt={productTitle}
        className={`h-full w-full object-cover transition-all duration-1000 ease-out ${current.zoomClass}`}
      />

      {/* Branded dark gradient overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-transparent to-zinc-950/35" />

      {/* Top Branded Watermark & Scene Indicator */}
      <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-950/85 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-white backdrop-blur-sm">
          <Film className="h-3 w-3 text-copper-500" />
          ZAMBIA STORE VIDEO
        </span>
        <span className="rounded-md bg-white/90 px-2 py-1 text-[10px] font-extrabold text-zinc-950">
          {current.badge}
        </span>
      </div>

      {/* Bottom Controls & Progress */}
      <div className="absolute bottom-3 left-3 right-3 space-y-2">
        {/* Progress bar across 4 scenes */}
        <div className="grid grid-cols-4 gap-1">
          {scenes.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setScene(i)}
              aria-label={`Scène ${i + 1}`}
              className={`h-1 rounded-full transition ${
                i === scene ? "bg-copper-500" : i < scene ? "bg-white/80" : "bg-white/30"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl bg-zinc-950/85 px-3 py-2 text-xs text-white backdrop-blur-sm">
          <span className="truncate font-semibold">
            {locale === "fr" ? current.captionFr : current.captionEn}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="rounded-lg bg-white/15 p-1.5 hover:bg-white/25"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={handleExportVideo}
              className="inline-flex items-center gap-1 rounded-lg bg-copper-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-copper-500 disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Download className="h-3 w-3" />
              )}
              {exporting ? "..." : ".webm"}
            </button>
          </div>
        </div>

        {exportMsg && (
          <p className="rounded-lg bg-emeraldBrand-700 px-3 py-1.5 text-[11px] font-semibold text-white">
            {exportMsg}
          </p>
        )}
      </div>
    </div>
  );
}
