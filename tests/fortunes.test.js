import assert from "node:assert/strict";
import test from "node:test";
import { createFortuneDeck } from "../src/fortunes.js";
import { nextTellerState } from "../src/teller.js";
import { advanceTime, continueGame, createGameState, finishLevel, moveArrow } from "../src/game.js";

const cards = ["first", "second"].map((levelId) => ({ levelId }));

test("the teller encourages retries, blesses wins and returns to the waiting pose", () => {
  let state = "IDLE";
  for (const [event, pose] of [
    ["play", "THINKING"], ["lose", "ENCOURAGING"], ["play", "THINKING"],
    ["win", "BLESSING"], ["wait", "IDLE"], ["play", "THINKING"],
    ["finale", "BLESSING"],
  ]) {
    state = nextTellerState(state, event);
    assert.equal(state, pose);
  }
  assert.equal(nextTellerState("IDLE", "finale"), "BLESSING");
});

function testStorage() {
  const data = new Map();
  return { getItem: data.get.bind(data), setItem: data.set.bind(data) };
}

test("a card stays selected through timeout, continue, reload and restart", () => {
  const storage = testStorage();
  const deck = createFortuneDeck(cards, storage);
  assert.equal(deck.select("missing"), false);
  assert.equal(deck.select("second"), true);
  assert.equal(deck.select("first"), false);
  const level = {
    id: "second", width: 1, height: 1, timeLimit: 10,
    arrows: [{ id: "a", direction: "up", cells: [[0, 0]] }],
  };
  const loss = advanceTime(createGameState(level), 10);
  assert.equal(deck.finish(loss), null);
  assert.equal(deck.finish(continueGame(loss)), null);
  const restored = createFortuneDeck(cards, storage);
  assert.equal(restored.selected, cards[1]);
  const restarted = createGameState(level);
  assert.equal(restored.finish(finishLevel(moveArrow(restarted, "a"), false)), cards[1]);
  assert.equal(restored.selected, null);
  assert.equal(restored.select("second"), false);
  assert.equal(restored.select("first"), true);
});

test("only a win on the selected card counts and the final unlock persists", () => {
  const storage = testStorage();
  const deck = createFortuneDeck(cards, storage);
  const won = { levelId: "first", status: "GameCompleted" };
  deck.select("second");
  assert.equal(deck.finish(won), null);
  assert.equal(deck.finish({ ...won, levelId: "second" }), cards[1]);
  assert.equal(deck.finished, false);
  deck.select("first");
  assert.equal(deck.finish(won), cards[0]);
  assert.equal(deck.finish(won), null);
  const restored = createFortuneDeck(cards, storage);
  assert.equal(restored.finished, true);
  assert.equal(restored.count, cards.length);
  assert.equal(restored.select("second"), false);
});
