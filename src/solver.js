import { canExit, createGameState, findBlocker, moveArrow, moveGroup } from "./game.js";

// Returns a complete sequence of arrow IDs, or null if the board cannot be cleared.
export function solveLevel(level) {
  let state = createGameState(level);
  const solution = [];
  while (state.arrows.length) {
    // A legal exit only frees cells, so taking it cannot block a later exit.
    const next = state.arrows.find((arrow) => canExit(state, arrow.arrowId));
    if (!next) return null;
    state = moveArrow(state, next.arrowId);
    solution.push(next.arrowId);
  }
  return solution;
}

export function getMoveIds(state) {
  // One representative per Soulmate pair, independent of arrow order.
  return state.arrows
    .filter((arrow) => arrow.partnerId === undefined || arrow.arrowId < arrow.partnerId)
    .map((arrow) => arrow.arrowId);
}

export function getAvailableMoves(state) {
  return getMoveIds(state).filter((id) => canExit(state, id));
}

export function analyzeLevel(level) {
  let state = createGameState(level);
  const totalMoves = getMoveIds(state).length;
  let available = getAvailableMoves(state);
  const initialMoves = available.length;
  const initialMovesRatio = totalMoves > 0 ? initialMoves / totalMoves : 0;

  const waves = [];
  let minimumMoves = 0;
  let availableMovesSum = 0;
  let minimumAvailableMoves = totalMoves > 1 ? totalMoves : 0;
  let forcedMovesCount = 0;

  while (state.arrows.length > 0) {
    // Không còn nước đi nhưng vẫn còn arrow.
    if (available.length === 0) {
      return {
        solvable: false,
        initialMoves,
        totalMoves,
        initialMovesRatio,
        averageAvailableMoves: null,
        minimumAvailableMoves: null,
        forcedMovesCount: null,
        minimumMoves: null,
        dependencyDepth: null,
        waves,
      };
    }

    // Count newly unlocked choices immediately, but play them in the next wave.
    const wave = available;
    waves.push(wave);
    for (const id of wave) {
      availableMovesSum += available.length;
      // Each move removes one group, even when it releases two Soulmates.
      if (totalMoves - minimumMoves >= 2) {
        minimumAvailableMoves = Math.min(minimumAvailableMoves, available.length);
        if (available.length === 1) forcedMovesCount++;
      }
      state = moveArrow(state, id);
      minimumMoves++;
      available = getAvailableMoves(state);
    }
  }

  return {
    solvable: true,
    initialMoves,
    totalMoves,
    initialMovesRatio,
    averageAvailableMoves: minimumMoves ? availableMovesSum / minimumMoves : 0,
    minimumAvailableMoves,
    forcedMovesCount,
    minimumMoves,
    dependencyDepth: Math.max(0, waves.length - 1),
    waves,
  };
}

// Follow blockers of the most urgent bomb first. This is a scheduling heuristic.
export function chooseBombPriorityMove(state, available = getAvailableMoves(state)) {
  if (!available.length) return null;
  const bombs = state.arrows
    .filter((arrow) => arrow.bombCountdown !== undefined)
    .sort((a, b) => a.bombCountdown - b.bombCountdown);
  const visited = new Set();

  function findUnlockMove(id) {
    if (visited.has(id)) return null;
    const group = moveGroup(state, id);
    for (const arrow of group) {
      visited.add(arrow.arrowId);
      if (available.includes(arrow.arrowId)) return arrow.arrowId;
    }
    for (const arrow of group) {
      const blocker = findBlocker(state, arrow);
      if (blocker === null) continue;
      const move = findUnlockMove(blocker);
      if (move !== null) return move;
    }
    return null;
  }

  for (const bomb of bombs) {
    const move = findUnlockMove(bomb.arrowId);
    if (move !== null) return move;
  }
  return available[0];
}
