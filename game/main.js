// main.js — Comet Courier bootstrap: canvas, input, the frame loop and
// the deterministic screenshot scenes (?shot=<name>&seed=1).
import { CometCourier } from './game.js';

const canvas = document.getElementById('game');
const game = new CometCourier(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

if (shot) {
  game.setupShot(shot, seed);
  game.render();
} else {
  game.render();
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (e.repeat) return;
  game.onKeyDown(e.code);
});
window.addEventListener('keyup', (e) => game.onKeyUp(e.code));
canvas.addEventListener('pointerdown', () => game.onPointer());

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
