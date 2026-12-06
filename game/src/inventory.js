// inventory.js — the inventory strip at the bottom of the frame.
// Items are painted icons with names, never text-only. The strip holds the
// objects the player carries; clicking an item selects it, and clicking a
// hotspot while an item is selected tries to use it there.

const ITEMS = {
  sardines: { id: 'sardines', name: 'Sardine tin', icon: 'sardines' },
  key: { id: 'key', name: 'Brass key', icon: 'key' },
  oilcan: { id: 'oilcan', name: 'Oil can', icon: 'oilcan' },
  matches: { id: 'matches', name: 'Matches', icon: 'matches' },
  page: { id: 'page', name: 'Torn page', icon: 'page' },
  rope: { id: 'rope', name: 'Rope coil', icon: 'rope' }
};

const Inventory = {
  items: [],
  selected: null,
  add: function (id) {
    if (!this.has(id) && ITEMS[id]) this.items.push(id);
  },
  remove: function (id) {
    this.items = this.items.filter(function (i) { return i !== id; });
    if (this.selected === id) this.selected = null;
  },
  has: function (id) { return this.items.indexOf(id) !== -1; },
  clear: function () { this.items = []; this.selected = null; },
  // Draw the strip: a dark plank bar, each item an icon in a brass slot.
  draw: function (ctx, frame) {
    const y = 664, h = 56, x = 90, w = 1100;
    ctx.save();
    ctx.fillStyle = 'rgba(20,14,10,0.92)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(216,162,74,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.stroke();
    ctx.fillStyle = '#c9a86a';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('POCKET', x + 14, y + 22);
    ctx.fillStyle = 'rgba(201,168,106,0.6)';
    ctx.font = '11px Georgia, serif';
    ctx.fillText('click an object, then click where to use it', x + 14, y + 40);
    let ix = x + 250;
    for (let i = 0; i < this.items.length; i++) {
      const item = ITEMS[this.items[i]];
      const sel = this.selected === item.id;
      ctx.fillStyle = sel ? 'rgba(216,162,74,0.35)' : 'rgba(255,255,255,0.07)';
      ctx.beginPath(); ctx.roundRect(ix - 8, y + 8, 112, 40, 6); ctx.fill();
      ctx.strokeStyle = sel ? '#ffe9a8' : 'rgba(216,162,74,0.5)';
      ctx.lineWidth = sel ? 2.5 : 1.5;
      ctx.beginPath(); ctx.roundRect(ix - 8, y + 8, 112, 40, 6); ctx.stroke();
      paintIcon(ctx, item.icon, ix + 14, y + 28, 1);
      ctx.fillStyle = '#f2e8d0';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(item.name, ix + 36, y + 32);
      ix += 124;
    }
    ctx.restore();
  },
  // Which slot, if any, sits under this point (for click selection).
  slotAt: function (px, py) {
    if (py < 672 || py > 712) return null;
    let ix = 90 + 250;
    for (let i = 0; i < this.items.length; i++) {
      if (px >= ix - 8 && px <= ix + 104) return this.items[i];
      ix += 124;
    }
    return null;
  }
};
