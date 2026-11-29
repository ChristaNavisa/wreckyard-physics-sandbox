// main.js — WRECKYARD's entrypoint: the game loop, keyboard + mouse input,
// toolbar + HUD wiring, challenge banners, and the ?shot=N staging mode
// that freezes a dramatic moment for screenshots (real renders of this
// game's own code, stepped a fixed number of times, then drawn once).

import { PhysicsWorld, GROUND_Y } from './physics.js';
import { Renderer } from './render.js';
import { Builder, Cannon } from './builder.js';
import { Challenges } from './challenges.js';
import { SoundBank } from './audio.js';
import { buildYard, buildShotScene } from './scenes.js';
import { TOOL_KEYS, TOOL_ORDER } from './materials.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
void ctx;

const params = new URLSearchParams(window.location.search);
const shotMode = Number(params.get('shot') || 0);

const world = new PhysicsWorld();
const renderer = new Renderer(canvas);
const sound = new SoundBank();
const cannon = new Cannon(1120, GROUND_Y - 6);
const star = { x: 1150, y: 210, taken: false };
const challenges = new Challenges(world, star);
const builder = new Builder(world, sound);

// Wire physics events to sound + particles.
world.onBreak = (x, y, material) => {
  sound.snap();
  renderer.burst(x, y, 10, material === 'steel' ? '#8d9aa8' : '#b5772f', 220, 4);
  renderer.addShake(4);
};
world.onImpact = (x, y, strength, kind) => {
  if (kind === 'ball' || kind === 'wheel') sound.thud(strength);
  if (strength > 0.6) renderer.burst(x, y, 4, '#cbb98a', 120, 3);
};
world.onSplash = (x, y) => {
  renderer.burst(x, y, 8, '#7cc4ee', 160, 3);
};

// ---- HUD ---------------------------------------------------------------
const el = (id) => document.getElementById(id);
const starsEl = el('stars');
const banner = el('banner');

function updateHud() {
  el('statParts').textContent = String(world.points.length);
  el('statBroken').textContent = String(world.brokenCount);
  el('statScore').textContent = String(
    challenges.score + builder.partsPlaced * 10 + world.brokenCount * 5,
  );
  const done = (challenges.bridge ? 1 : 0) + (challenges.tower ? 1 : 0) + (challenges.starTouched ? 1 : 0);
  starsEl.textContent = '★'.repeat(done) + '☆'.repeat(3 - done);
  el('goal-bridge').classList.toggle('done', challenges.bridge);
  el('goal-tower').classList.toggle('done', challenges.tower);
  el('goal-star').classList.toggle('done', challenges.starTouched);
  el('gravBtn').textContent = world.gravityOn ? 'Gravity: ON (G)' : 'Gravity: OFF (G)';
  el('pauseBtn').textContent = world.paused ? 'Resume (Space)' : 'Pause (Space)';
}

function showBanner(title, text) {
  el('bannerTitle').textContent = title;
  el('bannerText').textContent = text;
  banner.style.display = 'block';
  setTimeout(() => { banner.style.display = 'none'; }, 4200);
}

challenges.onComplete = (key, label) => {
  sound.chime();
  showBanner('★ ' + label.toUpperCase() + ' ★', 'Challenge complete! +500 points.');
  updateHud();
};
challenges.onAllDone = () => {
  sound.fanfare();
  showBanner('★ YARD MASTER! ★', 'All three challenges complete — you built, broke and rebuilt it all.');
};

// ---- Toolbar -----------------------------------------------------------
const toolButtons = [...document.querySelectorAll('.tool[data-tool]')];
function selectTool(tool) {
  builder.setTool(tool);
  for (const b of toolButtons) b.classList.toggle('active', b.dataset.tool === tool);
  sound.click();
}
for (const b of toolButtons) {
  b.addEventListener('click', () => selectTool(b.dataset.tool));
}
el('fireBtn').addEventListener('click', () => fireCannon());
el('pauseBtn').addEventListener('click', () => { world.paused = !world.paused; updateHud(); });
el('gravBtn').addEventListener('click', () => { world.gravityOn = !world.gravityOn; updateHud(); });
el('resetBtn').addEventListener('click', () => resetYard());
el('clearBtn').addEventListener('click', () => clearBuilds());

