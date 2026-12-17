import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { canExit, createGameState, moveArrow } from "../src/game.js";
import {
  analyzeLevel,
  chooseBombPriorityMove,
  getAvailableMoves,
  getMoveIds,
  solveLevel,
} from "../src/solver.js";

test("removes a blocker before the arrow it unlocks", () => {
  const level = {
    levelId: "dependency", width: 3, height: 2, timeLimit: 30,
    arrows: [
      { arrowId: "bent", direction: "right", cells: [[0, 0], [0, 1]] },
      { arrowId: "bomb", direction: "up", cells: [[2, 0]], bombCountdown: 5 },
    ],
  };
  const original = structuredClone(level);
  assert.deepEqual(solveLevel(level), ["bomb", "bent"]);
  assert.deepEqual(level, original);
});

test("returns null for a deadlock even after an independent arrow exits", () => {
  const level = {
    levelId: "deadlock", width: 3, height: 2, timeLimit: 30,
    arrows: [
      { arrowId: "left", direction: "right", cells: [[0, 0]] },
      { arrowId: "right", direction: "left", cells: [[2, 0]] },
      { arrowId: "free", direction: "down", cells: [[1, 1]] },
    ],
  };
  assert.equal(solveLevel(level), null);
  assert.deepEqual(analyzeLevel(level), {
    solvable: false,
    initialMoves: 1,
    totalMoves: 3,
    initialMovesRatio: 1 / 3,
    averageAvailableMoves: null,
    minimumAvailableMoves: null,
    forcedMovesCount: null,
    minimumMoves: null,
    dependencyDepth: null,
    waves: [["free"]],
  });
});

test("waves only include moves available at the beginning of each wave", () => {
  const level = {
    levelId: "waves", width: 3, height: 3, timeLimit: 30,
    arrows: [
      { arrowId: "A", direction: "right", cells: [[2, 1]] },
      { arrowId: "B", direction: "left", cells: [[0, 0]] },
      { arrowId: "C", direction: "right", cells: [[1, 1]] },
      { arrowId: "D", direction: "down", cells: [[1, 0]] },
      { arrowId: "E", direction: "right", cells: [[0, 1]] },
    ],
  };
  assert.deepEqual(analyzeLevel(level), {
    solvable: true,
    initialMoves: 2,
    totalMoves: 5,
    initialMovesRatio: 2 / 5,
    averageAvailableMoves: (2 + 2 + 1 + 2 + 1) / 5,
    minimumAvailableMoves: 1,
    forcedMovesCount: 1,
    minimumMoves: 5,
    dependencyDepth: 2,
    waves: [["A", "B"], ["C"], ["D", "E"]],
  });
});

test("an empty board has zero move metrics", () => {
  const analysis = analyzeLevel({ width: 1, height: 1, timeLimit: 10, arrows: [] });
  assert.equal(analysis.totalMoves, 0);
  assert.equal(analysis.initialMovesRatio, 0);
  assert.equal(analysis.averageAvailableMoves, 0);
  assert.equal(analysis.minimumAvailableMoves, 0);
  assert.equal(analysis.forcedMovesCount, 0);
});

test("the final Soulmate pair counts as one remaining group and is excluded", () => {
  const level = {
    levelId: "pair", width: 3, height: 1, timeLimit: 30,
    arrows: [
      { arrowId: "a", partnerId: "b", direction: "up", cells: [[1, 0]] },
      { arrowId: "b", partnerId: "a", direction: "up", cells: [[2, 0]] },
    ],
  };
  const pairOnly = analyzeLevel(level);
  assert.equal(pairOnly.minimumAvailableMoves, 0);
  assert.equal(pairOnly.forcedMovesCount, 0);

  level.arrows.unshift({ arrowId: "free", direction: "up", cells: [[0, 0]] });
  const twoChoices = analyzeLevel(level);
  assert.equal(twoChoices.minimumAvailableMoves, 2);
  assert.equal(twoChoices.forcedMovesCount, 0);
  assert.equal(twoChoices.averageAvailableMoves, 1.5);
});

test("prioritizes the earliest bomb through both halves of a Soulmate blocker", () => {
  const level = {
    levelId: "priority", width: 4, height: 3, timeLimit: 30,
    arrows: [
      { arrowId: "later", direction: "down", cells: [[3, 2]], bombCountdown: 10 },
      { arrowId: "urgent", direction: "right", cells: [[0, 0]], bombCountdown: 4 },
      { arrowId: "z", partnerId: "a", direction: "up", cells: [[1, 0]] },
      { arrowId: "a", partnerId: "z", direction: "right", cells: [[1, 1]] },
      { arrowId: "key", direction: "up", cells: [[2, 1]] },
    ],
  };
  let state = createGameState(level);
  assert.deepEqual(getMoveIds(state), ["later", "urgent", "a", "key"]);
  assert.deepEqual(getAvailableMoves(state), ["later", "key"]);
  const analysis = analyzeLevel(level);
  assert.equal(analysis.minimumMoves, 4);
  assert.equal(analysis.totalMoves, 4);
  assert.equal(analysis.initialMovesRatio, 2 / 4);
  assert.equal(analysis.averageAvailableMoves, (2 + 1 + 1 + 1) / 4);
  assert.equal(analysis.minimumAvailableMoves, 1);
  assert.equal(analysis.forcedMovesCount, 2);
  for (const id of ["key", "a", "urgent", "later"]) {
    assert.equal(chooseBombPriorityMove(state), id);
    state = moveArrow(state, id);
  }
  assert.equal(chooseBombPriorityMove(state), null);
});

test("skips cyclic bomb dependencies and falls back to a legal move", () => {
  const state = createGameState({
    levelId: "cycle", width: 3, height: 2, timeLimit: 10,
    arrows: [
      { arrowId: "bomb", direction: "right", cells: [[0, 0]], bombCountdown: 1 },
      { arrowId: "other", direction: "left", cells: [[2, 0]] },
      { arrowId: "free", direction: "down", cells: [[1, 1]] },
    ],
  });
  assert.equal(chooseBombPriorityMove(state), "free");
  assert.equal(chooseBombPriorityMove(moveArrow(state, "free")), null);
});

test("every shipped level has a solution that replays using the gameplay rules", async () => {
  const levels = JSON.parse(await readFile(new URL("../levels/levels.json", import.meta.url), "utf8"));
  for (const level of levels) {
    const solution = solveLevel(level);
    assert.ok(solution, level.levelId);
    let state = createGameState(level);
    for (const id of solution) {
      assert.ok(canExit(state, id), `${level.levelId}: ${id}`);
      state = moveArrow(state, id);
    }
    assert.equal(state.arrows.length, 0, level.levelId);
  }
});
