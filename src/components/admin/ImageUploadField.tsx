"use client";

import React, { useRef, useState } from "react";
import { ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { uploadAdminImage } from "@/lib/upload-image";

interface ImageUploadFieldProps {
  label: string;
  value?: string;
  onChange: (url: string) => void;
  aspectClassName?: string;
  hint?: string;
  disabled?: boolean;
  onError?: (message: string) => void;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  aspectClassName = "aspect-[4/5]",
  hint,
  disabled = false,
  onError,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const { url } = await uploadAdminImage(file);
      onChange(url);
    } catch (err: any) {
      const message = err?.message || "Impossible d'envoyer l'image.";
      setError(message);
      onError?.(message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <label className="mb-1 block text-[11px] font-bold text-zinc-700">
        {label}
      </label>
      <div
        className={`relative ${aspectClassName} w-full overflow-hidden rounded-xl border border-dashed border-zinc-300 bg-zinc-50`}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt={label}
              className="h-full w-full object-cover"
            />
            {!disabled && (
              <button
                type="button"
                onClick={() => onChange("")}
                disabled={uploading}
                aria-label={`Retirer ${label}`}
                className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-zinc-950/75 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm transition hover:bg-red-600 disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" />
                Retirer
              </button>
            )}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 p-3 text-center text-[11px] text-zinc-400">
            <ImageIcon className="h-5 w-5" />
            <span>Aucune image</span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 text-[11px] font-semibold text-zinc-700 backdrop-blur-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Envoi en cours…
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled || uploading}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || uploading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Upload className="h-3.5 w-3.5" />
          )}
          {value ? "Remplacer" : "Choisir une image"}
        </button>
        <span className="text-[10px] text-zinc-400">JPG, PNG, WEBP · 5 Mo max</span>
      </div>
      {hint && <p className="mt-1 text-[10px] text-zinc-400">{hint}</p>}
      {error && <p className="mt-1 text-[11px] font-semibold text-red-600">{error}</p>}
    </div>
  );
}
