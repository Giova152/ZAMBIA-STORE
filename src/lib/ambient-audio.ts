"use client";

import type { MusicTrack } from "@/types/store";
import { resolveAmbientAudioUrl } from "@/lib/ambient-tracks";

export type AmbientPlaybackError = "blocked" | "load" | "unavailable" | null;

export interface AmbientPlaybackState {
  playing: boolean;
  loading: boolean;
  error: AmbientPlaybackError;
  trackId: string | null;
  volume: number;
}

const STORAGE_KEYS = {
  volume: "zmb_ambient_volume",
  track: "zmb_ambient_track",
};
const DEFAULT_VOLUME = 0.4;

const INITIAL_STATE: AmbientPlaybackState = {
  playing: false,
  loading: false,
  error: null,
  trackId: null,
  volume: DEFAULT_VOLUME,
};

let state: AmbientPlaybackState = INITIAL_STATE;
let audio: HTMLAudioElement | null = null;
let currentSrcUrl = "";
let preferencesHydrated = false;
const listeners = new Set<() => void>();

function emit(patch: Partial<AmbientPlaybackState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VOLUME;
  return Math.min(1, Math.max(0, value));
}

function persist(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Stockage indisponible (navigation privée, quota) : on continue sans persistance.
  }
}

export function getAmbientAudioSnapshot(): AmbientPlaybackState {
  return state;
}

export function getAmbientAudioServerSnapshot(): AmbientPlaybackState {
  return INITIAL_STATE;
}

export function subscribeAmbientAudio(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function hydrateAmbientPreferences(): void {
  if (preferencesHydrated || typeof window === "undefined") return;
  preferencesHydrated = true;
  try {
    const storedVolume = window.localStorage.getItem(STORAGE_KEYS.volume);
    const parsedVolume = storedVolume === null ? NaN : Number(storedVolume);
    const volume = Number.isFinite(parsedVolume)
      ? clampVolume(parsedVolume)
      : state.volume;
    const storedTrack = window.localStorage.getItem(STORAGE_KEYS.track);
    if (audio) audio.volume = volume;
    emit({
      volume,
      trackId: storedTrack || state.trackId,
    });
  } catch {
    // Ignorer les erreurs de stockage.
  }
}

function ensureAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (audio) return audio;

  const element = new Audio();
  element.preload = "auto";
  element.loop = true;
  element.volume = state.volume;

  element.addEventListener("play", () => {
    emit({ playing: true, error: null });
  });
  element.addEventListener("playing", () => {
    emit({ playing: true, loading: false, error: null });
  });
  element.addEventListener("pause", () => {
    emit({ playing: false, loading: false });
  });
  element.addEventListener("waiting", () => {
    if (!element.paused) emit({ loading: true });
  });
  element.addEventListener("canplay", () => {
    emit({ loading: false });
  });
  element.addEventListener("error", () => {
    if (!currentSrcUrl) return;
    emit({ playing: false, loading: false, error: "load" });
  });

  audio = element;
  return audio;
}

export async function playAmbientTrack(track: MusicTrack): Promise<void> {
  const element = ensureAudio();
  if (!element) return;
  const url = resolveAmbientAudioUrl(track);
  if (!url) {
    emit({
      trackId: track.id,
      playing: false,
      loading: false,
      error: "unavailable",
    });
    return;
  }

  const absoluteUrl = new URL(url, window.location.href).href;
  if (currentSrcUrl !== absoluteUrl) {
    currentSrcUrl = absoluteUrl;
    element.src = url;
    element.load();
  }

  element.volume = state.volume;
  persist(STORAGE_KEYS.track, track.id);
  emit({ trackId: track.id, loading: true, error: null });

  try {
    await element.play();
    emit({ playing: true, loading: false, error: null });
  } catch (err) {
    const name =
      typeof DOMException !== "undefined" && err instanceof DOMException
        ? err.name
        : "";
    if (name === "AbortError") {
      emit({ loading: false });
      return;
    }
    emit({
      playing: false,
      loading: false,
      error: name === "NotAllowedError" ? "blocked" : "load",
    });
  }
}

export function pauseAmbientTrack(): void {
  if (audio) audio.pause();
  emit({ playing: false, loading: false });
}

export function stopAmbientTrack(): void {
  if (audio) {
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Le média n'est pas encore prêt : rien à réinitialiser.
    }
  }
  emit({ playing: false, loading: false });
}

export function toggleAmbientTrack(track: MusicTrack): void {
  if (state.playing && state.trackId === track.id) {
    pauseAmbientTrack();
    return;
  }
  void playAmbientTrack(track);
}

export function selectAmbientTrack(track: MusicTrack): void {
  const isPlaying = state.playing || Boolean(audio && !audio.paused);
  if (isPlaying) {
    void playAmbientTrack(track);
    return;
  }
  persist(STORAGE_KEYS.track, track.id);
  emit({ trackId: track.id, error: null });
}

export function setAmbientVolume(value: number): void {
  const volume = clampVolume(value);
  if (audio) audio.volume = volume;
  if (typeof window !== "undefined") persist(STORAGE_KEYS.volume, String(volume));
  emit({ volume });
}
