import {
  advanceTimeWithEvents, createGameState, directions, finishLevel,
  getArrowIdAt, moveArrow, moveGroup,
} from "../src/game.js";
import { bindBoardInput, pointerToCell } from "../src/input.js";
import { loadLevels, validateLevels } from "../src/levels.js";
import { BLOCKED_DURATION, createExit, renderBoard } from "../src/renderer.js";
import { analyzeLevel } from "../src/solver.js";

export function parseLevels(text) {
  const data = JSON.parse(text);
  const levels = Array.isArray(data) ? data : [data];
  validateLevels(levels);
  return levels;
}

export function exportJSON(levels, currentOnly) {
  validateLevels(levels);
  return JSON.stringify(currentOnly ? levels[0] : levels, null, 2) + "\n";
}

// Fill skipped cells on a fast drag. Retracing the last segment shortens it.
export function extendPath(path, { x, y }) {
  let [cx, cy] = path.at(-1);
  while (cx !== x || cy !== y) {
    if (Math.abs(x - cx) >= Math.abs(y - cy)) cx += Math.sign(x - cx);
    else cy += Math.sign(y - cy);
    const previous = path.at(-2);
    if (previous && previous[0] === cx && previous[1] === cy) path.pop();
    else path.push([cx, cy]);
  }
}

export function makeArrow(arrowId, path) {
  // The game stores the head first, opposite to the drawing gesture.
  const cells = [...path].reverse();
  let direction = "right";
  if (cells.length > 1) {
    const [[x, y], [px, py]] = cells;
    direction = Object.keys(directions).find((key) => {
      const [dx, dy] = directions[key];
      return x - px === dx && y - py === dy;
    });
  }
  return { arrowId, direction, cells };
}

export function linkPartner(arrows, arrow, partnerId) {
  const previous = arrows.find((item) => item.arrowId === arrow.partnerId);
  if (previous) delete previous.partnerId;
  delete arrow.partnerId;
  if (!partnerId) return;
  const partner = arrows.find((item) => item.arrowId === partnerId);
  arrow.partnerId = partnerId;
  partner.partnerId = arrow.arrowId;
}

export function editLevel(level, change) {
  const next = structuredClone(level);
  change(next);
  // A blank board is an unfinished draft. The game validator rejects it on export.
  if (next.arrows.length) validateLevels([next]);
  else if (!String(next.levelId).trim() || !(next.timeLimit > 0) ||
    ![next.width, next.height].every((n) => Number.isInteger(n) && n > 0)) {
    throw new Error("Enter an ID, positive time and whole grid dimensions.");
  }
  return next;
}

function blankLevel(levels) {
  let levelId = 1;
  while (levels.some((level) => String(level.levelId) === String(levelId))) levelId++;
  return { levelId, width: 8, height: 6, timeLimit: 30, arrows: [] };
}

export function advancePlaytest(play, now) {
  // A slow frame must not charge time beyond the final exit animation.
  const end = play.state.arrows.length || !play.exits.length
    ? now : Math.max(...play.exits.map((exit) => exit.start + exit.duration));
  const elapsed = Math.min(now, end) - play.now;
  play.now = now;
  const { state, explosions } = advanceTimeWithEvents(play.state, elapsed / 1000);
  for (const id of explosions) play.blasts.set(id, now);
  play.exits = play.exits.filter((exit) => exit.start + exit.duration > now);
  play.state = play.exits.length ? state : finishLevel(state, false);
}

