import assert from "node:assert/strict";
import test from "node:test";
import { createWallet } from "../src/coins.js";
import {
  advanceTime,
  continueGame,
  createGameState,
  finishLevel,
  moveArrow,
  pauseGame,
} from "../src/game.js";

const level = {
  levelId: "timers",
  width: 4,
  height: 2,
  timeLimit: 10,
  arrows: [
    { arrowId: "a", direction: "up", cells: [[0, 0]], bombCountdown: 2 },
    { arrowId: "b", direction: "up", cells: [[1, 0]], bombCountdown: 5 },
    { arrowId: "c", direction: "up", cells: [[2, 0]], bombCountdown: 3 },
    { arrowId: "d", direction: "up", cells: [[3, 0]], bombCountdown: 7 },
  ],
};

test("pause freezes the board and timers, and Resume restores the same play state", () => {
  const playing = moveArrow(advanceTime(createGameState(level), 2.5), "b");
  const paused = pauseGame(playing);
  assert.equal(paused.status, "Paused");
  assert.equal(advanceTime(paused, 60), paused);
  assert.equal(moveArrow(paused, "c"), paused);
  assert.equal(pauseGame(paused), paused);
  assert.deepEqual(continueGame(paused), playing);
  assert.equal(advanceTime(continueGame(paused), 0.5).hearts, 1);
});

test("pause cannot replace a loss or a completed game", () => {
  const lost = advanceTime(createGameState(level), 10);
  assert.equal(pauseGame(lost), lost);
  const single = createGameState({ ...level, arrows: [level.arrows[0]] });
  const exiting = moveArrow(single, "a");
  const paused = pauseGame(exiting);
  assert.equal(finishLevel(paused, false), paused);
  const won = finishLevel(continueGame(paused), false);
  assert.equal(won.status, "GameCompleted");
  assert.equal(pauseGame(won), won);
});

test("bombs count down independently, explode and restart their countdown", () => {
  const start = createGameState(level);
  const before = advanceTime(start, 1.5);
  assert.equal(before.timeRemaining, 8.5);
  assert.equal(before.arrows[0].bombCountdown, 0.5);
  assert.equal(before.hearts, 3);
  const after = advanceTime(before, 0.5);
  assert.equal(after.hearts, 2);
  assert.equal(after.arrows[0].bombCountdown, 2);
  assert.equal(after.grid[0][0], "a");
  assert.equal(advanceTime(after, 0.25).hearts, 2);
  const again = advanceTime(advanceTime(after, 1), 1);
  assert.equal(again.hearts, 0);
  assert.equal(again.arrows[0].bombCountdown, 2);
  assert.equal(start.arrows[0].bombCountdown, 2);
  assert.deepEqual(createGameState(level), start);
});

test("a bomb removed before its deadline costs no heart", () => {
  const state = moveArrow(advanceTime(createGameState(level), 1), "a");
  const next = advanceTime(state, 1.5);
  assert.equal(next.hearts, 3);
  assert.equal(next.arrows.length, 3);
});

test("a long frame stops when the last heart is lost and resumes from that instant", () => {
  const lost = advanceTime(createGameState(level), 20);
  assert.equal(lost.status, "OutOfHearts");
  assert.equal(lost.hearts, 0);
  assert.equal(lost.timeRemaining, 6);
  assert.equal(lost.arrows[3].bombCountdown, 3);
  assert.equal(advanceTime(lost, 10), lost);
  assert.equal(moveArrow(lost, "d"), lost);
  const resumed = continueGame(lost);
  assert.deepEqual(resumed, { ...lost, status: "Playing", hearts: 1 });
  assert.equal(advanceTime(resumed, 2).status, "OutOfHearts");
});

test("timeout freezes the board and Continue restores 30 seconds with the same hearts", () => {
  const state = createGameState({ ...level, timeLimit: 2.5 });
  const lost = advanceTime(state, 12);
  assert.equal(lost.status, "TimeOut");
  assert.equal(lost.timeRemaining, 0);
  assert.equal(lost.hearts, 2);
  assert.equal(lost.arrows[2].bombCountdown, 0.5);
  assert.equal(advanceTime(lost, 12), lost);
  assert.equal(moveArrow(lost, "a"), lost);
  const resumed = continueGame(lost);
  assert.deepEqual(resumed, { ...lost, status: "Playing", timeRemaining: 30 });
  assert.equal(advanceTime(resumed, 0.5).hearts, 1);
});

test("simultaneous bomb and timer losses never resume with zero time or hearts", () => {
  const arrows = level.arrows.map((arrow) => ({ ...arrow, bombCountdown: 1 }));
  const lost = advanceTime(
    createGameState({ ...level, arrows, timeLimit: 1 }),
    1,
  );
  assert.equal(lost.hearts, 0);
  assert.equal(lost.status, "OutOfHearts");
  assert.ok(lost.arrows.every((arrow) => arrow.bombCountdown === 1));
  const timedOut = continueGame(lost);
  assert.equal(timedOut.status, "TimeOut");
  assert.equal(timedOut.hearts, 1);
  const resumed = continueGame(timedOut);
  assert.equal(resumed.status, "Playing");
  assert.equal(resumed.timeRemaining, 30);
});

test("completion requires a cleared, active board and distinguishes the final level", () => {
  const start = createGameState({ ...level, arrows: [level.arrows[0]] });
  assert.equal(finishLevel(start, true), start);
  assert.equal(continueGame(start), start);
  const exiting = moveArrow(start, "a");
  const timedOut = advanceTime(exiting, 10);
  assert.equal(finishLevel(timedOut, false), timedOut);
  for (const hasNext of [true, false]) {
    const won = finishLevel(continueGame(timedOut), hasNext);
    assert.equal(won.status, hasNext ? "LevelCompleted" : "GameCompleted");
    assert.equal(advanceTime(won, 20), won);
    assert.equal(continueGame(won), won);
  }
});

