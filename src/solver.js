import { canExit, createGameState, moveArrow } from "./game.js";

// Returns a complete sequence of arrow IDs, or null if the board cannot be cleared.
export function solveLevel(level) {
  let state = createGameState(level);
  const solution = [];
  while (state.arrows.length) {
    // A legal exit only frees cells, so taking it cannot block a later exit.
    const next = state.arrows.find((arrow) => canExit(state, arrow.id));
    if (!next) return null;
    state = moveArrow(state, next.id);
    solution.push(next.id);
  }
  return solution;
}
