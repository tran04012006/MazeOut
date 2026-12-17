import {
  advanceTime,
  continueGame,
  createGameState,
  finishLevel,
  getArrowIdAt,
  moveArrow,
  moveGroup,
  pauseGame,
} from "./game.js";
import { createChapterProgress } from "./chapters.js";
import { createFeedbackTracker, feedbackMessages } from "./feedback.js";
import { breakHeart } from "./heartBreak.js";
import { bindBoardInput } from "./input.js";
import { loadChapters, loadLevels, nextArrowIntroduction, splitChapterLevels } from "./levels.js";
import {
  BLOCKED_DURATION,
  ENTRANCE_DURATION,
  RIPPLE_DURATION,
  VICTORY_DURATION,
  createExit,
  drawRipples,
  drawVictoryBurst,
  renderBoard,
} from "./renderer.js";

const canvas = document.querySelector("#board");
const moveStatus = document.querySelector("#move-status");
const feedback = document.querySelector("#player-feedback");
const levelLabel = document.querySelector("#level");
const hearts = document.querySelector("#hearts");
const timer = document.querySelector("#timer");
const dialog = document.querySelector("#outcome");
const proceed = document.querySelector("#proceed");
const game = document.querySelector("main");
const pauseMenu = document.querySelector("#pause-menu");
const mainMenu = document.querySelector("#main-menu");
const menuResume = document.querySelector("#menu-resume");
const menuChapter = document.querySelector("#menu-chapter");
const fortuneRoom = document.querySelector("#fortune-room");
const deck = document.querySelector("#fortune-cards");
const newGame = document.querySelector("#new-game");
const introduction = document.querySelector("#arrow-introduction");

const arrowLessons = {
  normal: ["Normal Arrow", "Tap an arrow to send it out in the direction it points. Clear its path first to keep your hearts."],
  bomb: ["Bomb Arrow", "Clear this arrow before its countdown reaches zero. Each explosion costs one heart and restarts the countdown."],
  soulmate: ["Soulmate Arrows", "The red thread links two arrows. Tap either one when both paths are clear to release them together. A blocked pair costs one heart."],
};

const SHAKE_DURATION = 500; // thời gian rung khi bom nổ (ms)
const SHAKE_STRENGTH = 12; // biên độ rung lúc mạnh nhất (px)

function shakeBoard() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const steps = 12;
  // Rung mạnh lúc vừa nổ rồi tắt dần về vị trí cũ.
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const power = SHAKE_STRENGTH * (1 - i / steps) ** 2;
    const x = power * (i % 2 ? -1 : 1);
    const y = power * 0.5 * (i % 4 < 2 ? 1 : -1);
    return { transform: `translate(${x}px, ${y}px) rotate(${x * 0.08}deg)` };
  });
  canvas.animate(frames, { duration: SHAKE_DURATION, easing: "ease-out" });
}

function updateHud(state) {
  const seconds = Math.ceil(state.timeRemaining);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  if (timer.textContent !== time) timer.textContent = time;

  if (hearts.dataset.count !== String(state.hearts)) {
    const previous =
      hearts.dataset.count === undefined ? null : Number(hearts.dataset.count);
    hearts.dataset.count = state.hearts;

    Array.from(hearts.children).forEach((heart, index) => {
      const justLost =
        previous !== null && index >= state.hearts && index < previous;
      if (justLost) {
        breakHeart(heart); // tự thêm class "empty"
      } else {
        heart.classList.toggle("empty", index >= state.hearts);
      }
    });

    hearts.setAttribute(
      "aria-label",
      `${state.hearts} ${state.hearts === 1 ? "heart" : "hearts"} left`,
    );
  }
}

