import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { canExit, createGameState, moveArrow } from "../src/game.js";
import { solveLevel } from "../src/solver.js";

test("removes a blocker before the arrow it unlocks", () => {
  const level = {
    id: "dependency", width: 3, height: 2, timeLimit: 30,
    arrows: [
      { id: "bent", direction: "right", cells: [[0, 0], [0, 1]] },
      { id: "bomb", direction: "up", cells: [[2, 0]], bombCountdown: 5 },
    ],
  };
  const original = structuredClone(level);
  assert.deepEqual(solveLevel(level), ["bomb", "bent"]);
  assert.deepEqual(level, original);
});

test("returns null for a deadlock even after an independent arrow exits", () => {
  const level = {
    id: "deadlock", width: 3, height: 2, timeLimit: 30,
    arrows: [
      { id: "left", direction: "right", cells: [[0, 0]] },
      { id: "right", direction: "left", cells: [[2, 0]] },
      { id: "free", direction: "down", cells: [[1, 1]] },
    ],
  };
  assert.equal(solveLevel(level), null);
});

test("every shipped level has a solution that replays using the gameplay rules", async () => {
  const levels = JSON.parse(await readFile(new URL("../levels/levels.json", import.meta.url), "utf8"));
  for (const level of levels) {
    const solution = solveLevel(level);
    assert.ok(solution, level.id);
    let state = createGameState(level);
    for (const id of solution) {
      assert.ok(canExit(state, id), `${level.id}: ${id}`);
      state = moveArrow(state, id);
    }
    assert.equal(state.arrows.length, 0, level.id);
  }
});
