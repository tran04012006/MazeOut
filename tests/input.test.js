import assert from "node:assert/strict";
import test from "node:test";
import { bindBoardInput, pointerToCell } from "../src/input.js";

const rect = { left: 13.5, top: 42.25, width: 400, height: 300 };
const board = { width: 8, height: 6 };

test("maps CSS pixels to cells on a rectangular board with a fractional offset", () => {
  const cell = (clientX, clientY) => pointerToCell({ clientX, clientY }, rect, board);
  assert.deepEqual(cell(13.5, 42.25), { x: 0, y: 0 });
  assert.deepEqual(cell(63.49, 92.24), { x: 0, y: 0 });
  assert.deepEqual(cell(63.5, 92.25), { x: 1, y: 1 });
  assert.deepEqual(cell(413.49, 342.24), { x: 7, y: 5 });
  for (const [x, y] of [[13.49, 43], [14, 42.24], [413.5, 43], [14, 342.25]]) {
    assert.equal(cell(x, y), null);
  }
});

function setup() {
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => rect;
  canvas.setPointerCapture = () => {};
  const selections = [];
  const resetInput = bindBoardInput(canvas, () => board, (x, y) => selections.push([x, y]));

  function send(type, overrides = {}) {
    canvas.dispatchEvent(Object.assign(new Event(type), {
      pointerId: 1, isPrimary: true, button: 0, clientX: 120, clientY: 100,
      ...overrides,
    }));
  }
  return { selections, send, resetInput };
}

test("a press started before a restart or dialog cannot select on release", () => {
  const { selections, send, resetInput } = setup();
  send("pointerdown");
  resetInput();
  send("pointerup");
  assert.deepEqual(selections, []);
  send("pointerdown");
  send("pointerup");
  assert.deepEqual(selections, [[2, 1]]);
});

test("selects once on release in the same cell and accepts the next press", () => {
  const { selections, send } = setup();
  send("pointerdown");
  assert.deepEqual(selections, []);
  send("pointerup", { clientX: 130 });
  send("pointerup");
  send("pointerdown");
  send("pointerup");
  assert.deepEqual(selections, [[2, 1], [2, 1]]);
});

test("ignores secondary buttons and unrelated pointers", () => {
  const { selections, send } = setup();
  for (const options of [{ button: 1 }, { button: 2 }, { isPrimary: false }]) {
    send("pointerdown", options);
    send("pointerup");
  }
  send("pointerdown");
  send("pointerup", { pointerId: 2 });
  send("pointercancel", { pointerId: 2 });
  assert.deepEqual(selections, []);
  send("pointerup");
  assert.deepEqual(selections, [[2, 1]]);
});

test("dragging to another cell, leaving the board or losing capture cancels the press", () => {
  const { selections, send } = setup();
  for (const clientX of [200, 500]) {
    send("pointerdown");
    send("pointerup", { clientX });
  }
  for (const type of ["pointercancel", "lostpointercapture"]) {
    send("pointerdown");
    send(type);
    send("pointerup");
  }
  assert.deepEqual(selections, []);
  send("pointerdown");
  send("pointerup");
  assert.deepEqual(selections, [[2, 1]]);
});
