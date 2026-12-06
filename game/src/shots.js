// shots.js — screenshot presets: the game's own code, set up for the camera.
// ?shot=beam shows the lamp room with the lamp lit and the beam out to sea;
// ?shot=lamp shows the lamp room mid-night with a full satchel and Gulliver
// talking; ?shot=workshop the clock puzzle; ?shot=balcony the storm and the
// ship; ?shot=ending the dawn after the win. Nothing is composited or edited:
// each shot is a real render of this code in a browser.

import { DIALOGUE } from './dialogue.js';

export const SHOTS = {
  lamp: {
    scene: 'lamp',
    state: { metGulliver: true, hasOilCan: true, oilFull: true, hasFlint: true, clockWound: true, drawerOpen: true, hasKey: true },
    items: ['oilcanFull', 'flint'],
    dialogue: 'gulliverFirst',
    dialogueIndex: 1,
  },
  workshop: {
    scene: 'workshop',
    state: { metGulliver: true, hasOilCan: true, clockWound: true, drawerOpen: true, hasKey: true, hasFlint: true },
    items: ['oilcan', 'key'],
    dialogue: 'clockWind',
    dialogueIndex: 2,
  },
  beam: {
    scene: 'lamp',
    state: { metGulliver: true, hasOilCan: true, oilFull: true, hasFlint: true, clockWound: true, drawerOpen: true, hasKey: true, cabinetOpen: true, hasLens: true, lensFitted: true, lampOiled: true, lampLit: true, leverPulled: true },
    items: ['oilcanFull', 'flint'],
    dialogue: 'leverPulled',
    dialogueIndex: 0,
  },
  balcony: {
    scene: 'balcony',
    state: { metGulliver: true, hasOilCan: true, oilFull: true, hasFlint: true, clockWound: true, drawerOpen: true, hasKey: true, cabinetOpen: true, hasLens: true, lensFitted: true, lampOiled: true, lampLit: true, leverPulled: true },
    items: ['oilcan', 'flint'],
    dialogue: 'shipSeen',
    dialogueIndex: 0,
  },
  ending: {
    scene: 'balcony',
    state: { metGulliver: true, hasOilCan: true, oilFull: true, hasFlint: true, clockWound: true, drawerOpen: true, hasKey: true, cabinetOpen: true, hasLens: true, lensFitted: true, lampOiled: true, lampLit: true, leverPulled: true, shipSafe: true, won: true, clicks: 47 },
    items: ['oilcan', 'flint'],
    dialogue: null,
    ending: true,
  },
};

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('shot');
  return name && SHOTS[name] ? { name, ...SHOTS[name] } : null;
}

// Apply a preset to a fresh game: scene, puzzle state, satchel, and one
// dialogue line left open on screen, exactly as a player would see it.
export function applyShot(game, shot) {
  Object.assign(game.state, shot.state);
  game.inventory.items = [];
  for (const item of shot.items) game.inventory.add(item);
  game.switchScene(shot.scene, true);
  game.started = true;
  game.state.startedAt = Date.now() - 4 * 60 * 1000; // a night already four minutes in
  document.getElementById('titleScreen').classList.add('hidden');
  if (shot.dialogue) {
    const lines = DIALOGUE[shot.dialogue];
    const idx = Math.min(shot.dialogueIndex || 0, lines.length - 1);
    game.dialogue.show([lines[idx]], null);
    game.dialogue.textEl.textContent = lines[idx][1]; // full line, no typing wait
    if (game.dialogue.typing) { clearInterval(game.dialogue.typing); game.dialogue.typing = null; }
  }
  if (shot.ending) game.showEnding(true);
  game.updateObjective();
}
