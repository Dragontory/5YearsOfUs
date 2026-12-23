import type { MusicId, SoundId } from './catalog';
import type { SoundOptions } from './sounds';

/** Anything that can play the game's audio (the AudioDirector; nothing in tests). */
export interface SoundPlayer {
  play(id: SoundId, options?: SoundOptions): void;
  playMusic(id: MusicId | null, fadeSeconds?: number): void;
  duckMusic(level: number): void;
  readonly currentMusic: MusicId | null;
}

let player: SoundPlayer | null = null;

/**
 * One place every part of the game plays its audio through, so the interface (menus,
 * the card, the letter) and the cinematics needn't be handed the audio. Silent until a
 * player is set.
 */
export function setSoundPlayer(next: SoundPlayer | null): void {
  player = next;
}

export function playSound(id: SoundId, options?: SoundOptions): void {
  player?.play(id, options);
}

/** Changes the music (null: fades it out). */
export function playMusic(id: MusicId | null, fadeSeconds?: number): void {
  player?.playMusic(id, fadeSeconds);
}

/** Lowers the music for a moment (1 puts it back). */
export function duckMusic(level: number): void {
  player?.duckMusic(level);
}

/** The music playing now, to put it back after a moment with its own. */
export function currentMusic(): MusicId | null {
  return player?.currentMusic ?? null;
}
