import assert from "node:assert/strict";
import test from "node:test";
import { createExit, exitPath } from "../src/renderer.js";

const bent = {
  direction: "right",
  cells: [[3, 1], [2, 1], [2, 2], [1, 2], [1, 3]],
};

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
