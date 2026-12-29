(() => {
  const version = new URL(document.currentScript.src).search;
  const active = new Set();
  let context = null;
  let output = null;
  let noiseBuffer = null;
  const clips = {};
  const clipSources = {};
  let muted = false;
  let master = null;
  let volume = 1;

  const masterGain = () => 0.4 * volume ** 2;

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

  // Plays the clip, or the plain pickup sound for as long as its file is missing.
  function clipOr(name, fallback) {
    if (clips[name]) playClip(name, { length: clips[name].duration, volume: 1, release: 0.05 });
    else sounds[fallback]();
  }

  const sounds = {
    countdown() {
      tone("triangle", [880, 880], { length: 0.09, volume: 0.6 });
    },
    start() {
      const trill = Array.from({ length: 41 }, (_, i) => i % 2 ? 2950 : 2650);
      tone("triangle", trill, { length: 0.6, volume: 0.15, attack: 0.02, release: 0.08 });
      tone("sine", trill.map(pitch => pitch * 1.03), { length: 0.6, volume: 0.09, attack: 0.02, release: 0.08 });
      noise({ length: 0.6, volume: 0.055, attack: 0.02, release: 0.08, filter: "bandpass", cutoff: 2800 });
    },
    goodPowerUp() {
      [659, 880, 1319].forEach((pitch, i) =>
        tone("triangle", [pitch, pitch], { at: i * 0.07, length: 0.18, volume: 0.55 }));
    },
    badPowerUp() {
      tone("sawtooth", [330, 110], { length: 0.34, volume: 0.6, filter: "lowpass", cutoff: 900 });
      tone("triangle", [311, 98], { length: 0.34, volume: 0.6 });
    },
    snap() {
      playClip("snap", { length: 3.1, volume: 0.63, release: 0.05 });
    },
    drill() {
      for (const [at, length] of [[0, 0.8], [0.95, 0.5], [1.6, 1.3]]) {
        const hammer = Array.from({ length: Math.round(length * 60) }, (_, i) => i % 2 ? 210 : 130);
        const burst = { at, length, attack: 0.06, release: 0.12 };
        tone("sawtooth", hammer, { ...burst, volume: 0.25, filter: "lowpass", cutoff: 2000 });
        tone("square", hammer.map(pitch => pitch * 3.02), { ...burst, volume: 0.08, filter: "lowpass", cutoff: 3000 });
        noise({ ...burst, volume: 0.25, filter: "bandpass", cutoff: 2600 });
      }
    },
    pig() {
      playClip("pig", { length: 2.75, volume: 0.43, release: 0.3 });
    },
    pendolino() {
      playClip("pendolino", { length: 2.4, volume: 1.4, release: 0.4 });
    },
    granny() {
      playClip("granny", { length: 3.3, volume: 0.75, release: 0.5 });
    },
    beer() {
      playClip("beer", { length: 3.42, volume: 0.7, release: 0.1 });
    },
    nokia() {
      playClip("nokia", { length: 2.45, volume: 1, release: 0.1 });
    },
    schengen() {
      playClip("schengen", { length: 10, volume: 0.44, release: 1 });
    },
    kebab() {
      playClip("kebab", { length: 2.55, volume: 1, release: 0.05 });
    },
    sickLeave() {
      playClip("sickLeave", { length: 2.35, volume: 1.1, release: 0.05 });
    },
    janitor() {
      playClip("janitor", { length: 2.49, volume: 1, release: 0.05 });
    },
    nap() {
      playClip("nap", { length: 2.30, volume: 0.62, release: 0.05 });
    },
    tracksuit() {
      playClip("tracksuit", { length: 2.00, volume: 0.79, release: 0.05 });
    },
    truck() {
      playClip("truck", { length: 2.20, volume: 0.85, release: 0.05 });
    },
    cookieBanner() {
      playClip("cookieBanner", { length: 1.25, volume: 1.4, release: 0.05 });
    },
    blackout() {
      playClip("blackout", { length: 0.55, volume: 1, release: 0.05 });
    },
    ghostMan() {
      if (clips.ghostMan) playClip("ghostMan", { length: 3.22, volume: 1, release: 0.05 });
      else sounds.badPowerUp();
    },
    leftHandTraffic() {
      playClip("leftHandTraffic", { length: 1.60, volume: 0.85, release: 0.05 });
    },
    radomLady() {
      playClip("radomLady", { length: 3.05, volume: 0.75, release: 0.05 });
    },
    captcha() {
      playClip("captcha", { length: 1.70, volume: 0.57, release: 0.05 });
    },
    dogInTheManger() {
      playClip("dogInTheManger", { length: 3.33, volume: 1, release: 0.05 });
    },
    cutCable() {
      clipOr("cutCable", "badPowerUp");
    },
    rip() {
      clipOr("rip", "badPowerUp");
    },
    jumper() {
      clipOr("jumper", "goodPowerUp");
    },
    swift() {
      clipOr("swift", "goodPowerUp");
    },
    nothing() {
      clipOr("nothing", "badPowerUp");
    },
    happening() {
      clipOr("happening", "badPowerUp");
    },
    trip() {
      clipOr("trip", "badPowerUp");
    },
    runAway() {
      clipOr("runAway", "badPowerUp");
    },
    resurrection() {
      playClip("resurrection", { length: 2.38, volume: 1, release: 0.05 });
    },
    crash() {
      tone("triangle", [170, 70], { length: 0.16, volume: 0.45 });
      noise({ length: 0.12, volume: 0.37, filter: "lowpass", cutoff: 500 });
    },
    myCrash() {
      tone("triangle", [240, 45], { length: 0.38, volume: 1.2 });
      noise({ length: 0.25, volume: 1, filter: "lowpass", cutoff: 1100 });
    },
    childBenefit() {
      playClip("money", { length: 1.6, volume: 0.5, release: 0.1 });
    },
    teleport() {
      playClip("teleport", { length: 2.8, volume: 1, release: 0.2 });
    },
    roundEnd() {
      playClip("polsat", { length: 2.8, volume: 2.7, release: 0.8 });
    },
    gameEnd() {
      playClip("gurom", { length: 1.47, volume: 0.48, release: 0.1 });
    },
    hello() {
      playClip("czesio", { length: 1, volume: 0.53, release: 0.05 });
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
      master = context.createGain();
      master.gain.value = masterGain();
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
      loadClip("teleport", "teleport.m4a");
      loadClip("money", "money.m4a");
      loadClip("kebab", "kebab.m4a");
      loadClip("sickLeave", "sickLeave.m4a");
      loadClip("janitor", "pacman.m4a");
      loadClip("nap", "nap.m4a");
      loadClip("tracksuit", "tracksuit.m4a");
      loadClip("truck", "truck.m4a");
      loadClip("cookieBanner", "cookieBanner.m4a");
      loadClip("blackout", "blackout.m4a");
      loadClip("ghostMan", "ghostMan.m4a");
      loadClip("leftHandTraffic", "leftHandTraffic.m4a");
      loadClip("radomLady", "radomLady.m4a");
      loadClip("captcha", "captcha.m4a");
      loadClip("dogInTheManger", "dogInTheManger.m4a");
      loadClip("cutCable", "cutCable.m4a");
      loadClip("resurrection", "resurrection.m4a");
      loadClip("snap", "snap.m4a");
      loadClip("rip", "rip.m4a");
      loadClip("jumper", "jumper.m4a");
      loadClip("swift", "swift.m4a");
      loadClip("nothing", "nothing.m4a");
      loadClip("happening", "happening.m4a");
      loadClip("trip", "trip.m4a");
      loadClip("runAway", "runAway.m4a");
      loadClip("polsat", "polsat.m4a");
      loadClip("gurom", "gurom.m4a");
      Promise.all([loadClip("czesio", "czesio.m4a"), context.resume()]).then(() => playSound("hello"), () => {});
    }
    if (context.state !== "running") context.resume().catch(() => {});
  };

  globalThis.playSound = name => {
    if (!muted && context?.state === "running") sounds[name]?.();
  };

  globalThis.setSoundVolume = value => {
    volume = value;
    if (master) master.gain.value = masterGain();
  };

  globalThis.setSoundMuted = value => {
    muted = value;
    if (muted) active.forEach(source => source.stop());
  };
})();
