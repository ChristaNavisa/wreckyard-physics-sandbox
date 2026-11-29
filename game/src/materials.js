// materials.js — what every buildable part looks and feels like.
// One table drives the toolbar labels, the colours the renderer uses, and
// the strength the physics engine breaks at. Nothing here is copied from
// any other game: wood, steel, rope, iron, crates, balloons and TNT are
// the yard's own kit.

export const MATERIALS = {
  'beam-wood': {
    key: 'beam-wood', name: 'Wood Beam', kind: 'beam', material: 'wood',
    color: '#b5772f', dark: '#7a4a17', light: '#e0a558',
    hint: 'Drag between two points. Cheap, snappy, breaks under load.',
  },
  'beam-steel': {
    key: 'beam-steel', name: 'Steel Beam', kind: 'beam', material: 'steel',
    color: '#8d9aa8', dark: '#556270', light: '#c3d0dc',
    hint: 'Drag between two points. Heavy and strong, hard to snap.',
  },
  rope: {
    key: 'rope', name: 'Rope', kind: 'rope', material: 'rope',
    color: '#d8c08a', dark: '#a8894e', light: '#f2e2b0',
    hint: 'Drag between two points. Holds only when pulled tight.',
  },
  ball: {
    key: 'ball', name: 'Iron Ball', kind: 'ball', material: 'iron',
    color: '#5b6b7c', dark: '#33404e', light: '#93a5b8',
    hint: 'Click to drop a heavy ball. Great for wrecking towers.',
  },
  wheel: {
    key: 'wheel', name: 'Wheel', kind: 'wheel', material: 'rubber',
    color: '#22262b', dark: '#101214', light: '#4a545e',
    hint: 'Click to place. Join two wheels with beams to build a cart.',
  },
  crate: {
    key: 'crate', name: 'Crate', kind: 'crate', material: 'crate',
    color: '#c08a3e', dark: '#8a5c1e', light: '#e8b96a',
    hint: 'Click to stack. Crates hold together, then burst apart.',
  },
  balloon: {
    key: 'balloon', name: 'Balloon', kind: 'balloon', material: 'balloon',
    color: '#e84a5f', dark: '#a92c3e', light: '#ff8a96',
    hint: 'Click to place. It floats up — tie it to heavy things with rope.',
  },
  tnt: {
    key: 'tnt', name: 'TNT Crate', kind: 'tnt', material: 'tnt',
    color: '#c0392b', dark: '#7e1f14', light: '#ff7a66',
    hint: 'Click to place, then click it again to detonate.',
  },
  grab: {
    key: 'grab', name: 'Grab / Drag', kind: 'grab', material: null,
    color: '#ffd34d', dark: '#a8871a', light: '#ffe9a0',
    hint: 'Drag any part around. Fling things to wreck them.',
  },
  erase: {
    key: 'erase', name: 'Erase', kind: 'erase', material: null,
    color: '#e84a5f', dark: '#a92c3e', light: '#ff8a96',
    hint: 'Click a part to remove it. Broken bits stay broken.',
  },
};

export const TOOL_ORDER = [
  'beam-wood', 'beam-steel', 'rope', 'ball', 'wheel',
  'crate', 'balloon', 'tnt', 'grab', 'erase',
];

export const TOOL_KEYS = {
  1: 'beam-wood', 2: 'beam-steel', 3: 'rope', 4: 'ball', 5: 'wheel',
  6: 'crate', 7: 'balloon', 8: 'tnt', 9: 'grab', 0: 'erase',
};
