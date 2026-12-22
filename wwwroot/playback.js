const playback = (() => {
  const TICK_MS = 1000 / 30;
  const MAX_DELAY_MS = 120;
  const SAMPLES = 150;

  let queue = [];
  let arrivals = [];
  let tickIndex = 0;
  let delay = 0;

  const start = () => Math.min(...arrivals) + delay;

  function updateDelay() {
    const sorted = [...arrivals].sort((a, b) => a - b);
    const lateness = sorted[Math.floor((sorted.length - 1) * 0.95)] - sorted[0];
    delay += (Math.min(lateness, MAX_DELAY_MS) - delay) * 0.05;
  }

  return {
    reset() {
      const pending = queue;
      queue = [];
      arrivals = [];
      tickIndex = 0;
      for (const { run } of pending) run(0);
    },
    addTick(now, run) {
      tickIndex++;
      arrivals.push(now - tickIndex * TICK_MS);
      if (arrivals.length > SAMPLES) arrivals.shift();
      updateDelay();
      queue.push({ at: tickIndex * TICK_MS, run });
    },
    addEvent(run) {
      if (arrivals.length === 0) run();
      else queue.push({ at: tickIndex * TICK_MS, run });
    },
    advance(now) {
      while (queue.length > 0 && start() + queue[0].at <= now) {
        const { at, run } = queue.shift();
        run(start() + at);
      }
    },
  };
})();
