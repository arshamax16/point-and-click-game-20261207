// scenes.js — the three painted 3D rooms of Gullrock Light, built from flat-shaded
// primitives with a warm storybook palette: the Lamp Room, the Workshop, and the
// storm Balcony. Each builder returns the static meshes, the camera, the light,
// the fog, and the named 3D anchor points the hotspots hang from.

import { MeshBuilder, mat4Identity, mat4Translate, mat4RotateY, mat4Scale, mat4Multiply } from './render3d.js';

const STONE = [0.46, 0.41, 0.35];
const STONE_DARK = [0.32, 0.28, 0.25];
const WOOD = [0.48, 0.32, 0.17];
const WOOD_DARK = [0.34, 0.22, 0.12];
const BRASS = [0.80, 0.62, 0.24];
const BRASS_DARK = [0.55, 0.42, 0.16];
const GLASS = [0.98, 0.88, 0.58];
const GLASS_DIM = [0.62, 0.60, 0.48];
const SKY_NIGHT = [0.10, 0.13, 0.30];
const SKY_DAWN = [0.98, 0.62, 0.34];
const SEA = [0.07, 0.16, 0.27];
const CREAM = [0.92, 0.86, 0.70];
const RED = [0.62, 0.20, 0.16];
const GREEN = [0.20, 0.42, 0.26];
const WHITE = [0.93, 0.92, 0.86];
const SHADOW = [0.05, 0.05, 0.08]; // blob-shadow decal colour, flat on the floor

function finish(renderer, parts) {
  return parts.map((p) => ({
    handle: renderer.upload(p.builder),
    model: p.model || mat4Identity(),
    visible: p.visible !== false,
    glow: p.glow || 0,
    glowColour: p.glowColour || [0, 0, 0],
    noFog: p.noFog || false,
    id: p.id || '',
  }));
}

function band(builder, y0, y1, z, x0, x1, colour) {
  builder.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], colour);
}

// A painted sky: stacked colour bands + a low sun/moon disc, on a plane far behind.
function skyBackdrop(builder, z, width, bands, sun) {
  let y = -1;
  for (const [h, colour] of bands) {
    band(builder, y, y + h, z, -width / 2, width / 2, colour);
    y += h;
  }
  if (sun) {
    const [sx, sy, r, colour] = sun;
    builder.disc(sx, sy, z + 0.05, r, 20, colour);
  }
}

