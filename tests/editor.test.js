import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  advancePlaytest, editLevel, exportJSON, extendPath, linkPartner, makeArrow, parseLevels,
} from "../editor/editor.js";
import { createGameState, getArrowIdAt, moveArrow } from "../src/game.js";
import { analyzeLevel } from "../src/solver.js";

const board = {
  levelId: 1, width: 5, height: 3, timeLimit: 20,
  arrows: [makeArrow("a", [[1, 0], [0, 0]]), makeArrow("b", [[3, 0], [4, 0]])],
};

test("drawing fills missing cells, retraces turns and stores the head first", () => {
  const path = [[0, 2]];
  extendPath(path, { x: 3, y: 2 });
  extendPath(path, { x: 2, y: 2 });
  extendPath(path, { x: 2, y: 0 });
  assert.deepEqual(makeArrow("c", path), {
    arrowId: "c", direction: "up", cells: [[2, 0], [2, 1], [2, 2], [1, 2], [0, 2]],
  });
  assert.deepEqual(path[0], [0, 2]);
  assert.equal(makeArrow("d", [[1, 0], [1, 1]]).direction, "down");
  assert.equal(board.arrows[0].direction, "left");
  assert.equal(board.arrows[1].direction, "right");
  assert.equal(makeArrow("e", [[0, 0]]).direction, "right");
});

test("overlapping paths, self-intersections and unsafe resizes leave the draft intact", () => {
  const before = structuredClone(board);
  for (const path of [[[2, 0], [3, 0]], [[1, 1], [1, 2], [2, 2], [2, 1], [1, 1]]]) {
    assert.throws(() => editLevel(board, (draft) => draft.arrows.push(makeArrow("c", path))), /overlap/);
  }
  assert.throws(() => editLevel(board, (draft) => draft.width = 4), /out of bounds/);
  assert.throws(() => editLevel(board, (draft) => draft.timeLimit = 0), /positive/);
  assert.deepEqual(board, before);
});

test("paired arrows move together in a separate play state and deleting one frees its partner", () => {
  const paired = editLevel(board, ({ arrows }) => linkPartner(arrows, arrows[0], "b"));
  assert.equal(analyzeLevel(paired).minimumMoves, 1);
  const game = createGameState(paired);
  assert.equal(getArrowIdAt(game, 1, 0), "a");
  assert.equal(moveArrow(game, "a").arrows.length, 0);
  assert.equal(paired.arrows.length, 2);
  assert.throws(() => editLevel(paired, ({ arrows }) => arrows[0].bombCountdown = 2), /cannot be a bomb/);
  const single = editLevel(paired, ({ arrows }) => {
    linkPartner(arrows, arrows[0], null);
    arrows.shift();
    arrows[0].bombCountdown = 5;
  });
  assert.equal(single.arrows[0].partnerId, undefined);
  assert.equal(single.arrows[0].bombCountdown, 5);
  assert.equal(paired.arrows[1].partnerId, "a");
});

test("an empty draft can be edited but cannot be exported or imported as a finished level", () => {
  const empty = editLevel(board, (draft) => draft.arrows = []);
  assert.throws(() => exportJSON([empty], true), /at least one arrow/);
  assert.throws(() => parseLevels(JSON.stringify(empty)), /at least one arrow/);
  assert.throws(() => parseLevels(JSON.stringify([board, board])), /duplicate ID/);
  assert.throws(() => parseLevels("{"), SyntaxError);
});

test("playtest uses bomb events and stops the clock at the last exit without changing the draft", () => {
  const draft = editLevel(board, ({ arrows }) => arrows[0].bombCountdown = 1);
  const play = { state: createGameState(draft), now: 0, exits: [], blasts: new Map() };
  advancePlaytest(play, 1200);
  assert.equal(play.blasts.get("a"), 1200);
  assert.equal(play.state.hearts, 2);
  assert.equal(draft.arrows[0].bombCountdown, 1);
  play.state = moveArrow(moveArrow(play.state, "a"), "b");
  play.exits.push({ start: 1200, duration: 500 });
  advancePlaytest(play, 1500);
  assert.equal(play.state.status, "Playing");
  advancePlaytest(play, 25000);
  assert.equal(play.state.status, "GameCompleted");
  assert.equal(play.state.timeRemaining, 18.3);
  assert.equal(draft.arrows.length, 2);
});

test("single and collection exports preserve existing game levels, IDs and metadata", async () => {
  const text = await readFile(new URL("../levels/levels.json", import.meta.url), "utf8");
  const levels = parseLevels(text);
  assert.deepEqual(parseLevels(exportJSON(levels, false)), JSON.parse(text));
  for (const level of levels) {
    const json = exportJSON([level], true);
    assert.deepEqual(JSON.parse(json), level);
    assert.deepEqual(parseLevels(json), [level]);
  }
});
