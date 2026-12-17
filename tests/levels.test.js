import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { loadLevels, nextArrowIntroduction, validateLevels } from "../src/levels.js";

function level(id = "test") {
  return {
    id,
    width: 5,
    height: 3,
    timeLimit: 30,
    arrows: [{ id: "a", direction: "up", cells: [[0, 0]] }],
  };
}

test("loads the sample relative to the module and validates it", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.href, new URL("../levels/levels.json", import.meta.url).href);
    return new Response(await readFile(url));
  });
  const levels = await loadLevels();
  assert.equal(levels[0].id, "open-lanes");
  assert.equal(levels[0].arrows.length, 5);
});

test("loads any number of levels in file order with independent boards", async (t) => {
  const data = Array.from({ length: 7 }, (_, i) => level(`board-${i}`));
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  assert.deepEqual(await loadLevels(), data);
});

test("introduces unfamiliar types in board order and skips acknowledged lessons on restart", () => {
  const arrows = [
    { id: "a", partnerId: "b" }, { id: "b", partnerId: "a" },
    { id: "c" }, { id: "d", bombCountdown: 10 },
  ];
  const seen = new Set(["normal"]);
  assert.equal(nextArrowIntroduction(arrows, seen), "soulmate");
  seen.add("soulmate");
  assert.equal(nextArrowIntroduction(arrows, seen), "bomb");
  seen.add("bomb");
  assert.equal(nextArrowIntroduction(structuredClone(arrows), seen), null);
  assert.equal(nextArrowIntroduction([{ id: "c" }], new Set()), "normal");
});

test("reports HTTP errors", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  await assert.rejects(loadLevels(), /HTTP 404/);
});

test("rejects malformed JSON", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("["));
  await assert.rejects(loadLevels(), SyntaxError);
});

test("validates downloaded levels before returning them", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json([level(), level()]));
  await assert.rejects(loadLevels(), /duplicate ID/);
});

test("preserves head-to-tail order for straight, L-shaped and multi-bend arrows", () => {
  const board = level();
  board.arrows.push(
    { id: "b", direction: "right", cells: [[2, 0], [1, 0]] },
    { id: "c", direction: "down", cells: [[4, 1], [4, 0], [3, 0]] },
    { id: "d", direction: "left", cells: [[0, 2], [1, 2], [1, 1], [2, 1]], bombCountdown: 10 },
  );
  const original = structuredClone(board);
  validateLevels([board]);
  assert.deepEqual(board, original);
});

test("rejects missing levels, arrows and IDs", () => {
  for (const data of [null, {}, []]) {
    assert.throws(() => validateLevels(data), /at least one level/);
  }
  for (const arrows of [undefined, {}, []]) {
    assert.throws(() => validateLevels([{ ...level(), arrows }]), /at least one arrow/);
  }
  for (const id of [undefined, 1, "", " "]) {
    assert.throws(() => validateLevels([{ ...level(), id }]), /string ID/);
    assert.throws(() => validateLevels([{ ...level(), arrows: [{ id }] }]), /string ID/);
  }
});

test("rejects duplicate arrow IDs within a level", () => {
  const board = level();
  board.arrows.push({ id: "a", direction: "left", cells: [[1, 0]] });
  assert.throws(() => validateLevels([board]), /duplicate ID/);
});

test("rejects invalid dimensions and time limits", () => {
  for (const size of [0, -1, 1.5, "3", undefined]) {
    assert.throws(() => validateLevels([{ ...level(), width: size }]), /width/);
    assert.throws(() => validateLevels([{ ...level(), height: size }]), /height/);
  }
  for (const timeLimit of [undefined, null, 0, -1, "30", Infinity, NaN]) {
    assert.throws(() => validateLevels([{ ...level(), timeLimit }]), /timeLimit/);
  }
});

test("rejects invalid bomb countdowns and directions", () => {
  const board = level();
  for (const bombCountdown of [null, 0, -1, "10", Infinity, NaN]) {
    board.arrows[0].bombCountdown = bombCountdown;
    assert.throws(() => validateLevels([board]), /bombCountdown/);
  }
  delete board.arrows[0].bombCountdown;
  for (const direction of [undefined, "diagonal", "UP", 1]) {
    board.arrows[0].direction = direction;
    assert.throws(() => validateLevels([board]), /direction/);
  }
});

test("requires two reciprocal non-bomb partners with compatible exit paths", () => {
  const board = level();
  const [a] = board.arrows;
  const b = { id: "b", direction: "right", cells: [[1, 0]] };
  board.arrows.push(b);
  for (const invalid of [null, "missing", "a", "b"]) {
    a.partnerId = invalid;
    assert.throws(() => validateLevels([board]), /partner/);
  }
  b.partnerId = "a";
  validateLevels([board]);
  a.bombCountdown = 10;
  assert.throws(() => validateLevels([board]), /bomb/);
  delete a.bombCountdown;
  a.direction = "right";
  assert.throws(() => validateLevels([board]), /exit together/);
});

test("rejects empty or malformed cells and all four out-of-bounds edges", () => {
  const board = level();
  for (const cells of [undefined, [], {}, [null], [[0]], [[0, 0, 0]], [[1.5, 1]], [["0", 0]]]) {
    board.arrows[0].cells = cells;
    assert.throws(() => validateLevels([board]), /at least one cell|integer pairs/);
  }
  for (const cell of [[-1, 0], [0, -1], [5, 0], [0, 3]]) {
    board.arrows[0].cells = [cell];
    assert.throws(() => validateLevels([board]), /out of bounds/);
  }
});

test("rejects gaps and diagonal steps, including after a valid segment", () => {
  const board = level();
  for (const end of [[3, 0], [2, 1]]) {
    board.arrows[0].cells = [[0, 0], [1, 0], end];
    assert.throws(() => validateLevels([board]), /contiguous/);
  }
});

test("rejects overlapping cells within and between arrows", () => {
  const board = level();
  board.arrows[0].cells = [[0, 0], [0, 1], [0, 0]];
  assert.throws(() => validateLevels([board]), /overlaps/);
  board.arrows[0].cells.pop();
  board.arrows.push({ id: "b", direction: "right", cells: [[1, 1], [0, 1]] });
  assert.throws(() => validateLevels([board]), /overlaps/);
});
