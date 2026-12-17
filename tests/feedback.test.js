import assert from "node:assert/strict";
import test from "node:test";
import { createFeedbackTracker } from "../src/feedback.js";

test("eight consecutive successes fit a rolling, inclusive five-second window", () => {
  const select = createFeedbackTracker();
  for (const time of [0, 1000, 1500, 2000, 2500, 3500, 4000, 5001]) {
    assert.equal(select(true, time), null);
  }
  assert.equal(select(true, 6000), "streak");
});

test("a blocked selection breaks the streak but does not restart the comeback clock", () => {
  const select = createFeedbackTracker({ streakLength: 5 });
  for (const time of [0, 100, 200, 300]) select(true, time);
  select(false, 400);
  assert.equal(select(true, 500), null);
  select(false, 10000);
  assert.equal(select(true, 10500), "comeback");
});

test("the third mistake counts across successful selections and resets for a new board", () => {
  const select = createFeedbackTracker();
  for (const time of [100, 200]) assert.equal(select(false, time), null);
  assert.equal(select(true, 400), null);
  assert.equal(select(false, 500), "encouragement");
  const restart = createFeedbackTracker();
  assert.equal(restart(false, 100), null);
  assert.equal(restart(true, 10000), "comeback");
});

test("all messages share one cooldown while selections still count", () => {
  const select = createFeedbackTracker();
  assert.equal(select(true, 10000), "comeback");
  for (const time of [10500, 11000, 11500, 12000, 12500, 13000, 14999]) {
    assert.equal(select(true, time), null);
  }
  assert.equal(select(true, 15000), "streak");
});
