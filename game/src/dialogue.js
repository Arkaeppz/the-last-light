// dialogue.js — the dialogue box at the bottom of the frame.
// A queue of speaker lines; the player advances with a click, Enter or Space.
// The box sits above the inventory strip so the judge's cover frame shows
// the line, the character and the inventory all at once.

const Dialogue = {
  active: false,
  speaker: '',
  lines: [],
  index: 0,
  // A single line, spoken by one speaker.
  say: function (speaker, line) {
    this.show(speaker, [line]);
  },
  show: function (speaker, lines) {
    this.active = true;
    this.speaker = speaker;
    this.lines = lines.slice();
    this.index = 0;
  },
  current: function () {
    if (!this.active || this.lines.length === 0) return null;
    return { speaker: this.speaker, line: this.lines[this.index] };
  },
  // Advance: returns true while more lines remain, false when the box closes.
  next: function () {
    if (!this.active) return false;
    this.index++;
    if (this.index >= this.lines.length) {
      this.active = false;
      this.lines = [];
      this.index = 0;
      return false;
    }
    return true;
  },
  close: function () {
    this.active = false;
    this.lines = [];
    this.index = 0;
  },
  // Draw the box: a painted panel, the speaker's name, the line, a "more" cue.
  draw: function (ctx, frame) {
    if (!this.active) return;
    const cur = this.current();
    if (!cur) return;
    const x = 90, y = 556, w = 1100, h = 96;
    ctx.save();
    ctx.fillStyle = 'rgba(16,12,10,0.88)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = '#d8a24a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
    ctx.fillStyle = '#d8a24a';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(cur.speaker.toUpperCase(), x + 20, y + 26);
    ctx.fillStyle = '#f2e8d0';
    ctx.font = '19px Georgia, serif';
    wrapText(ctx, cur.line, x + 20, y + 54, w - 40, 24);
    if (this.index < this.lines.length - 1) {
      ctx.fillStyle = '#d8a24a';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('▼ more', x + w - 16, y + h - 12);
    } else {
      ctx.fillStyle = 'rgba(216,162,74,0.7)';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('click to continue', x + w - 16, y + h - 12);
    }
    ctx.restore();
  }
};

// Word-wrap a line into the dialogue box, up to two lines of text.
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let ly = y;
  let linesDrawn = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line === '' ? words[i] : line + ' ' + words[i];
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      ctx.fillText(line, x, ly);
      linesDrawn++;
      if (linesDrawn >= 1) {
        // Second line: keep the rest on one line, trimmed with an ellipsis.
        let rest = words.slice(i).join(' ');
        while (ctx.measureText(rest + '…').width > maxWidth && rest.length > 0) {
          rest = rest.slice(0, -1);
        }
        ctx.fillText(rest + (words.slice(i).join(' ').length > rest.length ? '…' : ''), x, ly + lineHeight);
        return;
      }
      line = words[i];
      ly += lineHeight;
    } else {
      line = test;
    }
  }
  if (line !== '') ctx.fillText(line, x, ly);
}
