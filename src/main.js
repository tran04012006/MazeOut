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
import { BOOSTER_PRICE, createWallet } from "./coins.js";
import { createCoinDisplay } from "./coinEffects.js";
import { createFeedbackTracker, feedbackMessages } from "./feedback.js";
import { createTetProgress } from "./tetProgress.js";
import { breakHeart } from "./heartBreak.js";
import { bindBoardInput } from "./input.js";
import { loadChapters, loadLevels, splitChapterLevels } from "./levels.js";
import { createFreezeEffect, createHintEffect } from "./powerup-effects.js";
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
const roomMenu = document.querySelector("#chapter-menu");
const chapterBlessing = document.querySelector("#chapter-blessing");
const menuLevel = document.querySelector("#menu-level");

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

const freezeButton = document.querySelector("#freeze");
const hintButton = document.querySelector("#hint");
const freezeCount = freezeButton.querySelector("b");
const hintCount = hintButton.querySelector("b");
const wallet = createWallet();
const coinDisplay = createCoinDisplay(
  document.querySelector("#wallet"),
  wallet.balance,
);

function updateBooster(state, key, button, badge, active) {
  const count = wallet.count(state, key);
  const buying = !active && count === 0;
  const disabled = state.status !== "Playing" || !state.arrows.length ||
    active || (buying && wallet.balance < BOOSTER_PRICE);
  button.toggleAttribute("disabled", disabled);
  button.classList.toggle("for-sale", buying);
  let label = String(count);
  if (buying) label = `${BOOSTER_PRICE} coin`;
  else if (key === "freezes" && active) label = `${Math.ceil(state.frozenFor)}s`;
  if (badge.textContent !== label) badge.textContent = label;
}

function updateBoosters(state) {
  const frozen = state.frozenFor > 0;
  updateBooster(state, "freezes", freezeButton, freezeCount, frozen);
  updateBooster(state, "hints", hintButton, hintCount, state.hintId !== null);
  timer.parentElement.classList.toggle("frozen", frozen);
}

