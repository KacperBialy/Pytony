const dust = (() => {
  const MAX_GRAINS = 6000;
  const MAX_GRAINS_LIGHT = 1500;
  const MIN_GRAIN = 2.5;
  const SAMPLE_SCALE = .5;
  const HEAD_GRID = 12;
  const SWEEP_MS = 700;
  const JITTER_MS = 250;
  const MIN_LIFE_MS = 600;
  const MAX_LIFE_MS = 1200;

  const random = (from, to) => from + Math.random() * (to - from);
  const pixels = (width, height, draw) => {
    const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
    draw(context);
    return context.getImageData(0, 0, width, height).data;
  };

  let grains = [];

  function addGrain(x, y, size, data, at, startsAt) {
    if (data[at + 3] < 60) return;
    grains.push({
      x, y, size, startsAt,
      color: `rgb(${data[at]},${data[at + 1]},${data[at + 2]})`,
      life: random(MIN_LIFE_MS, MAX_LIFE_MS),
      driftX: random(30, 130),
      driftY: random(-90, 15),
      swirl: random(3, 12),
      phase: random(0, Math.PI * 2),
    });
  }

  function addTrails(canvas, spans, heads, now, light) {
    const area = spans.reduce((sum, [, , length]) => sum + length, 0);
    const size = Math.max(MIN_GRAIN, Math.sqrt(area / (light ? MAX_GRAINS_LIGHT : MAX_GRAINS)));
    const cells = new Map();
    for (const [x, y, length] of spans) {
      for (let column = Math.floor(x / size); column * size < x + length; column++) {
        const middle = (Math.max(x, column * size) + Math.min(x + length, (column + 1) * size)) / 2;
        cells.set(`${column},${Math.floor(y / size)}`, { x: middle, y });
      }
    }

    const width = 1200 * SAMPLE_SCALE;
    const height = 800 * SAMPLE_SCALE;
    const data = pixels(width, height, context => context.drawImage(canvas, 0, 0, width, height));
    const spots = [...cells.values()].map(({ x, y }) => ({
      x, y, distance: Math.min(...heads.map(head => Math.hypot(head.x - x, head.y - y))),
    }));
    const farthest = spots.reduce((max, { distance }) => Math.max(max, distance), 1);
    for (const { x, y, distance } of spots) {
      const at = (Math.floor(y * SAMPLE_SCALE) * width + Math.floor(x * SAMPLE_SCALE)) * 4;
      addGrain(x, y, size, data, at, now + (1 - distance / farthest) * SWEEP_MS + random(0, JITTER_MS));
    }
  }

  function addHead({ x, y, radius, draw }, now) {
    const size = radius * 2 / HEAD_GRID;
    const data = pixels(HEAD_GRID, HEAD_GRID, context => {
      context.scale(1 / size, 1 / size);
      draw(context, radius, radius);
    });
    for (let row = 0; row < HEAD_GRID; row++)
    for (let column = 0; column < HEAD_GRID; column++) {
      addGrain(x - radius + (column + .5) * size, y - radius + (row + .5) * size, size, data,
        (row * HEAD_GRID + column) * 4, now + SWEEP_MS + random(0, JITTER_MS));
    }
  }

  return {
    clear() { grains = []; },
    // Tails crumble first and heads last. Has to run before the trails are wiped off the canvas.
    scatter(canvas, spans, heads, now, light) {
      if (spans.length > 0) addTrails(canvas, spans, heads, now, light);
      for (const head of heads) addHead(head, now);
    },
    draw(context, now) {
      if (grains.length === 0) return;
      grains = grains.filter(({ startsAt, life }) => now < startsAt + life);
      for (const { x, y, size, color, startsAt, life, driftX, driftY, swirl, phase } of grains) {
        const age = Math.max(0, (now - startsAt) / life);
        const blown = age * age;
        const side = size * (1 - age * .6);
        context.globalAlpha = 1 - blown;
        context.fillStyle = color;
        context.fillRect(
          x + driftX * blown + (Math.sin(phase + age * 5) - Math.sin(phase)) * swirl * age - side / 2,
          y + driftY * blown + (Math.cos(phase + age * 5) - Math.cos(phase)) * swirl * age - side / 2,
          side, side);
      }
      context.globalAlpha = 1;
    },
  };
})();
