// scenes.js — the yard's fixtures and the four staged screenshot scenes.
// buildYard puts the permanent pieces in place: the red-flag tower to
// topple, the cannon, the gold star and the river gap. buildShotScene
// stages one dramatic moment per screenshot, using only the game's own
// build tools, so every screenshot is a real render of the game's code.

import { GROUND_Y, GAP_LEFT, GAP_RIGHT, makePoint, makeStick } from './physics.js';

export function buildYard(world, challenges) {
  // Red-flag tower on the left bank: three crates stacked, tied together
  // with short wood braces so the stack stands until something wrecks it.
  // Crate centres sit 5px above the naive stack height: a corner point
  // rests on the floor at groundY - radius, so the stack must account
  // for that or its bottom edges compress and snap.
  const base1 = world.addCrate(220, GROUND_Y - 27, 44, { group: 'tower' });
  const base2 = world.addCrate(268, GROUND_Y - 27, 44, { group: 'tower' });
  const mid = world.addCrate(244, GROUND_Y - 71, 44, { group: 'tower' });
  const top = world.addCrate(244, GROUND_Y - 115, 44, { group: 'tower' });
  const tie = (a, b) => world.addStick(makeStick(a, b, {
    material: 'wood', width: 5, stiffness: 1, breakStrain: 0.09,
  }));
  tie(base1.pts[1], mid.pts[3]);
  tie(base2.pts[0], mid.pts[2]);
  tie(mid.pts[1], top.pts[3]);
  tie(mid.pts[0], top.pts[2]);
  // Cross-braces: the ties above are all horizontal, so the stack shears
  // sideways like a deck of cards. Two crossing diagonals per layer make
  // each layer a rigid truss until something wrecks it.
  const brace = (a, b) => world.addStick(makeStick(a, b, {
    material: 'wood', width: 5, stiffness: 1, breakStrain: 0.09,
  }));
  brace(base1.pts[3], mid.pts[1]);
  brace(base2.pts[2], mid.pts[0]);
  brace(mid.pts[3], top.pts[1]);
  brace(mid.pts[2], top.pts[0]);
  // Flag pole on the top crate, with a red pennant point tied to its tip.
  // A beam held at one end only swings down like a pendulum (a stick
  // fixes distance, not angle), so the pole's TIP is braced to both top
  // corners of the crate: a tripod that stands until something wrecks it.
  const pole = world.addBeam(244, GROUND_Y - 137, 244, GROUND_Y - 183, 'wood');
  world.addStick(makeStick(pole.b, top.pts[0], {
    material: 'wood', width: 4, stiffness: 1, breakStrain: 0.15,
  }));
  world.addStick(makeStick(pole.b, top.pts[1], {
    material: 'wood', width: 4, stiffness: 1, breakStrain: 0.15,
  }));
  const flagTip = world.addPoint(makePoint(262, GROUND_Y - 183, { radius: 3, kind: 'flag' }));
  flagTip.render = 'flag';
  world.addStick(makeStick(pole.b, flagTip, {
    material: 'rope', width: 2, stiffness: 1, breakStrain: 0.3, ropeOnly: true,
  }));
  challenges.setTowerTop(top);
  return { towerTop: top, flagTip };
}

// A cart: two wheels joined by a steel chassis beam, with a crate tied
// on top so the whole vehicle rolls (and wrecks) as one piece.
export function buildCart(world, cx, cy) {
  const w1 = world.addWheel(cx - 34, cy, 20);
  const w2 = world.addWheel(cx + 34, cy, 20);
  world.addStick(makeStick(w1, w2, {
    material: 'steel', width: 6, stiffness: 1, breakStrain: 0.2,
  }));
  const crate = world.addCrate(cx, cy - 40, 40);
  world.addStick(makeStick(crate.pts[3], w1, {
    material: 'wood', width: 5, stiffness: 1, breakStrain: 0.18,
  }));
  world.addStick(makeStick(crate.pts[2], w2, {
    material: 'wood', width: 5, stiffness: 1, breakStrain: 0.18,
  }));
  return { w1, w2, crate };
}