export function buildLampRoom(renderer) {
  const parts = [];
  const stone = new MeshBuilder();
  stone.cylinder(0, -0.2, 0, 0, 6.4, 6.4, 28, STONE); // floor disc
  // Back wall, built in pieces around a real window opening (x -2.4..2.4, y 1.4..4.2),
  // so the night sea shows through it.
  stone.box(-4.45, 2.6, -5.6, 4.1, 5.6, 0.5, STONE); // left of window
  stone.box(4.45, 2.6, -5.6, 4.1, 5.6, 0.5, STONE); // right of window
  stone.box(0, 0.6, -5.6, 4.8, 1.6, 0.5, STONE); // below window
  stone.box(0, 4.9, -5.6, 4.8, 1.4, 0.5, STONE); // above window
  stone.box(-6.2, 2.6, 0, 0.5, 5.6, 11.5, STONE_DARK); // left wall
  stone.box(6.2, 2.6, 0, 0.5, 5.6, 11.5, STONE_DARK); // right wall
  stone.box(0, 5.4, 0, 13, 0.5, 12, STONE_DARK); // ceiling
  // Window opening frame on the back wall (the sea shows through it).
  stone.box(-2.4, 2.8, -5.3, 0.35, 3.0, 0.4, WOOD_DARK);
  stone.box(2.4, 2.8, -5.3, 0.35, 3.0, 0.4, WOOD_DARK);
  stone.box(0, 4.2, -5.3, 5.2, 0.35, 0.4, WOOD_DARK);
  stone.box(0, 1.4, -5.3, 5.2, 0.35, 0.4, WOOD_DARK);
  stone.box(0, 2.8, -5.3, 0.18, 2.8, 0.3, WOOD_DARK); // mullion
  // Stairs down, back right — kept inside the camera's view, not at its edge.
  for (let i = 0; i < 4; i++) stone.box(3.9, 0.25 + i * 0.5, -2.2 + i * 0.7, 2.2, 0.5, 0.75, STONE_DARK);
  // A perch for Gulliver on the wall left of the window, clear of the lens.
  stone.box(-3.0, 1.55, -5.2, 0.9, 0.15, 0.5, WOOD_DARK);
  // Blob shadow grounding the lens pedestal on the floor.
  stone.flatDisc(0, 0.02, -2.2, 1.7, 1.7, SHADOW);
  parts.push({ id: 'stone', builder: stone });

  const sky = new MeshBuilder();
  // Sea at the bottom of the window, sky above, moon in the window's view.
  skyBackdrop(sky, -9, 30, [[3.2, SEA], [3, SKY_NIGHT], [3, [0.16, 0.20, 0.38]], [2, [0.30, 0.30, 0.44]]], [-1.8, 3.8, 0.6, [0.95, 0.90, 0.75]]);
  // Moon-path shimmering on the water.
  band(sky, 1.7, 2.2, -8.9, 0.3, 2.1, [0.35, 0.42, 0.50]);
  parts.push({ id: 'sky', builder: sky });

  const brass = new MeshBuilder();
  brass.cylinder(0, 0, 1.1, -2.2, 1.5, 1.1, 18, BRASS_DARK); // pedestal
  brass.cylinder(0, 1.1, 1.5, -2.2, 1.25, 1.25, 18, BRASS); // lens base ring
  brass.cylinder(0, 3.6, 3.9, -2.2, 1.15, 0.9, 18, BRASS); // top cap
  brass.cylinder(0, 3.9, 4.1, -2.2, 0.12, 0.12, 8, BRASS); // finial stem
  brass.sphere([0, 4.25, -2.2], 0.22, 6, 8, BRASS);
  // Cabinet (holds the spare lens) on the left wall.
  brass.box(-5.6, 1.6, -3.4, 0.5, 3.2, 1.8, WOOD);
  brass.box(-5.3, 1.6, -3.4, 0.12, 2.6, 1.3, WOOD_DARK);
  brass.sphere([-5.2, 1.6, -3.4], 0.12, 5, 6, BRASS); // cabinet knob / lock
  // Lever on the right wall.
  brass.box(5.7, 2.2, -3.0, 0.3, 1.6, 0.3, BRASS_DARK);
  brass.cylinder(5.7, 2.6, 3.6, -3.0, 0.09, 0.09, 8, BRASS);
  parts.push({ id: 'brass', builder: brass });

  const glass = new MeshBuilder();
  glass.cylinder(0, 1.5, 3.6, -2.2, 1.05, 1.05, 18, GLASS_DIM); // Fresnel lens drum
  glass.cylinder(0, 1.9, 2.1, -2.2, 1.12, 1.12, 18, BRASS); // lens ring band
  glass.cylinder(0, 2.8, 3.0, -2.2, 1.12, 1.12, 18, BRASS);
  parts.push({ id: 'lensGlass', builder: glass, glow: 0, glowColour: [1.0, 0.8, 0.35] });

  const beam = new MeshBuilder();
  // A long tapered beam, shown only once the lamp is lit and the lever pulled.
  beam.quad([-0.5, 2.5, -2.2], [0.5, 2.5, -2.2], [2.6, 3.4, -9], [-2.6, 3.4, -9], [1.0, 0.9, 0.5]);
  beam.quad([-0.5, 2.5, -2.2], [-2.6, 3.4, -9], [2.6, 3.4, -9], [0.5, 2.5, -2.2], [1.0, 0.9, 0.5]);
  parts.push({ id: 'beam', builder: beam, visible: false, glow: 0.9, glowColour: [1.0, 0.85, 0.4] });

  return {
    name: 'lamp',
    meshes: finish(renderer, parts),
    camera: { eye: [0, 2.7, 6.6], target: [0, 1.7, -1.5], up: [0, 1, 0] },
    light: { dir: [0.4, 0.8, 0.55] },
    fog: { colour: [0.07, 0.09, 0.18], range: [9, 26] },
    anchors: {
      lens: [0, 2.6, -2.2], lamp: [0, 1.2, -2.2], gulliver: [-3.0, 1.85, -5.2],
      cabinet: [-5.4, 1.8, -3.4], lever: [5.7, 3.0, -3.0], stairs: [3.9, 1.5, -1.0],
      window: [1.9, 3.0, -5.3], pedestal: [1.6, 0.6, -2.2],
    },
    walk: { x0: -4.5, x1: 4.5, z0: -3.6, z1: 4.6 },
    spawn: [2.2, 0, 0.8],
  };
}

