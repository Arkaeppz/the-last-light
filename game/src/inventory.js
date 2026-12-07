// inventory.js — the item definitions and the bottom strip. Items are drawn,
// not emoji: a brass key, an oil can, a matchbox, a torn page, a fish tin.

export const ITEMS = {
  fish:    { name: 'Fish tin',    hint: 'Mabel\u2019s supper, still sealed' },
  key:     { name: 'Brass key',   hint: 'It hung on Mabel\u2019s collar' },
  oil:     { name: 'Oil can',     hint: 'Lamp oil, from the sea chest' },
  matches: { name: 'Matches',     hint: 'One dry box, by the stove' },
  page:    { name: 'Torn page',   hint: 'The logbook\u2019s last page, ripped out' },
};

export function drawItemIcon(ctx, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 2.4;
  if (id === 'key') {
    ctx.strokeStyle = '#d9b45c';
    ctx.beginPath(); ctx.arc(-6, -4, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, 1); ctx.lineTo(11, 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, 9); ctx.lineTo(12, 6); ctx.moveTo(10, 12); ctx.lineTo(14, 10); ctx.stroke();
  } else if (id === 'oil') {
    ctx.fillStyle = '#7d4b26';
    ctx.fillRect(-9, -4, 18, 15);
    ctx.fillStyle = '#96622f';
    ctx.fillRect(-9, -4, 18, 4);
    ctx.strokeStyle = '#5e3a1e';
    ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(15, -11); ctx.stroke();
    ctx.fillStyle = '#d9b45c';
    ctx.fillRect(-3, -10, 6, 6);
  } else if (id === 'matches') {
    ctx.fillStyle = '#a83a2e';
    ctx.fillRect(-12, -6, 24, 13);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(-12, -6, 24, 5);
    ctx.fillStyle = '#5e4632';
    ctx.fillRect(8, -12, 3, 8);
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath(); ctx.arc(9.5, -13, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'page') {
    ctx.fillStyle = '#e6dbc2';
    ctx.beginPath();
    ctx.moveTo(-10, -13); ctx.lineTo(8, -13); ctx.lineTo(11, -6); ctx.lineTo(6, 0); ctx.lineTo(11, 6); ctx.lineTo(8, 13); ctx.lineTo(-10, 13);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a7a5c'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-7, -7 + i * 5); ctx.lineTo(6, -7 + i * 5); ctx.stroke(); }
    ctx.strokeStyle = '#a83a2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-7, 8); ctx.lineTo(5, 8); ctx.stroke();
  } else if (id === 'fish') {
    ctx.fillStyle = '#5d7d8c';
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7fa0b0';
    ctx.beginPath(); ctx.ellipse(0, -2, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33505e';
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(17, -6); ctx.lineTo(17, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#10151d';
    ctx.beginPath(); ctx.arc(-8, -2, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The strip: a dark wood bar, one slot per carried item, name under the icon.
export function drawStrip(ctx, inv, W, stripY, hoverItem) {
  ctx.fillStyle = '#171310';
  ctx.fillRect(0, stripY, W, 720 - stripY);
  ctx.fillStyle = '#241b13';
  ctx.fillRect(0, stripY, W, 5);
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7d6c52';
  ctx.fillText('INVENTORY', 18, stripY + 38);
  inv.forEach((id, i) => {
    const x = 118 + i * 86;
    const y = stripY + 6;
    ctx.fillStyle = hoverItem === id ? '#33291c' : '#201913';
    ctx.fillRect(x, y, 74, 52);
    ctx.strokeStyle = hoverItem === id ? '#d9b45c' : '#3d2f1f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 74, 52);
    drawItemIcon(ctx, id, x + 37, stripY + 30, 1.05);
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c9b891';
    ctx.fillText(ITEMS[id].name, x + 37, stripY + 60 + 12 - 14);
    ctx.textAlign = 'left';
  });
}
