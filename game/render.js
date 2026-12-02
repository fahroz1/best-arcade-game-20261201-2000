// render.js — every pixel of Comet Courier, drawn with canvas 2D shapes.
// No images: the skiff, rocks, parcels and beacon are all original vector art.
import { WORLD_W, WORLD_H } from './entities.js';

const GOLD = '#ffd34d';
const CYAN = '#5ee6ff';
const ROSE = '#ff6b81';

// Deep-space gradient background with two parallax star layers.
export function drawBackground(ctx, stars, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, '#0a1030');
  g.addColorStop(0.55, '#101a45');
  g.addColorStop(1, '#1a0f3d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  for (const layer of [0, 1]) {
    for (const s of stars[layer]) {
      const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + s.twinkle);
      ctx.globalAlpha = tw * (layer === 0 ? 0.55 : 0.95);
      ctx.fillStyle = '#dfe9ff';
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
  }
  ctx.globalAlpha = 1;
  // Faint nebula blobs for depth.
  drawNebula(ctx, 210, 140, 260, 'rgba(94, 230, 255, 0.05)');
  drawNebula(ctx, 1080, 560, 300, 'rgba(255, 107, 129, 0.05)');
  drawNebula(ctx, 950, 110, 220, 'rgba(255, 211, 77, 0.045)');
}