// A rope bridge across the gap: planks hung from two ropes. The plank
// points are fat enough (collideRadius 16) that wheels and balls roll
// along them instead of falling between them.
export function buildRopeBridge(world) {
  const n = 10;
  const x0 = GAP_LEFT - 10; const x1 = GAP_RIGHT + 10;
  const y = GROUND_Y - 8;
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const sag = Math.sin((i / n) * Math.PI) * 26;
    const p = world.addPoint(makePoint(x, y + sag, {
      radius: 4, collideRadius: 16, kind: 'joint', group: 'bridge',
      fixed: i === 0 || i === n,
    }));
    if (prev) {
      world.addStick(makeStick(prev, p, {
        material: 'wood', width: 8, stiffness: 1, breakStrain: 0.12,
      }));
    }
    prev = p;
  }
}

// Stage one of four screenshot scenes. Each returns how many fixed physics
// steps the shot should run before the picture is taken.
export function buildShotScene(world, challenges, shot, cannon) {
  if (shot === 1) {
    // COVER: tower standing, rope bridge half-built, cart rolling onto it,
    // cannon ball in the air, star shining. Everything the game offers.
    buildYard(world, challenges);
    buildRopeBridge(world);
    const cart = buildCart(world, 480, GROUND_Y - 9);
    cart.w1.px = cart.w1.x - 4; cart.w2.px = cart.w2.x - 4;
    const ball = world.addBall(760, 300, 15, { color: '#3c4653' });
    ball.px = ball.x - 9; ball.py = ball.y + 4;
    world.addBall(1020, 240, 16);
    world.addBeam(700, 560, 790, 500, 'wood');
    return 95;
  }
  if (shot === 2) {
    // COLLAPSE: the tower mid-fall — beams snapping, crates tumbling,
    // a TNT blast going off beside it, debris everywhere.
    buildYard(world, challenges);
    world.addCrate(330, GROUND_Y - 22, 44, { tnt: true });
    // Tip the tower: shove its top crate sideways, then set off the TNT.
    const top = challenges.towerTopCrate;
    for (const p of top.pts) { p.px = p.x - 7; p.py = p.y - 2; }
    world.explode(330, GROUND_Y - 40, 150, 700);
    world.ungroup('tower'); // the blast frees the tower's crates to collide
    world.addBall(180, 200, 16);
    world.addBall(420, 160, 14);
    return 55;
  }
  if (shot === 3) {
    // TOOLBAR + FLIGHT: a balloon-lifted cart sailing over the river gap,
    // wheels spinning, ropes taut — the build tools doing their job.
    buildYard(world, challenges);
    const cart = buildCart(world, 620, 470);
    const balloon = world.addBalloon(620, 380);
    const balloon2 = world.addBalloon(664, 380);
    world.addStick(makeStick(balloon, cart.w1, {
      material: 'rope', width: 3, stiffness: 1, breakStrain: 0.2, ropeOnly: true,
    }));
    world.addStick(makeStick(balloon2, cart.w2, {
      material: 'rope', width: 3, stiffness: 1, breakStrain: 0.2, ropeOnly: true,
    }));
    world.addBall(900, 300, 15);
    cannon.angle = -0.9;
    return 80;
  }
  // RESULT: bridge complete, cart crossing it, star collected, banner up.
  buildYard(world, challenges);
  buildRopeBridge(world);
  const cart = buildCart(world, 660, GROUND_Y - 9);
  cart.w1.px = cart.w1.x - 3; cart.w2.px = cart.w2.x - 3;
  world.addBeam(560, GROUND_Y - 6, 660, GROUND_Y - 10, 'wood');
  world.addBeam(660, GROUND_Y - 10, 760, GROUND_Y - 6, 'wood');
  const starBall = world.addBall(1160, 210, 15);
  starBall.px = starBall.x - 2; starBall.py = starBall.y + 1;
  challenges.star.taken = true;
  challenges.bridge = true;
  return 70;
}
