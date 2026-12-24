import type { Lang } from './i18n';

/**
 * The dial and the five channels on it.
 * Everything here is pure: where a channel sits, how strong it is at a given position,
 * and how the tuner "catches" a channel the way a detent on a real knob does.
 *
 * The dial runs in channel units: channel 1 sits at 1, channel 2 at 2, and so on, so one unit is the
 * distance between neighbours. A position of 2.4 is a bit past channel 2, on the way to 3.
 */

export type ChannelId = 'identity' | 'projects' | 'lab' | 'archive' | 'contact';

export interface Channel {
  id: ChannelId;
  /** 1 to 5, as printed on the presets. */
  n: number;
  /** Where the channel sits on the dial. */
  pos: number;
  /** Carved into the field once the signal is clean. Letters only: the block font has no accents. */
  title: Record<Lang, string>;
}

/** Half a channel of static before the first channel and after the last. */
export const BAND = { min: 0.5, max: 5.5 } as const;
export const SPAN = BAND.max - BAND.min;

/** Width of a signal. Strength falls to about 37% one SIGMA away from the carrier. */
export const SIGMA = 0.24;
/** Strength at which the receiver counts the signal as found: within a quarter of the gap to the next channel. */
export const TUNED_AT = 0.8;
/** Half-width of the detent that pulls the dial onto a carrier. */
export const MAGNET = 0.2;
/** One press of an arrow key, and one with shift. */
export const STEP = 0.02;
export const STEP_BIG = 0.1;
/** Dial units per wheel unit (a notch is about 120). */
export const WHEEL = 0.00013;

export const CHANNELS: readonly Channel[] = [
  { id: 'identity', n: 1, pos: 1, title: { en: 'IDENTITY', it: 'IDENTITA' } },
  { id: 'projects', n: 2, pos: 2, title: { en: 'PROJECTS', it: 'PROGETTI' } },
  { id: 'lab', n: 3, pos: 3, title: { en: 'LAB', it: 'LAB' } },
  { id: 'archive', n: 4, pos: 4, title: { en: 'ARCHIVE', it: 'ARCHIVIO' } },
  { id: 'contact', n: 5, pos: 5, title: { en: 'CONTACT', it: 'CONTATTI' } },
];

export const CHANNEL_NAMES: Record<ChannelId, Record<Lang, string>> = {
  identity: { en: 'identity', it: 'identità' },
  projects: { en: 'projects', it: 'progetti' },
  lab: { en: 'lab', it: 'laboratorio' },
  archive: { en: 'archive', it: 'archivio' },
  contact: { en: 'contact', it: 'contatti' },
};

export function isChannelId(value: unknown): value is ChannelId {
  return CHANNELS.some((channel) => channel.id === value);
}

export function channelById(id: string): Channel | undefined {
  return CHANNELS.find((channel) => channel.id === id);
}

export function clampPos(f: number): number {
  return Math.min(BAND.max, Math.max(BAND.min, f));
}

export function formatPos(f: number): string {
  return f.toFixed(2);
}

/** Where the receiver is, relative to the nearest signal. */
export interface Reading {
  channel: Channel;
  /** f minus the carrier. */
  delta: number;
  /** 0 to 1. */
  strength: number;
}

export function read(f: number): Reading {
  let best = CHANNELS[0] as Channel;
  for (const channel of CHANNELS) {
    if (Math.abs(f - channel.pos) < Math.abs(f - best.pos)) best = channel;
  }
  const delta = f - best.pos;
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
  return channel.pos + Math.sign(delta) * MAGNET * t ** 3;
}

/**
 * The raw position that `snap` shows as `f`. It lets keys step in what the needle shows,
 * so the detent can be left one press at a time instead of pulling the needle back.
 */
export function unsnap(f: number): number {
  const { channel, delta } = read(f);
  const distance = Math.abs(delta);
  if (distance >= MAGNET) return f;
  return channel.pos + Math.sign(delta) * MAGNET * Math.cbrt(distance / MAGNET);
}

/** The next channel above (dir 1) or below (dir -1) the position, or undefined past the ends of the band. */
export function jump(f: number, dir: 1 | -1): Channel | undefined {
  const epsilon = 0.02;
  return dir === 1
    ? CHANNELS.find((channel) => channel.pos > f + epsilon)
    : CHANNELS.findLast((channel) => channel.pos < f - epsilon);
}

export function posAtFraction(fraction: number): number {
  return clampPos(BAND.min + Math.min(1, Math.max(0, fraction)) * SPAN);
}

/** A gentler start and stop than `easeInOut`: the dial never speeds up to a streak, so the static it crosses reads as one slow wash. */
export function easeInOutSine(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return (1 - Math.cos(Math.PI * x)) / 2;
}

export function easeInOut(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}