export function buildWorkshop(renderer) {
  const parts = [];
  const room = new MeshBuilder();
  room.box(0, -0.1, 0, 13, 0.2, 11, STONE); // floor
  room.box(0, 2.8, -5.2, 13, 6, 0.5, STONE); // back wall
  room.box(-6.2, 2.8, 0, 0.5, 6, 11, STONE_DARK);
  room.box(6.2, 2.8, 0, 0.5, 6, 11, STONE_DARK);
  room.box(0, 5.6, 0, 13, 0.5, 11.5, WOOD_DARK); // beamed ceiling
  room.box(0, 5.2, -2, 13, 0.3, 0.4, WOOD); // beam
  room.box(0, 5.2, 1.5, 13, 0.3, 0.4, WOOD);
  // Workbench along the back wall.
  room.box(-1.5, 0.9, -4.4, 6.4, 0.25, 1.6, WOOD);
  room.box(-4.4, 0.45, -4.4, 0.3, 0.9, 1.5, WOOD_DARK);
  room.box(1.4, 0.45, -4.4, 0.3, 0.9, 1.5, WOOD_DARK);
  // Drawer under the bench (pops open when the clock is wound).
  room.box(-1.5, 0.45, -3.9, 2.0, 0.7, 0.5, WOOD_DARK);
  // Wall clock, high on the back wall: a round face, not a table.
  room.box(2.8, 3.7, -4.9, 1.7, 1.7, 0.12, WOOD_DARK);
  room.disc(2.8, 3.7, -4.83, 0.7, 20, CREAM); // clock face
  room.box(2.8, 3.85, -4.8, 0.08, 0.5, 0.05, [0.15, 0.12, 0.1]); // hand
  room.box(2.95, 3.68, -4.8, 0.35, 0.08, 0.05, [0.15, 0.12, 0.1]);
  // Oil barrel, right side.
  room.cylinder(4.8, 0, 1.5, -3.2, 0.85, 0.85, 16, WOOD);
  room.cylinder(4.8, 0.35, 0.45, -3.2, 0.88, 0.88, 16, BRASS_DARK);
  room.cylinder(4.8, 1.1, 1.2, -3.2, 0.88, 0.88, 16, BRASS_DARK);
  // Chart on the wall + a hanging lantern.
  room.box(-4.6, 3.6, -4.9, 1.8, 2.2, 0.08, CREAM);
  room.box(-4.6, 3.6, -4.84, 1.5, 0.1, 0.05, RED);
  room.box(-4.6, 3.2, -4.84, 1.1, 0.1, 0.05, [0.2, 0.3, 0.6]);
  room.cylinder(0, 4.4, 4.5, -1.5, 0.05, 0.05, 6, BRASS_DARK);
  room.cylinder(0, 3.9, 4.4, -1.5, 0.3, 0.22, 10, BRASS);
  room.sphere([0, 4.0, -1.5], 0.16, 6, 8, [0.95, 0.8, 0.4]);
  // Door up to the lamp room, on the left wall toward the back.
  room.box(-5.9, 1.9, -3.5, 0.35, 3.8, 2.0, WOOD_DARK);
  room.sphere([-5.65, 1.8, -3.5], 0.1, 5, 6, BRASS);
  // Blob shadows grounding the barrel and the workbench.
  room.flatDisc(4.8, 0.02, -3.2, 1.15, 1.15, SHADOW);
  room.flatDisc(-1.5, 0.02, -4.4, 3.4, 1.1, SHADOW);
  parts.push({ id: 'room', builder: room });

  const tools = new MeshBuilder();
  tools.box(-3.2, 1.15, -4.4, 0.5, 0.25, 0.5, BRASS); // oil can on the bench
  tools.cylinder(-3.2, 1.28, 1.6, -4.4, 0.16, 0.12, 10, BRASS);
  tools.box(-0.6, 1.12, -4.4, 0.9, 0.18, 0.3, [0.55, 0.55, 0.58]); // wrench
  tools.box(0.6, 1.12, -4.4, 0.7, 0.18, 0.45, RED); // rag / book
  parts.push({ id: 'tools', builder: tools });

  return {
    name: 'workshop',
    meshes: finish(renderer, parts),
    camera: { eye: [0, 2.5, 6.2], target: [0, 1.5, -1.8], up: [0, 1, 0] },
    light: { dir: [-0.3, 0.9, 0.6] },
    fog: { colour: [0.08, 0.07, 0.10], range: [9, 24] },
    anchors: {
      oilcan: [-3.2, 1.5, -4.4], barrel: [4.8, 1.6, -3.2], clock: [2.8, 3.7, -4.9],
      drawer: [-1.5, 0.5, -3.6], bench: [1.8, 1.3, -4.4], chart: [-4.6, 3.6, -4.9],
      door: [-5.8, 1.9, -3.5], lantern: [0, 4.1, -1.5],
    },
    walk: { x0: -4.8, x1: 4.8, z0: -3.8, z1: 4.4 },
    spawn: [2.4, 0, 1.6],
  };
}

