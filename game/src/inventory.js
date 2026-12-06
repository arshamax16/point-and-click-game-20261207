// inventory.js — Wren's satchel: four possible objects, each drawn as a small
// inline SVG so it stays crisp at thumbnail size. Click a slot (or press 1-4)
// to select an item, then click a hotspot to use it there. Used-up items leave
// the satchel; the strip always shows two objects once the night is underway.
// A slot pops when an item lands in it, so the pickup is visible at a glance.

export const ITEMS = {
  oilcan: {
    name: 'Oil can',
    svg: '<svg viewBox="0 0 32 32"><path d="M6 14h14l3 12H9z" fill="#d9a441"/><path d="M6 14l4-6h8l2 6z" fill="#b9822e"/><rect x="20" y="8" width="8" height="3" fill="#8a6420"/><path d="M9 26h11" stroke="#7a5518" stroke-width="2"/></svg>',
  },
  oilcanFull: {
    name: 'Oil can (full)',
    svg: '<svg viewBox="0 0 32 32"><path d="M6 14h14l3 12H9z" fill="#e8b64c"/><path d="M6 14l4-6h8l2 6z" fill="#c98f2e"/><rect x="20" y="8" width="8" height="3" fill="#8a6420"/><path d="M11 18h8l1 6H10z" fill="#f7d774"/></svg>',
  },
  key: {
    name: 'Brass key',
    svg: '<svg viewBox="0 0 32 32"><circle cx="11" cy="11" r="6" fill="none" stroke="#e8c979" stroke-width="3"/><path d="M15 15l10 10M22 22l3-3M25 25l3-3" stroke="#e8c979" stroke-width="3"/></svg>',
  },
  flint: {
    name: 'Flint',
    svg: '<svg viewBox="0 0 32 32"><path d="M8 6l14 4 4 14-14 4-6-12z" fill="#8d8f96"/><path d="M12 10l8 10" stroke="#e8e8ee" stroke-width="2"/><path d="M10 16l4-2" stroke="#ffd76a" stroke-width="2"/></svg>',
  },
  lens: {
    name: 'Spare lens',
    svg: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11" fill="#f7e6a2" opacity="0.85"/><circle cx="16" cy="16" r="11" fill="none" stroke="#b9822e" stroke-width="3"/><circle cx="16" cy="16" r="5" fill="none" stroke="#b9822e" stroke-width="2"/></svg>',
  },
};

export class Inventory {
  constructor(root, onSelect) {
    this.slotsEl = root.querySelector('#slots');
    this.items = []; // item ids in satchel order
    this.selected = null;
    this.onSelect = onSelect;
    this.render();
  }
  has(id) { return this.items.includes(id); }
  add(id) {
    if (this.has(id)) return;
    this.items.push(id);
    this.render(true);
    // The pop is a one-shot: clear it shortly after, so a later re-render
    // (selecting the slot, for instance) does not replay the animation.
    clearTimeout(this._popTimer);
    this._popTimer = setTimeout(() => this.render(), 600);
  }
  remove(id) {
    this.items = this.items.filter((x) => x !== id);
    if (this.selected === id) this.selected = null;
    this.render();
  }
  replace(oldId, newId) {
    const i = this.items.indexOf(oldId);
    if (i >= 0) this.items[i] = newId;
    if (this.selected === oldId) this.selected = newId;
    this.render();
  }
  select(id) {
    this.selected = this.selected === id ? null : id;
    this.render();
    if (this.onSelect) this.onSelect(this.selected);
  }
  selectByIndex(n) {
    if (n >= 0 && n < this.items.length) this.select(this.items[n]);
  }
  render(popLast) {
    const shown = [...this.items];
    while (shown.length < 4) shown.push(null);
    this.slotsEl.innerHTML = shown.map((id, i) => {
      if (!id) return '<div class="slot empty"></div>';
      const item = ITEMS[id];
      const sel = this.selected === id ? ' selected' : '';
      const pop = popLast && id === this.items[this.items.length - 1] ? ' pop' : '';
      return `<div class="slot${sel}${pop}" data-item="${id}" title="${item.name}"><span class="key">${i + 1}</span>${item.svg}<span class="itemName">${item.name}</span></div>`;
    }).join('');
    this.slotsEl.querySelectorAll('.slot[data-item]').forEach((el) => {
      el.addEventListener('click', () => this.select(el.dataset.item));
    });
  }
}
