import type { Lang } from './i18n';

/**
 * The radio band and the five signals on it.
 * Everything here is pure: where a signal sits, how strong it is at a given frequency,
 * and how the tuner "catches" a frequency the way a detent on a real knob does.
 */

export type ChannelId = 'identity' | 'projects' | 'lab' | 'archive' | 'contact';

export interface Channel {
  id: ChannelId;
  /** 1 to 5, as printed on the presets. */
  n: number;
  /** MHz. */
  freq: number;
  /** Carved into the field once the signal is clean. Letters only: the block font has no accents. */
  title: Record<Lang, string>;
}

export const BAND = { min: 88, max: 108 } as const;
export const SPAN = BAND.max - BAND.min;

/** Width of a signal, in MHz. Strength falls to about 37% one SIGMA away from the carrier. */
export const SIGMA = 0.3;
/** Strength at which the receiver counts the signal as found. */
export const TUNED_AT = 0.8;
/** Half-width of the detent that pulls the dial onto a carrier, in MHz. */
export const MAGNET = 0.32;

export const CHANNELS: readonly Channel[] = [
  { id: 'identity', n: 1, freq: 91.1, title: { en: 'IDENTITY', it: 'IDENTITA' } },
  { id: 'projects', n: 2, freq: 94.7, title: { en: 'PROJECTS', it: 'PROGETTI' } },
  { id: 'lab', n: 3, freq: 98.3, title: { en: 'LAB', it: 'LAB' } },
  { id: 'archive', n: 4, freq: 102.6, title: { en: 'ARCHIVE', it: 'ARCHIVIO' } },
  { id: 'contact', n: 5, freq: 106.4, title: { en: 'CONTACT', it: 'CONTATTI' } },
];

export function isChannelId(value: unknown): value is ChannelId {
  return CHANNELS.some((channel) => channel.id === value);
}

export function channelById(id: string): Channel | undefined {
  return CHANNELS.find((channel) => channel.id === id);
}

export function clampFreq(f: number): number {
  return Math.min(BAND.max, Math.max(BAND.min, f));
}

export function formatFreq(f: number): string {
  return f.toFixed(2);
}

/** Where the receiver is, relative to the nearest signal. */
export interface Reading {
  channel: Channel;
  /** f minus the carrier, in MHz. */
  delta: number;
  /** 0 to 1. */
  strength: number;
}

export function read(f: number): Reading {
  let best = CHANNELS[0] as Channel;
  for (const channel of CHANNELS) {
    if (Math.abs(f - channel.freq) < Math.abs(f - best.freq)) best = channel;
  }
  const delta = f - best.freq;
  return { channel: best, delta, strength: Math.exp(-((delta / SIGMA) ** 2)) };
}

export function isTuned(reading: Reading): boolean {
  return reading.strength >= TUNED_AT;
}

/**
 * Pulls a raw dial position toward the nearest carrier. Flat in the middle, continuous at the edge,
 * so the needle seems to "click" onto a signal and then lets go.
 */
export function snap(raw: number): number {
  const { channel, delta } = read(raw);
  const distance = Math.abs(delta);
  if (distance >= MAGNET) return raw;
  const t = distance / MAGNET;
  return channel.freq + Math.sign(delta) * MAGNET * t ** 3;
}

/**
 * The raw position that `snap` shows as `f`. It lets keys step in what the needle shows,
 * so the detent can be left one press at a time instead of pulling the needle back.
 */
export function unsnap(f: number): number {
  const { channel, delta } = read(f);
  const distance = Math.abs(delta);
  if (distance >= MAGNET) return f;
  return channel.freq + Math.sign(delta) * MAGNET * Math.cbrt(distance / MAGNET);
}

/** The next signal above (dir 1) or below (dir -1) the frequency, or undefined past the ends of the band. */
export function jump(f: number, dir: 1 | -1): Channel | undefined {
  const epsilon = 0.05;
  const ordered = dir === 1 ? CHANNELS : [...CHANNELS].reverse();
  return ordered.find((channel) => (dir === 1 ? channel.freq > f + epsilon : channel.freq < f - epsilon));
}

export function freqAtFraction(fraction: number): number {
  return clampFreq(BAND.min + Math.min(1, Math.max(0, fraction)) * SPAN);
}

export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}
