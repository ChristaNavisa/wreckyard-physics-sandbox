// challenges.js — goals beyond free play. Three yard challenges, each
// with a visible star: bridge the river gap and roll a ball across it,
// topple the red-flag tower, and touch the gold star. Completing one
// plays a chime and lights its star; all three earn a fanfare banner.

import { GROUND_Y, GAP_LEFT, GAP_RIGHT } from './physics.js';

export class Challenges {
  constructor(world, star) {
    this.world = world;
    this.star = star;
    this.bridge = false;
    this.tower = false;
    this.starTouched = false;
    this.score = 0;
    this.onComplete = null; // (key, label) => void
    this.onAllDone = null;
    // The tower challenge watches this crate: the red-flag top crate.
    this.towerTopCrate = null;
    this.towerStartY = 0;
  }

  setTowerTop(crate) {
    this.towerTopCrate = crate;
    const pts = crate.pts;
    this.towerStartY = (pts[0].y + pts[2].y) / 2;
  }

  complete(key, label) {
    if (this[key]) return;
    this[key] = true;
    this.score += 500;
    if (this.onComplete) this.onComplete(key, label);
    if (this.bridge && this.tower && this.starTouched && this.onAllDone) {
      this.onAllDone();
    }
  }

  // A ball counts as "rolled across" when it crosses the whole gap while
  // staying above the water — i.e. it travelled on a bridge, not through it.
  checkBridge() {
    if (this.bridge) return;
    for (const p of this.world.points) {
      if (p.render !== 'ball') continue;
      if (p.x > GAP_RIGHT + 10 && p.y < GROUND_Y - 4 && p.px < GAP_LEFT - 10) {
        // It came from the left bank and is now on the right bank, dry.
        this.complete('bridge', 'Bridge the Gap');
        return;
      }
      // Simpler live signal: any ball resting on a player beam over the gap.
      if (p.x > GAP_LEFT && p.x < GAP_RIGHT && p.y < GROUND_Y - 4) {
        for (const s of this.world.sticks) {
          if (s.material === 'wood' || s.material === 'steel') {
            const mx = (s.a.x + s.b.x) / 2;
            if (Math.abs(mx - p.x) < 60 && Math.abs(((s.a.y + s.b.y) / 2) - p.y) < 40) {
              this.complete('bridge', 'Bridge the Gap');
              return;
            }
          }
        }
      }
    }
  }

  checkTower() {
    if (this.tower || !this.towerTopCrate) return;
    const pts = this.towerTopCrate.pts;
    if (pts.some((p) => p.dead)) {
      // The top crate itself was smashed — that counts as toppled.
      this.complete('tower', 'Topple the Tower');
      return;
    }
    const cy = (pts[0].y + pts[2].y) / 2;
    // Toppled = the flag crate has fallen most of the way to the ground.
    if (cy > this.towerStartY + 190) this.complete('tower', 'Topple the Tower');
  }

  checkStar() {
    if (this.starTouched) return;
    for (const p of this.world.points) {
      if (p.dead) continue;
      if (Math.hypot(p.x - this.star.x, p.y - this.star.y) < 46) {
        this.star.taken = true;
        this.complete('starTouched', 'Reach the Star');
        return;
      }
    }
  }

  update() {
    this.checkBridge();
    this.checkTower();
    this.checkStar();
  }

  reset() {
    this.bridge = false;
    this.tower = false;
    this.starTouched = false;
    this.star.taken = false;
    this.score = 0;
  }
}
