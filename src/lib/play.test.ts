import { describe, expect, it } from 'vitest';
import { push, type Spring, step } from './play';

describe('push', () => {
  it('does nothing outside the radius', () => {
    expect(push(200, 0)).toEqual({ x: 0, y: 0 });
    expect(push(0, 120)).toEqual({ x: 0, y: 0 });
  });

  it('pushes away from the pointer, harder the closer it is', () => {
    const far = push(80, 0);
    const near = push(20, 0);
    expect(far.x).toBeGreaterThan(0);
    expect(near.x).toBeGreaterThan(far.x);
    expect(push(-40, 0).x).toBeLessThan(0);
    expect(push(0, 40).y).toBeGreaterThan(0);
  });

  it('has a way out when the pointer is exactly on the letter', () => {
    const p = push(0, 0);
    expect(Number.isFinite(p.x)).toBe(true);
    expect(p.y).toBeLessThan(0);
  });
});

describe('step', () => {
  const run = (spring: Spring, goalX: number, goalY: number, seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 120) step(spring, goalX, goalY, 1 / 120);
  };

  it('brings a displaced letter back to rest', () => {
    const spring: Spring = { x: 40, y: -60, vx: 0, vy: 0 };
    run(spring, 0, 0, 3);
    expect(Math.abs(spring.x)).toBeLessThan(0.01);
    expect(Math.abs(spring.y)).toBeLessThan(0.01);
  });

  it('overshoots a little before it settles (it is a spring, not a slide)', () => {
    const spring: Spring = { x: 0, y: -80, vx: 0, vy: 0 };
    let crossed = false;
    for (let t = 0; t < 2; t += 1 / 120) {
      step(spring, 0, 0, 1 / 120);
      if (spring.y > 0.5) crossed = true;
    }
    expect(crossed).toBe(true);
  });

  it('moves towards a pushed goal and holds there', () => {
    const spring: Spring = { x: 0, y: 0, vx: 0, vy: 0 };
    run(spring, 30, 0, 3);
    expect(spring.x).toBeCloseTo(30, 1);
  });
});
