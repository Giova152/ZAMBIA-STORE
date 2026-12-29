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
  currentTime: number;
  duration: number;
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
  currentTime: 0,
  duration: 0,
};

let state: AmbientPlaybackState = INITIAL_STATE;
let audio: HTMLAudioElement | null = null;
let currentSrcUrl = "";
let preferencesHydrated = false;
let activePlaylist: MusicTrack[] = [];
let playlistKey = "";
let playRequestToken = 0;
let mediaSessionBound = false;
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

function usableTracks(tracks: MusicTrack[]): MusicTrack[] {
  return tracks.filter(
    (track) => track.enabled !== false && Boolean(resolveAmbientAudioUrl(track))
  );
}

function getCurrentPlaylistTrack(): MusicTrack | null {
  return activePlaylist.find((track) => track.id === state.trackId) || null;
}

function syncAudioLoopFlag(element: HTMLAudioElement) {
  // Une seule piste : boucle locale sans couture. Plusieurs pistes : enchaînement automatique.
  element.loop = activePlaylist.length <= 1;
}

function bindMediaSession(element: HTMLAudioElement) {
  if (mediaSessionBound) return;
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  mediaSessionBound = true;

  try {
    navigator.mediaSession.setActionHandler("play", () => {
      const track = getCurrentPlaylistTrack() || activePlaylist[0];
      if (track) void playAmbientTrack(track);
    });
    navigator.mediaSession.setActionHandler("pause", () => {
      pauseAmbientTrack();
    });
    navigator.mediaSession.setActionHandler("stop", () => {
      stopAmbientTrack();
    });
    navigator.mediaSession.setActionHandler("previoustrack", () => {
      skipAmbientTrack(-1);
    });
    navigator.mediaSession.setActionHandler("nexttrack", () => {
      skipAmbientTrack(1);
    });
  } catch {
    // Certaines actions ne sont pas supportées par tous les navigateurs.
  }

  try {
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (typeof details.seekTime === "number") {
        seekAmbientTrack(details.seekTime);
      }
    });
  } catch {
    // Seek non supporté.
  }

  // Référence à l'élément pour éviter un avertissement de variable inutilisée.
  void element;
}

function updateMediaSessionMetadata(track: MusicTrack | null) {
  if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  try {
    if (!track || typeof window === "undefined" || !("MediaMetadata" in window)) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist || "ZAMBIA STORE Studio",
      album: "Ambiance Atelier — ZAMBIA STORE",
    });
  } catch {
    // Métadonnées système optionnelles.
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

/**
 * Définit la sélection courante (pistes actives uniquement).
 * Permet l'enchaînement automatique, les boutons précédent/suivant et
 * l'adaptation si l'admin désactive la piste en cours.
 */
export function setAmbientPlaylist(tracks: MusicTrack[]): void {
  const usable = usableTracks(tracks);
  const key = usable
    .map((track) => `${track.id}:${resolveAmbientAudioUrl(track)}`)
    .join("|");
  if (key === playlistKey) return;
  playlistKey = key;
  activePlaylist = usable;

  if (audio) syncAudioLoopFlag(audio);

  if (state.trackId && usable.length > 0) {
    const stillAvailable = usable.some((track) => track.id === state.trackId);
    if (!stillAvailable) {
      const fallback = usable[0];
      emit({ trackId: fallback.id, currentTime: 0, duration: 0 });
      const isActive = state.playing || Boolean(audio && !audio.paused);
      if (isActive) {
        void playAmbientTrack(fallback);
      } else {
        if (typeof window !== "undefined") {
          persist(STORAGE_KEYS.track, fallback.id);
        }
      }
      return;
    }
  }

  if (state.trackId && usable.length === 0) {
    emit({ trackId: null, currentTime: 0, duration: 0 });
  }
}

function ensureAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (audio) return audio;

  const element = new Audio();
  element.preload = "metadata";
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
  element.addEventListener("loadedmetadata", () => {
    emit({ duration: Number.isFinite(element.duration) ? element.duration : 0 });
  });
  element.addEventListener("durationchange", () => {
    emit({ duration: Number.isFinite(element.duration) ? element.duration : 0 });
  });
  element.addEventListener("timeupdate", () => {
    emit({ currentTime: Number.isFinite(element.currentTime) ? element.currentTime : 0 });
  });
  element.addEventListener("ended", () => {
    if (activePlaylist.length <= 1) {
      // Sécurité si `loop` a été désactivé : relancer la piste unique.
      try {
        element.currentTime = 0;
        void element.play();
      } catch {
        emit({ playing: false });
      }
      return;
    }
    const currentIndex = activePlaylist.findIndex(
      (track) => track.id === state.trackId
    );
    const nextTrack =
      activePlaylist[(Math.max(0, currentIndex) + 1) % activePlaylist.length];
    if (nextTrack) playAmbientTrack(nextTrack);
  });
  element.addEventListener("error", () => {
    if (!currentSrcUrl) return;
    emit({ playing: false, loading: false, error: "load" });
  });

  audio = element;
  bindMediaSession(element);
  return audio;
}

