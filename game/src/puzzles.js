// puzzles.js — the night's puzzle chain, solved from the story, not by
// combining everything with everything: oil from the barrel, the key from the
// clock, the lens from the cabinet, flint to light it, the lever to turn the
// beam. Each step records itself, so the objective line and the NPC's memory
// always know where the night stands.

export function makePuzzleState() {
  return {
    metGulliver: false,
    hasOilCan: false,
    oilFull: false,
    clockWound: false,
    drawerOpen: false,
    hasKey: false,
    hasFlint: false,
    cabinetOpen: false,
    hasLens: false,
    lensFitted: false,
    lampOiled: false,
    lampLit: false,
    leverPulled: false,
    shipSafe: false,
    won: false,
    clicks: 0,
    startedAt: 0,
  };
}

export function objectiveFor(s) {
  if (s.won) return 'The ship is safe. Dawn is coming up over Gullrock.';
  if (s.leverPulled) return 'Watch the beam find the ship…';
  if (s.lampLit) return 'The lamp burns! Pull the lever to turn the beam to sea.';
  if (s.lensFitted && s.lampOiled) return 'Strike the flint — light the lamp.';
  if (s.lensFitted) return 'The lens is in. The lamp still needs oil.';
  if (s.lampOiled) return 'The lamp is oiled. It still needs its lens.';
  if (s.hasLens) return 'Fit the spare lens into the lamp-room frame.';
  if (s.cabinetOpen) return 'Take the spare lens from the cabinet.';
  if (s.hasKey) return 'Unlock the cabinet in the lamp room.';
  if (s.clockWound) return 'Open the drawer — the clock gave something back.';
  if (s.oilFull) return 'Wind the old clock in the workshop.';
  if (s.hasOilCan) return 'Fill the oil can at the barrel.';
  if (s.metGulliver) return 'Take the oil can from the workbench.';
  return 'Talk to the gull on the window sill.';
}

// The one place that decides what a click on a hotspot does. It returns a
// dialogue key (or null) and mutates the state; main.js speaks the lines.
export function resolveHotspot(game, hotspotId, usedItem) {
  const s = game.state;
  const say = (key) => ({ dialogue: key });
  switch (hotspotId) {
    case 'gulliver':
      if (s.lampLit) return say('gulliverLit');
      if (s.metGulliver) return say('gulliverAgain');
      s.metGulliver = true;
      return say('gulliverFirst');
    case 'oilcan':
      if (s.hasOilCan) return say('benchLook');
      s.hasOilCan = true;
      game.inventory.add('oilcan');
      return say('oilTaken');
    case 'barrel':
      if (!s.hasOilCan) return say('benchLook');
      if (s.oilFull) return say('oilAlready');
      s.oilFull = true;
      game.inventory.replace('oilcan', 'oilcanFull');
      return say('oilFilled');
    case 'clock':
      if (s.clockWound) return say('clockAgain');
      s.clockWound = true;
      s.drawerOpen = true;
      return say('clockWind');
    case 'drawer':
      if (!s.drawerOpen) return say('benchLook');
      if (s.hasKey && s.hasFlint) return say('benchLook');
      // The clock promised both, so the drawer gives both at once: the key
      // and the flint together, never one vanishing on dialogue close.
      s.hasKey = true;
      s.hasFlint = true;
      game.inventory.add('key');
      game.inventory.add('flint');
      return say('drawerBoth');
    case 'cabinet':
      if (s.cabinetOpen) {
        if (!s.hasLens) {
          s.hasLens = true;
          game.inventory.add('lens');
          return say('lensTaken');
        }
        return say('cabinetOpen');
      }
      if (usedItem === 'key' || s.hasKey) {
        s.cabinetOpen = true;
        game.inventory.remove('key');
        return say('cabinetOpen');
      }
      return say('cabinetLocked');
    case 'lens':
      if (s.lensFitted) return say('lensFit');
      if (!s.cabinetOpen) return say('cabinetLocked');
      if (!s.hasLens) return say('cabinetOpen');
      if (usedItem === 'lens' || s.hasLens) {
        s.lensFitted = true;
        game.inventory.remove('lens');
        return say('lensFit');
      }
      return say('lensTaken');
    case 'lamp':
      if (s.lampLit) return say('gulliverLit');
      if (usedItem === 'oilcanFull' && s.lensFitted && !s.lampOiled) {
        s.lampOiled = true;
        game.inventory.remove('oilcanFull');
        game.inventory.add('oilcan');
        // Oiling is not lighting: the lamp stays dark until struck with flint.
        return say('lampOiled');
      }
      if (!s.lensFitted) return say('lampNoLens');
      if (!s.lampOiled) return say('lampDry');
      if (usedItem === 'flint' || s.hasFlint) {
        s.lampLit = true;
        game.inventory.remove('flint');
        return say('lampLit');
      }
      // Oiled and lensed but no spark: say so plainly, never "bone dry".
      return say('lampNoFlint');
    case 'lever':
      if (!s.lampLit) return say('leverDark');
      if (s.leverPulled) return say('leverPulled');
      s.leverPulled = true;
      return say('leverPulled');
    case 'ship':
      return say(s.shipSafe ? 'shipSafe' : 'shipSeen');
    case 'window': return say('windowLook');
    case 'chart': return say('chartLook');
    case 'bench': return say('benchLook');
    case 'flags': return say('flagsLook');
    case 'sea': return say('seaLook');
    case 'clouds': return say('seaLook');
    case 'railing': return say('seaLook');
    case 'lantern': return say('benchLook');
    case 'pedestal': return say('lensFit');
    default: return null;
  }
}
