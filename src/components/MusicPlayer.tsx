"use client";

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Headphones,
  Loader2,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import type { Locale, MusicTrack } from "@/types/store";
import { resolveAmbientAudioUrl } from "@/lib/ambient-tracks";
import {
  getAmbientAudioServerSnapshot,
  getAmbientAudioSnapshot,
  hydrateAmbientPreferences,
  seekAmbientTrack,
  selectAmbientTrack,
  setAmbientPlaylist,
  setAmbientVolume,
  skipAmbientTrack,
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

const COPY: Record<
  Locale,
  {
    ambient: string;
    eyebrow: string;
    close: string;
    play: string;
    pause: string;
    loading: string;
    stop: string;
    previous: string;
    next: string;
    volume: string;
    mute: string;
    unmute: string;
    progress: string;
    playlist: string;
    continuous: string;
    errorBlocked: string;
    errorUnavailable: string;
    errorLoad: string;
  }
> = {
  fr: {
    ambient: "Ambiance musicale",
    eyebrow: "Ambiance Atelier",
    close: "Fermer",
    play: "Écouter",
    pause: "Pause",
    loading: "Chargement…",
    stop: "Arrêter",
    previous: "Piste précédente",
    next: "Piste suivante",
    volume: "Volume",
    mute: "Couper le son",
    unmute: "Réactiver le son",
    progress: "Position de lecture",
    playlist: "Sélection",
    continuous: "Lecture continue pendant votre navigation",
    errorBlocked:
      "Lecture bloquée par le navigateur. Cliquez à nouveau sur Écouter.",
    errorUnavailable: "Cette piste n'a pas de fichier audio disponible.",
    errorLoad:
      "Impossible de charger cette piste. Vérifiez votre connexion puis réessayez.",
  },
  en: {
    ambient: "Ambient music",
    eyebrow: "Atelier Ambience",
    close: "Close",
    play: "Play",
    pause: "Pause",
    loading: "Loading…",
    stop: "Stop",
    previous: "Previous track",
    next: "Next track",
    volume: "Volume",
    mute: "Mute",
    unmute: "Unmute",
    progress: "Playback position",
    playlist: "Playlist",
    continuous: "Continuous playback while you browse",
    errorBlocked: "Playback was blocked by your browser. Click Play again.",
    errorUnavailable: "No audio file is available for this track.",
    errorLoad: "Unable to load this track. Check your connection and try again.",
  },
  es: {
    ambient: "Música ambiente",
    eyebrow: "Ambiente Atelier",
    close: "Cerrar",
    play: "Escuchar",
    pause: "Pausa",
    loading: "Cargando…",
    stop: "Detener",
    previous: "Pista anterior",
    next: "Pista siguiente",
    volume: "Volumen",
    mute: "Silenciar",
    unmute: "Quitar silencio",
    progress: "Posición de reproducción",
    playlist: "Selección",
    continuous: "Reproducción continua mientras navega",
    errorBlocked:
      "El navegador bloqueó la reproducción. Haga clic de nuevo en Escuchar.",
    errorUnavailable: "No hay archivo de audio disponible para esta pista.",
    errorLoad:
      "No se pudo cargar esta pista. Compruebe su conexión e inténtelo de nuevo.",
  },
  pt: {
    ambient: "Música ambiente",
    eyebrow: "Ambiente Atelier",
    close: "Fechar",
    play: "Ouvir",
    pause: "Pausa",
    loading: "A carregar…",
    stop: "Parar",
    previous: "Faixa anterior",
    next: "Faixa seguinte",
    volume: "Volume",
    mute: "Silenciar",
    unmute: "Ativar som",
    progress: "Posição de reprodução",
    playlist: "Seleção",
    continuous: "Reprodução contínua durante a navegação",
    errorBlocked:
      "O navegador bloqueou a reprodução. Clique novamente em Ouvir.",
    errorUnavailable: "Não há ficheiro de áudio disponível para esta faixa.",
    errorLoad:
      "Não foi possível carregar esta faixa. Verifique a ligação e tente novamente.",
  },
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

/**
 * Lecteur d'ambiance musicale contrôlable :
 * - Ne démarre jamais automatiquement avec le son.
 * - Pistes audio originales servies localement (boucles sans coupure).
 * - État partagé entre les instances desktop / mobile : la lecture continue
 *   pendant la navigation et un seul flux audio joue à la fois.
 * - Lecture/pause, arrêt, piste précédente/suivante, progression, volume,
 *   sélection de piste, mémorisation des préférences et erreurs visibles.
 */
export function MusicPlayer({ placement = "down" }: MusicPlayerProps) {
  const { playlist, locale, settings } = useStore();
  const copy = COPY[locale] || COPY.en;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const ambient = useSyncExternalStore(
    subscribeAmbientAudio,
    getAmbientAudioSnapshot,
    getAmbientAudioServerSnapshot
  );

  const activePlaylist = useMemo(() => {
    const source = playlist.length > 0 ? playlist : FALLBACK_PLAYLIST;
    const usable = source.filter(
      (track) => track.enabled !== false && Boolean(resolveAmbientAudioUrl(track))
    );
    return usable.length > 0 ? usable : FALLBACK_PLAYLIST;
  }, [playlist]);

  useEffect(() => {
    hydrateAmbientPreferences();
  }, []);

  useEffect(() => {
    setAmbientPlaylist(activePlaylist);
  }, [activePlaylist]);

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

  if (!settings.musicEnabled) return null;

  const currentTrack =
    activePlaylist.find((track) => track.id === ambient.trackId) ||
    activePlaylist[0];

  const playing = ambient.playing;
  const loading = ambient.loading;
  const volume = ambient.volume;
  const duration = ambient.duration;
  const currentTime = duration > 0 ? Math.min(ambient.currentTime, duration) : 0;
  const hasMultipleTracks = activePlaylist.length > 1;

  const errorMessage =
    ambient.error === "blocked"
      ? copy.errorBlocked
      : ambient.error === "unavailable"
        ? copy.errorUnavailable
        : ambient.error === "load"
          ? copy.errorLoad
          : null;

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
        aria-label={`${copy.ambient}${playing ? ` — ${currentTrack.title}` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={copy.ambient}
      >
        <Music2 className="h-4 w-4 stroke-[1.75]" />
        {playing && (
          <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
            <span className="h-2 w-[2px] animate-pulse rounded-full bg-copper-600" />
            <span className="h-3 w-[2px] animate-pulse rounded-full bg-copper-600 [animation-delay:150ms]" />
            <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-copper-600 [animation-delay:300ms]" />
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={copy.eyebrow}
          className={`fixed left-4 right-4 z-50 max-h-[75dvh] w-auto overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:max-h-none sm:w-[19rem] sm:overflow-visible ${
            placement === "up" ? "bottom-20 sm:bottom-11" : "top-16 sm:top-10"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-copper-700">
                {copy.eyebrow}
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
              aria-label={copy.close}
              className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Progression */}
          <div className="mt-3.5">
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={currentTime}
              onChange={(e) => seekAmbientTrack(parseFloat(e.target.value))}
              disabled={duration <= 0}
              aria-label={copy.progress}
              className="h-1 w-full cursor-pointer accent-zinc-950 disabled:cursor-default disabled:opacity-50"
            />
            <div className="mt-1 flex justify-between text-[10px] font-medium tabular-nums text-zinc-400">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Commandes */}
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => skipAmbientTrack(-1)}
              disabled={!hasMultipleTracks}
              aria-label={copy.previous}
              title={copy.previous}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-35"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleAmbientTrack(currentTrack)}
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 text-xs font-semibold text-white transition hover:bg-zinc-800"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : playing ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              {loading ? copy.loading : playing ? copy.pause : copy.play}
            </button>
            <button
              type="button"
              onClick={() => stopAmbientTrack()}
              disabled={!playing && !loading && currentTime <= 0}
              aria-label={copy.stop}
              title={copy.stop}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-35"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => skipAmbientTrack(1)}
              disabled={!hasMultipleTracks}
              aria-label={copy.next}
              title={copy.next}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-35"
            >
              <SkipForward className="h-3.5 w-3.5" />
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

          {/* Volume */}
          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAmbientVolume(volume === 0 ? 0.4 : 0)}
              className="text-zinc-500 transition hover:text-zinc-900"
              aria-label={volume === 0 ? copy.unmute : copy.mute}
              title={volume === 0 ? copy.unmute : copy.mute}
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
              aria-label={copy.volume}
              className="h-1.5 flex-1 cursor-pointer accent-zinc-950"
            />
            <span className="w-8 text-right text-[11px] font-medium tabular-nums text-zinc-500">
              {Math.round(volume * 100)}%
            </span>
          </div>

          {hasMultipleTracks && (
            <div className="mt-3.5 border-t border-zinc-100 pt-3">
              <p className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                <span>{copy.playlist}</span>
                <span className="tabular-nums">{activePlaylist.length}</span>
              </p>
              <div className="max-h-44 space-y-1 overflow-y-auto pr-0.5">
                {activePlaylist.map((trk, index) => {
                  const isSelected = trk.id === currentTrack.id;
                  return (
                    <button
                      key={trk.id}
                      type="button"
                      onClick={() => selectAmbientTrack(trk)}
                      aria-pressed={isSelected}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                        isSelected
                          ? "bg-zinc-950 font-semibold text-white"
                          : "text-zinc-700 hover:bg-zinc-100"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {isSelected && playing ? (
                          <span
                            className="flex h-3 w-3 shrink-0 items-end gap-[1.5px]"
                            aria-hidden="true"
                          >
                            <span className="h-1.5 w-[1.5px] animate-pulse rounded-full bg-copper-500" />
                            <span className="h-3 w-[1.5px] animate-pulse rounded-full bg-copper-500 [animation-delay:150ms]" />
                            <span className="h-2 w-[1.5px] animate-pulse rounded-full bg-copper-500 [animation-delay:300ms]" />
                          </span>
                        ) : (
                          <span
                            className={`w-3 shrink-0 text-[10px] tabular-nums ${
                              isSelected ? "text-zinc-400" : "text-zinc-400"
                            }`}
                            aria-hidden="true"
                          >
                            {index + 1}
                          </span>
                        )}
                        <span className="truncate">{trk.title}</span>
                      </span>
                      <span
                        className={`shrink-0 text-[10px] ${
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

          <p className="mt-3 flex items-center gap-1.5 border-t border-zinc-100 pt-2.5 text-[10px] leading-snug text-zinc-400">
            <Headphones className="h-3 w-3 shrink-0" />
            {copy.continuous}
          </p>
        </div>
      )}
    </div>
  );
}
