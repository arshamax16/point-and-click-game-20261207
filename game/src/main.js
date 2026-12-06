// main.js — Wren & the Lantern of Tides: boot, the frame loop, scene switching,
// hotspot picking with pulsing rings, Wren walking to the clicked spot, the lamp
// and beam lighting up, and the win sequence that ends the night at dawn.

import { Renderer, MeshBuilder, mat4Identity, mat4Perspective, mat4LookAt, mat4Translate, mat4Multiply, mat4RotateY } from './render3d.js';
import { buildLampRoom, buildWorkshop, buildBalcony, dawnSky } from './scenes.js';
import { buildWren, buildGulliver, makeWalker, gulliverModels } from './characters.js';
import { HOTSPOTS, hotspotVisible, hotspotVerb } from './hotspots.js';
import { DialogueBox, DIALOGUE } from './dialogue.js';
import { Inventory } from './inventory.js';
import { makePuzzleState, objectiveFor, resolveHotspot } from './puzzles.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { shotFromUrl, applyShot } from './shots.js';

const canvas = document.getElementById('gl');
const root = document.getElementById('stage');

class Game {
  constructor() {
    this.renderer = new Renderer(canvas);
    this.state = makePuzzleState();
    this.sounds = new SoundBank();
    this.dialogue = new DialogueBox(root);
    this.inventory = new Inventory(root, (selected) => {
      this.selectedItem = selected;
      if (selected) {
        const names = { oilcan: 'Oil can', oilcanFull: 'Oil can (full)', key: 'Brass key', flint: 'Flint', lens: 'Spare lens' };
        this.toast(`${names[selected] || selected} selected — click something to use it`);
      }
    });
    this.selectedItem = null;
    this.input = new Input(canvas, this);
    this.scenes = {
      lamp: buildLampRoom(this.renderer),
      workshop: buildWorkshop(this.renderer),
      balcony: buildBalcony(this.renderer),
    };
    this.sceneName = 'lamp';
    this.scene = this.scenes.lamp;
    this.wren = buildWren(this.renderer);
    this.wrenShadow = this.buildBlobShadow(0.55, 0.38);
    this.walker = makeWalker(this.scene.spawn);
    this.gulliver = buildGulliver(this.renderer);
    this.gulliverTalking = false;
    this.started = false;
    this.winTimer = null;
    this.rings = new Map();
    this.hovered = null;
    this.focused = null;
    this.time = 0;
    this.dawnHandle = null;
    this.buildNav();
    this.buildRings();
    this.bindButtons();
    this.fitCanvas();
    window.addEventListener('resize', () => this.fitCanvas());
    const shot = shotFromUrl();
    this.shotMode = !!shot;
    if (shot) {
      applyShot(this, shot);
    } else {
      this.updateObjective();
    }
    this.last = performance.now();
    const loop = (now) => { this.frame(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    window.__game = this;
  }

  // Keep the canvas backing store matched to the stage at up to 1.5x DPR,
  // so the picture never stretches on tall/narrow screens or goes soft on
  // HiDPI. The projection already derives from canvas.width/height, so
  // the new size flows through on the next frame.
  fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(root.clientWidth * dpr));
    const h = Math.max(1, Math.round(root.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  // A flat dark ellipse that follows Wren on the floor, so she stops floating.
  buildBlobShadow(rx, rz) {
    const b = new MeshBuilder();
    b.flatDisc(0, 0, 0, rx, rz, [0.05, 0.05, 0.08]);
    return {
      handle: this.renderer.upload(b),
      model: mat4Identity(),
      visible: true,
      glow: 0,
      glowColour: [0, 0, 0],
      id: 'wren-shadow',
    };
  }

  buildNav() {
    const nav = document.getElementById('sceneNav');
    const names = { lamp: 'Lamp room', workshop: 'Workshop', balcony: 'Balcony' };
    for (const [key, label] of Object.entries(names)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.dataset.scene = key;
      b.addEventListener('click', () => this.switchScene(key));
      nav.appendChild(b);
    }
  }

  buildRings() {
    for (const [sceneName, list] of Object.entries(HOTSPOTS)) {
      for (const h of list) {
        const ring = document.createElement('div');
        ring.className = 'hotspot-ring';
        ring.innerHTML = `<span class="ring-dot"></span><span class="ring-label"></span>`;
        ring.style.display = 'none';
        root.appendChild(ring);
        this.rings.set(`${sceneName}:${h.id}`, ring);
      }
    }
    const style = document.createElement('style');
    style.textContent = `
      .hotspot-ring { position: absolute; z-index: 5; width: 46px; height: 46px; margin: -23px 0 0 -23px;
        pointer-events: none; display: flex; align-items: center; justify-content: center; }
      .hotspot-ring .ring-dot { position: absolute; inset: 0; border: 2px solid rgba(255, 233, 176, 0.85);
        border-radius: 50%; box-shadow: 0 0 12px rgba(255, 220, 130, 0.6), inset 0 0 8px rgba(255, 220, 130, 0.35);
        animation: ringPulse 1.8s ease-in-out infinite; }
      .hotspot-ring.focused .ring-dot { border-color: #fff; box-shadow: 0 0 18px rgba(255, 255, 255, 0.9); }
      .hotspot-ring .ring-label { position: absolute; top: 50px; left: 50%; transform: translateX(-50%);
        white-space: nowrap; font-size: 12px; color: #ffe9b0; text-shadow: 0 1px 3px #000, 0 0 6px #000;
        background: rgba(10, 14, 32, 0.55); border-radius: 4px; padding: 1px 6px; }
      @keyframes ringPulse { 0%, 100% { transform: scale(1); opacity: 0.75; } 50% { transform: scale(1.18); opacity: 1; } }`;
    document.head.appendChild(style);
  }

  bindButtons() {
    document.getElementById('beginButton').addEventListener('click', () => {
      this.sounds.ensure();
      this.sounds.chime();
      document.getElementById('titleScreen').classList.add('hidden');
      this.started = true;
      this.state.startedAt = Date.now();
      this.dialogue.show(DIALOGUE.intro);
    });
    document.getElementById('againButton').addEventListener('click', () => this.reset());
    document.getElementById('soundButton').addEventListener('click', () => this.toggleSound());
    // Count EVERY click the player makes inside the stage — hotspot, floor,
    // dialogue, room button, satchel slot — so the win screen's tally is the
    // real number of clicks, not just the hotspot uses. Capture phase, so
    // the click is counted BEFORE the handler that closes a dialogue and
    // writes the win screen's stats runs. The Begin / Play again buttons
    // are not game clicks, so they are excluded.
    root.addEventListener('click', (e) => {
      if (!this.started) return;
      if (e.target.id === 'beginButton' || e.target.id === 'againButton') return;
      this.state.clicks++;
    }, true);
  }

  toggleSound() {
    this.sounds.ensure();
    const muted = this.sounds.toggleMute();
    document.getElementById('soundButton').textContent = muted ? 'Sound off' : 'Sound on';
    this.toast(muted ? 'Sound off' : 'Sound on');
  }

  reset() {
    this.state = makePuzzleState();
    this.inventory.items = [];
    this.inventory.selected = null;
    this.inventory.render();
    this.selectedItem = null;
    document.getElementById('endingScreen').classList.add('hidden');
    this.switchScene('lamp', true);
    this.started = true;
    this.state.startedAt = Date.now();
    this.dialogue.show(DIALOGUE.intro);
    this.updateObjective();
  }

  switchScene(name, instant) {
    this.sceneName = name;
    this.scene = this.scenes[name];
    // Rain only on the storm balcony; it clears once the ship is safe.
    if (this.sounds) this.sounds.setScene(name, this.state.won);
    const spawn = this.scene.spawn;
    this.walker.pos = [spawn[0], spawn[1], spawn[2]];
    this.walker.target = [spawn[0], spawn[1], spawn[2]];
    this.focused = null;
    this.input.focusIndex = -1;
    document.querySelectorAll('#sceneNav button').forEach((b) => {
      b.disabled = b.dataset.scene === name;
    });
    void instant;
  }

  updateObjective() {
    document.getElementById('objectiveText').textContent = objectiveFor(this.state);
  }

  // A brief gold flash over the whole stage when the lamp lights.
  flashLamp() {
    const el = document.getElementById('lampFlash');
    if (!el) return;
    el.style.transition = 'none';
    el.style.opacity = '1';
    requestAnimationFrame(() => {
      el.style.transition = '';
      el.style.opacity = '0';
    });
  }

  toast(text) {
    const el = document.getElementById('toast');
    el.textContent = text;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  // ---- hotspot picking -------------------------------------------------
  // The camera leans a little toward the mouse (parallax). Hit-testing must
  // use the camera for the CLICK point, not the last mousemove: the lever's
  // ring visibly slides as the mouse approaches it, so a projection built
  // from a stale mouse position can put the anchor up to ~50px away from
  // where the ring was seen — outside the old 60px radius, and the click
  // fell through to the floor. Passing the click point here makes the pick
  // agree with the ring under the cursor.
  cameraMatrices(mx, my) {
    const scene = this.scene;
    const px = this.shotMode ? 0 : (mx / canvas.clientWidth - 0.5) * 0.5;
    const py = this.shotMode ? 0 : (my / canvas.clientHeight - 0.5) * 0.3;
    const eye = [scene.camera.eye[0] + px, scene.camera.eye[1] - py, scene.camera.eye[2]];
    const view = mat4LookAt(eye, scene.camera.target, scene.camera.up);
    const proj = mat4Perspective((50 * Math.PI) / 180, canvas.width / canvas.height, 0.1, 80);
    return { view, proj, eye };
  }

  hotspotScreen(hotspot, mx, my) {
    const anchor = this.scene.anchors[hotspot.anchor];
    if (!anchor) return null;
    const cam = this.cameraMatrices(mx === undefined ? this.input.mouse.x : mx, my === undefined ? this.input.mouse.y : my);
    return this.renderer.project(anchor, cam);
  }

  visibleHotspots() {
    return HOTSPOTS[this.sceneName].filter((h) => hotspotVisible(this, h));
  }

  pickHotspot(x, y) {
    let best = null, bestD = Infinity;
    for (const h of this.visibleHotspots()) {
      const p = this.hotspotScreen(h, x, y);
      if (!p) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < h.radius && d < bestD) { best = h; bestD = d; }
    }
    return best;
  }

  cycleHotspot(dir) {
    const list = this.visibleHotspots();
    if (!list.length) return;
    this.input.focusIndex = (this.input.focusIndex + dir + list.length) % list.length;
    this.focused = list[this.input.focusIndex];
    const p = this.hotspotScreen(this.focused);
    if (p) this.showTooltip(this.focused, p);
    this.sounds.ensure();
    this.sounds.click();
  }

  useFocusedHotspot() {
    if (!this.focused) this.cycleHotspot(1);
    else this.activateHotspot(this.focused);
  }

  showTooltip(hotspot, p) {
    const tip = document.getElementById('tooltip');
    tip.innerHTML = `<span class="verb">${hotspotVerb(this, hotspot)}</span>${hotspot.label}`;
    tip.style.left = `${p.x}px`;
    tip.style.top = `${p.y}px`;
    tip.classList.remove('hidden');
  }

  hideTooltip() { document.getElementById('tooltip').classList.add('hidden'); }

  onCanvasClick(x, y) {
    if (!this.started) return;
    if (this.dialogue.active) { this.dialogue.advance(); return; }
    this.sounds.ensure();
    const hotspot = this.pickHotspot(x, y);
    if (hotspot) { this.activateHotspot(hotspot); return; }
    // Clicked empty floor: Wren walks there.
    const floor = this.floorPoint(x, y);
    if (floor) {
      this.walker.target = [floor[0], 0, floor[2]];
      this.sounds.click();
    }
  }

  // Rough floor pick: unproject the click ray onto the y=0 plane.
  floorPoint(x, y) {
    const cam = this.cameraMatrices(x, y);
    const rect = canvas.getBoundingClientRect();
    const nx = (x / rect.width) * 2 - 1;
    const ny = 1 - (y / rect.height) * 2;
    // Build the ray from the camera through the click, using the inverse of
    // the combined projection*view by stepping: approximate with the camera
    // forward plus screen-space offsets.
    const eye = cam.eye, target = this.scene.camera.target;
    const fwd = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]];
    const fl = Math.hypot(...fwd);
    const f = fwd.map((v) => v / fl);
    const right = [-f[2], 0, f[0]];
    const rl = Math.hypot(...right) || 1;
    const r = right.map((v) => v / rl);
    const up = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const dir = [f[0] + r[0] * nx * 0.55 + up[0] * ny * 0.42,
      f[1] + r[1] * nx * 0.55 + up[1] * ny * 0.42,
      f[2] + r[2] * nx * 0.55 + up[2] * ny * 0.42];
    if (dir[1] >= -0.001) return null;
    const t = -eye[1] / dir[1];
    if (t < 0 || t > 30) return null;
    const w = this.scene.walk;
    const px = Math.max(w.x0, Math.min(w.x1, eye[0] + dir[0] * t));
    const pz = Math.max(w.z0, Math.min(w.z1, eye[2] + dir[2] * t));
    return [px, 0, pz];
  }

  activateHotspot(hotspot) {
    if (!this.started) return;
    if (this.dialogue.active) return;
    this.sounds.ensure();
    // Wren walks to the hotspot's floor spot while the answer comes at once.
    const anchor = this.scene.anchors[hotspot.anchor];
    if (anchor) {
      const w = this.scene.walk;
      const tx = Math.max(w.x0, Math.min(w.x1, anchor[0] * 0.8));
      const tz = Math.max(w.z0, Math.min(w.z1, anchor[2] + 1.2));
      this.walker.target = [tx, 0, tz];
    }
    if (hotspot.nav) {
      this.sounds.click();
      this.dialogue.show(DIALOGUE[hotspot.nav === 'workshop' ? 'stairsDown' : 'stairsUp'], () => {
        this.switchScene(hotspot.nav);
      });
      return;
    }
    const usedItem = this.selectedItem;
    const result = resolveHotspot(this, hotspot.id, usedItem);
    this.inventory.selected = null;
    this.selectedItem = null;
    this.inventory.render();
    if (usedItem && !result) {
      this.sounds.denied();
      this.dialogue.show(DIALOGUE.wrongItem);
      return;
    }
    if (result && result.dialogue) {
      const lines = DIALOGUE[result.dialogue];
      if (hotspot.id === 'gulliver') { this.gulliverTalking = true; this.sounds.gull(); }
      if (hotspot.id === 'clock') this.sounds.tick();
      if (['oilcan', 'key', 'flint', 'lens'].includes(hotspot.id) && this.state[hotspot.id === 'oilcan' ? 'hasOilCan' : hotspot.id === 'key' ? 'hasKey' : hotspot.id === 'flint' ? 'hasFlint' : 'hasLens']) this.sounds.pickup();
      if (hotspot.id === 'lever' && this.state.leverPulled) this.sounds.chime();
      if (hotspot.id === 'lamp' && this.state.lampLit) { this.sounds.chime(); this.flashLamp(); }
      this.dialogue.show(lines, () => {
        this.gulliverTalking = false;
        this.afterDialogue(hotspot.id);
      });
    }
    this.updateObjective();
  }

  afterDialogue(hotspotId) {
    if (hotspotId === 'lever' && this.state.leverPulled && !this.state.won) {
      this.state.shipSafe = true;
      this.winTimer = setTimeout(() => {
        this.switchScene('balcony', true);
        this.dialogue.show(DIALOGUE.shipSafe, () => this.showEnding(false));
      }, 1800);
    }
    this.updateObjective();
  }

  showEnding(fromShot) {
    this.state.won = true;
    const secs = Math.max(1, Math.round((Date.now() - this.state.startedAt) / 1000));
    const mins = Math.floor(secs / 60);
    document.getElementById('endingText').textContent =
      'The beam finds the ship, and the ship finds the harbour. Gulliver lands on the sill, ' +
      'quite overcome, and pretends he never doubted you. Dawn breaks gold over Gullrock Light — ' +
      'and the light, at last, is yours.';
    document.getElementById('endingStats').textContent =
      `The night took ${mins > 0 ? `${mins}m ` : ''}${secs % 60}s and ${this.state.clicks} clicks.`;
    document.getElementById('endingScreen').classList.remove('hidden');
    if (!fromShot) this.sounds.win();
    // The storm clears with the win — rain audio fades out too.
    if (this.sounds) this.sounds.setScene(this.sceneName, true);
    // Dawn breaks over the balcony behind the ending, shot or played alike.
    // The dawn plane sits far behind the fog, so it is marked fog-exempt —
    // otherwise the fog would wash its gold back to navy.
    if (!this.dawnHandle) {
      this.dawnHandle = dawnSky(this.renderer);
      const skyMesh = this.scenes.balcony.meshes.find((m) => m.id === 'sky');
      if (skyMesh) { skyMesh.handle = this.dawnHandle; skyMesh.noFog = true; }
    }
    this.updateObjective();
  }

  // ---- frame ------------------------------------------------------------
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    const cam = this.cameraMatrices(this.input.mouse.x, this.input.mouse.y);
    this.walker.update(dt);
    // Wren, and the blob shadow that follows her across the floor.
    this.wren.model = this.walker.model();
    this.wrenShadow.model = mat4Translate(this.walker.pos[0], 0.02, this.walker.pos[2]);
    // Gulliver, perched on the lamp-room sill (visible only there).
    const gullAnchor = this.scenes.lamp.anchors.gulliver;
    gulliverModels(this.gulliver, gullAnchor, this.time, this.gulliverTalking);
    // Lamp glow + beam.
    const lampMesh = this.scenes.lamp.meshes.find((m) => m.id === 'lensGlass');
    if (lampMesh) lampMesh.glow = this.state.lampLit ? 0.9 : 0;
    const beamMesh = this.scenes.lamp.meshes.find((m) => m.id === 'beam');
    if (beamMesh) beamMesh.visible = this.state.lampLit && this.state.leverPulled;
    // Rain falls on the balcony — until the night is won, and it clears.
    const rainMesh = this.scenes.balcony.meshes.find((m) => m.id === 'rain');
    if (rainMesh) {
      rainMesh.visible = !this.state.won;
      const fall = (this.time * 3) % 2;
      rainMesh.model = mat4Translate(0, -fall, 0);
    }
    // Ship bobs on the swell.
    const shipMesh = this.scenes.balcony.meshes.find((m) => m.id === 'ship');
    if (shipMesh) {
      const bob = Math.sin(this.time * 0.8) * 0.15;
      const base = mat4Translate(6.5, 0.4 + bob, -20);
      shipMesh.model = mat4Multiply(base, mat4RotateY(0.5));
    }
    // When the lamp burns, it warms the whole lamp room: the shader's
    // ambient floor rises and the fog tints toward gold, so lighting the
    // lamp is visible in the room — not just on the lens. The balcony gets
    // a slightly brighter floor so the storm reads at all.
    const lampWarm = this.sceneName === 'lamp' && this.state.lampLit;
    const ambient = this.sceneName === 'balcony' ? 0.58 : 0.52 + (lampWarm ? 0.20 : 0);
    const fogCol = lampWarm ? [0.21, 0.17, 0.14] : this.scene.fog.colour;
    // Draw the current scene + its characters.
    const meshes = [...this.scene.meshes];
    if (this.sceneName === 'lamp') meshes.push(this.wren, this.wrenShadow, this.gulliver.body, this.gulliver.wingL, this.gulliver.wingR);
    else meshes.push(this.wren, this.wrenShadow);
    this.renderer.drawScene(meshes, cam, this.scene.light, { colour: fogCol, range: this.scene.fog.range }, { ambient });
    this.updateHoverAndRings();
  }

