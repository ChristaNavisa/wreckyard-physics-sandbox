// builder.js — the player's hands: the build/spawn toolbar tools, mouse
// placement, grabbing and dragging parts, erasing, and the cannon that
// fires iron balls across the yard. Every tool maps to one clear gesture.

import { MATERIALS } from './materials.js';
import { makePoint, makeStick } from './physics.js';

export class Cannon {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.angle = -0.6; // radians, up-left by default
    this.cooldown = 0;
  }
  muzzle() {
    return {
      x: this.x + Math.cos(this.angle) * 66,
      y: this.y + Math.sin(this.angle) * 66,
    };
  }
  fire(world) {
    if (this.cooldown > 0) return null;
    this.cooldown = 0.55;
    const m = this.muzzle();
    const ball = world.addBall(m.x, m.y, 15, { color: '#3c4653' });
    const speed = 780;
    ball.px = ball.x - Math.cos(this.angle) * speed * 0.016;
    ball.py = ball.y - Math.sin(this.angle) * speed * 0.016;
    ball.cannonBall = true;
    return ball;
  }
  update(dt) { this.cooldown = Math.max(0, this.cooldown - dt); }
}

export class Builder {
  constructor(world, sound) {
    this.world = world;
    this.sound = sound;
    this.tool = 'beam-wood';
    this.dragStart = null; // {x, y} where a beam/rope drag began
    this.grabbed = null;   // point currently held by the grab tool
    this.grabOffset = { x: 0, y: 0 };
    this.partsPlaced = 0;
  }

  setTool(tool) {
    this.tool = tool;
    this.dragStart = null;
    this.grabbed = null;
  }

  snap(v, step = 10) { return Math.round(v / step) * step; }

  // A beam drag snaps its angle to 15-degree steps when Shift is held,
  // so players can place precisely — straight bridges, square towers.
  snappedEnd(start, end, shiftKey) {
    if (!shiftKey) return { x: this.snap(end.x), y: this.snap(end.y) };
    const dx = end.x - start.x; const dy = end.y - start.y;
    const len = Math.max(30, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const step = Math.PI / 12;
    const snapped = Math.round(ang / step) * step;
    return {
      x: this.snap(start.x + Math.cos(snapped) * len),
      y: this.snap(start.y + Math.sin(snapped) * len),
    };
  }

  pointerDown(x, y, shiftKey) {
    const w = this.world;
    if (this.tool === 'grab') {
      const p = w.nearestPoint(x, y, 34);
      if (p) {
        this.grabbed = p;
        this.grabOffset = { x: p.x - x, y: p.y - y };
        this.sound.click();
      }
      return;
    }
    if (this.tool === 'erase') {
      const n = w.removeNear(x, y, 32);
      if (n > 0) { this.sound.snap(); }
      return;
    }
    if (this.tool === 'tnt') {
      // Clicking an existing TNT crate detonates it; clicking empty ground places one.
      for (const p of w.points) {
        if (p.crate && p.crate.tnt && Math.hypot(p.x - x, p.y - y) < 46) {
          this.detonateCrate(p.crate);
          return;
        }
      }
      w.addCrate(this.snap(x), this.snap(y), 44, { tnt: true });
      this.partsPlaced++;
      this.sound.place();
      return;
    }
    if (this.tool === 'ball' || this.tool === 'wheel' || this.tool === 'crate' || this.tool === 'balloon') {
      const sx = this.snap(x); const sy = this.snap(y);
      if (this.tool === 'ball') w.addBall(sx, sy, 16);
      if (this.tool === 'wheel') w.addWheel(sx, sy, 20);
      if (this.tool === 'crate') w.addCrate(sx, sy, 44);
      if (this.tool === 'balloon') {
        const b = w.addBalloon(sx, sy);
        // A fresh balloon comes with a short rope tail, ready to tie on.
        const tail = w.addPoint(makePoint(sx, sy + 44, { radius: 4, kind: 'joint' }));
        w.addStick(makeStick(b, tail, {
          material: 'rope', width: 3, stiffness: 1, breakStrain: 0.2, ropeOnly: true,
        }));
      }
      this.partsPlaced++;
      this.sound.place();
      return;
    }
    // beam-wood, beam-steel, rope: drag from one point to another.
    this.dragStart = { x: this.snap(x), y: this.snap(y), shiftKey };
  }

  pointerMove(x, y, shiftKey) {
    if (this.grabbed) {
      const p = this.grabbed;
      const nx = x + this.grabOffset.x;
      const ny = y + this.grabOffset.y;
      // Dragging sets the point directly; the verlet step keeps its velocity.
      p.px = p.x; p.py = p.y;
      p.x = nx; p.y = ny;
    }
    if (this.dragStart) this.dragStart.shiftKey = shiftKey;
  }

  pointerUp(x, y) {
    const w = this.world;
    if (this.grabbed) {
      // Fling: leave the point with the velocity of the last drag motion.
      this.grabbed = null;
      return;
    }
    if (!this.dragStart) return;
    const start = this.dragStart;
    this.dragStart = null;
    const end = this.snappedEnd(start, { x, y }, start.shiftKey);
    const len = Math.hypot(end.x - start.x, end.y - start.y);
    if (len < 24) return; // a tap is not a beam
    if (this.tool === 'beam-wood') w.addBeam(start.x, start.y, end.x, end.y, 'wood');
    else if (this.tool === 'beam-steel') w.addBeam(start.x, start.y, end.x, end.y, 'steel');
    else if (this.tool === 'rope') w.addRope(start.x, start.y, end.x, end.y);
    else return;
    this.partsPlaced++;
    this.sound.place();
  }

  aimPreview(x, y) {
    if (!this.dragStart) return null;
    const end = this.snappedEnd(this.dragStart, { x, y }, this.dragStart.shiftKey);
    return { x1: this.dragStart.x, y1: this.dragStart.y, x2: end.x, y2: end.y };
  }

  detonateCrate(crate, onBoom) {
    const cx = (crate.pts[0].x + crate.pts[2].x) / 2;
    const cy = (crate.pts[0].y + crate.pts[2].y) / 2;
    for (const p of crate.pts) p.dead = true;
    for (const s of crate.sticks) s.dead = true;
    this.world.sweep();
    const broken = this.world.explode(cx, cy, 190, 1050);
    if (onBoom) onBoom(cx, cy, broken);
    return broken;
  }

  clearPlayerBuilds(keepAnchors) {
    // Removes everything the player placed, keeping the yard's own fixtures.
    const w = this.world;
    for (const p of w.points) {
      if (!keepAnchors(p)) p.dead = true;
    }
    for (const s of w.sticks) {
      if (s.a.dead || s.b.dead) s.dead = true;
    }
    w.sweep();
    this.partsPlaced = 0;
  }
}

export function toolHint(tool) {
  return (MATERIALS[tool] && MATERIALS[tool].hint) || '';
}
