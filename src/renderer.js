import { directions } from "./game.js";

export const BLOCKED_DURATION = 250;

export function createExit(arrow, board, start) {
  const [x, y] = arrow.cells[0];
  const toEdge = {
    up: y + 0.5,
    right: board.width - x - 0.5,
    down: board.height - y - 0.5,
    left: x + 0.5,
  };
  // Include the rounded tail cap and the short shaft of a single-cell arrow.
  const length = arrow.cells.length === 1 ? 0.34 : arrow.cells.length - 1;
  const distance = toEdge[arrow.direction] + length + 0.075;
  const duration = Math.min(1100, Math.max(160, distance * 80));
  // Successful exits disarm bombs immediately.
  return { arrow: { direction: arrow.direction, cells: arrow.cells }, start, duration, distance };
}

export function exitPath(arrow, distance) {
  const { cells, direction } = arrow;
  if (distance <= 0) return cells;
  const [x, y] = cells[0];
  const [dx, dy] = directions[direction];
  const forward = (steps) => [x + dx * steps, y + dy * steps];
  const head = forward(distance);
  if (cells.length === 1) return [head];

  // Extend the head and trim exactly the same length off the original tail.
  const remaining = cells.length - 1 - distance;
  if (remaining <= 0) return [head, forward(-remaining)];

  const index = Math.floor(remaining);
  const path = [head, ...cells.slice(0, index + 1)];
  const fraction = remaining - index;
  if (fraction > 0) {
    const [ax, ay] = cells[index];
    const [bx, by] = cells[index + 1];
    path.push([ax + (bx - ax) * fraction, ay + (by - ay) * fraction]);
  }
  return path;
}

function drawArrow(ctx, arrow, badgeRadius, distance = 0, color = "#101317") {
  const path = exitPath(arrow, distance);
  const [x, y] = path[0];
  ctx.save();
  ctx.translate(x + 0.5, y + 0.5);
  ctx.fillStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 1; i < path.length; i++) {
    const [cx, cy] = path[i];
    ctx.lineTo(cx - x, cy - y);
  }
  const [dx, dy] = directions[arrow.direction];
  ctx.rotate(Math.atan2(dy, dx));
  // A single-cell arrow needs a short shaft of its own.
  ctx.moveTo(arrow.cells.length === 1 ? -0.34 : 0, 0);
  ctx.lineTo(0.12, 0);
  // Separate paths when two exits cross a newly freed cell.
  if (distance > 0) {
    ctx.strokeStyle = "white";
    ctx.lineWidth = 0.245;
    ctx.stroke();
  }
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 0.145;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-0.015, -0.255);
  ctx.lineTo(0.4, 0);
  ctx.lineTo(-0.015, 0.255);
  if (distance > 0) {
    ctx.strokeStyle = "white";
    ctx.lineWidth = 0.1;
    ctx.stroke();
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (arrow.bombCountdown !== undefined) {
    // Keep the badge behind the tip and inside the head cell at the board edges.
    const badgeX = x + (arrow.direction === "right" ? badgeRadius : 1 - badgeRadius);
    const badgeY = y + (arrow.direction === "up" ? 1 - badgeRadius : badgeRadius);
    ctx.save();
    ctx.translate(badgeX, badgeY);
    ctx.scale(badgeRadius, badgeRadius);
    ctx.fillStyle = "#183342";
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.font = "bold 1.25px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(Math.ceil(arrow.bombCountdown), 0, 0, 1.75);
    ctx.restore();
  }
}

export function renderBoard(canvas, state, exits = [], now = 0, blockedUntil) {
  const boardRatio = String(state.width / state.height);
  if (canvas.style.getPropertyValue("--board-ratio") !== boardRatio) {
    canvas.style.setProperty("--board-ratio", boardRatio);
  }
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.round(rect.width * ratio);
  const height = Math.round(rect.height * ratio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  // Draw in grid coordinates so each cell spans one unit at every resolution.
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / state.width, 0, 0, canvas.height / state.height, 0, 0);
  ctx.clearRect(0, 0, state.width, state.height);
  const cellSize = rect.width / state.width;
  const badgeRadius = Math.min(0.27, Math.max(0.17, 8 / cellSize));
  for (const arrow of state.arrows) {
    const end = blockedUntil?.get(arrow.id);
    if (end === undefined || now >= end) {
      drawArrow(ctx, arrow, badgeRadius);
      continue;
    }
    const progress = 1 - (end - now) / BLOCKED_DURATION;
    ctx.save();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ctx.translate(0.12 * (1 - progress) * Math.sin(progress * 4 * Math.PI), 0);
    }
    drawArrow(ctx, arrow, badgeRadius, 0, "#cb2f35");
    ctx.restore();
  }
  for (const exit of exits) {
    const progress = (now - exit.start) / exit.duration;
    drawArrow(ctx, exit.arrow, badgeRadius, progress * exit.distance);
  }
}
