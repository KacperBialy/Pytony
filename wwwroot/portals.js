// Sling ring portals: a circle of orange sparks is drawn around everyone who is about to teleport,
// then it opens where they land, shows the place they came from and closes behind them.
const portals = (() => {
  const OPENING_RADIUS = 30;
  const OPEN_RADIUS = 46;
  const OPEN_MS = 1400;
  const BURST_MS = 160;
  const CLOSING_FROM = .55;
  const SPARKS_PER_SECOND = 200;
  const BURST_SPARKS = 90;
  const MAX_SPARKS = 2500;
  const LIGHT_SHARE = .3;
  const GRAVITY = 160;
  const FLOOR = "#000";
  const SPARK_COLORS = ["#fff3c4", "#ffc34d", "#ff8c1a", "#e0520b"];
  const RING_LAYERS = [[11, "#ff6a0022"], [6, "#ff7a1455"], [3, "#ff9d2ecc"], [1.2, "#fff0b8"]];

  const random = (from, to) => from + Math.random() * (to - from);

  let open = [];
  let sparks = [];
  let drawnAt = 0;
  let frameSeconds = 0;

  function addSparks(count, x, y, radius, pickAngle, now, force = 1) {
    const whole = Math.floor(count) + (Math.random() < count % 1 ? 1 : 0);
    for (let i = 0; i < whole && sparks.length < MAX_SPARKS; i++) {
      const angle = pickAngle();
      const along = random(50, 170) * force;
      const out = random(-10, 70) * force;
      sparks.push({
        x: x + Math.cos(angle) * radius,
        y: y + Math.sin(angle) * radius,
        speedX: Math.cos(angle) * out - Math.sin(angle) * along,
        speedY: Math.sin(angle) * out + Math.cos(angle) * along,
        startsAt: now,
        life: random(200, 650),
        color: Math.floor(random(0, SPARK_COLORS.length)),
      });
    }
  }

  function drawRing(context, x, y, radius, from, to, now, light) {
    const steps = Math.max(2, Math.ceil((to - from) * 16));
    context.save();
    context.globalCompositeOperation = "lighter";
    context.lineCap = context.lineJoin = "round";
    context.beginPath();
    for (let i = 0; i <= steps; i++) {
      const angle = from + (to - from) * i / steps;
      const wobble = radius + Math.sin(angle * 23 + now / 45) * .5 + Math.sin(angle * 14 - now / 70) * .6;
      context.lineTo(x + Math.cos(angle) * wobble, y + Math.sin(angle) * wobble);
    }
    for (const [width, color] of light ? RING_LAYERS.slice(2) : RING_LAYERS) {
      context.lineWidth = width;
      context.strokeStyle = color;
      context.stroke();
    }
    context.restore();
  }

  function drawView(context, board, { x, y, fromX, fromY }, radius) {
    const scale = board.width / 1200;
    context.save();
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = FLOOR;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    context.drawImage(board,
      (fromX - radius) * scale, (fromY - radius) * scale, radius * 2 * scale, radius * 2 * scale,
      x - radius, y - radius, radius * 2, radius * 2);
    const glow = context.createRadialGradient(x, y, radius * .5, x, y, radius);
    glow.addColorStop(0, "#ff8c1a00");
    glow.addColorStop(1, "#ff8c1a88");
    context.fillStyle = glow;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    context.restore();
  }

  function radiusAt(age) {
    if (age < BURST_MS) return OPENING_RADIUS + (OPEN_RADIUS - OPENING_RADIUS) * age / BURST_MS;
    const closing = Math.max(0, (age / OPEN_MS - CLOSING_FROM) / (1 - CLOSING_FROM));
    return OPEN_RADIUS * (1 - closing * closing);
  }

  function drawSparks(context, now) {
    sparks = sparks.filter(({ startsAt, life }) => now < startsAt + life);
    if (sparks.length === 0) return;

    context.save();
    context.globalCompositeOperation = "lighter";
    context.lineCap = "round";
    context.lineWidth = 1.5;
    SPARK_COLORS.forEach((style, color) => {
      context.strokeStyle = style;
      context.beginPath();
      for (const spark of sparks) {
        if (spark.color !== color) continue;
        const age = Math.max(0, now - spark.startsAt) / 1000;
        const tail = .05 * (1 - age * 1000 / spark.life);
        const fall = spark.speedY + GRAVITY * age;
        const x = spark.x + spark.speedX * age;
        const y = spark.y + spark.speedY * age + GRAVITY * age * age / 2;
        context.moveTo(x, y);
        context.lineTo(x - spark.speedX * tail, y - fall * tail);
      }
      context.stroke();
    });
    context.restore();
  }

  return {
    clear() { open = []; sparks = []; },
    open(places, now) {
      for (const [x, y, fromX, fromY] of places) open.push({ x, y, fromX, fromY, openedAt: now, burst: false });
    },
    // Runs once a frame, before any drawOpening.
    draw(context, board, now, light) {
      frameSeconds = Math.min(now - drawnAt, 50) / 1000;
      drawnAt = now;
      const share = light ? LIGHT_SHARE : 1;
      open = open.filter(({ openedAt }) => now < openedAt + OPEN_MS);
      for (const portal of open) {
        const { x, y } = portal;
        const radius = radiusAt(Math.max(0, now - portal.openedAt));
        const anywhere = () => random(0, Math.PI * 2);
        if (!portal.burst) addSparks(BURST_SPARKS * share, x, y, radius, anywhere, now, 1.8);
        portal.burst = true;
        addSparks(SPARKS_PER_SECOND * 1.5 * frameSeconds * share, x, y, radius, anywhere, now);
        drawView(context, board, portal, radius);
        drawRing(context, x, y, radius, 0, Math.PI * 2, now, light);
      }
      drawSparks(context, now);
    },
    drawOpening(context, x, y, progress, now, light) {
      const tip = now / 160;
      const length = Math.PI * 2 * Math.min(1, .12 + progress * .88);
      drawRing(context, x, y, OPENING_RADIUS, tip - length, tip, now, light);
      addSparks(SPARKS_PER_SECOND * (.5 + progress) * frameSeconds * (light ? LIGHT_SHARE : 1),
        x, y, OPENING_RADIUS, () => tip - Math.random() ** 2 * length, now);
    },
  };
})();
