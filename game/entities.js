// entities.js — the moving things in Comet Courier: asteroids, parcels,
// the delivery beacon and the spark particles they leave behind.
// Entities are plain objects; factories take the seeded rng so spawns
// are deterministic for a given seed.
import { range, rangeInt, pick } from './rng.js';

export const WORLD_W = 1280;
export const WORLD_H = 720;

// A drifting rock. kind: 'rock' | 'splitter' | 'shard'.
export function makeAsteroid(rng, wave, edge) {
  const kind = pick(rng, wave >= 2 ? ['rock', 'rock', 'splitter'] : ['rock']);
  const radius = kind === 'splitter' ? range(rng, 30, 38) : range(rng, 20, 42);
  const speed = range(rng, 40, 70) + wave * 9;
  const angle = range(rng, 0, Math.PI * 2);
  let x;
  let y;
  if (edge === 'left') { x = -radius; y = range(rng, 0, WORLD_H); }
  else if (edge === 'right') { x = WORLD_W + radius; y = range(rng, 0, WORLD_H); }
  else if (edge === 'top') { x = range(rng, 0, WORLD_W); y = -radius; }
  else { x = range(rng, 0, WORLD_W); y = WORLD_H + radius; }
  // Drift roughly toward the middle so rocks cross the playfield.
  const aim = Math.atan2(WORLD_H / 2 - y, WORLD_W / 2 - x) + range(rng, -0.7, 0.7);
  return {
    kind,
    x,
    y,
    vx: Math.cos(aim) * speed,
    vy: Math.sin(aim) * speed,
    radius,
    rot: range(rng, 0, Math.PI * 2),
    rotSpeed: range(rng, -1.2, 1.2),
    bumps: Array.from({ length: 8 }, () => range(rng, 0.75, 1.15)),
    nearMissAt: -10,
  };
}

// A splitter hit by the ship breaks into two small fast shards.
export function splitAsteroid(parent, rng) {
  const shards = [];
  for (let i = 0; i < 2; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const speed = range(rng, 120, 180);
    shards.push({
      kind: 'shard',
      x: parent.x,
      y: parent.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      radius: range(rng, 12, 16),
      rot: range(rng, 0, Math.PI * 2),
      rotSpeed: range(rng, -2.5, 2.5),
      bumps: Array.from({ length: 7 }, () => range(rng, 0.75, 1.15)),
      nearMissAt: -10,
    });
  }
  return shards;
}

// A glowing star-mail parcel the courier must collect.
export function makeParcel(rng) {
  return {
    x: range(rng, 90, WORLD_W - 90),
    y: range(rng, 110, WORLD_H - 90),
    bob: range(rng, 0, Math.PI * 2),
    bobSpeed: range(rng, 1.5, 2.5),
    taken: false,
  };
}

// The beacon ring parcels are delivered to. It wanders slowly.
export function makeBeacon(rng) {
  return {
    x: range(rng, 220, WORLD_W - 220),
    y: range(rng, 170, WORLD_H - 170),
    radius: 64,
    pulse: 0,
    vx: range(rng, -14, 14),
    vy: range(rng, -10, 10),
  };
}

// One spark of a burst (pickup, hit, delivery).
export function makeBurst(x, y, color, count, rng) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const speed = range(rng, 40, 220);
    parts.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: range(rng, 0.35, 0.8),
      maxLife: 0.8,
      color,
      size: range(rng, 2, 5),
    });
  }
  return parts;
}

// A drifting star for the parallax background.
export function makeStar(rng, layer) {
  return {
    x: range(rng, 0, WORLD_W),
    y: range(rng, 0, WORLD_H),
    size: layer === 0 ? range(rng, 0.6, 1.4) : range(rng, 1.4, 2.6),
    speed: layer === 0 ? 6 : 16,
    twinkle: range(rng, 0, Math.PI * 2),
  };
}

export function clampToWorld(e, margin) {
  e.x = Math.max(margin, Math.min(WORLD_W - margin, e.x));
  e.y = Math.max(margin, Math.min(WORLD_H - margin, e.y));
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export { rangeInt };