  updateHoverAndRings() {
    const mouse = this.input.mouse;
    let hovered = null;
    if (this.started && !this.dialogue.active) hovered = this.pickHotspot(mouse.x, mouse.y);
    this.hovered = hovered;
    canvas.style.cursor = hovered ? 'pointer' : 'default';
    const titleHidden = document.getElementById('titleScreen').classList.contains('hidden');
    const endingShown = !document.getElementById('endingScreen').classList.contains('hidden');
    for (const [key, ring] of this.rings) {
      const [sceneName, id] = key.split(':');
      const hotspot = HOTSPOTS[sceneName].find((h) => h.id === id);
      const show = sceneName === this.sceneName && this.started && titleHidden && !endingShown && hotspotVisible(this, hotspot);
      if (!show) { ring.style.display = 'none'; continue; }
      const p = this.hotspotScreen(hotspot);
      if (!p) { ring.style.display = 'none'; continue; }
      ring.style.display = 'flex';
      ring.style.left = `${p.x}px`;
      ring.style.top = `${p.y}px`;
      ring.querySelector('.ring-label').textContent = hotspot.label;
      ring.classList.toggle('focused', hovered === hotspot || this.focused === hotspot);
    }
    if (hovered) {
      const p = this.hotspotScreen(hovered);
      if (p) this.showTooltip(hovered, p);
    } else if (!this.focused) {
      this.hideTooltip();
    } else if (this.focused) {
      const p = this.hotspotScreen(this.focused);
      if (p) this.showTooltip(this.focused, p);
    }
  }
}

try {
  new Game();
} catch (err) {
  document.getElementById('objectiveText').textContent = `The game could not start: ${err.message}`;
  console.error(err);
}
