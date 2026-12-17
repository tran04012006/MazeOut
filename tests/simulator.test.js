import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeProfileTimePressure,
  estimateTimePressure,
  recommendTimeLimit,
  runSimulations,
  simulatePlayer,
} from "../src/player-simulator.js";

const level = {
  id: "two-moves", width: 2, height: 1, timeLimit: 10,
  arrows: [
    { id: "a", direction: "right", cells: [[0, 0]] },
    { id: "b", direction: "right", cells: [[1, 0]] },
  ],
};
const steady = { secondsPerMove: 2, mistakeRate: 0 };
const midpoint = () => 0.5;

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
