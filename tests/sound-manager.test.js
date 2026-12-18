import assert from "node:assert/strict";
import { readdir, stat } from "node:fs/promises";
import test from "node:test";
import { advanceTimeWithEvents, continueGame, createGameState } from "../src/game.js";
import { createSoundManager } from "../src/sound-manager.js";

const newEffects = ["button-click", "bomb-explosion", "level-lose"];

test("the supplied tracks exist with their production filename casing", async () => {
  const tracks = {
    music: ["classic (1)"],
    sfx: ["Arrow-1", "Arrow-2", "Arrow-3", "Arrow-4", "Blocked-tap",
      "Freeze-power", "Transition-whoosh", "Victory", ...newEffects],
  };
  for (const [folder, names] of Object.entries(tracks)) {
    const root = new URL(`../assets/audio/${folder}/`, import.meta.url);
    const entries = await readdir(root);
    for (const name of names) {
      const file = `${name}.mp3`;
      assert.ok(entries.includes(file), file);
      const info = await stat(new URL(file, root));
      assert.ok(info.isFile() && info.size > 0, file);
    }
  }
});

async function setupAudio(t, { missing, broken } = {}) {
  const gains = [], tracks = [], voices = [];
  const node = () => ({ connect(output) { this.output = output; }, disconnect() {} });
  let saved;
  const replace = (key, value) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  };
  replace("localStorage", {
    getItem: () => saved ?? null,
    setItem: (_, value) => { saved = value; },
  });
  replace("Audio", class {
    paused = true;
    starts = 0;
    constructor() { tracks.push(this); }
    async play() { this.paused = false; this.starts++; }
  });
  replace("AudioContext", class {
    state = "suspended";
    async resume() { this.state = "running"; }
    createDynamicsCompressor = node;
    createMediaElementSource = node;
    createGain() {
      const gainNode = { ...node(), gain: { value: 1 } };
      gains.push(gainNode);
      return gainNode;
    }
    async decodeAudioData(data) {
      if (data === broken) throw new Error("Invalid MP3");
      return data;
    }
    createBufferSource() {
      return {
        ...node(),
        start() { voices.push(this); },
        stop() { this.onended(); this.stopped = true; },
      };
    }
  });
  replace("fetch", async (url) => {
    const file = url.pathname.split("/").pop();
    if (file === missing) throw new Error("Unavailable");
    return {
      ok: url.pathname.endsWith(`/assets/audio/sfx/${file}`),
      arrayBuffer: async () => file,
    };
  });

  const sound = createSoundManager();
  await new Promise(setImmediate);
  return { sound, gains, tracks, voices };
}

test("one music loop, bounded arrow voices, victory ducking and saved settings", async (t) => {
  const { sound, gains, tracks, voices } = await setupAudio(t, { missing: "Blocked-tap.mp3" });
  sound.arrowExit();
  assert.equal(voices.length, 0);
  assert.equal(tracks[0].starts, 0);
  sound.unlock();
  sound.unlock();
  assert.deepEqual(tracks.map((track) => track.starts), [1]);
  assert.equal(tracks[0].loop, true);
  assert.match(tracks[0].src, /\/assets\/audio\/music\/classic%20\(1\)\.mp3$/);

  sound.play("Blocked-tap");
  assert.equal(voices.length, 0);
  for (let i = 0; i < 12; i++) {
    sound.arrowExit();
    assert.match(voices[i].buffer, /^Arrow-[1-4]\.mp3$/);
    assert.notEqual(voices[i].buffer, voices[i - 1]?.buffer);
  }
  assert.equal(voices.filter((v) => !v.stopped).length, 6);
  sound.play("Victory");
  const victory = voices.at(-1);
  const [music, sfx] = gains;
  sound.setSetting("music", 0.8);
  assert.ok(music.gain.value > 0 && music.gain.value < 0.8);
  sound.setSetting("muted", true);
  assert.equal(sfx.gain.value, 0);
  assert.equal(music.gain.value, 0);
  victory.onended();
  sound.setSetting("muted", false);
  assert.equal(music.gain.value, 0.8);
  sound.setSetting("effects", 0.25);
  assert.equal(sfx.gain.value, 0.25);
  assert.deepEqual(createSoundManager().settings, sound.settings);
});

