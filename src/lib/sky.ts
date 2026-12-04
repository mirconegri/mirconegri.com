import { clamp, smooth } from './ascii';

/**
 * The sky over a place for any moment: where the sun and the moon are, how much of the moon
 * is lit, and a few smooth 0..1 factors the picture reads from. Low-precision formulas
 * (a few arc minutes for the sun, about a degree for the moon): plenty for a picture made of
 * characters. Pure: the same Date always gives the same sky.
 */

export interface Place {
  /** Degrees north. */
  lat: number;
  /** Degrees east. */
  lng: number;
}

export const TRENTO: Place = { lat: 46.0679, lng: 11.1211 };

/** Where a body stands. Azimuth counts from the south, towards the west (negative: east). */
export interface Position {
  /** Degrees above the horizon, negative below. */
  altitude: number;
  /** Degrees from the south, positive towards the west. */
  azimuth: number;
}

export type Phase = 'night' | 'dawn' | 'glow' | 'day' | 'dusk';

export interface Sky {
  sun: Position;
  moon: Position & {
    /** Fraction of the disc that is lit, 0 (new) to 1 (full). */
    lit: number;
    /** Where it is in the month: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
    cycle: number;
  };
  /** Daylight: 0 in the dark, 1 in full sun. */
  day: number;
  /** How many stars show: 1 on a dark night, 0 by day. */
  stars: number;
  /** Warm light of sunrise and sunset, peaking just as the sun meets the horizon. */
  warm: number;
  phase: Phase;
  /** How far the stars have turned, as a fraction of one turn. */
  turn: number;
}

const RAD = Math.PI / 180;
const DAY_MS = 86_400_000;
const J1970 = 2_440_588;
const J2000 = 2_451_545;
const OBLIQUITY = RAD * 23.4397;
const SUN_DISTANCE = 149_598_000; // km

const toDays = (date: Date): number => date.getTime() / DAY_MS - 0.5 + J1970 - J2000;

const rightAscension = (lon: number, lat: number): number =>
  Math.atan2(Math.sin(lon) * Math.cos(OBLIQUITY) - Math.tan(lat) * Math.sin(OBLIQUITY), Math.cos(lon));

const declination = (lon: number, lat: number): number =>
  Math.asin(Math.sin(lat) * Math.cos(OBLIQUITY) + Math.cos(lat) * Math.sin(OBLIQUITY) * Math.sin(lon));

const siderealTime = (days: number, west: number): number => RAD * (280.16 + 360.9856235 * days) - west;

interface Equatorial {
  ra: number;
  dec: number;
  dist: number;
}

function sunCoords(days: number): Equatorial {
  const mean = RAD * (357.5291 + 0.98560028 * days);
  const centre = RAD * (1.9148 * Math.sin(mean) + 0.02 * Math.sin(2 * mean) + 0.0003 * Math.sin(3 * mean));
  const lon = mean + centre + RAD * 102.9372 + Math.PI;
  return { ra: rightAscension(lon, 0), dec: declination(lon, 0), dist: SUN_DISTANCE };
}

function moonCoords(days: number): Equatorial {
  const lon = RAD * (218.316 + 13.176396 * days);
  const anomaly = RAD * (134.963 + 13.064993 * days);
  const node = RAD * (93.272 + 13.22935 * days);
  const l = lon + RAD * 6.289 * Math.sin(anomaly);
  const b = RAD * 5.128 * Math.sin(node);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: 385_001 - 20_905 * Math.cos(anomaly) };
}

function position(hourAngle: number, lat: number, dec: number): Position {
  const azimuth = Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat));
  const altitude = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle));
  return { altitude: altitude / RAD, azimuth: azimuth / RAD };
}

/** The label for a moment, from the sun's height and which side of noon it is on. */
export function phaseOf(sun: Position): Phase {
  const morning = sun.azimuth < 0;
  if (sun.altitude >= 5) return 'day';
  if (sun.altitude >= -4) return 'glow';
  if (sun.altitude >= -12) return morning ? 'dawn' : 'dusk';
  return 'night';
}

export function skyAt(date: Date, place: Place = TRENTO): Sky {
  const days = toDays(date);
  const lat = RAD * place.lat;
  const west = RAD * -place.lng;
  const sidereal = siderealTime(days, west);

  const s = sunCoords(days);
  const m = moonCoords(days);
  const sun = position(sidereal - s.ra, lat, s.dec);
  const moonPos = position(sidereal - m.ra, lat, m.dec);

  // How far the moon is from the sun, as seen from the Earth, and which side the lit part is on.
  const elongation = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const incidence = Math.atan2(s.dist * Math.sin(elongation), m.dist - s.dist * Math.cos(elongation));
  const angle = Math.atan2(
    Math.cos(s.dec) * Math.sin(s.ra - m.ra),
    Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra),
  );

  const lit = (1 + Math.cos(incidence)) / 2;
  const cycle = 0.5 + (0.5 * incidence * (angle < 0 ? -1 : 1)) / Math.PI;

  const turn = (((sidereal / (2 * Math.PI)) % 1) + 1) % 1;

  return {
    sun,
    moon: { ...moonPos, lit, cycle },
    day: smooth(clamp((sun.altitude + 4) / 14, 0, 1)),
    stars: 1 - smooth(clamp((sun.altitude + 14) / 12, 0, 1)),
    warm: Math.exp(-(((sun.altitude + 1.5) / 5) ** 2)),
    phase: phaseOf(sun),
    turn,
  };
}
