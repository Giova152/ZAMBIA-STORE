"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Music2, Pause, Play, Square, Volume2, VolumeX, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface MusicPlayerProps {
  placement?: "down" | "up";
}

/**
 * Lecteur d'ambiance musicale contrôlable :
 * - Ne démarre JAMAIS automatiquement avec le son.
 * - Lecture / pause / arrêt / volume / choix de piste + fermeture au clic extérieur.
 * - Synthèse polyphonique chaleureuse (accords lo-fi filtrés Web Audio API, libre de droits).
 */
export function MusicPlayer({ placement = "down" }: MusicPlayerProps) {
  const { playlist, locale, settings } = useStore();
  const isFr = locale === "fr";
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(0.35);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stepRef = useRef(0);

  const activePlaylist =
    playlist.length > 0
      ? playlist
      : [
          {
            id: "trk-fallback",
            title: "Lusaka Sunset (Ambient)",
            artist: "ZAMBIA STORE Studio",
            license: "Ambiance originale",
            bpm: 72,
            mood: "Warm Chill",
            notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63],
            enabled: true,
          },
        ];

  const currentTrack = activePlaylist[trackIndex] || activePlaylist[0];

  const stopAudio = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    gainNodeRef.current = null;
    setPlaying(false);
  }, []);

  const startAudioForTrack = useCallback(
    (track: (typeof activePlaylist)[number]) => {
      stopAudio();
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();

        // Filtre passe-bas doux pour un rendu chaleureux type Rhodes / Lo-Fi
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 950;
        filter.Q.value = 0.7;

        const masterGain = ctx.createGain();
        masterGain.gain.value = volume * 0.24;

        filter.connect(masterGain);
        masterGain.connect(ctx.destination);

        audioCtxRef.current = ctx;
        gainNodeRef.current = masterGain;
        stepRef.current = 0;

        const playWarmChord = () => {
          if (!audioCtxRef.current || !gainNodeRef.current) return;
          const notes = track.notes.length > 0 ? track.notes : [261.63, 329.63, 392.0];
          const root = notes[stepRef.current % notes.length];
          // Accord doux : fondamentale (octave basse) + tierce/quinte subtile
          const chordFreqs = [root * 0.5, root, root * 1.25];
          stepRef.current += 1;

          const now = ctx.currentTime;
          chordFreqs.forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const env = ctx.createGain();
            osc.type = i === 0 ? "triangle" : "sine";
            osc.frequency.setValueAtTime(freq, now);

            const peak = i === 0 ? 0.26 : i === 1 ? 0.2 : 0.12;
            env.gain.setValueAtTime(0.0001, now);
            env.gain.exponentialRampToValueAtTime(peak, now + 0.35);
            env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

            osc.connect(env);
            env.connect(filter);
            osc.start(now);
            osc.stop(now + 2.5);
          });
        };

        playWarmChord();
        const intervalMs = Math.max(1400, Math.round((60 / (track.bpm || 72)) * 1000 * 2.2));
        timerRef.current = setInterval(playWarmChord, intervalMs);
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    },
    [stopAudio, volume]
  );

  // Mise à jour fluide du volume
  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        volume * 0.24,
        audioCtxRef.current.currentTime,
        0.06
      );
    }
  }, [volume]);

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

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  if (!settings.musicEnabled) return null;

  const handleTogglePlay = () => {
    if (playing) {
      stopAudio();
    } else {
      startAudioForTrack(currentTrack);
    }
  };

  const handleTrackChange = (idx: number) => {
    setTrackIndex(idx);
    const nextTrack = activePlaylist[idx];
    if (playing && nextTrack) {
      startAudioForTrack(nextTrack);
    }
  };

  const popoverPos =
    placement === "up"
      ? "bottom-11 right-0"
      : "right-0 top-10";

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
              <p className="text-[11px] text-zinc-500">{currentTrack.mood}</p>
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
              onClick={handleTogglePlay}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : isFr ? "Écouter" : "Play"}
            </button>
            <button
              type="button"
              onClick={stopAudio}
              disabled={!playing}
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-40"
              aria-label="Arrêter"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVolume((v) => (v === 0 ? 0.35 : 0))}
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
              onChange={(e) => setVolume(parseFloat(e.target.value))}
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
                {activePlaylist.map((trk, idx) => (
                  <button
                    key={trk.id}
                    type="button"
                    onClick={() => handleTrackChange(idx)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                      idx === trackIndex
                        ? "bg-zinc-950 font-semibold text-white"
                        : "text-zinc-700 hover:bg-zinc-100"
                    }`}
                  >
                    <span className="truncate">{trk.title}</span>
                    <span
                      className={`ml-2 shrink-0 text-[10px] ${
                        idx === trackIndex ? "text-zinc-300" : "text-zinc-400"
                      }`}
                    >
                      {trk.mood}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