function winRound(hasNext = true) {
  const state = createGameState({ ...level, arrows: [level.arrows[0]] });
  return finishLevel(moveArrow(state, "a"), hasNext);
}

test("each completed round earns ten coins once, including replays and chapter wins", () => {
  const wallet = createWallet({});
  const state = createGameState(level);
  assert.equal(wallet.reward(state), false);
  assert.equal(wallet.reward(pauseGame(state)), false);
  assert.equal(wallet.reward(advanceTime(state, 10)), false);
  assert.equal(wallet.balance, 0);
  const won = winRound();
  assert.equal(wallet.reward(won), true);
  assert.equal(wallet.reward(won), false);
  assert.equal(wallet.balance, 10);
  wallet.reward(winRound());
  wallet.reward(winRound(false));
  assert.equal(wallet.balance, 30);
});

function walletStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
  };
}

test("paid freezes survive reload, are used last and cost twenty only once", () => {
  const storage = walletStorage();
  const wallet = createWallet(storage);
  const start = createGameState(level);
  const empty = { ...start, freezes: 0 };
  wallet.reward(winRound());
  assert.equal(wallet.useOrBuy(empty, "freezes"), empty);
  assert.equal(wallet.balance, 10);
  assert.equal(wallet.count(empty, "freezes"), 0);
  wallet.reward(winRound());
  wallet.reward(winRound());
  wallet.reward(winRound());
  wallet.useOrBuy(pauseGame(empty), "freezes");
  assert.equal(wallet.balance, 40);
  assert.equal(wallet.useOrBuy(empty, "freezes"), empty);
  assert.equal(wallet.balance, 20);
  assert.equal(wallet.count(empty, "freezes"), 1);

  const restored = createWallet(storage);
  assert.equal(restored.balance, 20);
  assert.equal(restored.count(start, "freezes"), start.freezes + 1);
  const free = restored.useOrBuy(start, "freezes");
  assert.equal(free.freezes, start.freezes - 1);
  assert.equal(restored.count(empty, "freezes"), 1);
  const paid = restored.useOrBuy(empty, "freezes");
  assert.equal(paid.freezes, 0);
  assert.equal(paid.frozenFor, free.frozenFor);
  assert.equal(restored.useOrBuy(paid, "freezes"), paid);
  assert.equal(restored.balance, 20);
  assert.equal(createWallet(storage).count(empty, "freezes"), 0);
});

test("two shared hints persist across restarts, levels and reloads until purchased", () => {
  const storage = walletStorage();
  const wallet = createWallet(storage);
  const first = createGameState(level);
  assert.equal(wallet.count(first, "hints"), 2);
  const hinted = wallet.useOrBuy(first, "hints");
  assert.equal(hinted.hintId, "a");
  assert.equal(wallet.useOrBuy(hinted, "hints"), hinted);
  assert.equal(wallet.count(createGameState(level), "hints"), 1);

  wallet.reward(winRound());
  const next = createGameState({ ...level, levelId: "next" });
  const restored = createWallet(storage);
  assert.equal(restored.count(next, "hints"), 1);
  restored.useOrBuy(next, "hints");
  assert.equal(restored.count(first, "hints"), 0);
  assert.equal(restored.useOrBuy(first, "hints"), first);
  assert.equal(restored.balance, 10);

  restored.reward(winRound(false));
  const empty = createWallet(storage);
  assert.equal(empty.count(next, "hints"), 0);
  assert.equal(empty.useOrBuy(next, "hints"), next);
  assert.equal(empty.balance, 0);
  assert.equal(empty.count(next, "hints"), 1);
  const bought = createWallet(storage);
  assert.equal(bought.useOrBuy(first, "hints").hintId, "a");
  assert.equal(createWallet(storage).count(first, "hints"), 0);
});

test("upgrading an older wallet keeps purchases and grants starter hints once", () => {
  const storage = walletStorage();
  storage.setItem("mazeout.wallet", JSON.stringify({ balance: 30, hints: 1, freezes: 1 }));
  const wallet = createWallet(storage);
  const state = createGameState(level);
  assert.equal(wallet.count(state, "hints"), 3);
  assert.equal(wallet.count(state, "freezes"), 3);
  assert.equal(wallet.balance, 30);
  wallet.useOrBuy(state, "hints");
  assert.equal(createWallet(storage).count(state, "hints"), 2);
});

test("a failed hint keeps the paid charge even when storage is unavailable", () => {
  const wallet = createWallet({
    getItem() { return "invalid json"; },
    setItem() { throw new Error("blocked"); },
  });
  assert.equal(wallet.balance, 0);
  wallet.useOrBuy(createGameState(level), "hints");
  wallet.useOrBuy(createGameState(level), "hints");
  wallet.reward(winRound());
  wallet.reward(winRound());
  const state = createGameState({
    ...level,
    arrows: [
      { arrowId: "a", direction: "right", cells: [[0, 0]] },
      { arrowId: "b", direction: "left", cells: [[1, 0]] },
    ],
  });
  const empty = { ...state, hints: 0 };
  wallet.useOrBuy(empty, "hints");
  assert.equal(wallet.balance, 0);
  assert.equal(wallet.useOrBuy(empty, "hints"), empty);
  assert.equal(wallet.count(empty, "hints"), 1);
});
