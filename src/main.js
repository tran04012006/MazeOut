import { createGameState, getArrowIdAt, moveArrow } from "./game.js";
import { bindBoardInput } from "./input.js";
import { loadLevels } from "./levels.js";
import { createExit, renderBoard } from "./renderer.js";

const canvas = document.querySelector("#board");
const moveStatus = document.querySelector("#move-status");

async function start() {
  const levels = await loadLevels();
  let state = createGameState(levels[0]);

  let exits = [];
  let frameTime = 0;
  const draw = () => renderBoard(canvas, state, exits, frameTime);

  function animate(now) {
    if (state.status !== "Playing") return;
    frameTime = now;
    exits = exits.filter((exit) => now < exit.start + exit.duration);
    draw();
    if (exits.length) requestAnimationFrame(animate);
  }

  draw();
  new ResizeObserver(draw).observe(canvas);

  bindBoardInput(canvas, () => state, (x, y) => {
    const arrowId = getArrowIdAt(state, x, y);
    if (arrowId === null) return;

    const next = moveArrow(state, arrowId);
    if (next === state) return;
    const previous = state;
    state = next;

    if (state.hearts < previous.hearts) {
      moveStatus.textContent = state.status === "OutOfHearts"
        ? "Out of hearts. Reload to try again."
        : `Blocked · ${state.hearts} ${state.hearts === 1 ? "heart" : "hearts"} left`;
    } else {
      moveStatus.textContent = "";
      const arrow = previous.arrows.find((item) => item.id === arrowId);
      exits.push(createExit(arrow, previous, performance.now()));
      if (exits.length === 1) requestAnimationFrame(animate);
    }
  });

  // Moving between displays can change pixel density without resizing the canvas.
  function watchPixelRatio() {
    const query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", () => {
      draw();
      watchPixelRatio();
    }, { once: true });
  }
  watchPixelRatio();
}

start().catch((error) => {
  console.error(error);
  canvas.replaceWith("Could not load the puzzle. Please reload the page.");
});
