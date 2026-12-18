export const directions = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};

function createGrid(width, height, arrows) {
  const grid = Array.from({ length: height }, () => Array(width).fill(null));
  for (const arrow of arrows) {
    for (const [x, y] of arrow.cells) {
      grid[y][x] = arrow.arrowId;
    }
  }
  return grid;
}

export function createGameState(level) {
  const { levelId, width, height, timeLimit } = level;
  const arrows = structuredClone(level.arrows);
  return {
    levelId,
    width,
    height,
    status: "Playing",
    hearts: 3,
    timeRemaining: timeLimit,
    freezes: 2,
    hints: 0, // Hints come from the shared wallet, never from a new round.
    frozenFor: 0,
    hintId: null,
    arrows,
    grid: createGrid(width, height, arrows),
  };
}

export function advanceTime(state, seconds) {
  return advanceTimeWithEvents(state, seconds).state;
}

export function advanceTimeWithEvents(state, seconds) {
  const explosions = [];
  if (state.status !== "Playing" || !Number.isFinite(seconds) || seconds <= 0)
    return { state, explosions };

  if (state.frozenFor > 0) {
    const frozen = Math.min(seconds, state.frozenFor);
    state = { ...state, frozenFor: state.frozenFor - frozen };
    seconds -= frozen;
    if (seconds <= 0) return { state, explosions };
  }

  let { hearts, arrows, timeRemaining } = state;
  let left = Math.min(seconds, timeRemaining);
  // Step from one explosion to the next, so a long frame stops exactly at the last heart.
  while (left > 0 && hearts > 0) {
    const timers = arrows
      .filter((arrow) => arrow.bombCountdown !== undefined)
      .map((arrow) => arrow.bombCountdown);
    const step = Math.min(left, ...timers);
    left -= step;
    timeRemaining -= step;
    if (!timers.length) continue;
    arrows = arrows.map((arrow) => {
      if (arrow.bombCountdown === undefined) return arrow;
      // The first tick remembers the full countdown, to restart from after an explosion.
      const bombDuration = arrow.bombDuration ?? arrow.bombCountdown;
      const bombCountdown = arrow.bombCountdown - step;
      if (bombCountdown > 1e-9)
        return { ...arrow, bombDuration, bombCountdown };
      // A long frame can include multiple explosions of the same bomb.
      explosions.push(arrow.arrowId);
      hearts = Math.max(0, hearts - 1);
      return { ...arrow, bombDuration, bombCountdown: bombDuration };
    });
  }
  let status = "Playing";
  if (hearts === 0) status = "OutOfHearts";
  else if (timeRemaining === 0) status = "TimeOut";
  return { state: { ...state, arrows, hearts, timeRemaining, status }, explosions };
}

export function pauseGame(state) {
  if (state.status !== "Playing") return state;
  return { ...state, status: "Paused" };
}

export function continueGame(state) {
  if (state.status === "Paused") return { ...state, status: "Playing" };
  if (state.status === "OutOfHearts") {
    // A bomb may have taken the final heart exactly as time ran out.
    const status = state.timeRemaining === 0 ? "TimeOut" : "Playing";
    return { ...state, status, hearts: 1 };
  }
  if (state.status === "TimeOut") {
    return { ...state, status: "Playing", timeRemaining: 30 };
  }
  return state;
}

export function finishLevel(state, hasNextLevel) {
  if (state.status !== "Playing" || state.arrows.length) return state;
  return {
    ...state,
    status: hasNextLevel ? "LevelCompleted" : "GameCompleted",
  };
}

export function getArrowIdAt(state, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  return state.grid[y]?.[x] ?? null;
}

export function findBlocker(state, arrow) {
  const [dx, dy] = directions[arrow.direction];
  let [x, y] = arrow.cells[0];
  for (let step = 1; ; step++) {
    x += dx;
    y += dy;
    if (x < 0 || x >= state.width || y < 0 || y >= state.height) return null;

    const occupant = state.grid[y][x];
    if (occupant === null) continue;
    if (occupant !== arrow.arrowId) return occupant;

    // The tail vacates its cell on step 1, then one more body cell per step.
    const index = arrow.cells.findIndex(([cx, cy]) => cx === x && cy === y);
    if (step < arrow.cells.length - index) return occupant;
  }
}

export function moveGroup(state, arrowId) {
  if (arrowId == null) return [];
  return state.arrows.filter((arrow) => arrow.arrowId === arrowId || arrow.partnerId === arrowId);
}

function pathsAreClear(state, group) {
  return group.every((arrow) => findBlocker(state, arrow) === null);
}

export function canExit(state, arrowId) {
  const group = moveGroup(state, arrowId);
  return group.length > 0 && pathsAreClear(state, group);
}

export function moveArrow(state, arrowId) {
  if (state.status !== "Playing") return state;
  const group = moveGroup(state, arrowId);
  if (!group.length) return state;
  if (!pathsAreClear(state, group)) {
    const hearts = state.hearts - 1;
    return {
      ...state,
      hearts,
      status: hearts === 0 ? "OutOfHearts" : "Playing",
    };
  }

  const arrows = state.arrows.filter((arrow) => !group.includes(arrow));
  // The final exit animation must finish before the level can be won.
  return {
    ...state,
    arrows,
    hintId: null,
    grid: createGrid(state.width, state.height, arrows),
  };
}

export const FREEZE_SECONDS = 10;

export function useFreeze(state) {
  if (state.status !== "Playing" || state.freezes <= 0 || state.frozenFor > 0)
    return state;
  return { ...state, freezes: state.freezes - 1, frozenFor: FREEZE_SECONDS };
}

export function useHint(state) {
  if (state.status !== "Playing" || state.hints <= 0 || state.hintId !== null)
    return state;
  const arrow = state.arrows.find(({ arrowId }) => canExit(state, arrowId));
  if (!arrow) return state;
  return { ...state, hints: state.hints - 1, hintId: arrow.arrowId };
}
