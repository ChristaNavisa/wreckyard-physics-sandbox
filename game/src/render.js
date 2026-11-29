// render.js — draws the whole yard on one canvas: sky, river, cliffs,
// every beam / rope / ball / wheel / crate / balloon, plus debris particles,
// explosion flashes and screen shake. Materials get grain, rivets and
// shading so a structure reads as built, not dumped.

import { GROUND_Y, GAP_LEFT, GAP_RIGHT, RIVER_Y, WORLD_WIDTH, WORLD_HEIGHT } from './physics.js';
import { MATERIALS } from './materials.js';

export class Particle {
  constructor(x, y, vx, vy, life, size, color, shape = 'dot') {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.size = size; this.color = color; this.shape = shape;
    this.rot = Math.random() * Math.PI * 2;
    this.vrot = (Math.random() - 0.5) * 12;
  }
  update(dt) {
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.vy += 900 * dt; this.vx *= 0.995;
    this.rot += this.vrot * dt;
    this.life -= dt;
    return this.life > 0;
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.shake = 0;
    this.flash = 0;
    this.time = 0;
    this.clouds = [
      { x: 120, y: 80, s: 1.0, v: 6 }, { x: 520, y: 55, s: 0.7, v: 9 },
      { x: 900, y: 95, s: 1.2, v: 5 }, { x: 1120, y: 48, s: 0.8, v: 8 },
    ];
  }

  addShake(amount) { this.shake = Math.min(18, this.shake + amount); }
  addFlash(amount) { this.flash = Math.min(0.85, this.flash + amount); }

