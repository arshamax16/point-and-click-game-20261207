// render3d.js — a tiny hand-written WebGL renderer: no library, no network.
// One flat-shaded Lambert program, per-vertex paint colours, distance fog, and a
// small mesh builder (box / cylinder / cone / sphere / prism) the scenes use to
// paint the lighthouse in 3D. Every mesh is a list of triangles with face normals.

export function mat4Identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function mat4Multiply(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

export function mat4Perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}

export function mat4LookAt(eye, target, up) {
  const z = norm3([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = norm3(cross3(up, z));
  const y = cross3(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -dot3(x, eye), -dot3(y, eye), -dot3(z, eye), 1];
}

export function mat4Translate(x, y, z) {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
}

export function mat4RotateY(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
}

export function mat4RotateX(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
}

export function mat4RotateZ(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function mat4Scale(x, y, z) {
  return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
}

function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
export function transformPoint(m, p) {
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}

// ---- mesh builder: triangles carry a position, a face normal and a paint colour.
export class MeshBuilder {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  // Push one triangle (counter-clockwise) in the given paint colour [r,g,b] 0..1.
  tri(a, b, c, colour) {
    const n = norm3(cross3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    for (const p of [a, b, c]) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(n[0], n[1], n[2]);
      this.col.push(colour[0], colour[1], colour[2]);
    }
  }
  quad(a, b, c, d, colour) { this.tri(a, b, c, colour); this.tri(a, c, d, colour); }
  // Axis-aligned box centred at (cx, cy, cz) with size (sx, sy, sz).
  box(cx, cy, cz, sx, sy, sz, colour) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], colour); // front
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], colour); // back
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], colour); // top
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], colour); // bottom
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], colour); // right
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], colour); // left
  }
  // Vertical cylinder (or cone when rTop != rBottom) around (cx, cz), y from y0 to y1.
  cylinder(cx, y0, y1, cz, rBottom, rTop, segments, colour) {
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
      const b0 = [cx + Math.cos(a0) * rBottom, y0, cz + Math.sin(a0) * rBottom];
      const b1 = [cx + Math.cos(a1) * rBottom, y0, cz + Math.sin(a1) * rBottom];
      const t0 = [cx + Math.cos(a0) * rTop, y1, cz + Math.sin(a0) * rTop];
      const t1 = [cx + Math.cos(a1) * rTop, y1, cz + Math.sin(a1) * rTop];
      this.quad(b0, b1, t1, t0, colour);
      this.tri([cx, y1, cz], t1, t0, colour);
      this.tri([cx, y0, cz], b0, b1, colour);
    }
  }
  // Low-poly sphere centred at c with radius r.
  sphere(c, r, latSegs, lonSegs, colour) {
    const pt = (la, lo) => {
      const phi = (la / latSegs) * Math.PI, theta = (lo / lonSegs) * Math.PI * 2;
      return [c[0] + r * Math.sin(phi) * Math.cos(theta), c[1] + r * Math.cos(phi), c[2] + r * Math.sin(phi) * Math.sin(theta)];
    };
    for (let la = 0; la < latSegs; la++) for (let lo = 0; lo < lonSegs; lo++) {
      this.quad(pt(la, lo), pt(la, lo + 1), pt(la + 1, lo + 1), pt(la + 1, lo), colour);
    }
  }
  // Flat disc facing +z (a clock face, a moon): a triangle fan in the XY plane.
  disc(cx, cy, z, r, segments, colour) {
    const centre = [cx, cy, z];
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2, a1 = ((i + 1) / segments) * Math.PI * 2;
      this.tri(centre,
        [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z],
        [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z], colour);
    }
  }
  // Flat ellipse lying on the floor (normal +y): a blob shadow under a
  // character or a prop. Wound the fan so the normal points up.
  flatDisc(cx, y, cz, rx, rz, colour) {
    const centre = [cx, y, cz];
    const seg = 10;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      this.tri(centre,
        [cx + Math.cos(a1) * rx, y, cz + Math.sin(a1) * rz],
        [cx + Math.cos(a0) * rx, y, cz + Math.sin(a0) * rz], colour);
    }
  }
  prism(cx, y0, yTop, cz, w, depth, colour) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - depth / 2, z1 = cz + depth / 2;
    this.quad([x0, y0, z1], [x1, y0, z1], [cx, yTop, z1], [cx, yTop, z1], colour);
    this.quad([x1, y0, z0], [x0, y0, z0], [cx, yTop, z0], [cx, yTop, z0], colour);
    this.quad([x0, y0, z0], [x0, y0, z1], [cx, yTop, z1], [cx, yTop, z0], colour);
    this.quad([cx, yTop, z0], [cx, yTop, z1], [x1, y0, z1], [x1, y0, z0], colour);
    this.tri([x0, y0, z1], [cx, yTop, z1], [x1, y0, z1], colour);
    this.tri([x1, y0, z0], [cx, yTop, z0], [x0, y0, z0], colour);
  }
}

