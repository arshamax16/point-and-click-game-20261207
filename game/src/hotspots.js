// hotspots.js — what the player can click in each room: three or more clearly
// usable hotspots per scene, each with a verb, a label, and a pulsing ring the
// renderer draws around its 3D anchor. Hovering one changes the cursor and
// shows its verb; Tab cycles through them in order; Enter uses the focused one.

export const HOTSPOTS = {
  lamp: [
    { id: 'gulliver', anchor: 'gulliver', verb: 'Talk', label: 'Gulliver the gull', radius: 70 },
    { id: 'lens', anchor: 'lens', verb: 'Look', label: 'The great lens', radius: 90 },
    { id: 'lamp', anchor: 'lamp', verb: 'Use', label: 'The lamp', radius: 80 },
    { id: 'cabinet', anchor: 'cabinet', verb: 'Open', label: 'The lens cabinet', radius: 70 },
    { id: 'lever', anchor: 'lever', verb: 'Pull', label: 'The beam lever', radius: 110 },
    { id: 'window', anchor: 'window', verb: 'Look', label: 'The night sea', radius: 80 },
    { id: 'stairs', anchor: 'stairs', verb: 'Go down', label: 'Stairs to the workshop', radius: 80, nav: 'workshop' },
  ],
  workshop: [
    { id: 'oilcan', anchor: 'oilcan', verb: 'Take', label: 'The oil can', radius: 60 },
    { id: 'barrel', anchor: 'barrel', verb: 'Fill', label: 'The oil barrel', radius: 80 },
    { id: 'clock', anchor: 'clock', verb: 'Wind', label: 'The old clock', radius: 70 },
    { id: 'drawer', anchor: 'drawer', verb: 'Open', label: 'The bench drawer', radius: 80 },
    { id: 'bench', anchor: 'bench', verb: 'Look', label: 'The workbench', radius: 60 },
    { id: 'chart', anchor: 'chart', verb: 'Look', label: "Grandmother's chart", radius: 70 },
    { id: 'door', anchor: 'door', verb: 'Go up', label: 'Door to the lamp room', radius: 70, nav: 'lamp' },
  ],
  balcony: [
    { id: 'ship', anchor: 'ship', verb: 'Look', label: 'The ship in the dark', radius: 90 },
    { id: 'flags', anchor: 'flags', verb: 'Look', label: 'The signal pennant', radius: 60 },
    { id: 'sea', anchor: 'sea', verb: 'Look', label: 'The angry sea', radius: 90 },
    { id: 'clouds', anchor: 'clouds', verb: 'Look', label: 'Storm clouds', radius: 80 },
    { id: 'door', anchor: 'door', verb: 'Go inside', label: 'Door to the lamp room', radius: 70, nav: 'lamp' },
  ],
};

// Hotspots that should hide once their job is done, so the scene reads clean.
export function hotspotVisible(game, hotspot) {
  const s = game.state;
  switch (hotspot.id) {
    case 'oilcan': return !s.hasOilCan;
    case 'drawer': return s.drawerOpen;
    default: return true;
  }
}

export function hotspotVerb(game, hotspot) {
  const s = game.state;
  if (hotspot.id === 'gulliver') return s.lampLit ? 'Talk' : 'Talk';
  if (hotspot.id === 'lens') return s.lensFitted ? 'Look' : (s.hasLens ? 'Fit lens' : 'Look');
  if (hotspot.id === 'lamp') return s.lampLit ? 'Look' : 'Use';
  if (hotspot.id === 'cabinet') return s.cabinetOpen ? (s.hasLens ? 'Look' : 'Take lens') : 'Open';
  if (hotspot.id === 'drawer') return s.hasKey && s.hasFlint ? 'Look' : 'Take';
  if (hotspot.id === 'clock') return s.clockWound ? 'Look' : 'Wind';
  if (hotspot.id === 'barrel') return s.oilFull ? 'Look' : 'Fill can';
  return hotspot.verb;
}
