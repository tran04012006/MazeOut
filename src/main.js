import { createGameState } from "./game.js";
import { loadLevels } from "./levels.js";
import { renderBoard } from "./renderer.js";

const canvas = document.querySelector("#board");

async function start() {
  const levels = await loadLevels();
  const state = createGameState(levels[0]);

  const draw = () => renderBoard(canvas, state);
  draw();
  new ResizeObserver(draw).observe(canvas);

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
