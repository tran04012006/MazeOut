import {
  advanceTime,
  createGameState,
  finishLevel,
  moveArrow,
} from "./game.js";
import {
  analyzeLevel,
  chooseBombPriorityMove,
  getAvailableMoves,
  getMoveIds,
} from "./solver.js";

// Initial assumptions in seconds, pending calibration with real players.
const FINAL_ANIMATION_SECONDS = 1;
export const PLAYER_PROFILES = {
  beginner: { secondsPerMove: 3, mistakeRate: 0.15 },
  intermediate: { secondsPerMove: 1.8, mistakeRate: 0.08 },
  expert: { secondsPerMove: 0.8, mistakeRate: 0.02 },
};

export function estimateTimePressure(
  level,
  secondsPerMove = 2,
  finalAnimationSeconds = FINAL_ANIMATION_SECONDS,
) {
  const { minimumMoves } = analyzeLevel(level);
  if (minimumMoves === null) return null;
  const estimatedTime = minimumMoves * secondsPerMove + finalAnimationSeconds;
  return {
    estimatedTime,
    timeLimit: level.timeLimit,
    remainingTime: level.timeLimit - estimatedTime,
    pressure: estimatedTime / level.timeLimit,
  };
}

export function recommendTimeLimit(level, targetPressure = 0.8) {
  const result = estimateTimePressure(level);
  if (!result) return null;
  return Math.ceil(result.estimatedTime / targetPressure);
}

export function analyzeProfileTimePressure(level) {
  const results = {};
  for (const [name, profile] of Object.entries(PLAYER_PROFILES)) {
    results[name] = estimateTimePressure(level, profile.secondsPerMove);
  }
  return results;
}

export function analyzeBombPressure(level, secondsPerMove = 2, targetPressure = 0.75) {
  if (!Number.isFinite(targetPressure) || targetPressure <= 0 || targetPressure >= 1) {
    throw new RangeError("Target bomb pressure must be greater than 0 and less than 1");
  }

  let state = createGameState(level);
  const bombCount = state.arrows.filter((arrow) => arrow.bombCountdown !== undefined).length;
  const bombs = [];
  let moves = 0;

  // Keep original deadlines fixed even when the estimated schedule runs late.
  while (state.arrows.length) {
    const selected = chooseBombPriorityMove(state);
    if (selected === null) break;

    const arrow = state.arrows.find((item) => item.arrowId === selected);
    moves++;
    if (arrow.bombCountdown !== undefined) {
      const deadline = arrow.bombCountdown;
      const disarmTime = moves * secondsPerMove;
      bombs.push({
        id: arrow.arrowId,
        deadline,
        disarmTime,
        recommendedCountdown: Math.ceil(disarmTime / targetPressure),
        pressure: disarmTime / deadline,
        slack: deadline - disarmTime,
        missedDeadline: disarmTime >= deadline,
      });
    }
    state = moveArrow(state, selected);
  }

  return {
    bombCount,
    solvable: state.arrows.length === 0,
    bombs,
    unresolvedBombs: bombCount - bombs.length,
    missedBombs: bombs.filter((bomb) => bomb.missedDeadline).length,
    maxBombPressure: bombs.length ? Math.max(...bombs.map((bomb) => bomb.pressure)) : null,
    minimumSlack: bombs.length ? Math.min(...bombs.map((bomb) => bomb.slack)) : null,
  };
}

export function simulatePlayer(level, profile, random = Math.random) {
  let state = createGameState(level);
  let moves = 0;
  let mistakes = 0;

  while (state.status === "Playing" && state.arrows.length) {
    const available = getAvailableMoves(state);
    if (!available.length) break;

    // Time changes bomb priorities and hearts, but not the occupied cells.
    const delay = profile.secondsPerMove * (0.75 + random() * 0.5);
    state = advanceTime(state, delay);
    if (state.status !== "Playing") break;

    const blocked = getMoveIds(state).filter((id) => !available.includes(id));
    let selected;
    if (blocked.length && random() < profile.mistakeRate) {
      selected = blocked[Math.floor(random() * blocked.length)];
      mistakes++;
    } else {
      selected = chooseBombPriorityMove(state, available);
    }
    state = moveArrow(state, selected);
    moves++;
  }

  if (state.status === "Playing" && !state.arrows.length) {
    state = advanceTime(state, FINAL_ANIMATION_SECONDS);
    state = finishLevel(state, false);
  }

  return {
    won: state.status === "GameCompleted",
    reason: state.status === "Playing" ? "Deadlock" : state.status,
    moves,
    mistakes,
    hearts: state.hearts,
    elapsedTime: level.timeLimit - state.timeRemaining,
  };
}

export function runSimulations(
  level,
  profile,
  rounds = 100,
  random = Math.random,
) {
  if (!Number.isInteger(rounds) || rounds < 1) {
    throw new RangeError("Rounds must be a positive integer");
  }
  let wins = 0;
  const failureReasons = {};
  let totalTime = 0;
  let totalMistakes = 0;
  for (let i = 0; i < rounds; i++) {
    const result = simulatePlayer(level, profile, random);
    if (result.won) {
      wins++;
    } else {
      failureReasons[result.reason] = (failureReasons[result.reason] ?? 0) + 1;
    }
    totalTime += result.elapsedTime;
    totalMistakes += result.mistakes;
  }
  return {
    rounds,
    wins,
    winRate: wins / rounds,
    failureReasons,
    timeoutRate: (failureReasons.TimeOut ?? 0) / rounds,
    averageTime: totalTime / rounds,
    averageMistakes: totalMistakes / rounds,
  };
}