function fireCannon() {
  sound.unlock();
  const ball = cannon.fire(world);
  if (ball) {
    sound.boom();
    renderer.addShake(6);
    renderer.burst(cannon.muzzle().x, cannon.muzzle().y, 12, '#ffb347', 200, 4);
    renderer.smoke(cannon.muzzle().x, cannon.muzzle().y, 6);
  }
}

function resetYard() {
  // Fresh world, same fixtures: rebuild everything from scratch.
  world.points.length = 0;
  world.sticks.length = 0;
  world.brokenCount = 0;
  world.time = 0;
  renderer.particles.length = 0;
  challenges.reset();
  builder.partsPlaced = 0;
  buildYard(world, challenges);
  updateHud();
}

function clearBuilds() {
  // Keep only the yard fixtures (tower crates + flag pole + star pole).
  // Everything else the player placed is removed.
  const fixturePts = new Set();
  for (const p of world.points) {
    if (p.x < 320 && p.y < GROUND_Y) fixturePts.add(p);
  }
  builder.clearPlayerBuilds((p) => fixturePts.has(p));
  updateHud();
}

// ---- Input -------------------------------------------------------------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * 1280,
    y: ((e.clientY - r.top) / r.height) * 720,
  };
}

canvas.addEventListener('pointerdown', (e) => {
  sound.unlock();
  const p = canvasPos(e);
  builder.pointerDown(p.x, p.y, e.shiftKey);
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  const p = canvasPos(e);
  builder.pointerMove(p.x, p.y, e.shiftKey);
});
canvas.addEventListener('pointerup', (e) => {
  const p = canvasPos(e);
  builder.pointerUp(p.x, p.y);
});
canvas.addEventListener('wheel', (e) => {
  // Scroll aims the cannon up and down.
  e.preventDefault();
  cannon.angle = Math.max(-1.5, Math.min(-0.08, cannon.angle + (e.deltaY > 0 ? 0.06 : -0.06)));
}, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const tool = TOOL_KEYS[e.key];
  if (tool) { selectTool(tool); return; }
  if (e.key === ' ' || e.key === 'Spacebar') {
    e.preventDefault();
    world.paused = !world.paused; updateHud();
  } else if (e.key === 'g' || e.key === 'G') {
    world.gravityOn = !world.gravityOn; updateHud();
  } else if (e.key === 'f' || e.key === 'F') {
    fireCannon();
  } else if (e.key === 'r' || e.key === 'R') {
    resetYard();
  } else if (e.key === 'c' || e.key === 'C') {
    clearBuilds();
  }
});

// ---- Screenshot staging ------------------------------------------------
// ?shot=1..4 builds a staged scene, steps the physics a fixed number of
// times, then draws one frozen frame and reports ready. The picture is a
// real render of this game's own code — no compositing, no borrowed art.
function runShotMode(shot) {
  world.points.length = 0;
  world.sticks.length = 0;
  const steps = buildShotScene(world, challenges, shot, cannon);
  const dt = 1 / 60;
  for (let i = 0; i < steps; i++) world.step(dt);
  world.paused = true;
  if (shot === 4) {
    showBanner('★ BRIDGE COMPLETE ★', 'A cart rolls across the bridge you built. +500 points.');
  }
  if (shot === 2) {
    renderer.addShake(0); // collapse frame is already chaotic
  }
  updateHud();
  renderer.render(world, cannon, star, null, 0);
  window.__shotReady = true;
}

// ---- Main loop ---------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  cannon.update(dt);
  world.step(dt);
  challenges.update();
  renderer.render(world, cannon, star, null, dt);
  updateHud();
  requestAnimationFrame(frame);
}

// The aim preview is drawn inside render() from the builder's drag state;
// pass it explicitly each frame so the dashed line follows the mouse.
const origRender = renderer.render.bind(renderer);
renderer.render = (w, c, s, _preview, dt) => {
  const preview = builder.dragStart
    ? builder.aimPreview(lastPointer.x, lastPointer.y)
    : null;
  return origRender(w, c, s, preview, dt);
};
let lastPointer = { x: 0, y: 0 };
canvas.addEventListener('pointermove', (e) => {
  const p = canvasPos(e);
  lastPointer = p;
});

// ---- Boot --------------------------------------------------------------
buildYard(world, challenges);
updateHud();
if (shotMode >= 1 && shotMode <= 4) {
  runShotMode(shotMode);
} else {
  requestAnimationFrame(frame);
}
window.WRECKYARD = { world, builder, cannon, challenges, renderer, TOOL_ORDER };
