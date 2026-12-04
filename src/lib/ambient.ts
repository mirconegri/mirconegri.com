import type { Frame } from './horizon';
import type { Sky } from './sky';

/**
 * Small things that happen in the picture on their own: a few birds crossing by day, a
 * shooting star now and then at night, and a ring that spreads where you tap. They are
 * written over a finished frame. Seeded, so tests can replay them.
 */

const CELL_ASPECT = 1.8;

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Bird {
  x: number;
  y: number;
  speed: number;
  phase: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

interface Ripple {
  col: number;
  row: number;
  age: number;
}

const RIPPLE_LIFE = 1.1;

export class Ambient {
  private readonly random: () => number;
  private birds: Bird[] = [];
  private meteors: Meteor[] = [];
  private ripples: Ripple[] = [];
  private nextBird = 4;
  private nextMeteor = 3;
  private clock = 0;

  constructor(
    private readonly cols: number,
    private readonly rows: number,
    private readonly line: number,
    seed = 3,
  ) {
    this.random = seeded(seed);
  }

  /** True while something is moving, so the caller knows to keep drawing. */
  get busy(): boolean {
    return this.birds.length + this.meteors.length + this.ripples.length > 0;
  }

  ripple(col: number, row: number): void {
    this.ripples.push({ col, row, age: 0 });
    if (this.ripples.length > 6) this.ripples.shift();
  }

  update(dt: number, sky: Sky): void {
    this.clock += dt;

    // Birds: a small flock now and then, only in daylight.
    this.nextBird -= dt;
    if (this.nextBird <= 0) {
      this.nextBird = 9 + this.random() * 14;
      if (sky.day > 0.6) this.spawnFlock();
    }
    for (const bird of this.birds) {
      bird.x += bird.speed * dt;
      bird.y += Math.sin(this.clock * 0.9 + bird.phase) * 0.35 * dt;
    }
    // They roost when the light goes.
    this.birds = sky.day < 0.25 ? [] : this.birds.filter((bird) => bird.x < this.cols + 6);

    // Shooting stars: only on a dark night.
    this.nextMeteor -= dt;
    if (this.nextMeteor <= 0) {
      this.nextMeteor = 5 + this.random() * 9;
      if (sky.stars > 0.6) this.spawnMeteor();
    }
    for (const meteor of this.meteors) {
      meteor.age += dt;
      meteor.x += meteor.vx * dt;
      meteor.y += meteor.vy * dt;
    }
    this.meteors = this.meteors.filter((meteor) => meteor.age < meteor.life);

    for (const ripple of this.ripples) ripple.age += dt;
    this.ripples = this.ripples.filter((ripple) => ripple.age < RIPPLE_LIFE);
  }

  /** Writes everything that is alive into the frame. Birds and meteors keep to the sky. */
  apply(frame: Frame): void {
    const flap = Math.floor(this.clock * 4);

    for (const bird of this.birds) {
      this.put(frame, bird.x, bird.y, (flap + Math.floor(bird.phase)) % 2 === 0 ? 'v' : '~', false);
    }

    for (const meteor of this.meteors) {
      const fade = 1 - meteor.age / meteor.life;
      const trail = Math.max(1, Math.round(5 * fade));
      const length = Math.hypot(meteor.vx, meteor.vy);
      for (let i = 0; i < trail; i += 1) {
        const back = (i * 0.9) / length;
        const glyph = i === 0 ? '*' : i < 2 ? '+' : i < 4 ? '-' : '.';
        this.put(frame, meteor.x - meteor.vx * back, meteor.y - meteor.vy * back, glyph, false);
      }
    }

    for (const ripple of this.ripples) {
      const radius = ripple.age * 20;
      const sharp = ripple.age < 0.3 ? 'o' : '.';
      this.ring(frame, ripple, radius, sharp);
      if (radius > 5) this.ring(frame, ripple, radius - 4.5, '.');
    }
  }

  private ring(frame: Frame, ripple: Ripple, radius: number, glyph: string): void {
    const steps = Math.max(10, Math.round(radius * 6));
    for (let i = 0; i < steps; i += 1) {
      const angle = (i / steps) * Math.PI * 2;
      this.put(frame, ripple.col + Math.cos(angle) * radius, ripple.row + (Math.sin(angle) * radius) / CELL_ASPECT, glyph, true);
    }
  }

  private spawnFlock(): void {
    const size = 3 + Math.floor(this.random() * 3);
    const y = this.line * (0.25 + this.random() * 0.3);
    const speed = 3.5 + this.random() * 2;
    for (let i = 0; i < size; i += 1) {
      this.birds.push({
        x: -2 - i * 3,
        y: y + (i % 2 === 0 ? 1 : -1) * i * 0.5,
        speed: speed * (0.95 + this.random() * 0.1),
        phase: this.random() * 6,
      });
    }
  }

  private spawnMeteor(): void {
    this.meteors.push({
      x: this.cols * (0.1 + this.random() * 0.6),
      y: this.line * (0.05 + this.random() * 0.3),
      vx: 26 + this.random() * 10,
      vy: 11 + this.random() * 5,
      age: 0,
      life: 0.55 + this.random() * 0.3,
    });
  }

  /** Puts a character in the air layer. `over` also clears the ground under it. */
  private put(frame: Frame, x: number, y: number, glyph: string, over: boolean): void {
    const col = Math.round(x);
    const row = Math.round(y);
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return;
    const ground = frame.ground[row];
    const air = frame.air[row];
    if (ground === undefined || air === undefined) return;
    if (ground[col] !== ' ') {
      if (!over) return;
      frame.ground[row] = `${ground.slice(0, col)} ${ground.slice(col + 1)}`;
    }
    frame.air[row] = `${air.slice(0, col)}${glyph}${air.slice(col + 1)}`;
  }
}