function updateHud(state) {
  updateBoosters(state);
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

function showOutcome(status, blessing) {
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
  document.querySelector("#outcome-message").textContent = blessing ?? message;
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
  const { classic: levels, tet: tetLevels } = splitChapterLevels(
    await loadLevels(chapter.levelFile),
    tet.levels,
  );
  const chapterProgress = createChapterProgress(chapters);
  const tetProgress = createTetProgress(tetLevels);
  const freezeEffect = createFreezeEffect();
  const hintEffect = createHintEffect(draw);
  applyTheme(document.documentElement, chapter.theme);
  const position = chapterProgress.restorePosition(levels);
  let levelIndex = position.levelIndex;
  let state;
  let exits = [];
  let ripples = [];
  let blockedUntil = new Map();
  let explodedAt = new Map(); // id bom -> playTime lúc nổ
  let playTime = 0;
  let lastTick;
  let frameId;
  let highlightedArrowId = null;
  let recordSelection;
  let classicRound = null;
  let pausedTet = null;

  // Keep each paused board's clock and concurrent exits together.
  function saveRound() {
    return {
      state,
      exits,
      blockedUntil,
      explodedAt,
      playTime,
      recordSelection,
    };
  }

  function restoreRound(round) {
    ({ state, exits, blockedUntil, explodedAt, playTime, recordSelection } =
      round);
    delete hearts.dataset.count;
  }

  function draw() {
    if (game.hidden || !chapterBlessing.hidden) return;
    const entranceProgress = Math.min(1, playTime / ENTRANCE_DURATION);
    renderBoard(
      canvas,
      state,
      exits,
      playTime,
      blockedUntil,
      entranceProgress,
      highlightedArrowId ?? (hintEffect.flying ? null : state.hintId),
      explodedAt,
    );
    if (ripples.length)
      drawRipples(canvas.getContext("2d"), ripples, performance.now());
  }

  function showTetCompletion(lastWish) {
    clearFeedback();
    document.body.classList.add("tet-complete");
    document.querySelector("#tet-title").textContent =
      `${tet.name} · ${tetProgress.count}/${tetLevels.length}`;
    chapterBlessing.textContent = tet.greeting;
    if (lastWish) {
      const wish = document.createElement("small");
      wish.textContent = lastWish;
      chapterBlessing.append(wish);
    }
    chapterBlessing.hidden = false;
    roomMenu.focus();
  }

  function enterTet() {
    chapterProgress.savePosition(tet, levels[levelIndex]);
    mainMenu.hidden = true;
    game.hidden = false;
    document.body.classList.add("in-tet");
    if (tetProgress.finished) {
      showTetCompletion();
      return;
    }
    classicRound = saveRound();
    document.querySelector("#pause").focus();
    if (pausedTet) {
      levelLabel.textContent = tetProgress.current.name;
      restoreRound(pausedTet);
      pausedTet = null;
      resumePausedGame();
    } else {
      blockedUntil = new Map();
      explodedAt = new Map();
      tetProgress.startNext();
      restart();
    }
  }

  function leaveTet() {
    restoreRound(classicRound);
    classicRound = null;
    levelLabel.textContent = `Level ${levelIndex + 1}`;
  }

  function playVictoryAnimation() {
    const nextChapter = chapterProgress.complete(chapter, state.status);
    // Save the next destination before the victory animation or dialog can be interrupted.
    if (nextChapter) chapterProgress.savePosition(nextChapter, levels[levelIndex]);
    else if (state.status === "LevelCompleted") {
      chapterProgress.savePosition(chapter, levels[levelIndex + 1]);
    }
    const startedAt = performance.now();
    function frame(now) {
      const progress = Math.min(1, (now - startedAt) / VICTORY_DURATION);
      draw();
      drawVictoryBurst(canvas, progress);
      if (progress < 1) {
        frameId = requestAnimationFrame(frame);
        return;
      }
      if (nextChapter) {
        enterTet();
        return;
      }
      showOutcome(state.status);
    }
    frameId = requestAnimationFrame(frame);
  }

  async function pause() {
    cancelAnimationFrame(frameId);
    freezeEffect.hide();
    hintEffect.cancel();
    if (ripples.length) {
      ripples = [];
      draw();
    }
    resetInput();
    moveStatus.textContent = "";
    if (state.status === "Paused") {
      updateBoosters(state);
      pauseMenu.showModal();
      return;
    }
    if (state.status === "LevelCompleted" || state.status === "GameCompleted") {
      if (!wallet.reward(state)) return;
      const rewardAnimation = coinDisplay.earn(canvas, wallet.balance);
      if (!classicRound) {
        playVictoryAnimation();
        return;
      }
      tetProgress.finish(state);
      const wish = tetProgress.current.blessing;
      await rewardAnimation;
      if (tetProgress.finished) {
        leaveTet();
        showTetCompletion(wish);
      } else {
        showOutcome(state.status, wish);
      }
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
    const entranceLeft = classicRound
      ? Math.max(0, ENTRANCE_DURATION - playTime)
      : 0;
    const gameplayElapsed = Math.max(0, elapsed - entranceLeft);
    state = advanceTime(state, gameplayElapsed / 1000);
    if (previous.frozenFor > 0 && state.frozenFor === 0) freezeEffect.hide();
    if (state.status === "Playing") {
      playTime += elapsed;
    } else {
      const frozen = previous.frozenFor - state.frozenFor;
      const running = previous.timeRemaining - state.timeRemaining;
      playTime += entranceLeft + (frozen + running) * 1000;
    }

    if (previous.arrows !== state.arrows) {
      // An explosion restarts the countdown, so it is the only time it goes up.
      state.arrows.forEach((arrow, i) => {
        if (arrow.bombCountdown > previous.arrows[i].bombCountdown)
          explodedAt.set(arrow.arrowId, playTime);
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
      state = finishLevel(
        state,
        classicRound ? tetProgress.hasNext : levelIndex + 1 < levels.length,
      );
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
    if (state.frozenFor > 0) freezeEffect.show();
    moveStatus.textContent = "";
    updateHud(state);
    draw();
    if (!classicRound) chapterProgress.savePosition(chapter, levels[levelIndex]);
    lastTick = performance.now();
    frameId = requestAnimationFrame(animate);
  }

  function resetRound() {
    cancelAnimationFrame(frameId);
    freezeEffect.hide();
    hintEffect.cancel();
    resetInput();
    clearFeedback();
    recordSelection = createFeedbackTracker();
    state = createGameState(
      classicRound ? tetProgress.current.level : levels[levelIndex],
    );
    exits = [];
    ripples = [];
    blockedUntil.clear();
    explodedAt.clear();
    playTime = 0;
    levelLabel.textContent = classicRound
      ? tetProgress.current.name
      : `Level ${levelIndex + 1}`;
  }

  function restart() {
    resetRound();
    resume();
  }

  function interactiveBoard() {
    return playTime >= ENTRANCE_DURATION && state.status === "Playing"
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
      if (previous.hintId !== state.hintId) hintEffect.cancel();

      const blocked = state.hearts < previous.hearts;
      const effect = recordSelection(!blocked, playTime - ENTRANCE_DURATION);
      if (effect) showFeedback(effect);
      if (blocked) {
        for (const arrow of group)
          blockedUntil.set(arrow.arrowId, playTime + BLOCKED_DURATION);
        draw();
        updateHud(state);
        moveStatus.textContent = "Blocked · −1 heart";
        if (state.status !== "Playing") pause();
      } else {
        moveStatus.textContent = "";
        for (const arrow of group)
          exits.push(createExit(arrow, previous, playTime));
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

  function useBooster(key, button) {
    if (!interactiveBoard()) return;
    tick();
    if (state.status !== "Playing") return;
    const previousBalance = wallet.balance;
    const previous = state;
    state = wallet.useOrBuy(state, key);
    updateHud(state);
    if (wallet.balance < previousBalance) coinDisplay.spend(button, wallet.balance);
    if (previous.frozenFor === 0 && state.frozenFor > 0) freezeEffect.show();
    if (previous.hintId === null && state.hintId !== null)
      hintEffect.play(hintButton, canvas, () => state, state.hintId);
    draw();
  }

  freezeButton.addEventListener("click", () => useBooster("freezes", freezeButton));
  hintButton.addEventListener("click", () => useBooster("hints", hintButton));
  document.querySelector("#resume").addEventListener("click", resumePausedGame);
  pauseMenu.addEventListener("cancel", (event) => {
    event.preventDefault();
    resumePausedGame();
  });
  function showMainMenu() {
    pauseMenu.close();
    chapterBlessing.hidden = true;
    if (classicRound) {
      pausedTet = saveRound();
      leaveTet();
    }
    document.body.classList.remove("in-tet", "tet-complete");
    clearFeedback();
    game.hidden = true;
    mainMenu.hidden = false;
    const completed = state.status === "GameCompleted";
    menuResume.textContent = `${completed ? "Replay" : "Resume"} · ${levelLabel.textContent}`;
    menuChapter.hidden = chapterProgress.unlocked === chapter;
    menuChapter.textContent = !tetProgress.finished && tetProgress.current
      ? `Resume · ${tetProgress.current.name}`
      : `${chapterProgress.unlocked.name} chapter`;
    menuLevel.textContent = levelLabel.textContent;
    menuResume.focus();
  }

  document.querySelector("#to-menu").addEventListener("click", showMainMenu);
  roomMenu.addEventListener("click", showMainMenu);
  menuChapter.addEventListener("click", () => {
    if (chapterProgress.unlocked !== chapter) enterTet();
  });
  menuResume.addEventListener("click", () => {
    if (state.status === "GameCompleted") restart();
    else resumePausedGame();
  });
  menuLevel.addEventListener("click", restart);
  document.querySelector("#restart").addEventListener("click", restart);
  document.querySelector("#restart-dialog").addEventListener("click", restart);
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  proceed.addEventListener("click", () => {
    if (state.status === "LevelCompleted") {
      if (classicRound) tetProgress.startNext();
      else levelIndex++;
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

  if (position.chapter === tet) {
    // Keep a Classic round available for the menu without starting its clock.
    resetRound();
    state = pauseGame(state);
    enterTet();
  } else {
    restart();
  }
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
