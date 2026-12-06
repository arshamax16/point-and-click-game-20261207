// characters.js — Wren, the keeper's apprentice, and Gulliver, the gull who
// remembers everything. Both are built from the same flat-shaded primitives as
// the rooms, so they read by silhouette against the painted scene. Wren walks
// (a short lerp with a bob) to whichever hotspot the player clicks.

import { MeshBuilder, mat4Identity, mat4Translate, mat4RotateY, mat4Multiply, mat4Scale } from './render3d.js';

const COAT = [0.32, 0.50, 0.72]; // Wren's blue coat
const COAT_DARK = [0.22, 0.36, 0.55];
const SKIN = [0.94, 0.78, 0.60];
const HAIR = [0.62, 0.40, 0.20];
const BOOT = [0.25, 0.18, 0.12];
const GULL_WHITE = [0.94, 0.93, 0.88];
const GULL_GREY = [0.62, 0.64, 0.68];
const BEAK = [0.95, 0.62, 0.15];

export function buildWren(renderer) {
  const b = new MeshBuilder();
  b.cylinder(0, 0, 0.55, 0, 0.30, 0.24, 10, COAT); // coat skirt
  b.cylinder(0, 0.55, 1.05, 0, 0.24, 0.28, 10, COAT); // torso
  b.box(0, 0.78, 0.26, 0.5, 0.1, 0.08, COAT_DARK); // belt
  b.sphere([0, 1.28, 0], 0.26, 8, 10, SKIN); // head
  b.sphere([0.10, 1.33, 0.24], 0.045, 4, 5, [0.08, 0.08, 0.10]); // eyes
  b.sphere([-0.10, 1.33, 0.24], 0.045, 4, 5, [0.08, 0.08, 0.10]);
  b.sphere([0, 1.42, -0.08], 0.26, 8, 10, HAIR); // hair cap
  b.cylinder(0, 1.5, 1.62, 0, 0.30, 0.22, 10, HAIR); // hair bun / hood
  b.box(-0.34, 0.85, 0, 0.12, 0.5, 0.12, COAT); // arms
  b.box(0.34, 0.85, 0, 0.12, 0.5, 0.12, COAT);
  b.box(-0.12, 0.05, 0.05, 0.16, 0.12, 0.3, BOOT); // boots
  b.box(0.12, 0.05, 0.05, 0.16, 0.12, 0.3, BOOT);
  b.box(0, 1.06, 0.24, 0.2, 0.16, 0.06, [0.95, 0.85, 0.5]); // brass lamp-badge
  return {
    handle: renderer.upload(b),
    model: mat4Identity(),
    visible: true,
    glow: 0,
    glowColour: [0, 0, 0],
    id: 'wren',
  };
}

export function buildGulliver(renderer) {
  const body = new MeshBuilder();
  body.sphere([0, 0, 0], 0.32, 8, 10, GULL_WHITE); // body
  body.sphere([0, 0.02, 0], 0.30, 8, 10, GULL_WHITE);
  body.sphere([0.26, 0.18, 0], 0.17, 7, 8, GULL_WHITE); // head
  body.box(0.42, 0.18, 0, 0.22, 0.07, 0.07, BEAK); // beak
  body.sphere([0.28, 0.24, 0.08], 0.035, 4, 5, [0.08, 0.08, 0.1]); // eye
  body.sphere([0.28, 0.24, -0.08], 0.035, 4, 5, [0.08, 0.08, 0.1]);
  body.box(-0.1, -0.32, 0, 0.08, 0.22, 0.08, [0.95, 0.62, 0.15]); // legs
  body.box(0.1, -0.32, 0, 0.08, 0.22, 0.08, [0.95, 0.62, 0.15]);
  const wingL = new MeshBuilder();
  wingL.box(0, 0, 0, 0.55, 0.06, 0.34, GULL_GREY);
  const wingR = new MeshBuilder();
  wingR.box(0, 0, 0, 0.55, 0.06, 0.34, GULL_GREY);
  return {
    body: { handle: renderer.upload(body), model: mat4Identity(), visible: true, glow: 0, glowColour: [0, 0, 0], id: 'gulliver-body' },
    wingL: { handle: renderer.upload(wingL), model: mat4Identity(), visible: true, glow: 0, glowColour: [0, 0, 0], id: 'gulliver-wing-l' },
    wingR: { handle: renderer.upload(wingR), model: mat4Identity(), visible: true, glow: 0, glowColour: [0, 0, 0], id: 'gulliver-wing-r' },
  };
}

// Wren's walk state: a target floor point, a current point, and a bob phase.
export function makeWalker(spawn) {
  return {
    pos: [spawn[0], spawn[1], spawn[2]],
    target: [spawn[0], spawn[1], spawn[2]],
    facing: 0,
    bob: 0,
    walking: false,
    update(dt) {
      const dx = this.target[0] - this.pos[0], dz = this.target[2] - this.pos[2];
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05) {
        this.walking = true;
        const step = Math.min(dist, dt * 2.6);
        this.pos[0] += (dx / dist) * step;
        this.pos[2] += (dz / dist) * step;
        this.facing = Math.atan2(dx, dz);
        this.bob += dt * 9;
      } else {
        this.walking = false;
        this.bob += dt * 2;
      }
    },
    model() {
      const bobY = this.walking ? Math.abs(Math.sin(this.bob)) * 0.07 : Math.sin(this.bob) * 0.015;
      return mat4Multiply(
        mat4Translate(this.pos[0], this.pos[1] + bobY, this.pos[2]),
        mat4Multiply(mat4RotateY(this.facing), mat4Scale(0.9, 0.9, 0.9)),
      );
    },
  };
}

// Gulliver's perch animation: a slow bob, and a wing flutter when he talks.
export function gulliverModels(gulliver, anchor, time, talking) {
  const bobY = Math.sin(time * 1.6) * 0.05;
  const flap = talking ? Math.sin(time * 14) * 0.7 : Math.sin(time * 1.6) * 0.08;
  const base = mat4Multiply(mat4Translate(anchor[0], anchor[1] + bobY, anchor[2]), mat4RotateY(-0.9));
  gulliver.body.model = base;
  // Wings pivot out from the body: rotate around z by the flap angle.
  const rotZ = (a) => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  gulliver.wingL.model = mat4Multiply(base, mat4Multiply(mat4Translate(-0.05, 0.12, 0), mat4Multiply(rotZ(flap), mat4Translate(-0.26, 0, 0))));
  gulliver.wingR.model = mat4Multiply(base, mat4Multiply(mat4Translate(0.05, 0.12, 0), mat4Multiply(rotZ(-flap), mat4Translate(0.26, 0, 0))));
}
