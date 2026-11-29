// physics.js — a small 2D verlet rigid-body engine, written for WRECKYARD.
// Points carry position + previous position (velocity is implied). Sticks are
// distance constraints with a break strain, so structures snap under load.
// Circles are single points with a radius; boxes are four points plus edge
// and diagonal sticks. No dependencies, no network.

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const GROUND_Y = 640;
export const GAP_LEFT = 560;
export const GAP_RIGHT = 760;
export const RIVER_Y = 700;

let nextPointId = 1;
let nextStickId = 1;

export function makePoint(x, y, opts = {}) {
  return {
    id: nextPointId++,
    x, y, px: x, py: y,
    invMass: opts.fixed ? 0 : (opts.invMass ?? 1),
    radius: opts.radius ?? 4,
    collideRadius: opts.collideRadius ?? null,
    group: opts.group ?? null,
    fixed: !!opts.fixed,
    kind: opts.kind ?? 'joint',
    dead: false,
  };
}

export function makeStick(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    id: nextStickId++,
    a, b,
    rest: Math.hypot(dx, dy),
    stiffness: opts.stiffness ?? 1,
    breakStrain: opts.breakStrain ?? 0.09,
    ropeOnly: !!opts.ropeOnly,
    material: opts.material ?? 'wood',
    width: opts.width ?? 7,
    dead: false,
  };
}

export class PhysicsWorld {
  constructor() {
    this.points = [];
    this.sticks = [];
    this.gravity = 1500;
    this.gravityOn = true;
    this.paused = false;
    this.brokenCount = 0;
    this.time = 0;
    // Event hooks the game wires to sound + particles.
    this.onBreak = null;
    this.onImpact = null;
    this.onSplash = null;
  }

  groundYAt(x) {
    // Flat yard with a river gap in the middle; the riverbed is lower.
    if (x > GAP_LEFT && x < GAP_RIGHT) return RIVER_Y;
    return GROUND_Y;
  }

  inRiver(x, y) {
    return x > GAP_LEFT && x < GAP_RIGHT && y > GROUND_Y && y < RIVER_Y;
  }

  addPoint(p) { this.points.push(p); return p; }
  addStick(s) { this.sticks.push(s); return s; }

  addBall(x, y, radius = 16, opts = {}) {
    const p = makePoint(x, y, { radius, kind: opts.kind ?? 'ball', invMass: opts.invMass ?? 0.55 });
    p.render = opts.render ?? 'ball';
    p.color = opts.color ?? '#5b6b7c';
    this.addPoint(p);
    return p;
  }

  addBeam(x1, y1, x2, y2, material) {
    const a = makePoint(x1, y1, { radius: 5, kind: 'joint' });
    const b = makePoint(x2, y2, { radius: 5, kind: 'joint' });
    this.addPoint(a); this.addPoint(b);
    const s = makeStick(a, b, {
      material,
      width: material === 'steel' ? 6 : 9,
      stiffness: 1,
      breakStrain: material === 'steel' ? 0.05 : 0.085,
    });
    this.addStick(s);
    return s;
  }

  addRope(x1, y1, x2, y2) {
    const a = makePoint(x1, y1, { radius: 4, kind: 'joint' });
    const b = makePoint(x2, y2, { radius: 4, kind: 'joint' });
    this.addPoint(a); this.addPoint(b);
    const s = makeStick(a, b, {
      material: 'rope', width: 3, stiffness: 1,
      breakStrain: 0.16, ropeOnly: true,
    });
    this.addStick(s);
    return s;
  }

  // A square crate: 4 corner points, 4 edges + 2 diagonals.
  addCrate(cx, cy, size = 44, opts = {}) {
    const h = size / 2;
    const pts = [
      makePoint(cx - h, cy - h, { radius: 5, collideRadius: 13, kind: 'joint', group: opts.group ?? null }),
      makePoint(cx + h, cy - h, { radius: 5, collideRadius: 13, kind: 'joint', group: opts.group ?? null }),
      makePoint(cx + h, cy + h, { radius: 5, collideRadius: 13, kind: 'joint', group: opts.group ?? null }),
      makePoint(cx - h, cy + h, { radius: 5, collideRadius: 13, kind: 'joint', group: opts.group ?? null }),
    ];
    for (const p of pts) { p.render = 'crate'; this.addPoint(p); }
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
    const sticks = [];
    for (const [i, j] of edges) {
      sticks.push(this.addStick(makeStick(pts[i], pts[j], {
        material: opts.material ?? 'crate',
        width: 6, stiffness: 1,
        breakStrain: opts.breakStrain ?? 0.075,
      })));
    }
    const crate = { pts, sticks, tnt: !!opts.tnt, size };
    for (const p of pts) p.crate = crate;
    return crate;
  }

  addWheel(x, y, radius = 20) {
    // A wheel is one point with a radius: no dummy rim point, because a
    // zero-length axle stick between two coincident points breaks at once
    // (its rest length is 0, so any separation is infinite strain).
    const hub = makePoint(x, y, { radius: radius * 0.45, kind: 'wheel', invMass: 0.8 });
    hub.render = 'wheel';
    hub.wheelRadius = radius;
    this.addPoint(hub);
    return hub;
  }

  addBalloon(x, y) {
    // A lifting point: negative gravity is applied in step() for kind balloon.
    const p = makePoint(x, y, { radius: 18, kind: 'balloon', invMass: 0.9 });
    p.render = 'balloon';
    this.addPoint(p);
    return p;
  }

