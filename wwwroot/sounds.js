(() => {
  const version = new URL(document.currentScript.src).search;
  const active = new Set();
  let context = null;
  let output = null;
  let noiseBuffer = null;
  const clips = {};
  const clipSources = {};
  let muted = false;

  function play(source, { at = 0, length, volume, attack = 0.005, release, filter, cutoff }) {
    const start = context.currentTime + at;
    const end = start + length;
    const envelope = context.createGain();
    const nodes = [source, envelope];
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + attack);
    if (release) {
      envelope.gain.setValueAtTime(volume, end - release);
      envelope.gain.linearRampToValueAtTime(0, end);
    } else {
      envelope.gain.exponentialRampToValueAtTime(0.0005, end);
    }
    if (filter) {
      const node = context.createBiquadFilter();
      node.type = filter;
      node.frequency.value = cutoff;
      nodes.splice(1, 0, node);
    }
    nodes.reduce((from, to) => from.connect(to)).connect(output);
    source.onended = () => {
      active.delete(source);
      nodes.forEach(node => node.disconnect());
    };
    active.add(source);
    source.start(start);
    source.stop(end);
  }

  function tone(type, pitches, options) {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.setValueCurveAtTime(pitches, context.currentTime + (options.at ?? 0), options.length);
    play(source, options);
  }

  function noise(options) {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    source.playbackRate.value = 0.9 + Math.random() * 0.2;
    play(source, options);
  }

  function loadClip(name, file) {
    return fetch(file + version)
      .then(response => response.ok ? response.arrayBuffer() : Promise.reject())
      .then(data => context.decodeAudioData(data))
      .then(clip => { clips[name] = clip; })
      .catch(() => {});
  }

  function playClip(name, options) {
    if (!clips[name]) return;
    clipSources[name]?.stop();
    const source = clipSources[name] = context.createBufferSource();
    source.buffer = clips[name];
    play(source, options);
  }

  const sounds = {
    countdown() {
      tone("triangle", [880, 880], { length: 0.09, volume: 0.3 });
    },
    start() {
      const trill = Array.from({ length: 41 }, (_, i) => i % 2 ? 2950 : 2650);
      tone("triangle", trill, { length: 0.6, volume: 0.16, attack: 0.02, release: 0.08 });
      tone("sine", trill.map(pitch => pitch * 1.03), { length: 0.6, volume: 0.1, attack: 0.02, release: 0.08 });
      noise({ length: 0.6, volume: 0.06, attack: 0.02, release: 0.08, filter: "bandpass", cutoff: 2800 });
    },
    goodPowerUp() {
      [659, 880, 1319].forEach((pitch, i) =>
        tone("triangle", [pitch, pitch], { at: i * 0.07, length: 0.18, volume: 0.28 }));
    },
    badPowerUp() {
      tone("sawtooth", [330, 110], { length: 0.34, volume: 0.24, filter: "lowpass", cutoff: 900 });
      tone("triangle", [311, 98], { length: 0.34, volume: 0.24 });
    },
    snap() {
      noise({ length: 0.05, volume: 1, attack: 0.001, filter: "bandpass", cutoff: 2400 });
      tone("triangle", [1900, 700], { length: 0.06, volume: 0.6, attack: 0.001 });
      noise({ at: 0.15, length: 1.9, volume: 0.22, attack: 0.5, release: 1.2, filter: "bandpass", cutoff: 3200 });
    },
    drill() {
      for (const [at, length] of [[0, 0.8], [0.95, 0.5], [1.6, 1.3]]) {
        const hammer = Array.from({ length: Math.round(length * 60) }, (_, i) => i % 2 ? 210 : 130);
        const burst = { at, length, attack: 0.06, release: 0.12 };
        tone("sawtooth", hammer, { ...burst, volume: 0.16, filter: "lowpass", cutoff: 2000 });
        tone("square", hammer.map(pitch => pitch * 3.02), { ...burst, volume: 0.05, filter: "lowpass", cutoff: 3000 });
        noise({ ...burst, volume: 0.16, filter: "bandpass", cutoff: 2600 });
      }
    },
    kebab() {
      for (const at of [0, 0.22]) {
        noise({ at, length: 0.2, volume: 0.55, attack: 0.09, release: 0.08, filter: "bandpass", cutoff: 5200 });
        tone("triangle", [2900, 4300], { at, length: 0.24, volume: 0.12, attack: 0.08 });
      }
      noise({ at: 0.4, length: 0.85, volume: 0.22, attack: 0.03, release: 0.5, filter: "highpass", cutoff: 4500 });
      for (const at of [0.46, 0.55, 0.61, 0.74, 0.83, 0.97]) {
        noise({ at, length: 0.03, volume: 0.6, attack: 0.001, filter: "bandpass", cutoff: 3000 });
      }
    },
    sickLeave() {
      for (const [at, pitch] of [[0, 210], [0.26, 180]]) {
        noise({ at, length: 0.2, volume: 1, attack: 0.008, filter: "bandpass", cutoff: 1100 });
        tone("sawtooth", [pitch, pitch * 1.15, pitch * 0.55], { at, length: 0.2, volume: 0.4, attack: 0.01, filter: "lowpass", cutoff: 900 });
      }
      for (const at of [0.68, 0.86, 1.04]) tone("sine", [1750, 1750], { at, length: 0.1, volume: 0.22, release: 0.02 });
    },
    janitor() {
      for (const [at, pitches] of [[0, [620, 980, 1150]], [0.42, [1150, 900, 560]]]) {
        noise({ at, length: 0.38, volume: 0.45, attack: 0.12, release: 0.16, filter: "bandpass", cutoff: 1500 });
        tone("triangle", pitches, { at: at + 0.06, length: 0.24, volume: 0.2, attack: 0.05, release: 0.06 });
      }
      for (const [at, pitch] of [[0.88, 520], [1.0, 760], [1.09, 610]]) {
        tone("sine", [pitch, pitch * 2.1], { at, length: 0.08, volume: 0.35 });
      }
    },
    nap() {
      const snore = Array.from({ length: 50 }, (_, i) => i % 2 ? 125 : 80);
      tone("sawtooth", snore, { length: 0.8, volume: 0.3, attack: 0.35, release: 0.15, filter: "bandpass", cutoff: 800 });
      noise({ length: 0.8, volume: 0.35, attack: 0.5, release: 0.12, filter: "bandpass", cutoff: 600 });
      tone("sine", [1250, 1150, 620], { at: 0.95, length: 0.75, volume: 0.2, attack: 0.12, release: 0.3 });
      noise({ at: 0.95, length: 0.75, volume: 0.1, attack: 0.12, release: 0.3, filter: "bandpass", cutoff: 1800 });
    },
    tracksuit() {
      const teeth = Array.from({ length: 30 }, (_, i) => (i % 2 ? 1 : 0.6) * (900 + i * 60));
      tone("square", teeth, { length: 0.3, volume: 0.13, attack: 0.02, release: 0.03 });
      noise({ length: 0.3, volume: 0.35, attack: 0.15, release: 0.03, filter: "bandpass", cutoff: 4500 });
      for (let step = 0; step < 6; step++) {
        const at = 0.4 + step * 0.1;
        tone("triangle", [step % 2 ? 190 : 160, 70], { at, length: 0.07, volume: 0.6, attack: 0.002 });
        noise({ at, length: 0.05, volume: 0.4, attack: 0.002, filter: "bandpass", cutoff: 1800 });
      }
    },
    pothole() {
      tone("sine", [1500, 1050, 260], { length: 0.5, volume: 0.2, attack: 0.02, release: 0.04 });
      tone("triangle", [150, 45], { at: 0.5, length: 0.22, volume: 0.8, attack: 0.002 });
      noise({ at: 0.5, length: 0.14, volume: 0.6, attack: 0.002, filter: "lowpass", cutoff: 700 });
      tone("sine", [240, 700, 1500], { at: 0.78, length: 0.24, volume: 0.22, attack: 0.01, release: 0.04 });
      tone("triangle", [900, 1700], { at: 1.02, length: 0.05, volume: 0.45, attack: 0.002 });
    },
    truck() {
      for (const [at, length] of [[0, 0.22], [0.3, 0.6]]) {
        for (const pitch of [185, 233, 311]) {
          tone("sawtooth", [pitch * 0.96, pitch, pitch, pitch, pitch * 0.98],
            { at, length, volume: 0.19, attack: 0.03, release: 0.06, filter: "lowpass", cutoff: 1600 });
        }
      }
      noise({ at: 0.95, length: 0.5, volume: 0.4, attack: 0.01, filter: "highpass", cutoff: 2500 });
    },
    cookieBanner() {
      for (const [at, pitch] of [[0, 520], [0.13, 620], [0.26, 740]]) {
        tone("sine", [pitch, pitch * 1.6], { at, length: 0.1, volume: 0.45, attack: 0.004 });
      }
      for (const bite of [0.5, 0.82]) {
        for (const [delay, cutoff] of [[0, 1500], [0.035, 2600], [0.06, 1900], [0.1, 3200], [0.135, 2200]]) {
          noise({ at: bite + delay, length: 0.04, volume: 0.9, attack: 0.001, filter: "bandpass", cutoff });
        }
      }
    },
    blackout() {
      noise({ length: 0.04, volume: 0.9, attack: 0.001, filter: "bandpass", cutoff: 1800 });
      tone("square", [140, 60], { length: 0.07, volume: 0.4, attack: 0.001 });
      tone("sawtooth", [620, 330, 170, 80, 35], { at: 0.06, length: 1.1, volume: 0.24, attack: 0.01, release: 0.4, filter: "lowpass", cutoff: 1200 });
      tone("triangle", [1240, 640, 320, 150, 60], { at: 0.06, length: 1.1, volume: 0.16, attack: 0.01, release: 0.4 });
    },
    polishRoads() {
      const engine = Array.from({ length: 60 }, (_, i) => i % 2 ? 82 : 58);
      tone("sawtooth", engine, { length: 1.25, volume: 0.4, attack: 0.08, release: 0.2, filter: "bandpass", cutoff: 500 });
      for (const [at, pitch] of [[0.12, 170], [0.24, 140], [0.52, 190], [0.75, 150], [0.86, 175], [1.05, 130]]) {
        tone("triangle", [pitch, 50], { at, length: 0.12, volume: 0.75, attack: 0.002 });
        noise({ at, length: 0.09, volume: 1, attack: 0.002, filter: "bandpass", cutoff: 1300 });
        tone("square", [pitch * 9, pitch * 7], { at: at + 0.03, length: 0.09, volume: 0.16 });
      }
    },
    leftHandTraffic() {
      for (const at of [0, 0.2]) {
        for (const [ratio, volume] of [[1, 0.3], [2.76, 0.14], [5.4, 0.06]]) {
          tone("sine", [1180 * ratio, 1180 * ratio], { at, length: 0.4, volume, attack: 0.002 });
        }
      }
      for (const [at, pitches] of [[0.55, [760, 1050, 980]], [0.88, [980, 1050, 700]]]) {
        tone("sawtooth", pitches, { at, length: 0.28, volume: 0.24, attack: 0.03, release: 0.08, filter: "bandpass", cutoff: 1900 });
        noise({ at, length: 0.28, volume: 0.25, attack: 0.03, release: 0.08, filter: "bandpass", cutoff: 2400 });
      }
    },
    radomLady() {
      [2300, 2750, 2100, 2950, 2500].forEach((pitch, i) => {
        const at = i * 0.09;
        tone("sine", [pitch, pitch], { at, length: 0.2, volume: 0.3, attack: 0.001 });
        tone("sine", [pitch * 2.3, pitch * 2.3], { at, length: 0.1, volume: 0.1, attack: 0.001 });
        noise({ at: at + 0.03, length: 0.06, volume: 0.35, attack: 0.01, filter: "highpass", cutoff: 3500 });
      });
      [430, 400, 370, 330].forEach((pitch, i) => {
        const at = 0.62 + i * 0.15;
        tone("sawtooth", [pitch, pitch * 1.25, pitch * 0.8], { at, length: 0.12, volume: 1, attack: 0.02, filter: "bandpass", cutoff: 1100 });
        noise({ at, length: 0.05, volume: 0.25, attack: 0.01, filter: "bandpass", cutoff: 1700 });
      });
    },
    captcha() {
      [620, 930, 480, 1240, 760, 1040].forEach((pitch, i) =>
        tone("square", [pitch, pitch], { at: i * 0.075, length: 0.065, volume: 0.14, attack: 0.003, release: 0.01 }));
      for (const at of [0.58, 0.8]) {
        for (const pitch of [147, 156]) {
          tone("sawtooth", [pitch, pitch], { at, length: at > 0.7 ? 0.38 : 0.16, volume: 0.24, attack: 0.005, release: 0.03, filter: "lowpass", cutoff: 1400 });
        }
      }
    },
    pig() {
      playClip("pig", { length: 2.75, volume: 0.4, release: 0.3 });
    },
    pendolino() {
      playClip("pendolino", { length: 2.4, volume: 1.2, release: 0.4 });
    },
    granny() {
      playClip("granny", { length: 3.3, volume: 0.6, release: 0.5 });
    },
    beer() {
      playClip("beer", { length: 3.42, volume: 0.65, release: 0.1 });
    },
    nokia() {
      playClip("nokia", { length: 2.45, volume: 1.2, release: 0.1 });
    },
    schengen() {
      playClip("schengen", { length: 10, volume: 0.2, release: 1 });
    },
    crash() {
      tone("triangle", [170, 70], { length: 0.16, volume: 0.22 });
      noise({ length: 0.12, volume: 0.18, filter: "lowpass", cutoff: 500 });
    },
    myCrash() {
      tone("triangle", [240, 45], { length: 0.38, volume: 0.7 });
      noise({ length: 0.25, volume: 0.6, filter: "lowpass", cutoff: 1100 });
    },
    childBenefit() {
      playClip("money", { length: 1.6, volume: 0.42, release: 0.1 });
    },
    relocation() {
      playClip("faaaa", { length: 2.2, volume: 0.55, release: 0.2 });
    },
    roundEnd() {
      playClip("polsat", { length: 2.8, volume: 1.7, release: 0.8 });
    },
    gameEnd() {
      playClip("gurom", { length: 1.47, volume: 0.45, release: 0.1 });
    },
    hello() {
      playClip("czesio", { length: 1, volume: 0.45, release: 0.05 });
    }
  };

  globalThis.unlockSound = () => {
    if (!globalThis.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 6;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.15;
      const master = context.createGain();
      master.gain.value = 0.4;
      limiter.connect(master).connect(context.destination);
      output = limiter;
      noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      loadClip("schengen", "schengen.m4a");
      loadClip("pig", "pig.wav");
      loadClip("pendolino", "pendolino.m4a");
      loadClip("granny", "granny.m4a");
      loadClip("nokia", "nokia.m4a");
      loadClip("beer", "beer.m4a");
      loadClip("faaaa", "faaaa.m4a");
      loadClip("money", "money.m4a");
      loadClip("polsat", "polsat.m4a");
      loadClip("gurom", "gurom.m4a");
      Promise.all([loadClip("czesio", "czesio.m4a"), context.resume()]).then(() => playSound("hello"), () => {});
    }
    if (context.state !== "running") context.resume().catch(() => {});
  };

  globalThis.playSound = name => {
    if (!muted && context?.state === "running") sounds[name]?.();
  };

  globalThis.setSoundMuted = value => {
    muted = value;
    if (muted) active.forEach(source => source.stop());
  };
})();