function drawNebula(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// The little courier skiff: a dart hull, cockpit glass and twin engines.
export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  // Engine flame when thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, -5);
    ctx.lineTo(-14 - flick, 0);
    ctx.lineTo(-14, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull.
  ctx.fillStyle = '#ffcf4d';
  ctx.strokeStyle = '#7a4d00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cockpit glass.
  ctx.fillStyle = CYAN;
  ctx.beginPath();
  ctx.arc(7, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  // Cargo stripe: shows parcels aboard as gold ticks.
  ctx.fillStyle = GOLD;
  for (let i = 0; i < ship.carried; i++) {
    ctx.fillRect(-10 + i * 6, -3, 4, 6);
  }
  ctx.restore();
  // Dash shield ring while dashing.
  if (ship.dashTime > 0) {
    ctx.strokeStyle = 'rgba(94, 230, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// A craggy rock; splitters are amber, shards are small and pale.
export function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  const base = a.kind === 'splitter' ? '#c98a3d' : a.kind === 'shard' ? '#8d97ad' : '#6f7a90';
  const edge = a.kind === 'splitter' ? '#ffb347' : '#3c4457';
  ctx.fillStyle = base;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  const n = a.bumps.length;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const r = a.radius * a.bumps[i];
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Craters.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(-a.radius * 0.3, -a.radius * 0.2, a.radius * 0.22, 0, Math.PI * 2);
  ctx.arc(a.radius * 0.35, a.radius * 0.3, a.radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  // Splitter warning core.
  if (a.kind === 'splitter') {
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.arc(0, 0, a.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// A glowing star-mail parcel: a gold envelope with a wax star seal.
export function drawParcel(ctx, p, time) {
  const bobY = Math.sin(time * p.bobSpeed + p.bob) * 5;
  ctx.save();
  ctx.translate(p.x, p.y + bobY);
  const glow = 0.5 + 0.3 * Math.sin(time * 3 + p.bob);
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 18 * glow;
  ctx.fillStyle = '#ffe08a';
  ctx.strokeStyle = '#a86f00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(-15, -11, 30, 22);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Envelope flap.
  ctx.strokeStyle = '#a86f00';
  ctx.beginPath();
  ctx.moveTo(-15, -11);
  ctx.lineTo(0, 2);
  ctx.lineTo(15, -11);
  ctx.stroke();
  // Star seal.
  ctx.fillStyle = '#ff5d5d';
  drawStar(ctx, 0, 4, 5, 5, 2.2);
  ctx.restore();
}

function drawStar(ctx, x, y, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// The delivery beacon: a pulsing cyan ring with a star in the middle.
export function drawBeacon(ctx, b, time) {
  const pulse = 1 + 0.12 * Math.sin(time * 2.4);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 22;
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(94, 230, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, b.radius * pulse + 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = CYAN;
  drawStar(ctx, 0, 0, 5, 16, 7);
  ctx.restore();
  // Label above the ring.
  ctx.fillStyle = '#bfefff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DELIVER HERE', b.x, b.y - b.radius - 18);
}

export function drawParticles(ctx, parts) {
  for (const p of parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

// HUD: hearts top-left, score top-center, wave top-right, dash bar bottom.
export function drawHud(ctx, game) {
  ctx.textBaseline = 'alphabetic';
  // Hull hearts, top-left.
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 36;
    const y = 36;
    ctx.fillStyle = i < game.hull ? ROSE : 'rgba(255,255,255,0.18)';
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    drawHeart(ctx, x, y, 12);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HULL', 24, 62);
  // Score, top-center.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), WORLD_W / 2, 46);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4ff';
  ctx.fillText('SCORE', WORLD_W / 2, 66);
  // Carried parcels under the score.
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`PARCELS ${game.carried} / ${game.carryMax}`, WORLD_W / 2, 88);
  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`WAVE ${game.wave}`, WORLD_W - 24, 42);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4ff';
  ctx.fillText(`DELIVERED ${game.delivered}`, WORLD_W - 24, 62);
  // Dash cooldown bar, bottom-center.
  const bw = 180;
  const bx = WORLD_W / 2 - bw / 2;
  const by = WORLD_H - 26;
  const frac = game.dashCooldown <= 0 ? 1 : 1 - game.dashCooldown / game.dashCooldownMax;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(bx, by, bw, 10);
  ctx.fillStyle = frac >= 1 ? CYAN : '#4d7ea8';
  ctx.fillRect(bx, by, bw * frac, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, bw, 10);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(frac >= 1 ? 'DASH READY — SPACE / CLICK' : 'DASH RECHARGING', WORLD_W / 2, by - 6);
  // Wave banner.
  if (game.bannerTime > 0) {
    ctx.globalAlpha = Math.min(1, game.bannerTime);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.bannerText, WORLD_W / 2, WORLD_H / 2 - 60);
    ctx.globalAlpha = 1;
  }
  // Near-miss toast.
  if (game.toastTime > 0) {
    ctx.globalAlpha = Math.min(1, game.toastTime * 2);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.toastText, WORLD_W / 2, 130);
    ctx.globalAlpha = 1;
  }
}

function drawHeart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.2, y, x - s * 0.6, y - s, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s, x + s * 1.2, y, x, y + s * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// Title screen.
export function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('COMET COURIER', WORLD_W / 2, 210);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('star-mail runs through the drifting rocks', WORLD_W / 2, 252);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Collect parcels. Dodge the rocks. Deliver to the beacon.', WORLD_W / 2, 330);
  ctx.fillText('Amber splitters burst into shards — give them room.', WORLD_W / 2, 360);
  ctx.fillStyle = '#cfe6ff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  const blink = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('WASD / ARROWS to fly  •  SPACE or CLICK to dash  •  P pause', WORLD_W / 2, 440);
  ctx.globalAlpha = 1;
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO FLY', WORLD_W / 2, 510);
  ctx.fillStyle = '#9fb4ff';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Near misses pay +5. A full hold delivered pays +50 a parcel.', WORLD_W / 2, 560);
}

// Game over screen.
export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.72)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = ROSE;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('SHIP DOWN', WORLD_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`FINAL SCORE  ${game.score}`, WORLD_W / 2, 270);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = '#cfe6ff';
  ctx.fillText(`Highest wave reached: ${game.wave}`, WORLD_W / 2, 320);
  ctx.fillText(`Parcels delivered: ${game.delivered}`, WORLD_W / 2, 354);
  ctx.fillText(`Near misses: ${game.nearMisses}`, WORLD_W / 2, 388);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', WORLD_W / 2, 460);
}

// Paused overlay.
export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.6)';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText('PAUSED', WORLD_W / 2, WORLD_H / 2 - 10);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cfe6ff';
  ctx.fillText('Press P to resume', WORLD_W / 2, WORLD_H / 2 + 30);
}
