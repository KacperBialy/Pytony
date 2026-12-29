// "Ale urwał!": the torn off piece of a line drops off the board, spinning.
const rips = (() => {
  const FALL_MS = 1100;
  const MARGIN = 3;
  const DROP = 170;
  const SPIN = 1.1;

  let pieces = [];

  function pieceOf(board, spans, now) {
    let [left, top, right, bottom] = [Infinity, Infinity, 0, 0];
    for (const [x, y, length] of spans) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + length);
      bottom = Math.max(bottom, y + 1);
    }

    const width = right - left;
    const height = bottom - top;
    const scale = board.width / 1200;
    const canvas = new OffscreenCanvas(width * scale, height * scale);
    const context = canvas.getContext("2d");
    context.scale(scale, scale);
    context.beginPath();
    for (const [x, y, length] of spans) context.rect(x - left, y - top, length, 1);
    context.clip();
    context.drawImage(board, left * scale, top * scale, width * scale, height * scale, 0, 0, width, height);
    return { canvas, x: left + width / 2, y: top + height / 2, width, height, spin: Math.random() < .5 ? -SPIN : SPIN, startsAt: now };
  }

  return {
    clear() { pieces = []; },
    // Spans are flat: x, y, length, x, y, length... Without a time the piece is only wiped, for replaying a round.
    tear(context, flatSpans, now) {
      const spans = Array.from({ length: flatSpans.length / 3 }, (_, i) => flatSpans.slice(i * 3, i * 3 + 3));
      if (now) pieces.push(pieceOf(context.canvas, spans, now));
      for (const [x, y, length] of spans) context.clearRect(x - MARGIN, y - MARGIN, length + MARGIN * 2, 1 + MARGIN * 2);
    },
    draw(context, now) {
      pieces = pieces.filter(({ startsAt }) => now < startsAt + FALL_MS);
      for (const { canvas, x, y, width, height, spin, startsAt } of pieces) {
        const age = Math.max(0, (now - startsAt) / FALL_MS);
        context.save();
        context.globalAlpha = 1 - age ** 3;
        context.translate(x, y - Math.sin(age * Math.PI) * 25 + DROP * age * age);
        context.rotate(spin * age);
        context.drawImage(canvas, -width / 2, -height / 2, width, height);
        context.restore();
      }
    },
  };
})();