function showOutcome(status) {
  const outcomes = {
    OutOfHearts: ["Out of hearts", "Continue with one heart.", "Continue"],
    TimeOut: ["Time’s up", "Continue with 30 more seconds.", "Continue"],
    LevelCompleted: [
      "Level complete!",
      "The next puzzle is ready.",
      "Next level",
    ],
    GameCompleted: ["Game complete!", "You cleared every puzzle.", ""],
  };
  const [title, message, action] = outcomes[status];
  document.querySelector("#outcome-level").textContent = levelLabel.textContent;
  document.querySelector("#outcome-title").textContent = title;
  document.querySelector("#outcome-message").textContent = message;
  proceed.textContent = action;
  proceed.hidden = !action;
  if (!dialog.open) dialog.showModal();
}

function clearFeedback() {
  delete feedback.dataset.effect;
  feedback.textContent = "";
}

function showFeedback(type) {
  feedback.textContent = feedbackMessages[type];
  feedback.dataset.effect = type;
}

feedback.addEventListener("animationend", (event) => {
  if (event.animationName === "feedback-fade") clearFeedback();
});

function applyTheme(element, theme) {
  for (const [name, color] of Object.entries(theme)) {
    element.style.setProperty(`--${name}`, color);
  }
}

async function start() {
  const chapters = await loadChapters();
  const [chapter, tet] = chapters;
  const { classic: levels, fortunes } = splitChapterLevels(await loadLevels(chapter.levelFile), tet.cards);
  const chapterProgress = createChapterProgress(chapters);
  applyTheme(document.documentElement, chapter.theme);
  let levelIndex = 0;
  let state;
  let exits = [];
  let ripples = [];
  const blockedUntil = new Map();
  const explodedAt = new Map(); // id bom -> playTime lúc nổ
  const introducedTypes = new Set();
  let playTime = 0;
  let lastTick;
  let frameId;
  let highlightedArrowId = null;
  let recordSelection;

  function draw() {
    if (game.hidden) return;
    if (document.body.classList.contains("choosing-card")) {
      renderBoard(canvas, fortunes[0].level);
      return;
    }
    const entranceProgress = Math.min(1, playTime / ENTRANCE_DURATION);
    renderBoard(
      canvas,
      state,
      exits,
      playTime,
      blockedUntil,
      entranceProgress,
      highlightedArrowId,
      explodedAt,
    );
    if (ripples.length)
      drawRipples(canvas.getContext("2d"), ripples, performance.now());
  }

  function openRoom() {
    clearFeedback();
    mainMenu.hidden = true;
    game.hidden = false;
    document.body.classList.add("in-tet", "choosing-card");
    fortuneRoom.hidden = false;
    applyTheme(fortuneRoom, tet.theme);
    document.querySelector("#tet-title").textContent = tet.name;
    document.querySelector("#teller-speech").textContent = tet.greeting;
    document.querySelector("#chapter-menu").focus();
    draw();
  }

  for (const [index, card] of fortunes.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fortune-card";
    button.disabled = true;
    button.setAttribute("aria-label", `Lá bài ${index + 1}`);
    button.dataset.level = card.levelId;
    deck.append(button);
  }

  function playVictoryAnimation() {
    const nextChapter = chapterProgress.complete(chapter, state.status);
    const startedAt = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - startedAt) / VICTORY_DURATION);
      draw();
      drawVictoryBurst(canvas, progress);
      if (progress < 1) {
        frameId = requestAnimationFrame(frame);
        return;
      }
      if (nextChapter) openRoom();
      else showOutcome(state.status);
    }
    frameId = requestAnimationFrame(frame);
  }

  function pause() {
    cancelAnimationFrame(frameId);
    if (ripples.length) {
      ripples = [];
      draw();
    }
    resetInput();
    moveStatus.textContent = "";
    if (state.status === "Paused") {
      pauseMenu.showModal();
      return;
    }
    if (state.status === "LevelCompleted" || state.status === "GameCompleted") {
      playVictoryAnimation();
      return;
    }
    showOutcome(state.status);
  }

  function tick() {
    const now = performance.now();
    let elapsed = now - lastTick;
    lastTick = now;
    // Stop at the last exit even if a slow frame also crossed the time limit.
    if (!state.arrows.length && exits.length) {
      const end = Math.max(...exits.map((exit) => exit.start + exit.duration));
      elapsed = Math.min(elapsed, end - playTime);
    }
    const previous = state;
    const wasEntering = playTime < ENTRANCE_DURATION;
    state = advanceTime(state, elapsed / 1000);
    playTime +=
      state.status === "Playing"
        ? elapsed
        : (previous.timeRemaining - state.timeRemaining) * 1000;

    if (previous.arrows !== state.arrows) {
      // An explosion restarts the countdown, so it is the only time it goes up.
      state.arrows.forEach((arrow, i) => {
        if (arrow.bombCountdown > previous.arrows[i].bombCountdown)
          explodedAt.set(arrow.id, playTime);
      });
    }

    const badgeChanged =
      previous.arrows !== state.arrows &&
      state.arrows.some(
        (arrow, i) =>
          Math.ceil(arrow.bombCountdown ?? 0) !==
          Math.ceil(previous.arrows[i].bombCountdown ?? 0),
      );
    const redraw =
      wasEntering ||
      exits.length > 0 ||
      blockedUntil.size > 0 ||
      badgeChanged ||
      // Keep the bomb flames flickering between countdown changes.
      state.arrows.some((arrow) => arrow.bombCountdown !== undefined) ||
      ripples.length > 0;
    if (ripples.length)
      ripples = ripples.filter(
        (ripple) => now - ripple.start < RIPPLE_DURATION,
      );
    for (const [id, end] of blockedUntil) {
      if (playTime >= end) blockedUntil.delete(id);
    }
    if (exits.length)
      exits = exits.filter((exit) => playTime < exit.start + exit.duration);
    if (!exits.length)
      state = finishLevel(state, levelIndex + 1 < levels.length);
    if (state.hearts < previous.hearts) {
      moveStatus.textContent = "Bomb exploded";
      shakeBoard();
    }
    updateHud(state);
    if (redraw) draw();
    if (state.status !== "Playing") pause();
  }

  function animate() {
    tick();
    if (state.status === "Playing") frameId = requestAnimationFrame(animate);
  }

  function resume() {
    dialog.close();
    pauseMenu.close();
    if (!mainMenu.hidden) {
      mainMenu.hidden = true;
      game.hidden = false;
      document.querySelector("#pause").focus();
    }
    moveStatus.textContent = "";
    updateHud(state);
    draw();
    if (playTime === 0) {
      const nextType = nextArrowIntroduction(state.arrows, introducedTypes);
      if (nextType) {
        const [title, message] = arrowLessons[nextType];
        introduction.dataset.type = nextType;
        document.querySelector("#intro-title").textContent = title;
        document.querySelector("#intro-message").textContent = message;
        introduction.showModal();
        return;
      }
    }
    lastTick = performance.now();
    frameId = requestAnimationFrame(animate);
  }

  function restart() {
    cancelAnimationFrame(frameId);
    resetInput();
    clearFeedback();
    recordSelection = createFeedbackTracker();
    state = createGameState(levels[levelIndex]);
    exits = [];
    ripples = [];
    blockedUntil.clear();
    explodedAt.clear();
    playTime = 0;
    levelLabel.textContent = `Level ${levelIndex + 1}`;
    resume();
  }

  function interactiveBoard() {
    return !introduction.open && playTime >= ENTRANCE_DURATION && state.status === "Playing"
      ? state
      : null;
  }

  function arrowAt(cell) {
    const board = interactiveBoard();
    return board && cell ? getArrowIdAt(board, cell.x, cell.y) : null;
  }

  function updateHighlight(cell) {
    const nextId = arrowAt(cell);
    if (highlightedArrowId === nextId) return;
    highlightedArrowId = nextId;
    draw();
  }

  const resetInput = bindBoardInput(
    canvas,
    interactiveBoard,
    (x, y) => {
      if (state.status !== "Playing") return;
      tick();
      if (state.status !== "Playing") return;
      const arrowId = getArrowIdAt(state, x, y);
      if (arrowId === null || blockedUntil.has(arrowId)) return;

      const previous = state;
      const group = moveGroup(previous, arrowId);
      state = moveArrow(state, arrowId);

      const blocked = state.hearts < previous.hearts;
      const effect = recordSelection(!blocked, playTime - ENTRANCE_DURATION);
      if (effect) showFeedback(effect);
      if (blocked) {
        for (const arrow of group) blockedUntil.set(arrow.id, playTime + BLOCKED_DURATION);
        draw();
        updateHud(state);
        moveStatus.textContent = "Blocked · −1 heart";
        if (state.status !== "Playing") pause();
      } else {
        moveStatus.textContent = "";
        for (const arrow of group) exits.push(createExit(arrow, previous, playTime));
        draw();
      }
    },
    (point) => {
      if (state.status === "Playing")
        ripples.push({ ...point, start: performance.now() });
    },
    (point) => {
      if (state.status === "Playing") {
        ripples.push({
          ...point,
          start: performance.now(),
          type: "trail",
        });
      }
    },
    updateHighlight,
    arrowAt,
  );

  document.querySelector("#intro-continue").addEventListener("click", () => {
    introducedTypes.add(introduction.dataset.type);
    introduction.close();
    resume();
  });
  introduction.addEventListener("cancel", (event) => event.preventDefault());

  function resumePausedGame() {
    if (state.status !== "Paused") return;
    state = continueGame(state);
    resume();
  }

  document.querySelector("#pause").addEventListener("click", () => {
    if (state.status !== "Playing") return;
    tick();
    if (state.status !== "Playing") return;
    state = pauseGame(state);
    pause();
  });
  document.querySelector("#resume").addEventListener("click", resumePausedGame);
  pauseMenu.addEventListener("cancel", (event) => {
    event.preventDefault();
    resumePausedGame();
  });
  function showMainMenu() {
    pauseMenu.close();
    document.body.classList.remove("in-tet", "choosing-card");
    fortuneRoom.hidden = true;
    clearFeedback();
    game.hidden = true;
    mainMenu.hidden = false;
    const completed = state.status === "GameCompleted";
    menuResume.textContent = `${completed ? "Replay" : "Resume"} · ${levelLabel.textContent}`;
    menuChapter.hidden = chapterProgress.unlocked === chapter;
    menuChapter.textContent = `${chapterProgress.unlocked.name} chapter`;
    newGame.textContent = `New game · ${chapter.name}`;
    menuResume.focus();
  }

  document.querySelector("#to-menu").addEventListener("click", showMainMenu);
  document.querySelector("#chapter-menu").addEventListener("click", showMainMenu);
  menuChapter.addEventListener("click", () => {
    if (chapterProgress.unlocked !== chapter) openRoom();
  });
  menuResume.addEventListener("click", () => {
    if (state.status === "GameCompleted") restart();
    else resumePausedGame();
  });
  newGame.addEventListener("click", () => {
    levelIndex = 0;
    restart();
  });
  document.querySelector("#restart").addEventListener("click", restart);
  document.querySelector("#restart-dialog").addEventListener("click", restart);
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  proceed.addEventListener("click", () => {
    if (state.status === "LevelCompleted") {
      levelIndex++;
      restart();
    } else if (state.status === "OutOfHearts" || state.status === "TimeOut") {
      state = continueGame(state);
      if (state.status === "Playing") resume();
      else {
        updateHud(state);
        showOutcome(state.status);
      }
    }
  });

  restart();
  new ResizeObserver(draw).observe(canvas);

  // Moving between displays can change pixel density without resizing the canvas.
  function watchPixelRatio() {
    const query = window.matchMedia(
      `(resolution: ${window.devicePixelRatio}dppx)`,
    );
    query.addEventListener(
      "change",
      () => {
        draw();
        watchPixelRatio();
      },
      { once: true },
    );
  }
  watchPixelRatio();
}

start().catch((error) => {
  console.error(error);
  canvas.replaceWith("Could not load the puzzle. Please reload the page.");
});
