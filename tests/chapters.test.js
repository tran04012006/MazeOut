import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createChapterProgress } from "../src/chapters.js";
import { advanceTime, createGameState, finishLevel, moveArrow, moveGroup } from "../src/game.js";
import { loadChapters, loadLevels, splitChapterLevels } from "../src/levels.js";
import { createExit, ENTRANCE_DURATION } from "../src/renderer.js";
import { solveLevel } from "../src/solver.js";

function playThrough(level, secondsPerMove, entranceMs = ENTRANCE_DURATION) {
  let state = advanceTime(createGameState(level), entranceMs / 1000);
  let lastExit = 0;
  for (const id of solveLevel(level)) {
    state = advanceTime(state, secondsPerMove);
    const elapsed = level.timeLimit - state.timeRemaining;
    for (const arrow of moveGroup(state, id)) {
      const exit = createExit(arrow, state, elapsed * 1000);
      lastExit = Math.max(lastExit, (exit.start + exit.duration) / 1000);
    }
    state = moveArrow(state, id);
  }
  return advanceTime(state, lastExit - (level.timeLimit - state.timeRemaining));
}

test("Classic unlocks Tết only on the final victory and remembers it on reload", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => new Response(await readFile(url)));
  const chapters = await loadChapters();
  const [classic, tet] = chapters;
  const all = await loadLevels(classic.levelFile);
  const { classic: levels, fortunes } = splitChapterLevels(all, tet.cards);
  assert.equal(classic.id, "classic");
  assert.deepEqual(levels.map((level) => level.id), [
    "open-lanes", "first-turn", "crossing-lanes", "soulmate-connection", "center-release",
  ]);
  assert.deepEqual(fortunes.map((card) => card.level.id), [
    "tai-loc", "may-man", "nhan-duyen", "thanh-cong",
  ]);
  assert.throws(() => splitChapterLevels(all, [...tet.cards, tet.cards[0]]), /unique/);
  for (const { level } of fortunes) {
    // Tết countdowns start after the entrance animation.
    const solved = playThrough(level, 0.4, 0);
    assert.equal(solved.hearts, 3, level.id);
    assert.equal(finishLevel(solved, false).status, "GameCompleted");
  }
  const saved = new Map();
  const storage = { getItem: saved.get.bind(saved), setItem: saved.set.bind(saved) };
  const progress = createChapterProgress(chapters, storage);
  for (const [index, level] of levels.entries()) {
    assert.equal(progress.unlocked, classic);
    const state = playThrough(level, 0.75);
    assert.ok(state.hearts > 0, level.id);
    const fast = playThrough(level, 0.4);
    assert.equal(fast.hearts, 3, level.id);
    assert.equal(fast.arrows.length, 0, level.id);
    assert.equal(progress.complete(classic, state.status), null);
    const hasNext = index + 1 < levels.length;
    const won = finishLevel(state, hasNext);
    assert.equal(won.status, hasNext ? "LevelCompleted" : "GameCompleted");
    assert.equal(progress.complete(classic, won.status), hasNext ? null : tet);
  }
  assert.equal(tet.id, "tet");
  assert.equal(createChapterProgress(chapters, storage).unlocked, tet);
  assert.equal(progress.complete(classic, "GameCompleted"), tet);
  assert.equal(progress.complete(tet, "GameCompleted"), null);
});

test("losses and pauses keep the chapter locked, and blocked storage allows session access", () => {
  const classic = { id: "classic" };
  const tet = { id: "tet" };
  const storage = {
    getItem() { throw new Error("Storage unavailable"); },
    setItem() { throw new Error("Storage unavailable"); },
  };
  const progress = createChapterProgress([classic, tet], storage);
  for (const status of ["Paused", "TimeOut", "OutOfHearts"]) {
    assert.equal(progress.complete(classic, status), null);
    assert.equal(progress.unlocked, classic);
  }
  assert.equal(progress.complete(classic, "GameCompleted"), tet);
  assert.equal(progress.unlocked, tet);
});
