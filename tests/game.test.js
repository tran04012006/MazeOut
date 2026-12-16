import assert from "node:assert/strict";
import test from "node:test";
import { canExit, createGameState, getArrowIdAt, moveArrow } from "../src/game.js";
import { validateLevels } from "../src/levels.js";

function board(...arrows) {
  const level = { id: "test", width: 5, height: 3, timeLimit: 42.5, arrows };
  validateLevels([level]);
  return createGameState(level);
}

test("initializes an independent game with a row-major grid and bomb data", () => {
  const level = {
    id: "start", width: 3, height: 2, timeLimit: 42.5,
    arrows: [{ id: "a", direction: "up", cells: [[1, 0], [1, 1], [2, 1]], bombCountdown: 7 }],
  };
  const state = createGameState(level);
  assert.equal(state.levelId, level.id);
  assert.equal(state.status, "Playing");
  assert.equal(state.hearts, 3);
  assert.equal(state.timeRemaining, 42.5);
  assert.deepEqual(state.arrows, level.arrows);
  assert.notEqual(state.arrows[0].cells[0], level.arrows[0].cells[0]);
  assert.deepEqual(state.grid, [[null, "a", null], [null, "a", "a"]]);
  for (const [x, y] of level.arrows[0].cells) {
    assert.equal(getArrowIdAt(state, x, y), "a");
  }
});

test("ignores empty cells, invalid coordinates and unknown IDs", () => {
  const state = board({ id: "a", direction: "left", cells: [[0, 0]] });
  for (const [x, y] of [[1, 0], [-1, 0], [5, 0], [0, -1], [0, 3], [0.5, 0], ["0", 0]]) {
    const id = getArrowIdAt(state, x, y);
    assert.equal(id, null);
    assert.equal(moveArrow(state, id), state);
  }
  assert.equal(canExit(state, "missing"), false);
  assert.equal(moveArrow(state, "missing"), state);
});

test("either soulmate checks both paths and releases the pair in one move", () => {
  const state = board(
    { id: "a", partnerId: "b", direction: "up", cells: [[0, 0]] },
    { id: "b", partnerId: "a", direction: "right", cells: [[2, 1]] },
    { id: "c", direction: "down", cells: [[4, 1]] },
  );
  for (const id of ["a", "b"]) {
    assert.equal(canExit(state, id), false);
    const blocked = moveArrow(state, id);
    assert.equal(blocked.hearts, state.hearts - 1);
    assert.equal(blocked.grid, state.grid);
    assert.equal(blocked.arrows, state.arrows);
    const cleared = moveArrow(moveArrow(state, "c"), id);
    assert.equal(cleared.arrows.length, 0);
    assert.equal(cleared.hearts, state.hearts);
    assert.equal(getArrowIdAt(cleared, 0, 0), null);
    assert.equal(getArrowIdAt(cleared, 2, 1), null);
  }
});

test("single-cell arrows check the entire path to each edge", () => {
  for (const [direction, edge] of [
    ["up", [2, 0]], ["right", [4, 1]], ["down", [2, 2]], ["left", [0, 1]],
  ]) {
    const state = board(
      { id: "a", direction, cells: [[2, 1]] },
      { id: "blocker", direction, cells: [edge] },
    );
    assert.equal(canExit(state, "a"), false, direction);
    assert.equal(canExit(state, "blocker"), true, direction);
    assert.equal(canExit(moveArrow(state, "blocker"), "a"), true, direction);
  }
});

test("a bent arrow follows its head and immediately frees all its cells", () => {
  const state = board(
    { id: "a", direction: "right", cells: [[2, 0], [1, 0], [1, 1], [0, 1]], bombCountdown: 8 },
    { id: "b", direction: "left", cells: [[2, 1], [3, 1]] },
  );
  const before = structuredClone(state);
  assert.equal(canExit(state, "b"), false);
  const next = moveArrow(state, getArrowIdAt(state, 0, 1));
  assert.deepEqual(state, before);
  assert.deepEqual(next.arrows, [state.arrows[1]]);
  assert.equal(next.hearts, 3);
  for (const [x, y] of state.arrows[0].cells) {
    assert.equal(getArrowIdAt(next, x, y), null);
  }
  assert.equal(getArrowIdAt(next, 3, 1), "b");
  assert.equal(canExit(next, "b"), true);
  assert.equal(moveArrow(next, "a"), next);
});

test("another arrow's body blocks a straight arrow even at the far edge", () => {
  const state = board(
    { id: "a", direction: "right", cells: [[1, 1], [0, 1]] },
    { id: "b", direction: "up", cells: [[4, 0], [4, 1], [4, 2]] },
  );
  assert.equal(canExit(state, "a"), false);
  assert.equal(canExit(moveArrow(state, "b"), "a"), true);
});

test("the head may enter a tail cell on the step it vacates", () => {
  const cells = [[0, 0], [0, 1], [1, 1], [1, 0]];
  assert.equal(canExit(board({ id: "a", direction: "right", cells }), "a"), true);
  const longer = [...cells, [2, 0]];
  assert.equal(canExit(board({ id: "a", direction: "right", cells: longer }), "a"), false);
});

test("checks later self-collisions and keeps scanning beyond vacated cells", () => {
  const cells = [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0], [3, 0]];
  const arrow = { id: "a", direction: "right", cells };
  assert.equal(canExit(board(arrow), "a"), true);
  assert.equal(canExit(board({ ...arrow, cells: [...cells, [4, 0]] }), "a"), false);
  const blocker = { id: "b", direction: "down", cells: [[4, 0]] };
  assert.equal(canExit(board(arrow, blocker), "a"), false);
});

test("blocked moves cost one heart each and preserve the board until play resumes", () => {
  const start = board(
    { id: "a", direction: "right", cells: [[0, 1]], bombCountdown: 6 },
    { id: "b", direction: "up", cells: [[4, 1]] },
  );
  let state = start;
  for (const hearts of [2, 1, 0]) {
    state = moveArrow(state, "a");
    assert.deepEqual(state, { ...start, hearts, status: hearts ? "Playing" : "OutOfHearts" });
  }
  assert.equal(start.hearts, 3);
  assert.equal(moveArrow(state, "a"), state);
  assert.equal(moveArrow(state, "b"), state);
});

test("the final move clears the board without declaring a win before animation ends", () => {
  const state = board({ id: "a", direction: "down", cells: [[2, 2], [2, 1]] });
  const next = moveArrow(state, "a");
  assert.deepEqual(next.arrows, []);
  assert.ok(next.grid.flat().every((cell) => cell === null));
  assert.equal(next.status, "Playing");
  assert.equal(next.timeRemaining, state.timeRemaining);
});