test("new clips share the effects channel, mute and six-voice limit", async (t) => {
  const { sound, gains, tracks, voices } = await setupAudio(t);
  sound.unlock();
  sound.setSetting("effects", 0.3);
  for (const name of newEffects) assert.equal(sound.play(name), true);
  assert.deepEqual(voices.map((v) => v.buffer), newEffects.map((name) => `${name}.mp3`));
  assert.equal(gains.length, 2);
  assert.equal(tracks.length, 1);
  assert.ok(voices.every((v) => v.output === gains[1]));
  assert.equal(gains[1].gain.value, 0.3);
  assert.equal(gains[1].output, gains[0].output);
  sound.setSetting("muted", true);
  assert.equal(gains[1].gain.value, 0);
  for (const name of newEffects) assert.equal(sound.play(name), false);
  sound.setSetting("muted", false);
  assert.equal(gains[1].gain.value, 0.3);
  sound.setSetting("effects", 0);
  for (const name of newEffects) assert.equal(sound.play(name), false);
  sound.setSetting("effects", 1);
  sound.play("Victory");
  const victory = voices.at(-1);
  for (let i = 0; i < 3; i++) {
    for (const name of newEffects) sound.play(name);
  }
  assert.equal(voices.filter((v) => !v.stopped).length, 6);
  assert.ok(!victory.stopped);
});

test("only an enabled button activation adds a click, independently of unlock and arrows", async (t) => {
  const { sound, voices } = await setupAudio(t);
  sound.unlock();
  sound.unlock();
  sound.buttonClick({ disabled: false });
  sound.buttonClick({ disabled: true });
  sound.buttonClick(null); // No button ancestor on the board.
  sound.arrowExit();
  sound.play("Blocked-tap");
  assert.equal(voices.length, 3);
  assert.equal(voices[0].buffer, "button-click.mp3");
  assert.match(voices[1].buffer, /^Arrow-[1-4]\.mp3$/);
  assert.equal(voices[2].buffer, "Blocked-tap.mp3");
  sound.buttonClick({ disabled: false });
  sound.play("Freeze-power");
  assert.deepEqual(voices.slice(3).map((v) => v.buffer), ["button-click.mp3", "Freeze-power.mp3"]);
});

test("bomb cues count actual explosions, including simultaneous and repeated deadlines", async (t) => {
  const { sound, voices } = await setupAudio(t);
  sound.unlock();
  const level = {
    width: 2, height: 1, timeLimit: 10,
    arrows: [
      { arrowId: "a", cells: [[0, 0]], bombCountdown: 1 },
      { arrowId: "b", cells: [[1, 0]], bombCountdown: 2 },
    ],
  };
  const before = advanceTimeWithEvents(createGameState(level), 0.5);
  sound.bombExplosions(before.explosions);
  assert.equal(voices.length, 0);
  const after = advanceTimeWithEvents(before.state, 1.5);
  assert.deepEqual(after.explosions, ["a", "a", "b"]);
  sound.bombExplosions(after.explosions);
  sound.bombExplosions(advanceTimeWithEvents(after.state, 1).explosions);
  assert.deepEqual(voices.map((v) => v.buffer), Array(3).fill("bomb-explosion.mp3"));
});

test("loss is guarded per attempt and never sounds for a time extension", async (t) => {
  const { sound, voices } = await setupAudio(t);
  sound.unlock();
  sound.levelLose("TimeOut");
  assert.equal(voices.length, 0);
  for (let attempt = 1; attempt <= 2; attempt++) {
    sound.resetAttempt();
    const lost = { status: "OutOfHearts", timeRemaining: 0 };
    sound.levelLose(lost.status);
    sound.levelLose(lost.status);
    sound.levelLose(continueGame(lost).status);
    assert.deepEqual(voices.map((v) => v.buffer), Array(attempt).fill("level-lose.mp3"));
  }
});

test("missing and undecodable new clips leave other effects and music available", async (t) => {
  const { sound, tracks } = await setupAudio(t, {
    missing: "button-click.mp3", broken: "bomb-explosion.mp3",
  });
  sound.unlock();
  assert.equal(sound.play("button-click"), false);
  assert.equal(sound.play("bomb-explosion"), false);
  assert.equal(sound.play("level-lose"), true);
  assert.equal(sound.play("Transition-whoosh"), true);
  assert.equal(tracks[0].starts, 1);
});
