import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeBombPressure,
  analyzeProfileTimePressure,
  estimateTimePressure,
  recommendTimeLimit,
  runSimulations,
  simulatePlayer,
} from "../src/player-simulator.js";

const level = {
  levelId: "two-moves", width: 2, height: 1, timeLimit: 10,
  arrows: [
    { arrowId: "a", direction: "right", cells: [[0, 0]] },
    { arrowId: "b", direction: "right", cells: [[1, 0]] },
  ],
};
const steady = { secondsPerMove: 2, mistakeRate: 0 };
const midpoint = () => 0.5;

test("bomb-free levels have no pressure or slack", () => {
  assert.deepEqual(analyzeBombPressure(level), {
    bombCount: 0, solvable: true, bombs: [], unresolvedBombs: 0,
    missedBombs: 0, maxBombPressure: null, minimumSlack: null,
  });
});

test("bomb timing includes blockers and counts an exact deadline as missed", () => {
  const timed = structuredClone(level);
  timed.height = 2;
  timed.arrows[0].bombCountdown = 4;
  timed.arrows.unshift({ arrowId: "later", direction: "down", cells: [[0, 1]], bombCountdown: 5 });
  const original = structuredClone(timed);
  assert.deepEqual(analyzeBombPressure(timed), {
    bombCount: 2,
    solvable: true,
    bombs: [
      { id: "a", deadline: 4, disarmTime: 4, recommendedCountdown: 6, pressure: 1, slack: 0, missedDeadline: true },
      { id: "later", deadline: 5, disarmTime: 6, recommendedCountdown: 8, pressure: 1.2, slack: -1, missedDeadline: true },
    ],
    unresolvedBombs: 0,
    missedBombs: 2,
    maxBombPressure: 1.2,
    minimumSlack: -1,
  });
  const faster = analyzeBombPressure(timed, 1);
  assert.equal(faster.missedBombs, 0);
  assert.equal(faster.minimumSlack, 2);
  assert.equal(faster.maxBombPressure, 0.6);
  assert.deepEqual(timed, original);
});

test("bomb countdown suggestions use the target pressure without changing deadlines", () => {
  const timed = structuredClone(level);
  timed.arrows[0].bombCountdown = 10;
  const [bomb] = analyzeBombPressure(timed, 6).bombs;
  assert.equal(bomb.disarmTime, 12);
  assert.equal(bomb.recommendedCountdown, 16);
  const [custom] = analyzeBombPressure(timed, 6, 0.7).bombs;
  assert.equal(custom.recommendedCountdown, 18);
  assert.equal(custom.deadline, 10);
  assert.equal(custom.pressure, 1.2);
  assert.equal(timed.arrows[0].bombCountdown, 10);
});

test("bomb pressure targets must be finite numbers strictly between zero and one", () => {
  for (const target of [-0.1, 0, 1, 1.1, NaN, Infinity, "0.75"]) {
    assert.throws(() => analyzeBombPressure(level, 2, target), RangeError);
  }
});

test("deadlocked bombs are unresolved and excluded from missed deadlines", () => {
  const blocked = structuredClone(level);
  blocked.arrows[0].bombCountdown = 1;
  blocked.arrows[1].direction = "left";
  assert.deepEqual(analyzeBombPressure(blocked), {
    bombCount: 1, solvable: false, bombs: [], unresolvedBombs: 1,
    missedBombs: 0, maxBombPressure: null, minimumSlack: null,
  });
});

test("pressure includes the final exit and can exceed the time limit", () => {
  assert.deepEqual(estimateTimePressure(level), {
    estimatedTime: 5, timeLimit: 10, remainingTime: 5, pressure: 0.5,
  });
  assert.deepEqual(estimateTimePressure(level, 5, 2), {
    estimatedTime: 12, timeLimit: 10, remainingTime: -2, pressure: 1.2,
  });
});

test("recommended limits round up to whole seconds at the target pressure", () => {
  assert.equal(recommendTimeLimit(level), 7);
  assert.equal(recommendTimeLimit(level, 0.6), 9);
  assert.equal(recommendTimeLimit(level, 0.5), 10);
});

test("profile pressure uses each move speed and includes the final exit", () => {
  const profiles = analyzeProfileTimePressure(level);
  assert.equal(profiles.beginner.pressure, 7 / 10);
  assert.equal(profiles.intermediate.pressure, 4.6 / 10);
  assert.equal(profiles.expert.pressure, 2.6 / 10);
});

test("deadlocks have no time estimate and do not consume moves or time", () => {
  const blocked = structuredClone(level);
  blocked.arrows[1].direction = "left";
  assert.equal(estimateTimePressure(blocked), null);
  assert.equal(recommendTimeLimit(blocked), null);
  assert.deepEqual(analyzeProfileTimePressure(blocked), {
    beginner: null, intermediate: null, expert: null,
  });
  const summary = runSimulations(blocked, steady, 2, midpoint);
  assert.deepEqual(summary.failureReasons, { Deadlock: 2 });
  assert.equal(summary.timeoutRate, 0);
  assert.deepEqual(simulatePlayer(blocked, steady, midpoint), {
    won: false, reason: "Deadlock", moves: 0, mistakes: 0, hearts: 3, elapsedTime: 0,
  });
});

test("the final exit can time out after the last move", () => {
  const result = simulatePlayer({ ...level, timeLimit: 5 }, steady, midpoint);
  assert.equal(result.reason, "TimeOut");
  assert.equal(result.moves, 2);
  assert.equal(result.elapsedTime, 5);
});

test("explosions cost hearts during thinking without counting as mistakes", () => {
  const timed = structuredClone(level);
  timed.arrows[0].bombCountdown = 3;
  assert.deepEqual(simulatePlayer(timed, steady, midpoint), {
    won: true, reason: "GameCompleted", moves: 2, mistakes: 0, hearts: 2, elapsedTime: 5,
  });
  timed.arrows[0].bombCountdown = 1;
  assert.deepEqual(simulatePlayer(timed, steady, midpoint), {
    won: false, reason: "OutOfHearts", moves: 1, mistakes: 0, hearts: 0, elapsedTime: 3,
  });
});

test("blocked attempts cost one heart each and count as mistakes", () => {
  const careless = { ...steady, mistakeRate: 1 };
  assert.deepEqual(simulatePlayer(level, careless, midpoint), {
    won: false, reason: "OutOfHearts", moves: 3, mistakes: 3, hearts: 0, elapsedTime: 6,
  });
});

test("timeout rate counts all rounds, including wins", () => {
  const samples = [0, 0, 0, 0.5, 0.5, 0.5];
  const summary = runSimulations({ ...level, timeLimit: 5 }, steady, 2, () => samples.shift());
  assert.equal(summary.wins, 1);
  assert.deepEqual(summary.failureReasons, { TimeOut: 1 });
  assert.equal(summary.timeoutRate, 0.5);
});

test("aggregates wins, elapsed time and mistakes across independent rounds", () => {
  const profile = { secondsPerMove: 2, mistakeRate: 0.5 };
  let sampleIndex = 0;
  const samples = [0.5, 0.9, 0.5, ...Array(9).fill(0)];
  assert.deepEqual(runSimulations(level, profile, 2, () => samples[sampleIndex++]), {
    rounds: 2, wins: 1, winRate: 0.5, averageTime: 4.75, averageMistakes: 1.5,
    failureReasons: { OutOfHearts: 1 }, timeoutRate: 0,
  });
  assert.throws(() => runSimulations(level, profile, 0), RangeError);
});
