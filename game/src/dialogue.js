// dialogue.js — every spoken line in the game, and Gulliver's memory: the gull
// answers differently once he has met Wren, once the lamp is lit, and once the
// ship is safe. The typewriter reveals one line at a time; a click or Enter
// advances it, and Esc closes it.

export const DIALOGUE = {
  intro: [
    ['Wren', 'Night already. The lamp is dry, the lens is cracked, and that ship out there is sailing blind.'],
    ['Wren', 'Grandmother kept this light for forty years. I am not letting it go dark on my first night.'],
  ],
  gulliverFirst: [
    ['Gulliver', 'CAW! You are the new keeper, then. Small. Nervous. Smells of lamp oil already — good.'],
    ['Gulliver', 'Listen, because I only say this once a tide: the lamp is DRY, the big lens is CRACKED, and the spare lens sleeps in the cabinet.'],
    ['Gulliver', 'The cabinet key? The old clock downstairs swallowed it years ago. Wind the clock and the clock gives it back. That is how clocks work. Probably.'],
    ['Wren', 'Oil from the barrel, key from the clock, lens from the cabinet… and flint to light it all. Right.'],
    ['Gulliver', 'And hurry, small keeper. That ship is already past the outer buoy.'],
  ],
  gulliverAgain: [
    ['Gulliver', 'Oil, key, lens, flint. In that order, unless you enjoy the dark. CAW.'],
  ],
  gulliverLit: [
    ['Gulliver', 'The lamp! THE LAMP! Oh, it is beautiful. Pull the lever, small keeper — turn the beam to the ship!'],
  ],
  gulliverWon: [
    ['Gulliver', 'Safe! The ship turns for the harbour! You did it, keeper. I never doubted you. Not once. Well — once.'],
  ],
  clockWind: [
    ['Wren', 'The old clock… it still ticks. One good wind —'],
    ['Clock', 'TICK. TOCK. CLUNK. Something drops inside the drawer below.'],
    ['Wren', 'The drawer popped open. There is a brass key in here — and a flint!'],
  ],
  clockAgain: [
    ['Wren', 'The clock is wound and happy. It hums a little sea-shanty, I swear.'],
  ],
  cabinetLocked: [
    ['Wren', 'Locked tight. The brass key from the clock should fit this.'],
  ],
  cabinetOpen: [
    ['Wren', 'There it is — the spare lens, wrapped in oilcloth. Heavy, perfect, un-cracked.'],
  ],
  lensFit: [
    ['Wren', 'The spare lens slides into the frame like it was made for it. Because it was.'],
  ],
  lampDry: [
    ['Wren', 'The lamp is bone dry. I need oil from the barrel downstairs first.'],
  ],
  lampNoLens: [
    ['Wren', 'No point lighting it — the lens is cracked, the light would scatter everywhere and nowhere.'],
  ],
  lampLit: [
    ['Wren', 'Flint… spark… oh! The wick catches! Warm gold light floods the room.'],
    ['Wren', 'Now the lever — turn the beam out to sea, and bring that ship home.'],
  ],
  lampOiled: [
    ['Wren', 'Oil glugs into the lamp — full at last. But a wick without a spark is just a wet string. I need the flint.'],
  ],
  lampNoFlint: [
    ['Wren', 'The lamp is oiled and the lens is in. All it needs now is a spark — the flint from the workshop drawer.'],
  ],
  leverDark: [
    ['Wren', 'The lever is stiff. Nothing to turn yet — the lamp is not lit.'],
  ],
  leverPulled: [
    ['Wren', 'The whole lens turns — slow, heavy, beautiful. A beam of gold sweeps out across the black water…'],
  ],
  oilTaken: [
    ['Wren', 'The oil can. Grandmother’s, dented and faithful.'],
  ],
  oilFilled: [
    ['Wren', 'Full to the brim. It sloshes like a little sea of its own.'],
  ],
  oilAlready: [
    ['Wren', 'The can is already full. No sense bathing in it.'],
  ],
  shipSeen: [
    ['Wren', 'There she is — sails down, running blind toward the rocks. She cannot see us yet.'],
    ['Wren', 'Light the lamp. Turn the beam. That is the whole of the job.'],
  ],
  shipSafe: [
    ['Wren', 'She sees it! She is turning — turning for the harbour mouth!'],
  ],
  windowLook: [
    ['Wren', 'Black water, black sky, and somewhere out there a ship that needs us.'],
  ],
  chartLook: [
    ['Wren', 'Grandmother’s chart: every rock, every current, every wreck she ever saved a ship from.'],
  ],
  benchLook: [
    ['Wren', 'Wrenches, rags, a spare wick, and three generations of "I will fix it tomorrow".'],
  ],
  wrongItem: [
    ['Wren', 'That does not belong here.'],
  ],
  flintTaken: [
    ['Wren', 'A flint, still sharp. One good strike and we have fire.'],
  ],
  drawerBoth: [
    ['Wren', 'Inside, nestled in the sawdust: the brass key — and a flint striker, still sharp. Both mine now.'],
  ],
  keyTaken: [
    ['Wren', 'The brass cabinet key. Heavy for its size — like it knows its job.'],
  ],
  lensTaken: [
    ['Wren', 'Spare lens, safe in my satchel. Do not drop it, Wren. Do NOT drop it.'],
  ],
  stairsDown: [
    ['Wren', 'Down to the workshop. Oil, clock, drawer — one of those holds my answer.'],
  ],
  stairsUp: [
    ['Wren', 'Up to the lamp room. The lens is waiting.'],
  ],
  flagsLook: [
    ['Wren', 'The signal pennant snaps in the gale. Red for danger — tonight, red for "we are here".'],
  ],
  seaLook: [
    ['Wren', 'The sea is angry tonight. It wants that ship. It is not getting it.'],
  ],
};

export class DialogueBox {
  constructor(root) {
    this.el = root.querySelector('#dialogue');
    this.speakerEl = root.querySelector('#speaker');
    this.textEl = root.querySelector('#dialogueText');
    this.lines = [];
    this.index = 0;
    this.typing = null;
    this.onDone = null;
    this.el.addEventListener('click', () => this.advance());
  }
  get active() { return !this.el.classList.contains('hidden'); }
  // Show a list of [speaker, line] pairs, then call onDone when the last is read.
  show(lines, onDone) {
    this.lines = lines;
    this.index = 0;
    this.onDone = onDone || null;
    this.el.classList.remove('hidden');
    this.showLine();
  }
  showLine() {
    const [speaker, text] = this.lines[this.index];
    this.speakerEl.textContent = speaker;
    this.textEl.textContent = '';
    if (this.typing) clearInterval(this.typing);
    let i = 0;
    this.typing = setInterval(() => {
      i += 2;
      this.textEl.textContent = text.slice(0, i);
      if (i >= text.length) { clearInterval(this.typing); this.typing = null; }
    }, 14);
  }
  advance() {
    if (this.typing) {
      clearInterval(this.typing);
      this.typing = null;
      this.textEl.textContent = this.lines[this.index][1];
      return;
    }
    this.index++;
    if (this.index >= this.lines.length) this.close();
    else this.showLine();
  }
  close() {
    if (this.typing) { clearInterval(this.typing); this.typing = null; }
    this.el.classList.add('hidden');
    this.lines = [];
    const done = this.onDone;
    this.onDone = null;
    if (done) done();
  }
}
