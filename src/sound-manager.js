const audioRoot = new URL("../assets/audio/", import.meta.url);
const arrows = ["Arrow-1", "Arrow-2", "Arrow-3", "Arrow-4"];
const effects = [
  ...arrows, "Blocked-tap", "Freeze-power", "Transition-whoosh", "Victory",
  "button-click", "bomb-explosion", "level-lose",
];
const settingsKey = "mazeout.audio.v1";
const defaults = { music: 0.4, effects: 0.7, muted: false };
const maxVoices = 6;

function validVolume(value) {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

function readSettings() {
  const settings = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey));
    for (const key of ["music", "effects"]) {
      if (validVolume(saved?.[key])) settings[key] = saved[key];
    }
    if (typeof saved?.muted === "boolean") settings.muted = saved.muted;
  } catch { /* Storage may be unavailable. */ }
  return settings;
}

export function createSoundManager() {
  const settings = readSettings();
  const buffers = new Map();
  const voices = new Set();
  let context, music, musicGain, effectsGain;
  let victoryVoice = null;
  let lastArrow = null;
  let activated = false;
  let lossPlayed = false;

  function mix() {
    if (!effectsGain) return;
    effectsGain.gain.value = settings.muted ? 0 : settings.effects;
    const duck = victoryVoice && settings.effects > 0 ? 0.35 : 1;
    musicGain.gain.value = settings.muted ? 0 : settings.music * duck;
  }

  async function preload(name) {
    try {
      const response = await fetch(new URL(`sfx/${name}.mp3`, audioRoot));
      if (response.ok) {
        buffers.set(name, await context.decodeAudioData(await response.arrayBuffer()));
      }
    } catch { /* A missing or unsupported clip only silences that effect. */ }
  }

  try {
    context = new AudioContext();
    musicGain = context.createGain();
    effectsGain = context.createGain();
    const limiter = context.createDynamicsCompressor();
    musicGain.connect(limiter);
    effectsGain.connect(limiter);
    limiter.connect(context.destination);
    music = new Audio();
    music.preload = "auto";
    music.loop = true;
    context.createMediaElementSource(music).connect(musicGain);
    music.src = new URL("music/classic (1).mp3", audioRoot).href;
    mix();
    effects.forEach(preload);
  } catch { /* Gameplay remains available without Web Audio. */ }

  function unlock() {
    if (globalThis.navigator?.userActivation?.isActive === false) return;
    if (!music || !context) return;
    activated = true;
    if (context.state !== "running") context.resume().catch(() => {});
    if (music.paused && !music.error) music.play().catch(() => {});
  }

  function play(name) {
    const buffer = buffers.get(name);
    if (!activated || !buffer || settings.muted || settings.effects === 0) return false;
    // Keep the victory cue audible when rapid taps fill the available voices.
    if (voices.size >= maxVoices) {
      const oldest = [...voices].find((voice) => voice !== victoryVoice);
      oldest.stop();
      voices.delete(oldest);
    }
    const voice = context.createBufferSource();
    voice.buffer = buffer;
    voice.connect(effectsGain);
    voice.onended = () => {
      voices.delete(voice);
      voice.disconnect();
      if (voice === victoryVoice) {
        victoryVoice = null;
        mix();
      }
    };
    voice.start();
    voices.add(voice);
    if (name === "Victory") {
      victoryVoice = voice;
      mix();
    }
    return true;
  }

  return {
    unlock,
    play,
    buttonClick(button) {
      if (button?.disabled === false) play("button-click");
    },
    bombExplosions(explosions) {
      explosions.forEach(() => play("bomb-explosion"));
    },
    resetAttempt() {
      lossPlayed = false;
    },
    levelLose(status) {
      if (status !== "OutOfHearts" || lossPlayed) return;
      lossPlayed = true;
      play("level-lose");
    },
    arrowExit() {
      const available = arrows.filter((name) => buffers.has(name));
      const choices = available.length > 1
        ? available.filter((name) => name !== lastArrow)
        : available;
      if (!choices.length) return;
      const next = choices[Math.floor(Math.random() * choices.length)];
      if (play(next)) lastArrow = next;
    },
    get settings() { return { ...settings }; },
    setSetting(key, value) {
      if (key === "muted") {
        if (typeof value !== "boolean") return;
      } else if (!["music", "effects"].includes(key) || !validVolume(value)) {
        return;
      }
      settings[key] = value;
      mix();
      try {
        localStorage.setItem(settingsKey, JSON.stringify(settings));
      } catch { /* Keep the current session's settings. */ }
    },
  };
}