export async function startEditor() {
  const $ = (id) => document.getElementById(id);
  const canvas = $("board");
  const fields = ["levelId", "width", "height", "timeLimit"];
  let levels = [];
  let index = 0;
  let selected = null;
  let mode = "draw";
  let stroke = null;
  let play = null;
  let dirty = false;
  const history = [];
  const level = () => levels[index];
  const arrow = (board) => board.arrows.find((item) => item.arrowId === selected);

  function message(text, error = false) {
    $("message").textContent = text;
    $("message").classList.toggle("error", error);
  }

  function guide() {
    message(mode === "draw"
      ? "Drag from tail to head. Tap an arrow to edit it."
      : "Choose an arrow on the grid to edit it.");
  }

  function paint() {
    if (play) {
      renderBoard(canvas, play.state, play.exits, play.now, play.blocked, 1, null, play.blasts);
      return;
    }
    const board = level();
    canvas.style.backgroundSize = `${100 / board.width}% ${100 / board.height}%`;
    if (stroke) {
      const draft = makeArrow(stroke.id, stroke.path);
      renderBoard(canvas, { ...board, arrows: [...board.arrows, draft] }, [], 0, null, 1, draft.arrowId);
    } else {
      renderBoard(canvas, board, [], 0, null, 1, selected);
    }
  }

  function inspect() {
    const item = arrow(level());
    $("empty").hidden = !!item;
    $("options").hidden = $("delete").hidden = !item;
    $("arrowId").textContent = item?.arrowId ?? "";
    if (!item) return;
    $("direction").value = item.direction;
    $("bomb").value = item.bombCountdown ?? "";
    $("bomb").disabled = !!item.partnerId;
    $("partner").disabled = item.bombCountdown !== undefined;
    $("partner").replaceChildren(new Option("None", ""));
    for (const other of level().arrows) {
      if (other === item || other.bombCountdown !== undefined) continue;
      if (other.partnerId && other.partnerId !== selected) continue;
      $("partner").add(new Option(other.arrowId, other.arrowId));
    }
    $("partner").value = item.partnerId ?? "";
  }

  function refresh() {
    const board = level();
    $("levels").replaceChildren(...levels.map((item, i) =>
      new Option(`Level ${item.levelId} · ${item.width} × ${item.height}`, i)));
    $("levels").selectedIndex = index;
    for (const key of fields) $(key).value = board[key];
    $("undo").disabled = !history.length;
    $("count").textContent = `${board.arrows.length} arrows`;
    const stats = board.arrows.length ? analyzeLevel(board) : null;
    $("play").disabled = !stats;
    $("result").textContent = !stats ? "Empty" : stats.solvable ? "Solvable" : "Deadlock";
    $("result").classList.toggle("error", stats?.solvable === false);
    $("moves").textContent = stats?.minimumMoves ?? "–";
    $("initial").textContent = stats?.initialMoves ?? "–";
    $("forced").textContent = stats?.forcedMovesCount ?? "–";
    $("depth").textContent = stats?.dependencyDepth ?? "–";
    inspect();
    paint();
  }

  function openLevel(i) {
    index = i;
    selected = stroke = null;
    history.length = 0;
    refresh();
    guide();
  }

  function commit(change, selection = selected) {
    try {
      const next = editLevel(level(), change);
      if (levels.some((item, i) => i !== index &&
        (item.levelId === next.levelId || item.legacyId === next.levelId))) {
        throw new Error("This level ID is already in use.");
      }
      history.push({ board: level(), selected });
      levels[index] = next;
      selected = selection;
      dirty = true;
      guide();
    } catch (error) {
      message(error.message, true);
    }
    refresh();
  }

  document.querySelector("main").inert = $("import").disabled = true;
  $("single").disabled = $("all").disabled = true;
  let loadError;
  try {
    levels = await loadLevels();
  } catch (error) {
    levels = [blankLevel([])];
    loadError = error;
  }
  openLevel(0);
  if (loadError) message(`Could not open game levels. ${loadError.message}`, true);
  $("single").disabled = $("all").disabled = false;
  document.querySelector("main").inert = $("import").disabled = false;
  new ResizeObserver(paint).observe(canvas);

  $("levels").onchange = () => openLevel($("levels").selectedIndex);
  $("new").onclick = () => {
    levels.push(blankLevel(levels));
    dirty = true;
    openLevel(levels.length - 1);
    $("draw").click();
  };
  $("undo").onclick = () => {
    const last = history.pop();
    levels[index] = last.board;
    selected = last.selected;
    refresh();
    guide();
  };
  for (const key of fields) {
    $(key).onchange = () => commit((board) => {
      if (key !== "levelId") board[key] = $(key).valueAsNumber;
      else {
        const id = $(key).value.trim();
        board.levelId = /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)) ? Number(id) : id;
      }
    });
  }
  $("direction").onchange = () => commit((board) => {
    arrow(board).direction = $("direction").value;
  });
  $("bomb").onchange = () => commit((board) => {
    if ($("bomb").value === "") delete arrow(board).bombCountdown;
    else arrow(board).bombCountdown = $("bomb").valueAsNumber;
  });
  $("partner").onchange = () => commit((board) => {
    linkPartner(board.arrows, arrow(board), $("partner").value);
  });
  $("delete").onclick = () => commit((board) => {
    linkPartner(board.arrows, arrow(board), null);
    board.arrows = board.arrows.filter((item) => item.arrowId !== selected);
  }, null);

  for (const tool of ["draw", "select"]) {
    $(tool).onclick = () => {
      mode = tool;
      $("draw").setAttribute("aria-pressed", mode === "draw");
      $("select").setAttribute("aria-pressed", mode === "select");
      canvas.classList.toggle("select", mode === "select");
      guide();
    };
  }

  const cellAt = (event) => pointerToCell(event, canvas.getBoundingClientRect(), level());
  canvas.addEventListener("pointerdown", (event) => {
    if (play || stroke || !event.isPrimary || event.button !== 0) return;
    const cell = cellAt(event);
    if (!cell) return;
    selected = getArrowIdAt(createGameState(level()), cell.x, cell.y);
    inspect();
    guide();
    if (!selected && mode === "draw") {
      let n = 1;
      while (level().arrows.some((item) => item.arrowId === "a" + n)) n++;
      stroke = { pointer: event.pointerId, id: "a" + n, path: [[cell.x, cell.y]] };
      canvas.setPointerCapture(event.pointerId);
    }
    paint();
  });

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerId !== stroke?.pointer) return;
    const cell = cellAt(event);
    if (!cell) return;
    extendPath(stroke.path, cell);
    paint();
  });
  canvas.addEventListener("pointerup", (event) => {
    if (event.pointerId !== stroke?.pointer) return;
    const { id, path } = stroke;
    stroke = null;
    const cell = cellAt(event);
    if (!cell) return paint();
    extendPath(path, cell);
    commit((board) => board.arrows.push(makeArrow(id, path)), id);
  });
  canvas.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId !== stroke?.pointer) return;
    stroke = null;
    paint();
  });

  $("import").onclick = () => $("file").click();
  $("file").onchange = async () => {
    const file = $("file").files[0];
    if (!file) return;
    $("file").value = "";
    try {
      const incoming = parseLevels(await file.text());
      if (play || (dirty && !confirm("Replace the open levels? Unexported edits will be lost."))) return;
      levels = incoming;
      dirty = false;
      openLevel(0);
      message(`Imported ${file.name}`);
    } catch (error) {
      message(error.message, true);
    }
  };

  function download(currentOnly) {
    $("export").open = false;
    try {
      const json = exportJSON(currentOnly ? [level()] : levels, currentOnly);
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = currentOnly ? `level-${level().levelId}.json` : "levels.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (!currentOnly || levels.length === 1) dirty = false;
      message("JSON exported. The game files are unchanged.");
    } catch (error) {
      message(error.message, true);
    }
  }
  $("single").onclick = () => download(true);
  $("all").onclick = () => download(false);
  document.addEventListener("click", (event) => {
    if (!$("export").contains(event.target)) $("export").open = false;
  });
  window.addEventListener("beforeunload", (event) => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = true;
    }
  });

  function setPlaying(active) {
    $("properties").disabled = $("arrow").disabled = $("import").disabled = active;
    $("tools").hidden = active;
    $("score").hidden = $("retry").hidden = !active;
    $("play").textContent = active ? "Stop" : "▶ Playtest";
    canvas.classList.toggle("playing", active);
  }

  function startTest() {
    if (play) cancelAnimationFrame(play.frame);
    stroke = null;
    play = {
      state: createGameState(level()), exits: [], blocked: new Map(), blasts: new Map(),
      now: performance.now(), frame: null,
    };
    setPlaying(true);
    message("Tap arrows to test the level. Stop to return to editing.");
    frame();
  }

  function frame() {
    if (play.state.status === "Playing") advancePlaytest(play, performance.now());
    const { status, hearts, timeRemaining } = play.state;
    $("score").textContent = `♥ ${hearts} · ${Math.ceil(timeRemaining)}s`;
    paint();
    if (status === "Playing") play.frame = requestAnimationFrame(frame);
    else {
      const outcome = { GameCompleted: "Level cleared!", TimeOut: "Time’s up.", OutOfHearts: "Out of hearts." };
      message(outcome[status], status !== "GameCompleted");
    }
  }

  bindBoardInput(canvas, () => play?.state.status === "Playing" ? play.state : null, (x, y) => {
    if (!play || play.state.status !== "Playing") return;
    advancePlaytest(play, performance.now());
    if (play.state.status !== "Playing") return;
    const previous = play.state;
    const id = getArrowIdAt(previous, x, y);
    if (!id || play.blocked.get(id) > play.now) return;
    play.state = moveArrow(previous, id);
    for (const item of moveGroup(previous, id)) {
      if (play.state.hearts < previous.hearts) play.blocked.set(item.arrowId, play.now + BLOCKED_DURATION);
      else play.exits.push(createExit(item, previous, play.now));
    }
  });
  $("retry").onclick = startTest;
  $("play").onclick = () => {
    if (!play) return startTest();
    cancelAnimationFrame(play.frame);
    play = null;
    setPlaying(false);
    guide();
    paint();
  };
}
