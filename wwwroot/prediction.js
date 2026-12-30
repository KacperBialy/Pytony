const prediction = (() => {
  const TICK_MS = 1000 / 60;
  const STEP_MS = 5;
  const MAX_DELAY_MS = 250;
  const LEAD_CHANGE = 0.2;

  let turns = [];
  let turn = 0;
  let delay = 0;
  let measured = false;
  let lead = 0;
  let routedAt = 0;

  return {
    clear() {
      turns = [];
      turn = 0;
      lead = 0;
    },
    stop() {
      lead = 0;
    },
    send(direction, sentAt) {
      turns.push({ direction, sentAt });
    },
    acknowledge(sentAt, shownAt) {
      while (turns.length > 0 && turns[0].sentAt <= sentAt) turn = turns.shift().direction;
      if (!shownAt) return;
      const sample = Math.min(Math.max(shownAt - TICK_MS - sentAt, 0), MAX_DELAY_MS);
      delay = measured ? delay + (sample - delay) * 0.1 : sample;
      measured = true;
    },
    route({ x, y, angle, speed }, turnRate, cornerAngle, shownAt, now) {
      const change = Math.min(now - routedAt, 50) * LEAD_CHANGE;
      const target = speed > 0 ? delay : 0;
      lead += Math.min(Math.max(target - lead, -change), change);
      routedAt = now;

      const pending = [...turns];
      const end = Math.min(now - shownAt, 50) + lead;
      const points = [{ x, y, angle }];
      let direction = turn;
      for (let time = 0; time < end; time += STEP_MS) {
        while (pending.length > 0 && pending[0].sentAt + delay <= shownAt + time) {
          const next = pending.shift().direction;
          if (next !== 0 && next !== direction) angle += next * cornerAngle;
          direction = next;
        }
        const seconds = Math.min(STEP_MS, end - time) / 1000;
        const turned = direction * turnRate * seconds;
        x += Math.cos(angle + turned / 2) * speed * seconds;
        y += Math.sin(angle + turned / 2) * speed * seconds;
        angle += turned;
        points.push({ x, y, angle });
      }
      return points;
    },
  };
})();
