import assert from "node:assert/strict";
import test from "node:test";
import {
  advanceTime,
  canExit,
  continueGame,
  createGameState,
  getArrowIdAt,
  moveArrow,
  pauseGame,
  useFreeze,
  useHint,
} from "../src/game.js";
import { validateLevels } from "../src/levels.js";

function board(...arrows) {
  const level = { levelId: "test", width: 5, height: 3, timeLimit: 42.5, arrows };
  validateLevels([level]);
  return createGameState(level);
}

test("initializes an independent game with a row-major grid and bomb data", () => {
  const level = {
    levelId: "start", width: 3, height: 2, timeLimit: 42.5,
    arrows: [{ arrowId: "a", direction: "up", cells: [[1, 0], [1, 1], [2, 1]], bombCountdown: 7 }],
  };
  const state = createGameState(level);
  assert.equal(state.levelId, level.levelId);
  assert.equal(state.status, "Playing");
  assert.equal(state.hearts, 3);
  assert.equal(state.timeRemaining, 42.5);
  assert.equal(state.freezes, 2);
  assert.equal(state.hints, 0);
  assert.equal(state.frozenFor, 0);
  assert.equal(state.hintId, null);
  assert.deepEqual(state.arrows, level.arrows);
  assert.notEqual(state.arrows[0].cells[0], level.arrows[0].cells[0]);
  assert.deepEqual(state.grid, [[null, "a", null], [null, "a", "a"]]);
  for (const [x, y] of level.arrows[0].cells) {
    assert.equal(getArrowIdAt(state, x, y), "a");
  }
});

test("freeze stops both clocks for ten seconds but allows moves", () => {
  const start = board(
    { arrowId: "a", direction: "up", cells: [[0, 0]] },
    { arrowId: "b", direction: "right", cells: [[2, 1]], bombCountdown: 4 },
  );
  const frozen = useFreeze(start);
  assert.equal(frozen.freezes, 1);
  assert.equal(frozen.frozenFor, 10);
  assert.equal(useFreeze(frozen), frozen);
  const moved = moveArrow(advanceTime(frozen, 6.5), "a");
  assert.equal(moved.arrows.length, 1);
  assert.equal(moved.timeRemaining, start.timeRemaining);
  assert.equal(moved.arrows[0].bombCountdown, 4);

  const paused = pauseGame(moved);
  assert.equal(advanceTime(paused, 12), paused);
  const thawed = advanceTime(continueGame(paused), 4);
  assert.equal(thawed.frozenFor, 0);
  assert.equal(thawed.timeRemaining, start.timeRemaining - 0.5);
  assert.equal(thawed.arrows[0].bombCountdown, 3.5);
  const spent = advanceTime(useFreeze(thawed), 10);
  assert.equal(spent.freezes, 0);
  assert.equal(useFreeze(spent), spent);
});

test("hint skips a blocked soulmate pair and clears only on a successful move", () => {
  const start = board(
    { arrowId: "a", partnerId: "b", direction: "up", cells: [[0, 0]] },
    { arrowId: "b", partnerId: "a", direction: "right", cells: [[2, 1]] },
    { arrowId: "c", direction: "up", cells: [[4, 1]] },
    { arrowId: "d", direction: "down", cells: [[3, 2]] },
  );
  const hinted = useHint({ ...start, hints: 2 });
  assert.equal(hinted.hintId, "c");
  assert.equal(hinted.hints, 1);
  assert.equal(useHint(hinted), hinted);
  const blocked = moveArrow(hinted, "a");
  assert.equal(blocked.hintId, "c");
  const moved = moveArrow(blocked, "d");
  assert.equal(moved.hintId, null);
  const pair = useHint(moveArrow(moved, "c"));
  assert.equal(pair.hintId, "a");
  assert.equal(pair.hints, 0);
  assert.equal(moveArrow(pair, "b").hintId, null);
});

test("boosters ignore paused games, and hints require a move and a charge", () => {
  const trapped = board(
    { arrowId: "a", direction: "right", cells: [[0, 0]] },
    { arrowId: "b", direction: "left", cells: [[2, 0]] },
  );
  const charged = { ...trapped, hints: 1 };
  assert.equal(useHint(charged), charged);
  const start = board({ arrowId: "a", direction: "left", cells: [[0, 0]] });
  const paused = pauseGame({ ...start, hints: 1 });
  assert.equal(useFreeze(paused), paused);
  assert.equal(useHint(paused), paused);
  assert.equal(useHint(start), start);
});

test("ignores empty cells, invalid coordinates and unknown IDs", () => {
  const state = board({ arrowId: "a", direction: "left", cells: [[0, 0]] });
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
    { arrowId: "a", partnerId: "b", direction: "up", cells: [[0, 0]] },
    { arrowId: "b", partnerId: "a", direction: "right", cells: [[2, 1]] },
    { arrowId: "c", direction: "down", cells: [[4, 1]] },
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
      { arrowId: "a", direction, cells: [[2, 1]] },
      { arrowId: "blocker", direction, cells: [edge] },
    );
    assert.equal(canExit(state, "a"), false, direction);
    assert.equal(canExit(state, "blocker"), true, direction);
    assert.equal(canExit(moveArrow(state, "blocker"), "a"), true, direction);
  }
});

test("a bent arrow follows its head and immediately frees all its cells", () => {
  const state = board(
    { arrowId: "a", direction: "right", cells: [[2, 0], [1, 0], [1, 1], [0, 1]], bombCountdown: 8 },
    { arrowId: "b", direction: "left", cells: [[2, 1], [3, 1]] },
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
    { arrowId: "a", direction: "right", cells: [[1, 1], [0, 1]] },
    { arrowId: "b", direction: "up", cells: [[4, 0], [4, 1], [4, 2]] },
  );
  assert.equal(canExit(state, "a"), false);
  assert.equal(canExit(moveArrow(state, "b"), "a"), true);
});

test("the head may enter a tail cell on the step it vacates", () => {
  const cells = [[0, 0], [0, 1], [1, 1], [1, 0]];
  assert.equal(canExit(board({ arrowId: "a", direction: "right", cells }), "a"), true);
  const longer = [...cells, [2, 0]];
  assert.equal(canExit(board({ arrowId: "a", direction: "right", cells: longer }), "a"), false);
});

test("checks later self-collisions and keeps scanning beyond vacated cells", () => {
  const cells = [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0], [3, 0]];
  const arrow = { arrowId: "a", direction: "right", cells };
  assert.equal(canExit(board(arrow), "a"), true);
  assert.equal(canExit(board({ ...arrow, cells: [...cells, [4, 0]] }), "a"), false);
  const blocker = { arrowId: "b", direction: "down", cells: [[4, 0]] };
  assert.equal(canExit(board(arrow, blocker), "a"), false);
});

test("blocked moves cost one heart each and preserve the board until play resumes", () => {
  const start = board(
    { arrowId: "a", direction: "right", cells: [[0, 1]], bombCountdown: 6 },
    { arrowId: "b", direction: "up", cells: [[4, 1]] },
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
  const state = board({ arrowId: "a", direction: "down", cells: [[2, 2], [2, 1]] });
  const next = moveArrow(state, "a");
  assert.deepEqual(next.arrows, []);
  assert.ok(next.grid.flat().every((cell) => cell === null));
  assert.equal(next.status, "Playing");
  assert.equal(next.timeRemaining, state.timeRemaining);
});