  burst(x, y, count, color, speed = 260, size = 4) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.3 + Math.random() * 0.7);
      this.particles.push(new Particle(
        x, y, Math.cos(a) * sp, Math.sin(a) * sp - 80,
        0.5 + Math.random() * 0.7, size * (0.6 + Math.random() * 0.8), color,
        Math.random() < 0.4 ? 'chip' : 'dot',
      ));
    }
  }

  smoke(x, y, count = 10) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle(
        x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 40, -30 - Math.random() * 50,
        0.9 + Math.random() * 0.8, 10 + Math.random() * 14, 'rgba(120,120,120,0.5)', 'smoke',
      ));
    }
  }

  drawSky() {
    const c = this.ctx;
    const sky = c.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
    sky.addColorStop(0, '#6fb3e8');
    sky.addColorStop(0.55, '#a5d3f2');
    sky.addColorStop(1, '#dceefb');
    c.fillStyle = sky;
    c.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    // Sun with a warm glow.
    const sun = c.createRadialGradient(1120, 90, 10, 1120, 90, 90);
    sun.addColorStop(0, 'rgba(255,236,160,0.95)');
    sun.addColorStop(0.4, 'rgba(255,214,90,0.55)');
    sun.addColorStop(1, 'rgba(255,214,90,0)');
    c.fillStyle = sun;
    c.fillRect(1000, 0, 240, 200);
    c.fillStyle = '#ffdf6b';
    c.beginPath(); c.arc(1120, 90, 34, 0, Math.PI * 2); c.fill();
    // Drifting clouds.
    c.fillStyle = 'rgba(255,255,255,0.9)';
    for (const cl of this.clouds) {
      cl.x += cl.v * 0.016;
      if (cl.x > WORLD_WIDTH + 120) cl.x = -120;
      const s = cl.s;
      c.beginPath();
      c.ellipse(cl.x, cl.y, 52 * s, 20 * s, 0, 0, Math.PI * 2);
      c.ellipse(cl.x - 34 * s, cl.y + 8 * s, 34 * s, 15 * s, 0, 0, Math.PI * 2);
      c.ellipse(cl.x + 36 * s, cl.y + 8 * s, 36 * s, 16 * s, 0, 0, Math.PI * 2);
      c.fill();
    }
    // Distant hills.
    c.fillStyle = '#8fc07a';
    c.beginPath();
    c.moveTo(0, GROUND_Y);
    c.quadraticCurveTo(180, 520, 420, GROUND_Y);
    c.quadraticCurveTo(700, 560, 940, GROUND_Y);
    c.quadraticCurveTo(1120, 540, WORLD_WIDTH, GROUND_Y);
    c.lineTo(WORLD_WIDTH, GROUND_Y + 4); c.lineTo(0, GROUND_Y + 4);
    c.closePath(); c.fill();
  }

  drawGround() {
    const c = this.ctx;
    // Dirt yard on both banks.
    c.fillStyle = '#7d9c5a';
    c.fillRect(0, GROUND_Y, GAP_LEFT, WORLD_HEIGHT - GROUND_Y);
    c.fillRect(GAP_RIGHT, GROUND_Y, WORLD_WIDTH - GAP_RIGHT, WORLD_HEIGHT - GROUND_Y);
    c.fillStyle = '#6b8a4c';
    c.fillRect(0, GROUND_Y, GAP_LEFT, 6);
    c.fillRect(GAP_RIGHT, GROUND_Y, WORLD_WIDTH - GAP_RIGHT, 6);
    // Grass tufts.
    c.strokeStyle = '#5d7d40'; c.lineWidth = 2;
    for (let x = 20; x < GAP_LEFT - 10; x += 46) {
      c.beginPath(); c.moveTo(x, GROUND_Y); c.lineTo(x + 4, GROUND_Y - 9); c.moveTo(x + 9, GROUND_Y); c.lineTo(x + 12, GROUND_Y - 7); c.stroke();
    }
    for (let x = GAP_RIGHT + 24; x < WORLD_WIDTH - 10; x += 46) {
      c.beginPath(); c.moveTo(x, GROUND_Y); c.lineTo(x + 4, GROUND_Y - 9); c.moveTo(x + 9, GROUND_Y); c.lineTo(x + 12, GROUND_Y - 7); c.stroke();
    }
    // Cliff faces down to the river.
    c.fillStyle = '#8a6a45';
    c.fillRect(GAP_LEFT - 4, GROUND_Y, 10, RIVER_Y - GROUND_Y);
    c.fillRect(GAP_RIGHT - 6, GROUND_Y, 10, RIVER_Y - GROUND_Y);
    c.fillStyle = '#6e5233';
    c.fillRect(GAP_LEFT - 4, GROUND_Y + 14, 10, 5);
    c.fillRect(GAP_RIGHT - 6, GROUND_Y + 22, 10, 5);
    // River with animated sparkle.
    const water = c.createLinearGradient(0, GROUND_Y, 0, WORLD_HEIGHT);
    water.addColorStop(0, '#3d9bd6'); water.addColorStop(1, '#1f6da8');
    c.fillStyle = water;
    c.fillRect(GAP_LEFT, GROUND_Y, GAP_RIGHT - GAP_LEFT, WORLD_HEIGHT - GROUND_Y);
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const y = 656 + i * 14;
      const off = (this.time * 22 + i * 53) % 200;
      c.beginPath();
      c.moveTo(GAP_LEFT + 12 + off * 0.4, y);
      c.lineTo(GAP_LEFT + 52 + off * 0.4, y);
      c.stroke();
    }
    // "GAP" label posts so the bridge goal reads at a glance.
    c.fillStyle = '#2c3e50';
    c.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    c.textAlign = 'center';
    c.fillText('RIVER GAP — BRIDGE IT!', (GAP_LEFT + GAP_RIGHT) / 2, GROUND_Y - 12);
  }

  drawCannon(cannon) {
    const c = this.ctx;
    const { x, y, angle } = cannon;
    c.save();
    c.translate(x, y);
    // Wooden base.
    c.fillStyle = '#7a4a17';
    c.fillRect(-34, 6, 68, 16);
    c.fillStyle = '#5d3a10';
    c.fillRect(-34, 6, 68, 5);
    // Barrel, rotated to the aim angle.
    c.rotate(angle);
    c.fillStyle = '#3c4653';
    c.fillRect(0, -11, 62, 22);
    c.fillStyle = '#5b6b7c';
    c.fillRect(0, -11, 62, 7);
    c.fillStyle = '#22262b';
    c.fillRect(52, -14, 14, 28);
    c.restore();
    // Wheels.
    c.fillStyle = '#22262b';
    c.beginPath(); c.arc(x - 22, y + 22, 12, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + 22, y + 22, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8d9aa8';
    c.beginPath(); c.arc(x - 22, y + 22, 4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + 22, y + 22, 4, 0, Math.PI * 2); c.fill();
  }

  drawStar(x, y, r, color, pulse = 0) {
    const c = this.ctx;
    const rr = r * (1 + pulse * 0.08);
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(this.time * 1.5) * 0.12);
    c.fillStyle = color;
    c.strokeStyle = '#8a5c00'; c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? rr : rr * 0.45;
      const px = Math.cos(ang) * rad; const py = Math.sin(ang) * rad;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  drawStick(s) {
    const c = this.ctx;
    const dx = s.b.x - s.a.x; const dy = s.b.y - s.a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    c.save();
    c.translate(s.a.x, s.a.y);
    c.rotate(ang);
    if (s.material === 'rope') {
      c.strokeStyle = MATERIALS.rope.color;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, 0);
      for (let t = 0; t <= 8; t++) {
        const px = (len * t) / 8;
        const py = Math.sin(t * 1.7) * 2.5;
        c.lineTo(px, py);
      }
      c.stroke();
    } else if (s.material === 'steel') {
      c.fillStyle = MATERIALS['beam-steel'].color;
      c.fillRect(0, -3, len, 6);
      c.fillStyle = MATERIALS['beam-steel'].light;
      c.fillRect(0, -3, len, 2);
      c.fillStyle = MATERIALS['beam-steel'].dark;
      for (let px = 8; px < len - 4; px += 18) {
        c.beginPath(); c.arc(px, 0, 1.8, 0, Math.PI * 2); c.fill();
      }
    } else if (s.material === 'axle') {
      c.strokeStyle = '#4a545e'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke();
    } else {
      // Wood / crate edges: warm plank with grain lines.
      const mat = MATERIALS[s.material] ?? MATERIALS['beam-wood'];
      c.fillStyle = mat.color;
      c.fillRect(0, -s.width / 2, len, s.width);
      c.fillStyle = mat.light;
      c.fillRect(0, -s.width / 2, len, 2);
      c.strokeStyle = mat.dark; c.lineWidth = 1;
      c.beginPath();
      c.moveTo(4, -s.width / 2 + 3); c.lineTo(len - 4, -s.width / 2 + 3);
      c.moveTo(4, s.width / 2 - 3); c.lineTo(len - 4, s.width / 2 - 3);
      c.stroke();
      c.fillStyle = mat.dark;
      c.beginPath(); c.arc(5, 0, 1.6, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(len - 5, 0, 1.6, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  drawPoint(p) {
    const c = this.ctx;
    if (p.render === 'none' || p.render === 'crate') return;
    if (p.render === 'ball') {
      const g = c.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, p.radius + 2);
      g.addColorStop(0, '#93a5b8'); g.addColorStop(0.5, '#5b6b7c'); g.addColorStop(1, '#2c3844');
      c.fillStyle = g;
      c.beginPath(); c.arc(p.x, p.y, p.radius, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#1d2733'; c.lineWidth = 2;
      c.beginPath(); c.arc(p.x, p.y, p.radius, 0, Math.PI * 2); c.stroke();
      return;
    }
    if (p.render === 'wheel') {
      c.fillStyle = '#22262b';
      c.beginPath(); c.arc(p.x, p.y, p.wheelRadius, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3a4149';
      c.beginPath(); c.arc(p.x, p.y, p.wheelRadius * 0.62, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#8d9aa8'; c.lineWidth = 2;
      c.beginPath(); c.arc(p.x, p.y, p.wheelRadius * 0.62, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffd34d';
      c.beginPath(); c.arc(p.x, p.y, 4, 0, Math.PI * 2); c.fill();
      return;
    }
    if (p.render === 'balloon') {
      c.strokeStyle = '#a8894e'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(p.x, p.y + 16); c.lineTo(p.x, p.y + 44); c.stroke();
      const g = c.createRadialGradient(p.x - 6, p.y - 8, 2, p.x, p.y, 22);
      g.addColorStop(0, '#ff8a96'); g.addColorStop(0.6, '#e84a5f'); g.addColorStop(1, '#a92c3e');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(p.x, p.y, 18, 22, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a92c3e';
      c.beginPath(); c.moveTo(p.x - 5, p.y + 20); c.lineTo(p.x + 5, p.y + 20); c.lineTo(p.x, p.y + 27); c.closePath(); c.fill();
      return;
    }
    // Plain joint dot, only for loose beam ends.
    c.fillStyle = '#3c4653';
    c.beginPath(); c.arc(p.x, p.y, 3.5, 0, Math.PI * 2); c.fill();
    if (p.kind === 'flag') {
      // Red pennant fluttering from the tower's flag pole.
      const wave = Math.sin(this.time * 6) * 3;
      c.fillStyle = '#e84a5f';
      c.beginPath();
      c.moveTo(p.x, p.y - 2);
      c.lineTo(p.x + 26, p.y + 3 + wave);
      c.lineTo(p.x, p.y + 10);
      c.closePath(); c.fill();
    }
  }

  drawCrate(crate) {
    const c = this.ctx;
    const pts = crate.pts;
    if (pts.some((p) => p.dead)) return;
    const cx = (pts[0].x + pts[2].x) / 2;
    const cy = (pts[0].y + pts[2].y) / 2;
    const ang = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    const size = crate.size;
    c.save();
    c.translate(cx, cy);
    c.rotate(ang);
    if (crate.tnt) {
      c.fillStyle = '#c0392b';
      c.fillRect(-size / 2, -size / 2, size, size);
      c.fillStyle = '#ff7a66';
      c.fillRect(-size / 2, -size / 2, size, 8);
      c.strokeStyle = '#7e1f14'; c.lineWidth = 3;
      c.strokeRect(-size / 2, -size / 2, size, size);
      c.fillStyle = '#fff';
      c.font = `bold ${Math.round(size * 0.42)}px "Trebuchet MS", Verdana, sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('TNT', 0, 1);
    } else {
      c.fillStyle = '#c08a3e';
      c.fillRect(-size / 2, -size / 2, size, size);
      c.fillStyle = '#e8b96a';
      c.fillRect(-size / 2, -size / 2, size, 8);
      c.strokeStyle = '#8a5c1e'; c.lineWidth = 3;
      c.strokeRect(-size / 2, -size / 2, size, size);
      c.beginPath();
      c.moveTo(-size / 2, -size / 2); c.lineTo(size / 2, size / 2);
      c.moveTo(size / 2, -size / 2); c.lineTo(-size / 2, size / 2);
      c.lineWidth = 2; c.stroke();
    }
    c.restore();
  }

  drawParticles(dt) {
    const c = this.ctx;
    this.particles = this.particles.filter((pt) => pt.update(dt));
    for (const pt of this.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      c.save();
      c.globalAlpha = pt.shape === 'smoke' ? alpha * 0.6 : alpha;
      c.fillStyle = pt.color;
      if (pt.shape === 'chip') {
        c.translate(pt.x, pt.y); c.rotate(pt.rot);
        c.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * 0.6);
      } else if (pt.shape === 'smoke') {
        c.beginPath(); c.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); c.fill();
      } else {
        c.beginPath(); c.arc(pt.x, pt.y, pt.size / 2, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
  }

  drawAimPreview(preview) {
    if (!preview) return;
    const c = this.ctx;
    c.save();
    c.globalAlpha = 0.55;
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.setLineDash([6, 6]);
    c.beginPath(); c.moveTo(preview.x1, preview.y1); c.lineTo(preview.x2, preview.y2); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(preview.x1, preview.y1, 5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(preview.x2, preview.y2, 5, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  render(world, cannon, star, preview, dt) {
    const c = this.ctx;
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 26);
    this.flash = Math.max(0, this.flash - dt * 1.6);
    c.save();
    if (this.shake > 0.3) {
      c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.drawSky();
    this.drawGround();
    // Gold star goal, top right on a pole.
    c.fillStyle = '#7a4a17';
    c.fillRect(star.x - 3, star.y + 10, 6, GROUND_Y - star.y - 10);
    this.drawStar(star.x, star.y, 26, star.taken ? '#8fe388' : '#ffd34d', star.taken ? 0 : 1);
    if (!star.taken) {
      c.fillStyle = '#2c3e50';
      c.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
      c.textAlign = 'center';
      c.fillText('TOUCH THE STAR', star.x, star.y + 52);
    }
    // Crates are drawn as filled squares, their sticks underneath.
    const crates = new Set();
    for (const p of world.points) if (p.crate) crates.add(p.crate);
    for (const s of world.sticks) this.drawStick(s);
    for (const crate of crates) this.drawCrate(crate);
    for (const p of world.points) this.drawPoint(p);
    this.drawCannon(cannon);
    this.drawParticles(dt);
    this.drawAimPreview(preview);
    c.restore();
    if (this.flash > 0) {
      c.fillStyle = `rgba(255,220,120,${this.flash})`;
      c.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
  }
}
