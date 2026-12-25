"use client";

import React, { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play, Square, Volume2, VolumeX, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

/**
 * Lecteur d'ambiance musicale contrôlable (Section 5.6) :
 * - Ne démarre JAMAIS automatiquement avec le son.
 * - Lecture / pause / arrêt / volume / choix de piste.
 * - Utilise une synthèse douce locale (Web Audio API) libre de droits.
 */
export function MusicPlayer() {
  const { playlist, locale, settings } = useStore();
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [volume, setVolume] = useState(0.25);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stepRef = useRef(0);

  if (!settings.musicEnabled) return null;

  const currentTrack = playlist[trackIndex] || {
    id: "trk-fallback",
    title: "Lusaka Sunset (Ambient)",
    artist: "ZAMBIA STORE Studio",
    license: "CC0 / Synthèse autorisée",
    bpm: 78,
    mood: "Warm Chill",
    notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63],
    enabled: true,
  };

  const stopAudio = () => {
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
  };

  const startAudio = () => {
    stopAudio();
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.22;
      masterGain.connect(ctx.destination);

      audioCtxRef.current = ctx;
      gainNodeRef.current = masterGain;
      stepRef.current = 0;

      const playNote = () => {
        if (!audioCtxRef.current || !gainNodeRef.current) return;
        const notes = currentTrack.notes;
        const freq = notes[stepRef.current % notes.length];
        stepRef.current += 1;

        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        noteGain.gain.setValueAtTime(0.001, ctx.currentTime);
        noteGain.gain.exponentialRampToValueAtTime(0.45, ctx.currentTime + 0.12);
        noteGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.15);

        osc.connect(noteGain);
        noteGain.connect(masterGain);
        osc.start();
        osc.stop(ctx.currentTime + 1.2);
      };

      playNote();
      const intervalMs = Math.max(550, Math.round((60 / currentTrack.bpm) * 1000 * 1.5));
      timerRef.current = setInterval(playNote, intervalMs);
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  };

  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        volume * 0.22,
        audioCtxRef.current.currentTime,
        0.05
      );
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handleTogglePlay = () => {
    if (playing) {
      stopAudio();
    } else {
      startAudio();
    }
  };

  const handleTrackChange = (idx: number) => {
    setTrackIndex(idx);
    if (playing) {
      stopAudio();
      setTimeout(() => startAudio(), 60);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1 transition ${
          playing
            ? "text-copper-600"
            : "text-zinc-600 hover:text-zinc-950"
        }`}
        aria-label={locale === "fr" ? "Ambiance musicale" : "Ambient music"}
        title={locale === "fr" ? "Ambiance musicale" : "Ambient music"}
      >
        <Music2 className={`h-[18px] w-[18px] stroke-[1.75] ${playing ? "animate-pulse" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-72 rounded-2xl border border-sand-200 bg-white p-4 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-copper-600">
                {locale === "fr" ? "Ambiance Atelier" : "Atelier Ambience"}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-obsidian-900">{currentTrack.title}</p>
              <p className="text-xs text-obsidian-700/70">{currentTrack.license}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-obsidian-900 px-3 py-2 text-xs font-semibold text-white hover:bg-copper-600"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? (locale === "fr" ? "Pause" : "Pause") : locale === "fr" ? "Écouter" : "Play"}
            </button>
            <button
              type="button"
              onClick={stopAudio}
              disabled={!playing}
              className="inline-flex items-center justify-center rounded-xl border border-sand-300 px-3 py-2 text-xs font-semibold text-obsidian-800 hover:bg-sand-100 disabled:opacity-40"
              aria-label="Stop"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2">
            {volume === 0 ? (
              <VolumeX className="h-4 w-4 text-obsidian-700/60" />
            ) : (
              <Volume2 className="h-4 w-4 text-obsidian-700/60" />
            )}
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="h-1.5 flex-1 accent-copper-500"
            />
            <span className="w-8 text-right text-xs text-obsidian-700/70">
              {Math.round(volume * 100)}%
            </span>
          </div>

          {playlist.length > 1 && (
            <div className="mt-3 border-t border-sand-200 pt-2.5">
              <p className="mb-1.5 text-[11px] font-medium text-obsidian-700/70">
                {locale === "fr" ? "Pistes autorisées :" : "Licensed tracks:"}
              </p>
              <div className="space-y-1">
                {playlist.map((trk, idx) => (
                  <button
                    key={trk.id}
                    type="button"
                    onClick={() => handleTrackChange(idx)}
                    className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition ${
                      idx === trackIndex
                        ? "bg-sand-100 font-semibold text-obsidian-900"
                        : "text-obsidian-700 hover:bg-sand-50"
                    }`}
                  >
                    <span className="truncate">{trk.title}</span>
                    <span className="text-[10px] text-obsidian-700/60">{trk.mood}</span>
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
