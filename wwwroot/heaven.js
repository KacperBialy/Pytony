// A revived player comes down from the sky in a beam of light, with a halo and wings.
const heaven = (() => {
  const DESCENT_MS = 1700;
  const BEAM_MS = 2900;
  const FADE_IN_MS = 250;
  const FADE_OUT_MS = 900;
  const START_Y = -30;
  const TOP_WIDTH = 26;
  const BOTTOM_WIDTH = 58;
  const LAYERS = 14;
  const LIGHT_LAYERS = 4;
  const BRIGHTNESS = .85;
  const MOTES = 36;
  const FEATHERS = [[-.95, 28], [-.45, 25], [.05, 20], [.5, 13]];

  const random = (from, to) => from + Math.random() * (to - from);

  let beams = [];

  const beamOf = id => beams.findLast(beam => beam.id === id);

  function strengthAt(age) {
    return Math.max(0, Math.min(1, age / FADE_IN_MS, (BEAM_MS - age) / FADE_OUT_MS));
  }

  function drawCone(context, x, y, share, alpha) {
    const light = context.createLinearGradient(0, START_Y, 0, y);
    light.addColorStop(0, `rgba(255,250,220,${alpha})`);
    light.addColorStop(1, `rgba(255,214,110,${alpha * .75})`);
    context.fillStyle = light;
    const top = TOP_WIDTH * share;
    const bottom = BOTTOM_WIDTH * share;
    context.beginPath();
    context.moveTo(x - top, START_Y);
    context.lineTo(x + top, START_Y);
    context.lineTo(x + bottom, y);
    context.ellipse(x, y, bottom, bottom * .32, 0, 0, Math.PI);
    context.closePath();
    context.fill();
  }

  function drawMotes(context, { x, y, motes }, age) {
    context.fillStyle = "#fff6d0";
    for (const { side, from, speed, size, phase } of motes) {
      const down = (from + age / 1000 * speed) % 1;
      const reach = TOP_WIDTH + (BOTTOM_WIDTH - TOP_WIDTH) * down;
      const twinkle = .5 + .5 * Math.sin(age / 130 + phase);
      context.beginPath();
      context.arc(x + side * reach + Math.sin(age / 400 + phase) * 4, START_Y + (y - START_Y) * down, size * twinkle, 0, Math.PI * 2);
      context.fill();
    }
  }

  return {
    clear() { beams = []; },
    open(id, x, y, now) {
      const motes = Array.from({ length: MOTES }, () => ({
        side: random(-.9, .9), from: Math.random(), speed: random(.12, .35), size: random(1, 2.4), phase: random(0, 7),
      }));
      beams.push({ id, x, y, motes, openedAt: now });
    },
    draw(context, now, light) {
      beams = beams.filter(({ openedAt }) => now < openedAt + BEAM_MS);
      for (const beam of beams) {
        const age = Math.max(0, now - beam.openedAt);
        context.save();
        context.globalCompositeOperation = "lighter";
        context.globalAlpha = strengthAt(age);
        // Many faint cones inside each other give the beam a soft edge.
        const layers = light ? LIGHT_LAYERS : LAYERS;
        const pulse = 1 + .04 * Math.sin(age / 180);
        for (let i = 1; i <= layers; i++) drawCone(context, beam.x, beam.y, 1.5 * pulse * i / layers, BRIGHTNESS / layers);
        if (!light) drawMotes(context, beam, age);
        context.restore();
      }
    },
    // How far above the landing place the player still is.
    heightOf(id, now) {
      const beam = beamOf(id);
      if (!beam) return 0;
      const left = 1 - Math.min(1, Math.max(0, now - beam.openedAt) / DESCENT_MS);
      return (beam.y - START_Y) * left * left;
    },
    drawWings(context, x, y, radius, now) {
      const flap = Math.sin(now / 110) * .22;
      context.save();
      context.translate(x, y);
      context.fillStyle = "#fffdf2";
      context.strokeStyle = "#d9c98f";
      context.lineWidth = .8;
      for (const side of [-1, 1]) {
        context.save();
        context.scale(side, 1);
        context.translate(radius * .6, 0);
        for (const [angle, length] of FEATHERS) {
          context.save();
          context.rotate(angle * .8 + flap);
          context.beginPath();
          context.ellipse(length * .55, 0, length * .6, 3.4, 0, 0, Math.PI * 2);
          context.fill();
          context.stroke();
          context.restore();
        }
        context.restore();
      }
      context.restore();
    },
    drawHalo(context, x, y, radius, now) {
      context.save();
      context.strokeStyle = "#ffd84a";
      context.shadowColor = "#ffe98a";
      context.shadowBlur = 8;
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x, y - radius - 5 + Math.sin(now / 250), radius * 1.15, radius * .4, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    },
  };
})();