export function playAmbientTrack(track: MusicTrack): void {
  const element = ensureAudio();
  const requestToken = ++playRequestToken;
  if (!element) return;

  const url = resolveAmbientAudioUrl(track);
  if (!url) {
    emit({
      trackId: track.id,
      playing: false,
      loading: false,
      error: "unavailable",
      currentTime: 0,
      duration: 0,
    });
    return;
  }

  if (!activePlaylist.some((item) => item.id === track.id)) {
    activePlaylist = usableTracks([track, ...activePlaylist]);
  }
  syncAudioLoopFlag(element);

  const absoluteUrl = new URL(url, window.location.href).href;
  const sourceChanged = currentSrcUrl !== absoluteUrl;
  if (sourceChanged) {
    currentSrcUrl = absoluteUrl;
    element.src = url;
    element.load();
  }

  element.volume = state.volume;
  persist(STORAGE_KEYS.track, track.id);
  updateMediaSessionMetadata(track);
  emit({
    trackId: track.id,
    loading: true,
    error: null,
    ...(sourceChanged ? { currentTime: 0, duration: 0 } : {}),
  });

  element
    .play()
    .then(() => {
      if (requestToken !== playRequestToken) return;
      emit({ playing: true, loading: false, error: null });
    })
    .catch((err: unknown) => {
      if (requestToken !== playRequestToken) return;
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
    });
}

export function pauseAmbientTrack(): void {
  playRequestToken += 1;
  if (audio) audio.pause();
  emit({ playing: false, loading: false });
}

export function stopAmbientTrack(): void {
  playRequestToken += 1;
  if (audio) {
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Le média n'est pas encore prêt : rien à réinitialiser.
    }
  }
  emit({ playing: false, loading: false, currentTime: 0 });
}

export function toggleAmbientTrack(track: MusicTrack): void {
  if (state.playing && state.trackId === track.id) {
    pauseAmbientTrack();
    return;
  }
  playAmbientTrack(track);
}

export function selectAmbientTrack(track: MusicTrack): void {
  const isPlaying = state.playing || Boolean(audio && !audio.paused);
  if (isPlaying) {
    playAmbientTrack(track);
    return;
  }
  persist(STORAGE_KEYS.track, track.id);
  updateMediaSessionMetadata(track);
  emit({ trackId: track.id, error: null, currentTime: 0, duration: 0 });
}

export function skipAmbientTrack(direction: 1 | -1): void {
  if (activePlaylist.length === 0) return;
  let index = activePlaylist.findIndex((track) => track.id === state.trackId);
  if (index < 0) index = 0;
  const nextIndex =
    (index + direction + activePlaylist.length) % activePlaylist.length;
  const nextTrack = activePlaylist[nextIndex];
  const isActive = state.playing || Boolean(audio && !audio.paused);
  if (isActive) {
    playAmbientTrack(nextTrack);
  } else {
    selectAmbientTrack(nextTrack);
  }
}

export function seekAmbientTrack(seconds: number): void {
  if (!audio) return;
  const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
  const target = Math.min(
    duration > 0 ? duration : Number.MAX_SAFE_INTEGER,
    Math.max(0, Number.isFinite(seconds) ? seconds : 0)
  );
  try {
    audio.currentTime = target;
    emit({ currentTime: target });
  } catch {
    // Le média n'est pas encore prêt pour un déplacement.
  }
}

export function setAmbientVolume(value: number): void {
  const volume = clampVolume(value);
  if (audio) audio.volume = volume;
  if (typeof window !== "undefined") persist(STORAGE_KEYS.volume, String(volume));
  emit({ volume });
}
