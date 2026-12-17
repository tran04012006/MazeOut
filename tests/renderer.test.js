import assert from "node:assert/strict";
import test from "node:test";
import { getHintPath } from "../src/powerup-effects.js";
import { createExit, exitPath } from "../src/renderer.js";

const bent = {
  direction: "right",
  cells: [[3, 1], [2, 1], [2, 2], [1, 2], [1, 3]],
};

test("hint travels from the desktop button center to the first cell of a bent arrow", () => {
  const button = { left: 1100, top: 690, width: 160, height: 44, right: 1260 };
  const board = { left: 320, top: 120, width: 640, height: 480, right: 960 };
  const path = getHintPath(button, board, { width: 8, height: 6 }, bent);
  assert.deepEqual(path.start, { x: 1180, y: 712 });
  assert.deepEqual(path.end, { x: 600, y: 240 });
  assert.deepEqual(path.control, { x: 960, y: 396 });
});

test("hint follows the portrait layout and keeps the curve inside the right edge", () => {
  const button = { left: 196, top: 738, width: 140, height: 44, right: 336 };
  const board = { left: 16, top: 195, width: 360, height: 270, right: 376 };
  const arrow = { cells: [[7, 5]] };
  const path = getHintPath(button, board, { width: 8, height: 6 }, arrow);
  assert.deepEqual(path.start, { x: 266, y: 760 });
  assert.deepEqual(path.end, { x: 353.5, y: 442.5 });
  assert.equal(path.control.x, board.right);
});

test("the head extends straight while the tail follows each bend", () => {
  assert.deepEqual(exitPath(bent, 0), bent.cells);
  assert.deepEqual(exitPath(bent, 0.5), [
    [3.5, 1], [3, 1], [2, 1], [2, 2], [1, 2], [1, 2.5],
  ]);
  assert.deepEqual(exitPath(bent, 1), [[4, 1], [3, 1], [2, 1], [2, 2], [1, 2]]);
  assert.deepEqual(exitPath(bent, 1.25), [[4.25, 1], [3, 1], [2, 1], [2, 2], [1.25, 2]]);
  assert.deepEqual(exitPath(bent, 4), [[7, 1], [3, 1]]);
  assert.deepEqual(exitPath(bent, 5.5), [[8.5, 1], [4.5, 1]]);
});

test("the path stays axis-aligned and preserves its length through every turn", () => {
  const original = structuredClone(bent);
  for (let distance = 0; distance <= 9; distance += 0.125) {
    const path = exitPath(bent, distance);
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i];
      const [px, py] = path[i - 1];
      assert.ok(x === px || y === py);
      length += Math.abs(x - px) + Math.abs(y - py);
    }
    assert.equal(length, bent.cells.length - 1);
  }
  assert.deepEqual(bent, original);
});

test("single-cell arrows clear the correct edge including their shaft", () => {
  const board = { width: 8, height: 5 };
  for (const direction of ["up", "right", "down", "left"]) {
    const arrow = { direction, cells: [[2, 1]], bombCountdown: 8 };
    const exit = createExit(arrow, board, 100);
    assert.equal(exit.arrow.bombCountdown, undefined);
    assert.equal(arrow.bombCountdown, 8);
    const [[x, y]] = exitPath(arrow, exit.distance);
    if (direction === "up") assert.ok(y < -0.9 && x === 2);
    if (direction === "right") assert.ok(x > 7.9 && y === 1);
    if (direction === "down") assert.ok(y > 4.9 && x === 2);
    if (direction === "left") assert.ok(x < -0.9 && y === 1);
  }
});
