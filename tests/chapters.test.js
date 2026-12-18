import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createChapterProgress } from "../src/chapters.js";
import { createTetProgress } from "../src/tetProgress.js";
import { advanceTime, createGameState, finishLevel, moveArrow, moveGroup } from "../src/game.js";
import { loadChapters, loadLevels, splitChapterLevels } from "../src/levels.js";
import { createExit, ENTRANCE_DURATION } from "../src/renderer.js";
import { solveLevel } from "../src/solver.js";

function testStorage() {
  const saved = new Map();
  return { getItem: saved.get.bind(saved), setItem: saved.set.bind(saved) };
}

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
  const { classic: levels, tet: tetLevels } = splitChapterLevels(all, tet.levels);
  assert.equal(classic.id, "classic");
  assert.deepEqual(levels.map((level) => level.levelId), [1, 2, 3, 4, 5]);
  assert.deepEqual(tetLevels.map((entry) => entry.level.levelId), [6, 7, 8, 9]);
  assert.throws(() => splitChapterLevels(all, [...tet.levels, tet.levels[0]]), /unique/);
  const tetProgress = createTetProgress(tetLevels, testStorage());
  for (const [index, { level }] of tetLevels.entries()) {
    assert.equal(tetProgress.startNext().level, level);
    // Tết countdowns start after the entrance animation.
    const solved = playThrough(level, 0.4, 0);
    assert.equal(solved.hearts, 3, level.levelId);
    const won = finishLevel(solved, tetProgress.hasNext);
    assert.equal(won.status, index + 1 < tetLevels.length ? "LevelCompleted" : "GameCompleted");
    tetProgress.finish(won);
  }
  assert.equal(tetProgress.finished, true);
  const storage = testStorage();
  const progress = createChapterProgress(chapters, storage);
  for (const [index, level] of levels.entries()) {
    assert.equal(progress.unlocked, classic);
    const state = playThrough(level, 0.75);
    assert.ok(state.hearts > 0, level.levelId);
    const fast = playThrough(level, 0.4);
    assert.equal(fast.hearts, 3, level.levelId);
    assert.equal(fast.arrows.length, 0, level.levelId);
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

test("older Classic and Tết saves resume at the corresponding numbered levels", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => new Response(await readFile(url)));
  const chapters = await loadChapters();
  const { classic, tet } = splitChapterLevels(await loadLevels(), chapters[1].levels);
  const storage = testStorage();
  storage.setItem("mazeout.position", JSON.stringify({
    chapterId: "classic", classicLevelId: "crossing-lanes",
  }));
  const progress = createChapterProgress(chapters, storage);
  const { levelIndex } = progress.restorePosition(classic);
  assert.equal(classic[levelIndex].levelId, 3);
  progress.savePosition(chapters[0], classic[levelIndex]);
  assert.equal(JSON.parse(storage.getItem("mazeout.position")).classicLevelId, 3);

  storage.setItem("mazeout.tet", JSON.stringify({
    selected: "nhan-duyen", completed: ["tai-loc", "may-man"],
  }));
  const saved = createTetProgress(tet, storage);
  assert.equal(saved.startNext().levelId, 8);
  assert.equal(saved.count, 2);
  saved.finish({ levelId: 8, status: "LevelCompleted" });
  assert.equal(createTetProgress(tet, storage).startNext().levelId, 9);
});

test("reload follows the Classic level ID even after reordering or removing levels", () => {
  const classic = { id: "classic" };
  const chapters = [classic, { id: "tet" }];
  const levels = [{ levelId: "first" }, { levelId: "second" }, { levelId: "third" }];
  const storage = testStorage();
  const reload = (list) => createChapterProgress(chapters, storage).restorePosition(list);
  assert.deepEqual(reload(levels), { chapter: classic, levelIndex: 0 });
  createChapterProgress(chapters, storage).savePosition(classic, levels[1]);
  assert.equal(reload(levels).levelIndex, 1);
  assert.equal(reload([levels[0], levels[2], levels[1]]).levelIndex, 2);
  assert.equal(reload([levels[0], levels[2]]).levelIndex, 0);
});

test("active chapter survives reload independently of the unlock and saved Tết level", () => {
  const chapters = [{ id: "classic" }, { id: "tet" }];
  const [classic, tet] = chapters;
  const levels = [{ levelId: "first" }, { levelId: "last" }];
  const storage = testStorage();
  const progress = createChapterProgress(chapters, storage);
  const reload = () => createChapterProgress(chapters, storage).restorePosition(levels);
  progress.complete(classic, "GameCompleted");
  assert.deepEqual(reload(), { chapter: tet, levelIndex: 1 });
  const tetLevels = [{ levelId: "tai-loc" }];
  createTetProgress(tetLevels, storage).startNext();
  progress.savePosition(classic, levels[0]);
  assert.deepEqual(reload(), { chapter: classic, levelIndex: 0 });
  assert.equal(createChapterProgress(chapters, storage).unlocked, tet);
  progress.savePosition(tet, levels[0]);
  assert.deepEqual(reload(), { chapter: tet, levelIndex: 0 });
  assert.equal(createTetProgress(tetLevels, storage).current, tetLevels[0]);
});

test("damaged saves and locked chapters cannot bypass Classic", () => {
  const chapters = [{ id: "classic" }, { id: "tet" }];
  const levels = [{ levelId: "first" }];
  const storage = testStorage();
  const progress = createChapterProgress(chapters, storage);
  progress.savePosition(chapters[1], levels[0]);
  assert.equal(progress.restorePosition(levels).chapter, chapters[0]);
  storage.setItem("mazeout.position", "{");
  assert.deepEqual(progress.restorePosition(levels), { chapter: chapters[0], levelIndex: 0 });
});

test("losses and pauses keep the chapter locked, and blocked storage allows session access", () => {
  const classic = { id: "classic" };
  const tet = { id: "tet" };
  const storage = {
    getItem() { throw new Error("Storage unavailable"); },
    setItem() { throw new Error("Storage unavailable"); },
  };
  const progress = createChapterProgress([classic, tet], storage);
  const first = { levelId: "first" };
  progress.savePosition(classic, first);
  assert.deepEqual(progress.restorePosition([first]), { chapter: classic, levelIndex: 0 });
  for (const status of ["Paused", "TimeOut", "OutOfHearts"]) {
    assert.equal(progress.complete(classic, status), null);
    assert.equal(progress.unlocked, classic);
  }
  assert.equal(progress.complete(classic, "GameCompleted"), tet);
  assert.equal(progress.unlocked, tet);
});
