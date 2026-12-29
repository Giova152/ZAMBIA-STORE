"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Loader2,
  Music2,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { MusicTrack } from "@/types/store";
import {
  getAmbientAudioServerSnapshot,
  getAmbientAudioSnapshot,
  hydrateAmbientPreferences,
  selectAmbientTrack,
  setAmbientVolume,
  stopAmbientTrack,
  subscribeAmbientAudio,
  toggleAmbientTrack,
} from "@/lib/ambient-audio";

interface MusicPlayerProps {
  placement?: "down" | "up";
}

const FALLBACK_PLAYLIST: MusicTrack[] = [
  {
    id: "trk-1",
    title: "Lusaka Sunset (Ambient Loop)",
    artist: "ZAMBIA STORE Studio",
    license: "Création originale ZAMBIA STORE — utilisation libre",
    bpm: 78,
    mood: "Warm Chill",
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63],
    audioUrl: "/audio/lusaka-sunset.wav",
    enabled: true,
  },
];

/**
 * Lecteur d'ambiance musicale contrôlable :
 * - Ne démarre jamais automatiquement avec le son.
 * - Pistes audio réelles servies localement (boucles sans coupure).
 * - État partagé entre les instances desktop / mobile.
 * - Volume et dernière piste mémorisés ; erreurs de lecture affichées clairement.
 */
export function MusicPlayer({ placement = "down" }: MusicPlayerProps) {
  const { playlist, locale, settings } = useStore();
  const isFr = locale === "fr";
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const ambient = useSyncExternalStore(
    subscribeAmbientAudio,
    getAmbientAudioSnapshot,
    getAmbientAudioServerSnapshot
  );

  useEffect(() => {
    hydrateAmbientPreferences();
  }, []);

  useEffect(() => {
    if (!settings.musicEnabled) stopAmbientTrack();
  }, [settings.musicEnabled]);

  // Fermer le popover au clic extérieur ou touche Échap
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const stop = useCallback(() => {
    stopAmbientTrack();
  }, []);

  if (!settings.musicEnabled) return null;

  const activePlaylist = playlist.length > 0 ? playlist : FALLBACK_PLAYLIST;
  const currentTrack =
    activePlaylist.find((track) => track.id === ambient.trackId) ||
    activePlaylist[0];

  const playing = ambient.playing;
  const loading = ambient.loading;
  const volume = ambient.volume;

  const errorMessage =
    ambient.error === "blocked"
      ? isFr
        ? "Lecture bloquée par le navigateur. Cliquez à nouveau sur Écouter."
        : "Playback was blocked by your browser. Click Play again."
      : ambient.error === "unavailable"
        ? isFr
          ? "Cette piste n'a pas de fichier audio disponible."
          : "No audio file is available for this track."
        : ambient.error === "load"
          ? isFr
            ? "Impossible de charger cette piste. Vérifiez votre connexion puis réessayez."
            : "Unable to load this track. Check your connection and try again."
          : null;

  const popoverPos =
    placement === "up" ? "bottom-11 right-0" : "right-0 top-10";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2 transition ${
          playing
            ? "bg-copper-50 text-copper-700"
            : open
              ? "bg-zinc-100 text-zinc-950"
              : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
        }`}
        aria-label={isFr ? "Ambiance musicale" : "Ambient music"}
        aria-expanded={open}
        title={isFr ? "Ambiance musicale" : "Ambient music"}
      >
        <Music2 className="h-4 w-4 stroke-[1.75]" />
        {playing && (
          <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
            <span className="h-2 w-[2px] animate-pulse rounded-full bg-copper-600" />
            <span className="h-3 w-[2px] animate-pulse rounded-full bg-copper-600 [animation-delay:150ms]" />
            <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-copper-600 [animation-delay:300ms]" />
          </span>
        )}
      </button>

      {open && (
        <div
          className={`absolute ${popoverPos} z-50 w-72 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-copper-700">
                {isFr ? "Ambiance Atelier" : "Atelier Ambience"}
              </p>
              <p className="mt-0.5 truncate text-sm font-bold text-zinc-950">
                {currentTrack.title}
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                {currentTrack.mood}
                {currentTrack.artist ? ` • ${currentTrack.artist}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleAmbientTrack(currentTrack)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : playing ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {loading
                ? isFr
                  ? "Chargement…"
                  : "Loading…"
                : playing
                  ? isFr
                    ? "Pause"
                    : "Pause"
                  : isFr
                    ? "Écouter"
                    : "Play"}
            </button>
            <button
              type="button"
              onClick={stop}
              disabled={!playing && !loading}
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40"
              aria-label="Arrêter"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium leading-relaxed text-red-700"
            >
              {errorMessage}
            </p>
          )}

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAmbientVolume(volume === 0 ? 0.4 : 0)}
              className="text-zinc-500 hover:text-zinc-900"
              aria-label={volume === 0 ? "Réactiver le son" : "Couper le son"}
            >
              {volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="h-1.5 flex-1 cursor-pointer accent-zinc-950"
            />
            <span className="w-8 text-right text-[11px] font-medium text-zinc-500">
              {Math.round(volume * 100)}%
            </span>
          </div>

          {activePlaylist.length > 1 && (
            <div className="mt-3.5 border-t border-zinc-100 pt-3">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                {isFr ? "Sélection" : "Playlist"}
              </p>
              <div className="space-y-1">
                {activePlaylist.map((trk) => {
                  const isSelected = trk.id === currentTrack.id;
                  return (
                    <button
                      key={trk.id}
                      type="button"
                      onClick={() => selectAmbientTrack(trk)}
                      aria-pressed={isSelected}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        isSelected
                          ? "bg-zinc-950 font-semibold text-white"
                          : "text-zinc-700 hover:bg-zinc-100"
                      }`}
                    >
                      <span className="truncate">{trk.title}</span>
                      <span
                        className={`ml-2 shrink-0 text-[10px] ${
                          isSelected ? "text-zinc-300" : "text-zinc-400"
                        }`}
                      >
                        {trk.mood}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
