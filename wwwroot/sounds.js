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
    fetch(file + version)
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

  function brass(pitch, at, length, volume = 0.16) {
    tone("sawtooth", [pitch, pitch], { at, length, volume, attack: 0.02, filter: "lowpass", cutoff: 2200 });
    tone("triangle", [pitch, pitch], { at, length, volume, attack: 0.02 });
  }

  function crowd(length, volume) {
    const swell = { length, attack: length * 0.25, release: length * 0.5, filter: "bandpass" };
    noise({ ...swell, volume, cutoff: 700 });
    noise({ ...swell, volume: volume * 0.6, cutoff: 1700 });
    for (let i = 0; i < 6; i++) {
      const pitch = 260 + i * 45 + Math.random() * 30;
      tone("sawtooth", [pitch, pitch * 1.3, pitch * 1.2, pitch * 1.25, pitch], { ...swell, volume: volume * 0.12, cutoff: 900 });
    }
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
    pig() {
      playClip("pig", { length: 2.75, volume: 0.4, release: 0.3 });
    },
    pendolino() {
      playClip("pendolino", { length: 2.4, volume: 1.2, release: 0.4 });
    },
    granny() {
      playClip("granny", { length: 3.3, volume: 0.6, release: 0.5 });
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
    roundWin() {
      [392, 523, 659].forEach((pitch, i) => brass(pitch, i * 0.12, 0.2));
      brass(784, 0.36, 0.7);
      crowd(1.4, 0.3);
    },
    roundLoss() {
      tone("triangle", [330, 311], { length: 0.22, volume: 0.28, attack: 0.02 });
      tone("triangle", [294, 277], { at: 0.24, length: 0.22, volume: 0.28, attack: 0.02 });
      tone("triangle", [262, 247, 262, 240, 250, 225, 235, 196], { at: 0.48, length: 0.5, volume: 0.28, attack: 0.02 });
    },
    gameWin() {
      [[523, 0], [523, 0.15], [523, 0.3], [659, 0.45], [587, 0.7], [659, 0.85]].forEach(([pitch, at]) => brass(pitch, at, 0.24));
      [523, 659, 784, 1047].forEach(pitch => brass(pitch, 1.05, 1.4, 0.09));
      crowd(3, 0.45);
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