  nearestPoint(x, y, maxDist = 26) {
    let best = null; let bestD = maxDist;
    for (const p of this.points) {
      if (p.dead || p.fixed) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  removeNear(x, y, radius = 30) {
    let removed = 0;
    for (const p of this.points) {
      if (!p.dead && Math.hypot(p.x - x, p.y - y) < radius) {
        p.dead = true; removed++;
      }
    }
    for (const s of this.sticks) {
      if (!s.dead && (s.a.dead || s.b.dead)) s.dead = true;
    }
    this.sweep();
    return removed;
  }

  sweep() {
    this.points = this.points.filter((p) => !p.dead);
    this.sticks = this.sticks.filter((s) => !s.dead);
  }

  // Release a collision group (the tower's crates) so its parts collide
  // normally again once something in the yard has broken.
  ungroup(group) {
    for (const p of this.points) {
      if (p.group === group) p.group = null;
    }
  }

  explode(x, y, radius = 170, power = 900) {
    const broken = [];
    for (const s of this.sticks) {
      if (s.dead) continue;
      const mx = (s.a.x + s.b.x) / 2; const my = (s.a.y + s.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < radius) { s.dead = true; broken.push(s); }
    }
    for (const p of this.points) {
      if (p.dead || p.invMass === 0) continue;
      const dx = p.x - x; const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const f = (1 - d / radius) * power;
        p.px -= (dx / d) * f * 0.016;
        p.py -= (dy / d) * f * 0.016 - f * 0.008;
      }
    }
    this.brokenCount += broken.length;
    this.sweep();
    return broken.length;
  }

  step(dt) {
    if (this.paused) return;
    this.time += dt;
    const sub = 3;
    const h = dt / sub;
    for (let i = 0; i < sub; i++) this.substep(h);
  }

  substep(h) {
    const g = this.gravityOn ? this.gravity : 0;
    for (const p of this.points) {
      if (p.invMass === 0) continue;
      const vx = (p.x - p.px) * 0.992;
      const vy = (p.y - p.py) * 0.992;
      p.px = p.x; p.py = p.y;
      let gy = g;
      if (p.kind === 'balloon') gy = -620; // balloons lift
      p.x += vx;
      p.y += vy + gy * h * h;
      if (this.inRiver(p.x, p.y)) {
        // Water drag + a little buoyancy; splashes are reported once per entry.
        p.x -= vx * 0.12; p.y -= vy * 0.12;
        if (Math.abs(vy) > 160 && this.onSplash) this.onSplash(p.x, GROUND_Y);
      }
    }

    // Satisfy constraints several times for a stiff, believable structure.
    for (let iter = 0; iter < 9; iter++) {
      for (const s of this.sticks) {
        if (s.dead) continue;
        const dx = s.b.x - s.a.x; const dy = s.b.y - s.a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const strain = (dist - s.rest) / s.rest;
        if (iter === 0 && strain > s.breakStrain) {
          // Snap! A joint stretched past its limit breaks. Compression
          // alone never breaks a joint (a crate settling on the floor
          // squeezes its edges without snapping them).
          s.dead = true;
          this.brokenCount++;
          // A broken joint frees its collision group: once the tower's
          // own ties snap, its crates collide freely instead of passing
          // through each other. (A break elsewhere leaves it grouped.)
          if (s.a.group) this.ungroup(s.a.group);
          if (s.b.group) this.ungroup(s.b.group);
          if (this.onBreak) this.onBreak((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2, s.material);
          continue;
        }
        if (s.ropeOnly && dist < s.rest) continue; // rope goes slack, never pushes
        const diff = (dist - s.rest) / dist;
        const w1 = s.a.invMass; const w2 = s.b.invMass;
        const wSum = w1 + w2;
        if (wSum === 0) continue;
        const k = s.stiffness * 0.5;
        const ox = dx * diff * k; const oy = dy * diff * k;
        s.a.x += ox * (w1 / wSum); s.a.y += oy * (w1 / wSum);
        s.b.x -= ox * (w2 / wSum); s.b.y -= oy * (w2 / wSum);
      }
    }
    this.sweep();

    // Collisions: ground, walls, and circle-vs-circle.
    for (const p of this.points) {
      if (p.invMass === 0) continue;
      const gy = this.groundYAt(p.x);
      const floor = gy - p.radius;
      if (p.y > floor) {
        const impact = p.y - p.py;
        if (impact > 7 && this.onImpact) this.onImpact(p.x, floor, Math.min(1, impact / 22), p.kind);
        p.y = floor;
        p.py = p.y + (p.y - p.py) * -0.25; // small bounce
        p.px = p.x + (p.x - p.px) * 0.86; // ground friction
      }
      if (p.x < p.radius) { p.x = p.radius; }
      if (p.x > WORLD_WIDTH - p.radius) { p.x = WORLD_WIDTH - p.radius; }
      if (p.y < p.radius) { p.y = p.radius; }
    }
    const pts = this.points;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const ra = a.collideRadius ?? a.radius;
      if (ra < 8) continue;
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j];
        // Points in the same group (one stacked tower) never push apart;
        // their tie sticks hold them instead.
        if (a.group && a.group === b.group) continue;
        const rb = b.collideRadius ?? b.radius;
        if (rb < 8) continue;
        const dx = b.x - a.x; const dy = b.y - a.y;
        const min = ra + rb;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.01 && d2 < min * min) {
          const d = Math.sqrt(d2);
          const push = (min - d) / d * 0.5;
          const w1 = a.invMass; const w2 = b.invMass; const ws = w1 + w2;
          if (ws === 0) continue;
          a.x -= dx * push * (w1 / ws); a.y -= dy * push * (w1 / ws);
          b.x += dx * push * (w2 / ws); b.y += dy * push * (w2 / ws);
        }
      }
    }
  }
}