// ---- renderer: one program, flat Lambert + fog + optional emissive glow.
const VERT = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aCol;
uniform mat4 uProj; uniform mat4 uView; uniform mat4 uModel;
varying vec3 vCol; varying vec3 vNor; varying float vDepth;
void main() {
  vec4 world = uModel * vec4(aPos, 1.0);
  vec4 view = uView * world;
  vCol = aCol; vNor = mat3(uModel) * aNor; vDepth = -view.z;
  gl_Position = uProj * view;
}`;
const FRAG = `
precision mediump float;
varying vec3 vCol; varying vec3 vNor; varying float vDepth;
uniform vec3 uLightDir; uniform vec3 uFogCol; uniform vec2 uFogRange;
uniform vec3 uGlow; uniform float uGlowAmt; uniform float uAmbient;
void main() {
  vec3 n = normalize(vNor);
  float diff = max(dot(n, normalize(uLightDir)), 0.0);
  vec3 lit = vCol * (uAmbient + (1.0 - uAmbient) * diff) + uGlow * uGlowAmt;
  float f = clamp((vDepth - uFogRange.x) / (uFogRange.y - uFogRange.x), 0.0, 1.0);
  gl_FragColor = vec4(mix(lit, uFogCol, f), 1.0);
}`;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
    if (!this.gl) throw new Error('WebGL is not available in this browser.');
    const gl = this.gl;
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    this.loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNor: gl.getAttribLocation(prog, 'aNor'),
      aCol: gl.getAttribLocation(prog, 'aCol'),
      uProj: gl.getUniformLocation(prog, 'uProj'),
      uView: gl.getUniformLocation(prog, 'uView'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uLightDir: gl.getUniformLocation(prog, 'uLightDir'),
      uFogCol: gl.getUniformLocation(prog, 'uFogCol'),
      uFogRange: gl.getUniformLocation(prog, 'uFogRange'),
      uGlow: gl.getUniformLocation(prog, 'uGlow'),
      uGlowAmt: gl.getUniformLocation(prog, 'uGlowAmt'),
      uAmbient: gl.getUniformLocation(prog, 'uAmbient'),
    };
    this.buffers = new Map();
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.05, 0.07, 0.14, 1);
  }

  // Upload a MeshBuilder's triangles once; returns a handle to draw later.
  upload(builder) {
    const gl = this.gl;
    const mk = (data, size, loc) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      return { buf: b, size, loc };
    };
    const handle = {
      count: builder.pos.length / 3,
      pos: mk(builder.pos, 3, this.loc.aPos),
      nor: mk(builder.nor, 3, this.loc.aNor),
      col: mk(builder.col, 3, this.loc.aCol),
    };
    return handle;
  }

  // Draw every mesh of a scene with one shared view/projection and light.
  // opts.ambient (default 0.52) lifts the flat floor of the light: the lamp
  // room goes warmer once the lamp burns, the balcony a touch brighter.
  drawScene(meshes, camera, light, fog, opts = {}) {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.loc.uProj, false, new Float32Array(camera.proj));
    gl.uniformMatrix4fv(this.loc.uView, false, new Float32Array(camera.view));
    gl.uniform3fv(this.loc.uLightDir, new Float32Array(light.dir));
    gl.uniform3fv(this.loc.uFogCol, new Float32Array(fog.colour));
    gl.uniform2fv(this.loc.uFogRange, new Float32Array(fog.range));
    gl.uniform1f(this.loc.uAmbient, opts.ambient !== undefined ? opts.ambient : 0.52);
    for (const mesh of meshes) {
      if (!mesh.visible) continue;
      // Fog-exempt meshes (the dawn sky) sit far behind the fog range, so
      // the range is pushed out for them and their gold survives.
      if (mesh.noFog) gl.uniform2fv(this.loc.uFogRange, new Float32Array([1000, 2000]));
      else gl.uniform2fv(this.loc.uFogRange, new Float32Array(fog.range));
      gl.uniformMatrix4fv(this.loc.uModel, false, new Float32Array(mesh.model));
      gl.uniform3fv(this.loc.uGlow, new Float32Array(mesh.glowColour || [0, 0, 0]));
      gl.uniform1f(this.loc.uGlowAmt, mesh.glow || 0);
      for (const attr of [mesh.handle.pos, mesh.handle.nor, mesh.handle.col]) {
        gl.bindBuffer(gl.ARRAY_BUFFER, attr.buf);
        gl.enableVertexAttribArray(attr.loc);
        gl.vertexAttribPointer(attr.loc, attr.size, gl.FLOAT, false, 0, 0);
      }
      gl.drawArrays(gl.TRIANGLES, 0, mesh.handle.count);
    }
  }

  // Project a world point to canvas pixels (for hotspot hit-testing and labels).
  project(point, camera) {
    const m = mat4Multiply(camera.proj, camera.view);
    const x = m[0] * point[0] + m[4] * point[1] + m[8] * point[2] + m[12];
    const y = m[1] * point[0] + m[5] * point[1] + m[9] * point[2] + m[13];
    const w = m[3] * point[0] + m[7] * point[1] + m[11] * point[2] + m[15];
    if (w <= 0.01) return null;
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (x / w * 0.5 + 0.5) * rect.width,
      y: (0.5 - y / w * 0.5) * rect.height,
      behind: false,
    };
  }
}
