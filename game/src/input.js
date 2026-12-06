// input.js — mouse and keyboard for a point-and-click game: the mouse hovers
// hotspots (cursor + tooltip) and clicks them, Wren walks to the clicked spot,
// Tab cycles the hotspots in order, Enter uses the focused one, number keys
// pick an inventory item, Esc closes dialogue, M mutes.

export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game;
    this.mouse = { x: -1, y: -1 };
    this.focusIndex = -1;
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    });
    canvas.addEventListener('mouseleave', () => { this.mouse.x = -1; this.mouse.y = -1; });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      game.onCanvasClick(e.clientX - r.left, e.clientY - r.top);
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  onKey(e) {
    const game = this.game;
    if (e.key === 'Tab') {
      e.preventDefault();
      game.cycleHotspot(e.shiftKey ? -1 : 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (game.dialogue.active) { e.preventDefault(); game.dialogue.advance(); }
      else { e.preventDefault(); game.useFocusedHotspot(); }
    } else if (e.key === 'Escape') {
      if (game.dialogue.active) game.dialogue.close();
      else game.inventory.select(null);
    } else if (e.key >= '1' && e.key <= '4') {
      game.inventory.selectByIndex(Number(e.key) - 1);
    } else if (e.key === 'm' || e.key === 'M') {
      const muted = game.sounds.toggleMute();
      game.toast(muted ? 'Sound off' : 'Sound on');
    }
  }
}
