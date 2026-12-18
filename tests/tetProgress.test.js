import assert from "node:assert/strict";
import test from "node:test";
import { createTetProgress } from "../src/tetProgress.js";
import { advanceTime, continueGame, createGameState, finishLevel, moveArrow } from "../src/game.js";

const levels = ["first", "second", "third"].map((levelId) => ({ levelId }));

function testStorage() {
  const data = new Map();
  return { getItem: data.get.bind(data), setItem: data.set.bind(data) };
}

test("the current Tết level survives timeout, continue, reload and restart", () => {
  const storage = testStorage();
  const progress = createTetProgress(levels, storage);
  assert.equal(progress.startNext(), levels[0]);
  const level = {
    levelId: "first", width: 1, height: 1, timeLimit: 10,
    arrows: [{ arrowId: "a", direction: "up", cells: [[0, 0]] }],
  };
  const loss = advanceTime(createGameState(level), 10);
  progress.finish(loss);
  progress.finish(continueGame(loss));
  assert.equal(progress.count, 0);
  const restored = createTetProgress(levels, storage);
  assert.equal(restored.startNext(), levels[0]);
  const restarted = createGameState(level);
  restored.finish(finishLevel(moveArrow(restarted, "a"), true));
  assert.equal(restored.current, levels[0]);
  assert.equal(createTetProgress(levels, storage).startNext(), levels[1]);
  assert.equal(restored.startNext(), levels[1]);
});

test("old saves resume the chosen level, then skip previously cleared levels", () => {
  const storage = testStorage();
  storage.setItem("mazeout.tet", JSON.stringify({ selected: "third", completed: ["second"] }));
  const progress = createTetProgress(levels, storage);
  assert.equal(progress.startNext(), levels[2]);
  progress.finish({ levelId: "first", status: "GameCompleted" });
  assert.equal(progress.count, 1);
  assert.equal(progress.hasNext, true);
  progress.finish({ levelId: "third", status: "LevelCompleted" });
  assert.equal(progress.startNext(), levels[0]);
  assert.equal(progress.hasNext, false);
  progress.finish({ levelId: "first", status: "GameCompleted" });
  const restored = createTetProgress(levels, storage);
  assert.equal(restored.finished, true);
  assert.equal(restored.count, levels.length);
  assert.equal(restored.startNext(), null);
});

test("Tết continues in memory if storage is unavailable", () => {
  const progress = createTetProgress(levels, {
    getItem() { throw new Error("Storage unavailable"); },
    setItem() { throw new Error("Storage unavailable"); },
  });
  assert.equal(progress.startNext(), levels[0]);
  progress.finish({ levelId: "first", status: "LevelCompleted" });
  assert.equal(progress.startNext(), levels[1]);
});
