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
      grid[y][x] = arrow.id;
    }
  }
  return grid;
}

export function createGameState(level) {
  const { id, width, height, timeLimit } = level;
  const arrows = structuredClone(level.arrows);
  return {
    levelId: id,
    width,
    height,
    status: "Playing",
    hearts: 3,
    timeRemaining: timeLimit,
    arrows,
    grid: createGrid(width, height, arrows),
  };
}

export function getArrowIdAt(state, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  return state.grid[y]?.[x] ?? null;
}

export function canExit(state, arrowId) {
  const arrow = state.arrows.find((item) => item.id === arrowId);
  if (!arrow) return false;

  const [dx, dy] = directions[arrow.direction];
  let [x, y] = arrow.cells[0];
  for (let step = 1; ; step++) {
    x += dx;
    y += dy;
    if (x < 0 || x >= state.width || y < 0 || y >= state.height) return true;

    const occupant = state.grid[y][x];
    if (occupant === null) continue;
    if (occupant !== arrowId) return false;

    // The tail vacates its cell on step 1, then one more body cell per step.
    const index = arrow.cells.findIndex(([cx, cy]) => cx === x && cy === y);
    if (step < arrow.cells.length - index) return false;
  }
}

export function moveArrow(state, arrowId) {
  if (state.status !== "Playing") return state;
  if (!canExit(state, arrowId)) {
    if (!state.arrows.some((arrow) => arrow.id === arrowId)) return state;
    const hearts = state.hearts - 1;
    return { ...state, hearts, status: hearts === 0 ? "OutOfHearts" : "Playing" };
  }

  const arrows = state.arrows.filter((arrow) => arrow.id !== arrowId);
  // The final exit animation must finish before the level can be won.
  return { ...state, arrows, grid: createGrid(state.width, state.height, arrows) };
}
