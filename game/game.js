// game.js — Comet Courier's rules, state machine and update loop.
// One rule learned in ten seconds: collect parcels, dodge rocks, deliver
// to the beacon. Waves escalate; risk pays through near-miss bonuses.
import { makeRng, range, pick } from './rng.js';
import {
  WORLD_W, WORLD_H, makeAsteroid, splitAsteroid, makeParcel, makeBeacon,
  makeBurst, makeStar, distance,
} from './entities.js';
import {
  drawBackground, drawShip, drawAsteroid, drawParcel, drawBeacon,
  drawParticles, drawHud, drawTitle, drawGameOver, drawPaused,
} from './render.js';
import { SoundBank } from './audio.js';

export const SHIP_RADIUS = 16;
export const DASH_COOLDOWN = 2.5;
export const DASH_TIME = 0.28;
export const DASH_SPEED = 720;
export const CARRY_MAX = 3;

export class CometCourier {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sounds = new SoundBank();
    this.rng = makeRng(1);
    this.time = 0;
    this.state = 'title'; // title | playing | paused | gameover
    this.stars = [Array.from({ length: 70 }, () => makeStar(this.rng, 0)),
                  Array.from({ length: 40 }, () => makeStar(this.rng, 1))];
    this.keys = new Set();
    this.shotMode = false;
    this.resetRun();
  }

  resetRun() {
    this.score = 0;
    this.hull = 3;
    this.wave = 1;
    this.delivered = 0;
    this.nearMisses = 0;
    this.carried = 0;
    this.carryMax = CARRY_MAX;
    this.dashCooldown = 0;
    this.dashCooldownMax = DASH_COOLDOWN;
    this.ship = {
      x: WORLD_W / 2, y: WORLD_H / 2 + 80, vx: 0, vy: 0,
      angle: -Math.PI / 2, thrusting: false, invuln: 0, dashTime: 0,
      carried: 0,
    };
    this.asteroids = [];
    this.parcels = [];
    this.particles = [];
    this.beacon = makeBeacon(this.rng);
    this.bannerText = '';
    this.bannerTime = 0;
    this.toastText = '';
    this.toastTime = 0;
    this.waveQuota = 3;
    this.waveDelivered = 0;
    this.spawnTimer = 0;
    this.parcelTimer = 0;
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    this.waveQuota = 2 + n;
    this.waveDelivered = 0;
    this.bannerText = `WAVE ${n}`;
    this.bannerTime = 2.2;
    const count = 4 + n * 2;
    for (let i = 0; i < count; i++) {
      this.asteroids.push(makeAsteroid(this.rng, n, pick(this.rng, ['left', 'right', 'top', 'bottom'])));
    }
    for (let i = 0; i < 2; i++) this.parcels.push(makeParcel(this.rng));
  }

  startGame() {
    this.resetRun();
    this.state = 'playing';
  }

  // --- deterministic screenshot scenes (?shot=<name>&seed=1) ---
  setupShot(name, seed) {
    this.shotMode = true;
    this.rng = makeRng(seed || 1);
    this.stars = [Array.from({ length: 70 }, () => makeStar(this.rng, 0)),
                  Array.from({ length: 40 }, () => makeStar(this.rng, 1))];
    this.time = 3.7;
    if (name === 'start') {
      this.state = 'title';
      this.resetRun();
      return;
    }
    if (name === 'gameover') {
      this.resetRun();
      this.state = 'gameover';
      this.score = 4860;
      this.wave = 7;
      this.delivered = 21;
      this.nearMisses = 34;
      this.hull = 0;
      this.bannerTime = 0;
      this.toastTime = 0;
      return;
    }
    // Playing scenes: cover (wave 3) and wave (wave 5, dense).
    const wave = name === 'wave' ? 5 : 3;
    this.resetRun();
    this.state = 'playing';
    this.score = name === 'wave' ? 3120 : 1240;
    this.wave = wave;
    this.hull = name === 'wave' ? 2 : 3;
    this.delivered = name === 'wave' ? 14 : 6;
    this.nearMisses = name === 'wave' ? 22 : 9;
    this.carried = 2;
    this.ship.carried = 2;
    this.ship.x = 470;
    this.ship.y = 430;
    this.ship.angle = -0.6;
    this.ship.thrusting = true;
    this.asteroids = [];
    const count = name === 'wave' ? 18 : 10;
    for (let i = 0; i < count; i++) {
      const a = makeAsteroid(this.rng, wave, pick(this.rng, ['left', 'right', 'top', 'bottom']));
      // Pull rocks into the frame for a busy mid-game read.
      a.x = range(this.rng, 60, WORLD_W - 60);
      a.y = range(this.rng, 110, WORLD_H - 90);
      this.asteroids.push(a);
    }
    this.parcels = [makeParcel(this.rng), makeParcel(this.rng), makeParcel(this.rng)];
    this.parcels[0].x = 640; this.parcels[0].y = 250;
    this.parcels[1].x = 980; this.parcels[1].y = 470;
    this.parcels[2].x = 220; this.parcels[2].y = 560;
    this.beacon.x = 1020;
    this.beacon.y = 200;
    this.bannerTime = 0;
    this.toastText = name === 'wave' ? 'NEAR MISS +5' : '';
    this.toastTime = name === 'wave' ? 1.2 : 0;
    this.dashCooldown = name === 'wave' ? 1.1 : 0;
    // A few sparks for life.
    this.particles = makeBurst(640, 250, '#ffd34d', 10, this.rng);
    for (const p of this.particles) p.life = 0.5;
  }

  // --- input ---
  onKeyDown(code) {
    this.sounds.ensure();
    if (code === 'KeyP' && (this.state === 'playing' || this.state === 'paused')) {
      this.state = this.state === 'playing' ? 'paused' : 'playing';
      return;
    }
    if (code === 'KeyR' && (this.state === 'gameover' || this.state === 'playing' || this.state === 'paused')) {
      this.startGame();
      return;
    }
    if (code === 'Enter' && this.state === 'title') {
      this.startGame();
      return;
    }
    if ((code === 'Space' || code === 'Spacebar') && this.state === 'playing') {
      this.tryDash();
      return;
    }
    this.keys.add(code);
  }

  onKeyUp(code) {
    this.keys.delete(code);
  }

  onPointer() {
    this.sounds.ensure();
    if (this.state === 'title') {
      this.startGame();
      return;
    }
    if (this.state === 'playing') this.tryDash();
  }

  tryDash() {
    if (this.dashCooldown > 0 || this.ship.dashTime > 0) return;
    const s = this.ship;
    const mag = Math.hypot(s.vx, s.vy);
    const dir = mag > 20 ? Math.atan2(s.vy, s.vx) : s.angle;
    s.vx = Math.cos(dir) * DASH_SPEED;
    s.vy = Math.sin(dir) * DASH_SPEED;
    s.dashTime = DASH_TIME;
    s.invuln = Math.max(s.invuln, DASH_TIME + 0.1);
    this.dashCooldown = DASH_COOLDOWN;
    this.sounds.dash();
  }

  // --- update ---
  update(dt) {
    this.time += dt;
    if (this.bannerTime > 0) this.bannerTime -= dt;
    if (this.toastTime > 0) this.toastTime -= dt;
    // Starfield drift.
    for (const layer of this.stars) {
      for (const s of layer) {
        s.x -= s.speed * dt;
        if (s.x < 0) s.x += WORLD_W;
      }
    }
    if (this.state !== 'playing') {
      this.updateParticles(dt);
      return;
    }
    const s = this.ship;
    // Steering: WASD / arrows thrust.
    let ax = 0;
    let ay = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ax -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ax += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ay -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ay += 1;
    s.thrusting = ax !== 0 || ay !== 0;
    if (s.thrusting) {
      const len = Math.hypot(ax, ay);
      ax /= len;
      ay /= len;
      s.vx += ax * 460 * dt;
      s.vy += ay * 460 * dt;
      s.angle = Math.atan2(ay, ax);
    }
    s.vx *= Math.pow(0.4, dt);
    s.vy *= Math.pow(0.4, dt);
    const speed = Math.hypot(s.vx, s.vy);
    const maxSpeed = s.dashTime > 0 ? DASH_SPEED : 330;
    if (speed > maxSpeed) {
      s.vx = (s.vx / speed) * maxSpeed;
      s.vy = (s.vy / speed) * maxSpeed;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.x = Math.max(SHIP_RADIUS, Math.min(WORLD_W - SHIP_RADIUS, s.x));
    s.y = Math.max(SHIP_RADIUS, Math.min(WORLD_H - SHIP_RADIUS, s.y));
    if (s.invuln > 0) s.invuln -= dt;
    if (s.dashTime > 0) s.dashTime -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    s.carried = this.carried;

    // Asteroids drift, spin and wrap around the edges.
    for (const a of this.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.rotSpeed * dt;
      const m = a.radius + 30;
      if (a.x < -m) a.x = WORLD_W + m;
      if (a.x > WORLD_W + m) a.x = -m;
      if (a.y < -m) a.y = WORLD_H + m;
      if (a.y > WORLD_H + m) a.y = -m;
      // Near miss: close pass without a hit pays for risk.
      if (s.invuln <= 0 && s.dashTime <= 0) {
        const d = distance(s.x, s.y, a.x, a.y);
        const gap = d - a.radius - SHIP_RADIUS;
        if (gap > 0 && gap < 26 && this.time - a.nearMissAt > 1.2) {
          a.nearMissAt = this.time;
          this.score += 5;
          this.nearMisses += 1;
          this.toastText = 'NEAR MISS +5';
          this.toastTime = 0.9;
          this.sounds.nearMiss();
        }
      }
    }

    // Trickle in fresh rocks so the field never empties.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = Math.max(1.2, 3.4 - this.wave * 0.25);
      this.asteroids.push(makeAsteroid(this.rng, this.wave, pick(this.rng, ['left', 'right', 'top', 'bottom'])));
      if (this.asteroids.length > 14 + this.wave * 2) this.asteroids.shift();
    }

    // Parcels bob and get collected.
    this.parcelTimer -= dt;
    if (this.parcelTimer <= 0 && this.parcels.length < 4) {
      this.parcelTimer = 2.5;
      this.parcels.push(makeParcel(this.rng));
    }
    for (const p of this.parcels) {
      if (p.taken) continue;
      if (distance(s.x, s.y, p.x, p.y) < SHIP_RADIUS + 22 && this.carried < this.carryMax) {
        p.taken = true;
        this.carried += 1;
        this.score += 10;
        this.particles.push(...makeBurst(p.x, p.y, '#ffd34d', 14, this.rng));
        this.sounds.pickup();
      }
    }
    this.parcels = this.parcels.filter((p) => !p.taken);

    // Beacon drifts and takes deliveries.
    const b = this.beacon;
    b.pulse += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < 140 || b.x > WORLD_W - 140) b.vx *= -1;
    if (b.y < 140 || b.y > WORLD_H - 140) b.vy *= -1;
    if (this.carried > 0 && distance(s.x, s.y, b.x, b.y) < b.radius + SHIP_RADIUS) {
      const n = this.carried;
      this.score += n * 50 + this.wave * 5;
      this.delivered += n;
      this.waveDelivered += n;
      this.carried = 0;
      this.particles.push(...makeBurst(b.x, b.y, '#5ee6ff', 26, this.rng));
      this.sounds.deliver();
      if (this.waveDelivered >= this.waveQuota) {
        this.score += 100;
        this.sounds.waveClear();
        this.startWave(this.wave + 1);
      }
    }

    // Ship vs rock collisions.
    if (s.invuln <= 0) {
      for (let i = 0; i < this.asteroids.length; i++) {
        const a = this.asteroids[i];
        if (distance(s.x, s.y, a.x, a.y) < a.radius + SHIP_RADIUS - 4) {
          this.asteroids.splice(i, 1);
          if (a.kind === 'splitter') {
            this.asteroids.push(...splitAsteroid(a, this.rng));
          }
          this.hull -= 1;
          s.invuln = 1.6;
          s.vx = -s.vx * 0.4;
          s.vy = -s.vy * 0.4;
          this.particles.push(...makeBurst(s.x, s.y, '#ff6b81', 22, this.rng));
          this.sounds.hit();
          this.toastText = a.kind === 'splitter' ? 'SPLITTER! IT BROKE APART' : 'HULL HIT!';
          this.toastTime = 1.1;
          if (this.hull <= 0) {
            this.state = 'gameover';
            this.bannerTime = 0;
            this.sounds.gameOver();
          }
          break;
        }
      }
    }

    this.updateParticles(dt);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  // --- render ---
  render() {
    const ctx = this.ctx;
    drawBackground(ctx, this.stars, this.time);
    if (this.state === 'title') {
      drawTitle(ctx, this.time);
      return;
    }
    drawBeacon(ctx, this.beacon, this.time);
    for (const p of this.parcels) drawParcel(ctx, p, this.time);
    for (const a of this.asteroids) drawAsteroid(ctx, a);
    drawParticles(ctx, this.particles);
    if (this.state !== 'gameover') drawShip(ctx, this.ship, this.time);
    drawHud(ctx, this);
    if (this.state === 'gameover') drawGameOver(ctx, this);
    if (this.state === 'paused') drawPaused(ctx);
  }

  // One fixed step, used by the animation loop.
  frame(dt) {
    if (!this.shotMode) this.update(dt);
    this.render();
  }
}