export function buildBalcony(renderer) {
  const parts = [];
  const stone = new MeshBuilder();
  stone.box(0, -0.1, 0, 11, 0.2, 9, STONE); // platform
  stone.box(-5.2, 0.5, 0, 0.5, 1.0, 9, STONE_DARK); // parapet left
  stone.box(5.2, 0.5, 0, 0.5, 1.0, 9, STONE_DARK);
  stone.box(0, 0.5, -4.2, 11, 1.0, 0.5, STONE_DARK); // parapet back (sea side)
  stone.box(-5.2, 1.15, 0, 0.3, 0.3, 9, BRASS_DARK);
  stone.box(5.2, 1.15, 0, 0.3, 0.3, 9, BRASS_DARK);
  // Flag pole with a red pennant.
  stone.cylinder(-4.6, 0, 4.6, -3.6, 0.09, 0.07, 8, WOOD_DARK);
  stone.box(-3.9, 4.2, -3.6, 1.4, 0.8, 0.05, RED);
  // Door back inside: a wooden door set in a short stone wall stub at the
  // platform's left edge, kept inside the camera's view.
  stone.box(-5.0, 1.9, 3.4, 0.5, 3.8, 3.0, STONE_DARK);
  stone.box(-4.7, 1.9, 3.4, 0.3, 3.4, 2.0, WOOD_DARK);
  stone.sphere([-4.5, 1.8, 3.4], 0.1, 5, 6, BRASS);
  // Blob shadow under the flag pole.
  stone.flatDisc(-4.6, 0.02, -3.6, 0.6, 0.6, SHADOW);
  parts.push({ id: 'stone', builder: stone });

  const sky = new MeshBuilder();
  skyBackdrop(sky, -26, 70, [[4, [0.05, 0.07, 0.20]], [4, SKY_NIGHT], [4, [0.16, 0.20, 0.38]], [3, [0.34, 0.30, 0.42]]], [14, 8, 1.4, [0.95, 0.90, 0.75]]);
  band(sky, -1.2, 0.6, -26, -35, 35, SEA);
  band(sky, -0.2, 0.6, -25.9, -8, 8, [0.35, 0.42, 0.50]); // moon-path
  // Storm clouds: dark flattened spheres drifting high — lightened from
  // near-black so the storm reads as weather, not black blobs.
  sky.sphere([-12, 9, -24], 3.2, 5, 7, [0.24, 0.24, 0.32]);
  sky.sphere([2, 10.5, -24], 3.8, 5, 7, [0.20, 0.20, 0.29]);
  sky.sphere([13, 8.5, -24], 3.0, 5, 7, [0.24, 0.24, 0.32]);
  parts.push({ id: 'sky', builder: sky });

  const ship = new MeshBuilder();
  // A bigger, brighter ship: wider hull, taller sails, a larger masthead
  // lantern that actually glows, so she reads at 30 units in the storm.
  ship.box(0, 0.6, 0, 4.2, 0.9, 0.9, [0.16, 0.12, 0.10]); // hull
  ship.prism(0, 1.05, 1.9, 0, 4.2, 0.8, [0.16, 0.12, 0.10]); // bow/stern rise
  ship.cylinder(0, 1.0, 4.6, 0, 0.09, 0.09, 6, WOOD_DARK); // mast
  ship.box(0, 3.4, 0, 3.0, 2.4, 0.06, [0.88, 0.82, 0.68]); // sail
  ship.box(0, 1.7, 0, 2.2, 1.3, 0.06, [0.80, 0.74, 0.60]); // lower sail
  ship.sphere([0, 4.8, 0], 0.30, 6, 8, [1.0, 0.85, 0.4]); // masthead lantern
  const shipModel = mat4Multiply(mat4Translate(6.5, 0.4, -20), mat4RotateY(0.5));
  parts.push({ id: 'ship', builder: ship, model: shipModel, glow: 0.7, glowColour: [1.0, 0.85, 0.4] });

  const rain = new MeshBuilder();
  for (let i = 0; i < 40; i++) {
    const x = -9 + (i * 0.47) % 18, z = -14 + (i * 1.31) % 16, y = 1 + (i * 0.53) % 7;
    rain.box(x, y, z, 0.03, 0.9, 0.03, [0.6, 0.7, 0.85]);
  }
  parts.push({ id: 'rain', builder: rain, glow: 0.15, glowColour: [0.6, 0.7, 0.9] });

  return {
    name: 'balcony',
    meshes: finish(renderer, parts),
    camera: { eye: [0, 3.4, 10.5], target: [0, 1.6, -4], up: [0, 1, 0] },
    light: { dir: [0.2, 0.7, 0.5] },
    fog: { colour: [0.09, 0.11, 0.20], range: [10, 45] },
    anchors: {
      ship: [6.5, 2.6, -20], flags: [-3.9, 4.2, -3.6], sea: [-3.0, 0.6, -4.2],
      door: [-4.0, 1.9, 3.4], clouds: [2, 9.5, -24], railing: [5.2, 1.2, 0],
    },
    walk: { x0: -4.4, x1: 4.4, z0: -3.4, z1: 3.6 },
    spawn: [2.6, 0, 1.2],
  };
}

export function dawnSky(renderer) {
  // A dawn backdrop swapped in for the ending vista on the balcony.
  const b = new MeshBuilder();
  skyBackdrop(b, -26, 70, [[4, SKY_DAWN], [4, [0.98, 0.72, 0.45]], [4, [0.85, 0.55, 0.55]], [3, [0.45, 0.42, 0.55]]], [-10, 6, 1.8, [1.0, 0.9, 0.6]]);
  band(b, -1.2, 0.6, -26, -35, 35, [0.55, 0.35, 0.35]);
  band(b, -0.2, 0.6, -25.9, -12, -8, [1.0, 0.85, 0.55]);
  return renderer.upload(b);
}
