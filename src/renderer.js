import { directions } from "./game.js";

export const BLOCKED_DURATION = 250;
export const RIPPLE_DURATION = 250;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (t, p = 3) => 1 - (1 - t) ** p;

// Ngẫu nhiên cố định theo seed, để hạt không nhảy vị trí giữa các frame
function rand(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function drawStar(ctx, x, y, size, rotation) {
  const k = size * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(k, -k, size, 0);
  ctx.quadraticCurveTo(k, k, 0, size);
  ctx.quadraticCurveTo(-k, k, -size, 0);
  ctx.quadraticCurveTo(-k, -k, 0, -size);
  ctx.fill();
  ctx.restore();
}

const SPARK_COLORS = ["#07877a", "#2dd4bf", "#5eead4", "#fbbf24", "#fde68a"];
const SPARK_COUNT = 12;

export function drawRipples(ctx, ripples, now) {
  ctx.save();
  for (const { x, y, start } of ripples) {
    const t = clamp01((now - start) / RIPPLE_DURATION);
    if (t >= 1) continue;
    const seed = x * 13.37 + y * 7.77 + (start % 10000) * 0.001;

    // 1. Quầng sáng
    const glowR = 0.15 + 0.4 * easeOut(t);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, glowR);
    glow.addColorStop(0, "rgba(94, 234, 212, 0.55)");
    glow.addColorStop(0.5, "rgba(45, 212, 191, 0.2)");
    glow.addColorStop(1, "rgba(45, 212, 191, 0)");
    ctx.globalAlpha = (1 - t) ** 2;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, glowR, 0, 2 * Math.PI);
    ctx.fill();

    // 2. Hai vòng sóng lệch pha, mảnh dần
    for (const [delay, color, maxR] of [
      [0, "#07877a", 0.48],
      [0.18, "#2dd4bf", 0.36],
    ]) {
      const p = clamp01((t - delay) / (1 - delay));
      if (p <= 0) continue;
      ctx.globalAlpha = 0.75 * (1 - p) ** 1.5;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.008 + 0.05 * (1 - p);
      ctx.beginPath();
      ctx.arc(x, y, 0.06 + maxR * easeOut(p), 0, 2 * Math.PI);
      ctx.stroke();
    }

    // 3. Chớp sáng ở tâm
    const flash = clamp01(t / 0.35);
    if (flash < 1) {
      ctx.globalAlpha = 1 - flash;
      ctx.fillStyle = "#fffbea";
      drawStar(ctx, x, y, 0.12 + 0.22 * easeOut(flash), flash * 0.8);
    }

    // 4. Sao lấp lánh bay ra
    for (let i = 0; i < SPARK_COUNT; i++) {
      const r1 = rand(seed + i),
        r2 = rand(seed + i + 50),
        r3 = rand(seed + i + 100);
      const life = clamp01(t / (0.6 + 0.4 * r3));
      if (life >= 1) continue;
      const angle = ((i + r1 * 0.8) / SPARK_COUNT) * 2 * Math.PI;
      const dist = 0.08 + (0.28 + 0.32 * r2) * easeOut(life);
      const px = x + Math.cos(angle) * dist;
      const py = y + Math.sin(angle) * dist + 0.12 * life * life;
      const twinkle = 0.65 + 0.35 * Math.sin(life * 18 + r1 * 6.28);
      const size =
        (0.035 + 0.055 * r3) * Math.sin(Math.PI * Math.sqrt(life)) * twinkle;
      ctx.globalAlpha = (1 - life ** 2) * twinkle;
      ctx.fillStyle =
        SPARK_COLORS[(i + Math.floor(r2 * 5)) % SPARK_COLORS.length];
      drawStar(ctx, px, py, size, r1 * Math.PI + life * 2);
    }
  }
  ctx.restore();
}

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
