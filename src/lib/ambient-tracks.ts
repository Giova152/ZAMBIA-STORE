import type { MusicTrack } from "@/types/store";

/**
 * Pistes d'ambiance originales ZAMBIA STORE (boucles WAV libres de droits,
 * servies localement depuis /public/audio pour un fonctionnement hors-ligne).
 */
export const AMBIENT_TRACK_AUDIO: Record<string, string> = {
  "trk-1": "/audio/lusaka-sunset.wav",
  "trk-2": "/audio/kafue-morning-breeze.wav",
  "trk-3": "/audio/atelier-velvet.wav",
};

export function resolveAmbientAudioUrl(
  track: Pick<MusicTrack, "id" | "audioUrl">
): string {
  const explicit = track.audioUrl?.trim();
  if (explicit) return explicit;
  return AMBIENT_TRACK_AUDIO[track.id] || "";
}
