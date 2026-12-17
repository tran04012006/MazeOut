import { directions, findBlocker } from "./game.js";

export const BLOCKED_DURATION = 700;
const SHAKE_DURATION = 250;
const BLINK_COUNT = 2; // số lần arrow cản đường chớp đỏ
const BLOCKED_COLOR = "#cb2f35";
export const RIPPLE_DURATION = 250;
export const ENTRANCE_DURATION = 1200;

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
  for (const { x, y, start, type } of ripples) {
    const t = clamp01((now - start) / RIPPLE_DURATION);
    if (t >= 1) continue;
    if (type === "trail") {
      ctx.save();

      const life = 1 - t;
      const radius = 0.18 * life;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, "rgba(255, 255, 255, 1)");
      glow.addColorStop(0.3, "rgba(94, 234, 212, 0.9)");
      glow.addColorStop(1, "rgba(45, 212, 191, 0)");

      ctx.globalAlpha = life;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      continue;
    }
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

const SINGLE_CELL_SHAFT = 0.34;

export function createExit(arrow, board, start) {
  const [x, y] = arrow.cells[0];
  const toEdge = {
    up: y + 0.5,
    right: board.width - x - 0.5,
    down: board.height - y - 0.5,
    left: x + 0.5,
  };
  // Include the rounded tail cap and the short shaft of a single-cell arrow.
  const length =
    arrow.cells.length === 1 ? SINGLE_CELL_SHAFT : arrow.cells.length - 1;
  const distance = toEdge[arrow.direction] + length + 0.075;
  const duration = Math.min(1100, Math.max(160, distance * 80));
  // Successful exits disarm bombs immediately.
  const palette = Math.floor(Math.random() * ARROW_PALETTES.length);
  return {
    arrow: {
      arrowId: arrow.arrowId,
      partnerId: arrow.partnerId,
      direction: arrow.direction,
      cells: arrow.cells,
    },
    start,
    duration,
    distance,
    palette,
  };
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

const IDLE_COLOR = "#183342";
const HOVER_COLOR = "#00BFA5";
// Tô thân arrow bằng nhiều đoạn ngắn để màu chuyển dần từ đầu (t = 0) đến đuôi (t = 1)
function strokeGradientBody(ctx, arrow, path, colorAt) {
  const [x, y] = path[0];
  const [dx, dy] = directions[arrow.direction];
  const points = [
    [dx * 0.12, dy * 0.12],
    ...path.map(([px, py]) => [px - x, py - y]),
  ];
  if (arrow.cells.length === 1)
    points.push([-dx * SINGLE_CELL_SHAFT, -dy * SINGLE_CELL_SHAFT]);
  const lengths = points
    .slice(1)
    .map(([px, py], i) => Math.hypot(px - points[i][0], py - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  const pieces = [];
  let walked = 0;
  lengths.forEach((len, i) => {
    const [ax, ay] = points[i],
      [bx, by] = points[i + 1];
    const n = Math.ceil(len / 0.06);
    for (let j = 0; j < n; j++) {
      const a = j / n,
        b = (j + 1) / n;
      pieces.push([
        ax + (bx - ax) * a,
        ay + (by - ay) * a,
        ax + (bx - ax) * b,
        ay + (by - ay) * b,
        (walked + (len * (a + b)) / 2) / total,
      ]);
    }
    walked += len;
  });
  ctx.lineWidth = 0.145;
  for (let i = pieces.length - 1; i >= 0; i--) {
    const [ax, ay, bx, by, t] = pieces[i];
    ctx.strokeStyle = colorAt(t);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
}

function drawArrow(
  ctx,
  arrow,
  badgeRadius,
  distance = 0,
  color = IDLE_COLOR,
  reveal = 1,
  bombLook = { scale: 1, alpha: 1 },
) {
  const colorAt = typeof color === "function" ? color : null;
  if (colorAt) color = colorAt(0);
  const path = exitPath(arrow, distance);
  const [x, y] = path[0];
  const [dx, dy] = directions[arrow.direction];
  const angle = Math.atan2(dy, dx);
  const shaftLength = path.length === 1 ? SINGLE_CELL_SHAFT : path.length - 1;
  const tipLength = 0.4;
  const revealedLength = reveal * (shaftLength + tipLength);
  ctx.save();
  ctx.translate(x + 0.5, y + 0.5);
  ctx.fillStyle = color;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  const [tailX, tailY] = path[path.length - 1];
  ctx.moveTo(tailX - x, tailY - y);
  for (let i = path.length - 2; i >= 0; i--) {
    const [cx, cy] = path[i];
    ctx.lineTo(cx - x, cy - y);
  }
  ctx.rotate(angle);
  if (path.length === 1) ctx.moveTo(-SINGLE_CELL_SHAFT, 0);
  else if (reveal === 1) ctx.moveTo(0, 0);
  if (reveal < 1) ctx.setLineDash([revealedLength, shaftLength + 1]);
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
  ctx.restore();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (colorAt) strokeGradientBody(ctx, arrow, path, colorAt);
  ctx.rotate(angle);
  if (reveal < 1) {
    // Uncover the triangle from its base to its tip after the shaft reaches it.
    ctx.beginPath();
    ctx.rect(
      -0.015,
      -0.26,
      Math.max(0, revealedLength - shaftLength + 0.015),
      0.52,
    );
    ctx.clip();
  }

  ctx.beginPath();
  ctx.moveTo(-0.015, -0.255);
  ctx.lineTo(tipLength, 0);
  ctx.lineTo(-0.015, 0.255);
  if (distance > 0) {
    ctx.strokeStyle = "white";
    ctx.lineWidth = 0.1;
    ctx.stroke();
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (arrow.partnerId !== undefined) {
    ctx.save();
    ctx.translate(tailX + 0.5, tailY + 0.5);
    ctx.globalAlpha *= reveal;
    ctx.beginPath();
    ctx.moveTo(0, 0.15);
    ctx.bezierCurveTo(-0.31, -0.04, -0.13, -0.24, 0, -0.11);
    ctx.bezierCurveTo(0.13, -0.24, 0.31, -0.04, 0, 0.15);
    ctx.closePath();
    ctx.fillStyle = "#ca3956";
    ctx.strokeStyle = "white";
    ctx.lineWidth = 0.04;
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  if (arrow.bombCountdown !== undefined && bombLook.alpha > 0) {
    const bomb = bombPlacement(arrow, badgeRadius);
    ctx.save();
    if (reveal < 1)
      ctx.globalAlpha *= clamp01((revealedLength - shaftLength) / tipLength);
    ctx.globalAlpha *= bombLook.alpha;
    ctx.translate(bomb.x, bomb.y);
    ctx.scale(bomb.size * bombLook.scale, bomb.size * bombLook.scale);
    drawBomb(ctx, arrow.bombCountdown, bomb.side);
    ctx.restore();
  }
}

function bombPlacement(arrow, badgeRadius) {
  const [x, y] = arrow.cells[0];
  const size = Math.min(0.27, badgeRadius * 1.25);
  // Keep the bomb behind the tip and inside the head cell, with room for the flame.
  const onRight = arrow.direction !== "right";
  return {
    x: x + (onRight ? 1 - size : size),
    y: y + (arrow.direction === "up" ? 1 - size * 1.05 : size * 1.45),
    size,
    side: onRight ? -1 : 1,
  };
}

export const BLAST_DURATION = 1100;
const BOMB_SWELL_TIME = 0.48; // giây cuối trước khi nổ, bom phồng lên

// Nội suy tuyến tính theo các mốc [t, value], t tăng dần trong [0, 1].
function keyframes(t, frames) {
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1] = frames[i];
    if (t <= t1) {
      const [t0, v0] = frames[i - 1];
      return v0 + (v1 - v0) * clamp01((t - t0) / (t1 - t0));
    }
  }
  return frames[frames.length - 1][1];
}

// Bom phồng lên trước khi nổ, biến mất khi nổ rồi mọc lại; giống demo giới thiệu.
function bombLookAt(arrow, blast) {
  if (blast !== null)
    return {
      scale: keyframes(blast, [[0, 1.35], [0.08, 0.4], [0.8, 0.4], [1, 1]]),
      alpha: keyframes(blast, [[0, 1], [0.08, 0], [0.8, 0], [1, 1]]),
    };
  const swell = 1 - (arrow.bombCountdown ?? Infinity) / BOMB_SWELL_TIME;
  if (swell <= 0) return { scale: 1, alpha: 1 };
  return {
    scale: keyframes(swell, [[0, 1], [0.41, 1.18], [0.71, 1.05], [1, 1.35]]),
    alpha: 1,
  };
}

function burstPath(ctx, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? inner : outer;
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
}

// Vụ nổ hình ngôi sao ba lớp, phóng to rồi mờ dần tại vị trí quả bom.
function drawBoom(ctx, arrow, badgeRadius, blast) {
  const scale = keyframes(blast, [[0, 0.2], [0.15, 1.1], [0.35, 1.25], [0.64, 1.55]]);
  const alpha = keyframes(blast, [[0, 0], [0.15, 1], [0.35, 0.85], [0.64, 0]]);
  if (alpha <= 0) return;
  const bomb = bombPlacement(arrow, badgeRadius);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(bomb.x, bomb.y);
  ctx.scale(bomb.size * 2.8 * scale, bomb.size * 2.8 * scale);
  burstPath(ctx, 1, 0.5);
  ctx.fillStyle = "#f0442e";
  ctx.fill();
  burstPath(ctx, 0.68, 0.36);
  ctx.fillStyle = "#ff9f1c";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 0.29, 0, 2 * Math.PI);
  ctx.fillStyle = "#fff3a3";
  ctx.fill();
  ctx.restore();
}

// Quả bom hoạt hình, thân là hình tròn bán kính 1. side: ngòi nghiêng phải (1) hoặc trái (-1).
function drawBomb(ctx, countdown, side) {
  // Lửa chuyển động theo chính đồng hồ bom, nên tự đứng yên khi game tạm dừng.
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t = still ? 0 : countdown;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Ngòi nổ
  ctx.save();
  ctx.scale(side, 1);
  ctx.beginPath();
  ctx.moveTo(0.45, -0.95);
  ctx.quadraticCurveTo(0.55, -1.38, 0.88, -1.1);
  ctx.strokeStyle = "#8a5a2b";
  ctx.lineWidth = 0.16;
  ctx.stroke();

  // Nắp kim loại
  ctx.save();
  ctx.translate(0.43, -0.8);
  ctx.rotate(0.5);
  ctx.beginPath();
  ctx.roundRect(-0.34, -0.26, 0.68, 0.46, 0.12);
  ctx.fillStyle = "#8d9aab";
  ctx.strokeStyle = "#101a26";
  ctx.lineWidth = 0.11;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Thân bom
  const body = ctx.createRadialGradient(-0.4, -0.45, 0.05, 0, 0, 1.15);
  body.addColorStop(0, "#5b6b80");
  body.addColorStop(0.45, "#2b3748");
  body.addColorStop(1, "#111a27");
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, 2 * Math.PI);
  ctx.fillStyle = body;
  ctx.strokeStyle = "#0b111b";
  ctx.lineWidth = 0.12;
  ctx.fill();
  ctx.stroke();

  // Vệt bóng
  ctx.beginPath();
  ctx.ellipse(-0.53 * side, -0.62, 0.25, 0.12, -0.75 * side, 0, 2 * Math.PI);
  ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
  ctx.fill();

  // Đốm lửa: quầng sáng, ngôi sao lửa ba lớp và tàn lửa
  const flicker = 1 + 0.13 * Math.sin(t * 17) + 0.08 * Math.sin(t * 29 + 1);
  ctx.save();
  ctx.translate(0.9 * side, -1.1);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.75 * flicker);
  glow.addColorStop(0, "rgba(255, 190, 50, 0.65)");
  glow.addColorStop(1, "rgba(255, 190, 50, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 0.75 * flicker, 0, 2 * Math.PI);
  ctx.fill();
  const spin = 0.25 * Math.sin(t * 7);
  for (const [radius, color] of [
    [0.52, "#f0442e"],
    [0.37, "#ff9f1c"],
    [0.21, "#fff3a3"],
  ]) {
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const r = radius * flicker * (i % 2 ? 0.55 : 1);
      const angle = (i * Math.PI) / 6 + spin;
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (!still) {
    for (let i = 0; i < 3; i++) {
      const life = (((t * 1.6 + i / 3) % 1) + 1) % 1;
      const angle = i * 2.2 + 0.6;
      ctx.beginPath();
      ctx.arc(
        Math.cos(angle) * (0.75 - 0.4 * life),
        Math.sin(angle) * (0.75 - 0.4 * life),
        0.09 * life,
        0,
        2 * Math.PI,
      );
      ctx.fillStyle = "#ffb627";
      ctx.fill();
    }
  }
  ctx.restore();

  // Số giây
  ctx.fillStyle = "white";
  ctx.font = "bold 1.2px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(Math.ceil(countdown), 0, 0.1, 1.6);
}

// ===== Hiệu ứng hình dạng khi arrow thoát =====
const TAU = 2 * Math.PI;
const c01 = (v) => Math.min(1, Math.max(0, v));
const poly = (ctx, pts) => {
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
};

// Mỗi hình vẽ trong hệ tọa độ bán kính ~1. Thêm hình mới bằng cách thêm 1 dòng.
const SHAPES = {
  star: (c) =>
    poly(
      c,
      Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 0.45 : 1,
          a = (i * Math.PI) / 5 - Math.PI / 2;
        return [r * Math.cos(a), r * Math.sin(a)];
      }),
    ),
  heart: (c) => {
    c.moveTo(0, 0.9);
    c.bezierCurveTo(-1.5, -0.1, -0.8, -1.2, 0, -0.35);
    c.bezierCurveTo(0.8, -1.2, 1.5, -0.1, 0, 0.9);
    c.closePath();
  },
  diamond: (c) =>
    poly(c, [
      [0, -1],
      [0.7, 0],
      [0, 1],
      [-0.7, 0],
    ]),
  circle: (c) => {
    c.arc(0, 0, 0.75, 0, TAU);
    c.closePath();
  },
  triangle: (c) =>
    poly(c, [
      [0, -1],
      [0.87, 0.5],
      [-0.87, 0.5],
    ]),
  bolt: (c) =>
    poly(c, [
      [0.2, -1],
      [-0.6, 0.2],
      [0, 0.2],
      [-0.2, 1],
      [0.6, -0.2],
      [0, -0.2],
    ]),
};
const NAMES = Object.keys(SHAPES);

// 7 sắc cầu vồng theo hue: đỏ, cam, vàng, lục, lam, chàm, tím, rồi về đỏ
const RAINBOW = [0, 28, 48, 135, 215, 245, 285, 360];
const RAINBOW_CYCLES = 1; // tốc độ màu chảy từ đầu xuống đuôi
const RAINBOW_SPREAD = 0.85; // phần cầu vồng hiện cùng lúc trên thân // số lần chạy hết 7 màu trong một lần bay
const ORBIT_TURNS = 2.5; // số vòng xoay trong một lần bay
const ORBIT_RADIUS = 0.58;

export // Bảng màu cho arrow, mỗi lần bay chọn ngẫu nhiên một bảng
const ARROW_PALETTES = [
  ["#ffbb5c", "#ff9b50", "#e35e3f", "#c63c2f"], // Màu ấm
  ["#f7f4eb", "#91c9e4", "#749bc2", "#749bc2"], // Màu lạnh
  ["#ffedaf", "#feb07f", "#ff52a2", "#f4145a"], // Màu vui vẻ
  ["#6d8293", "#969696", "#8b5354", "#c3ae9d"], // Màu buồn
  ["#96b6c5", "#adc3ce", "#efe0c9", "#f0f0e8"], // Màu dịu
  ["#00ffd1", "#30c6d4", "#ffff01", "#ff1d1e"], // Màu năng động
].map((palette) =>
  palette.map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))),
);

function paletteColor(palette, t) {
  // Đi xuôi rồi ngược bảng màu, để vòng lặp không có chỗ nhảy màu
  const u = ((t % 1) + 1) % 1;
  const pos = (1 - Math.abs(2 * u - 1)) * (palette.length - 1);
  const i = Math.min(palette.length - 2, Math.floor(pos));
  const k = pos - i;
  const from = palette[i],
    to = palette[i + 1];
  return `rgb(${from.map((v, j) => Math.round(v + (to[j] - v) * k)).join(", ")})`;
}

function rainbow(t) {
  // Đường cong Catmull-Rom qua các mốc hue: tốc độ đổi màu không bị giật ở mỗi mốc
  const n = RAINBOW.length - 1;
  const pos = (((t % 1) + 1) % 1) * n;
  const i = Math.min(n - 1, Math.floor(pos));
  const k = pos - i;
  const at = (j) => RAINBOW[((j % n) + n) % n] + 360 * Math.floor(j / n);
  const p0 = at(i - 1),
    p1 = at(i),
    p2 = at(i + 1),
    p3 = at(i + 2);
  const hue =
    0.5 *
    (2 * p1 +
      (p2 - p0) * k +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * k ** 2 +
      (3 * p1 - p0 - 3 * p2 + p3) * k ** 3);
  return `hsl(${((hue + 360) % 360).toFixed(1)}, 85%, 52%)`;
}

function drawOrbit(ctx, x, y, progress) {
  const alpha =
    Math.min(1, progress / 0.12) * (1 - clamp01((progress - 0.8) / 0.2));
  if (alpha <= 0) return;
  const spin = progress * ORBIT_TURNS * TAU;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineWidth = 0.055;
  // Vòng tròn 7 cung màu đang xoay
  const n = RAINBOW.length;
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.75 * alpha;
    ctx.strokeStyle = rainbow(i / n);
    ctx.beginPath();
    ctx.arc(
      x,
      y,
      ORBIT_RADIUS,
      spin + (i / n) * TAU,
      spin + ((i + 0.72) / n) * TAU,
    );
    ctx.stroke();
  }
  // 3 hạt tròn xoay ngược chiều
  for (let i = 0; i < 3; i++) {
    const a = -spin * 1.3 + (i / 3) * TAU;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rainbow(progress + i / 3);
    ctx.beginPath();
    ctx.arc(
      x + Math.cos(a) * (ORBIT_RADIUS + 0.16),
      y + Math.sin(a) * (ORBIT_RADIUS + 0.16),
      0.075,
      0,
      TAU,
    );
    ctx.fill();
  }
  ctx.restore();
}
const COUNT = 14;
const SIZE = 0.1;

function shape(ctx, name, x, y, size, rot, alpha) {
  if (size <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(size, size);
  ctx.beginPath();
  SHAPES[name](ctx);
  ctx.fill();
  ctx.restore();
}

function drawTailSparks(ctx, exit, progress, seed) {
  const spacing = 0.22;
  const trailLength = 7;
  const distance = progress * exit.distance;
  const first = Math.max(0, Math.ceil((distance - trailLength) / spacing));
  const last = Math.floor(distance / spacing);
  const shaft = exit.arrow.cells.length === 1 ? SINGLE_CELL_SHAFT : 0;
  const [dx, dy] = directions[exit.arrow.direction];
  const palette = ARROW_PALETTES[exit.palette];

  ctx.save();
  for (let i = first; i <= last; i++) {
    const bornAt = i * spacing;
    const age = (distance - bornAt) / trailLength;
    // Each spark starts where the tail was when it passed this point.
    const [tailX, tailY] = exitPath(exit.arrow, bornAt).at(-1);
    const phase = rand(seed + i) * TAU;
    const brightness = 0.75 + 0.25 * Math.cos(phase + age * TAU);
    const drift = 0.18 * age;
    const x = tailX + 0.5 - dx * shaft + Math.cos(phase) * drift;
    const y = tailY + 0.5 - dy * shaft + Math.sin(phase) * drift;
    ctx.globalAlpha = (1 - age) * brightness * clamp01((1 - progress) / 0.12);
    ctx.fillStyle = paletteColor(
      palette,
      RAINBOW_SPREAD - (bornAt / exit.distance) * RAINBOW_CYCLES,
    );
    drawStar(ctx, x, y, SIZE * brightness * (1 - age), phase + age);
  }
  ctx.restore();
}

function drawExit(ctx, exit, badgeRadius, progress) {
  // Tâm ô đầu arrow và hướng bay
  const [cellX, cellY] = exit.arrow.cells[0];
  const x = cellX + 0.5,
    y = cellY + 0.5;
  const [ux, uy] = directions[exit.arrow.direction];
  const seed = (exit.start % 10000) * 0.01;
  const offset = Math.floor(rand(seed) * NAMES.length);

  drawTailSparks(ctx, exit, progress, seed);
  ctx.save();
  const color = rainbow(-progress * RAINBOW_CYCLES);

  // 1. Vệt hình dạng rơi lại phía sau arrow
  for (let i = 0; i < COUNT; i++) {
    const born = (i / COUNT) * 0.75;
    const life = clamp01((progress - born) / (1 - born));
    if (life <= 0 || life >= 1) continue;
    const r = rand(seed + i + 1);
    const side = (r - 0.5) * 0.7 * Math.sqrt(life);
    const d = born * exit.distance - 0.2 * life;
    ctx.fillStyle = rainbow(born + progress);
    shape(
      ctx,
      NAMES[(i + offset) % NAMES.length],
      x + ux * d - uy * side,
      y + uy * d + ux * side,
      SIZE * (0.6 + r) * Math.sin(Math.PI * life),
      life * 5 * (r < 0.5 ? -1 : 1),
      1 - life,
    );
  }

  // 2. Bung hình dạng tại điểm xuất phát
  const burst = clamp01(progress / 0.45);
  if (burst < 1) {
    const d = 0.55 * (1 - (1 - burst) ** 3);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + seed;
      ctx.fillStyle = rainbow(i / 6 + progress);
      shape(
        ctx,
        NAMES[i],
        x + Math.cos(a) * d,
        y + Math.sin(a) * d,
        SIZE * 1.3 * (1 - burst),
        a + burst * 3,
        1 - burst,
      );
    }
    ctx.save();
    ctx.globalAlpha *= 0.6 * (1 - burst);
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.arc(x, y, 0.1 + d, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // 3. Arrow vẽ trên cùng, mờ dần ở đoạn cuối
  ctx.save();
  ctx.globalAlpha *= 1 - clamp01((progress - 0.8) / 0.2);
  drawArrow(ctx, exit.arrow, badgeRadius, progress * exit.distance, (t) =>
    paletteColor(
      ARROW_PALETTES[exit.palette],
      t * RAINBOW_SPREAD - progress * RAINBOW_CYCLES,
    ),
  );
  ctx.restore();

  // 4. Vòng tròn xoay quanh đầu arrow, bay theo arrow
  const d = progress * exit.distance;
  drawOrbit(ctx, x + ux * d, y + uy * d, progress);
}

function drawThread(ctx, [x, y], [otherX, otherY], opacity) {
  ctx.save();
  ctx.globalAlpha *= 0.68 * opacity;
  ctx.strokeStyle = "#ca3956";
  ctx.lineWidth = 0.045;
  ctx.beginPath();
  ctx.moveTo(x + 0.5, y + 0.5);
  ctx.lineTo(otherX + 0.5, otherY + 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawConnections(ctx, arrows, exits, now, entranceProgress) {
  for (const arrow of arrows) {
    if (!arrow.partnerId || arrow.arrowId > arrow.partnerId) continue;
    const partner = arrows.find((item) => item.arrowId === arrow.partnerId);
    drawThread(ctx, arrow.cells.at(-1), partner.cells.at(-1), entranceProgress);
  }
  for (const exit of exits) {
    const arrow = exit.arrow;
    if (!arrow.partnerId || arrow.arrowId > arrow.partnerId) continue;
    const partner = exits.find((item) => item.arrow.arrowId === arrow.partnerId);
    if (!partner) continue;
    const progress = clamp01((now - exit.start) / exit.duration);
    const otherProgress = clamp01((now - partner.start) / partner.duration);
    drawThread(
      ctx,
      exitPath(arrow, progress * exit.distance).at(-1),
      exitPath(partner.arrow, otherProgress * partner.distance).at(-1),
      1 - Math.max(progress, otherProgress),
    );
  }
}

export function renderBoard(
  canvas,
  state,
  exits = [],
  now = 0,
  blockedUntil,
  entranceProgress = 1,
  highlightedArrowId = null,
  explodedAt,
) {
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
  ctx.setTransform(
    canvas.width / state.width,
    0,
    0,
    canvas.height / state.height,
    0,
    0,
  );
  ctx.clearRect(0, 0, state.width, state.height);
  if (entranceProgress <= 0) return;
  const cellSize = rect.width / state.width;
  const badgeRadius = Math.min(0.27, Math.max(0.17, 8 / cellSize));
  drawConnections(ctx, state.arrows, exits, now, entranceProgress);
  if (entranceProgress < 1) {
    const t = entranceProgress;
    const reveal = t * t * (3 - 2 * t);

    for (const arrow of state.arrows) {
      drawArrow(ctx, arrow, badgeRadius, 0, IDLE_COLOR, reveal);
    }

    return;
  }
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  // id của arrow cản đường -> thời điểm ngừng chớp
  const blinking = new Map();
  const blockedPaths = new Set();
  for (const arrow of state.arrows) {
    const end = blockedUntil?.get(arrow.arrowId);
    if (end === undefined || now >= end) continue;
    const id = findBlocker(state, arrow);
    if (id !== null) blockedPaths.add(arrow.arrowId);
    if (id !== null && id !== arrow.arrowId)
      blinking.set(id, Math.max(end, blinking.get(id) ?? 0));
  }
  const blasts = new Map();
  for (const arrow of state.arrows) {
    const start = explodedAt?.get(arrow.arrowId);
    if (!reduceMotion && start !== undefined && now - start < BLAST_DURATION)
      blasts.set(arrow.arrowId, (now - start) / BLAST_DURATION);
  }
  for (const arrow of state.arrows) {
    const blast = blasts.get(arrow.arrowId) ?? null;
    const look = reduceMotion ? undefined : bombLookAt(arrow, blast);
    ctx.save();
    if (blast !== null) {
      // Rung mạnh lúc nổ rồi tắt dần, như demo giới thiệu.
      const shake = clamp01(blast / 0.4);
      const power = 0.12 * (1 - shake);
      ctx.translate(
        power * Math.sin(shake * 6 * Math.PI),
        0.4 * power * Math.sin(shake * 5 * Math.PI),
      );
    }
    const end = blockedUntil?.get(arrow.arrowId);
    if (end === undefined || now >= end) {
      const highlighted = arrow.arrowId === highlightedArrowId || arrow.partnerId === highlightedArrowId;
      const color = highlighted ? HOVER_COLOR : IDLE_COLOR;
      drawArrow(ctx, arrow, badgeRadius, 0, color, 1, look);
      const blinkEnd = blinking.get(arrow.arrowId);
      if (blinkEnd !== undefined) {
        const t = clamp01(1 - (blinkEnd - now) / BLOCKED_DURATION);
        ctx.save();
        ctx.globalAlpha = reduceMotion
          ? 1
          : Math.sin(t * BLINK_COUNT * Math.PI) ** 2;
        drawArrow(ctx, arrow, badgeRadius, 0, BLOCKED_COLOR, 1, look);
        ctx.restore();
      }
    } else {
      const progress = 1 - (end - now) / BLOCKED_DURATION;
      ctx.save();
      if (!reduceMotion) {
        const shake = clamp01((progress * BLOCKED_DURATION) / SHAKE_DURATION);
        ctx.translate(0.12 * (1 - shake) * Math.sin(shake * 4 * Math.PI), 0);
      }
      const color = arrow.partnerId && !blockedPaths.has(arrow.arrowId) ? HOVER_COLOR : BLOCKED_COLOR;
      drawArrow(ctx, arrow, badgeRadius, 0, color, 1, look);
      ctx.restore();
    }
    if (blast !== null) {
      // Arrow đỏ lên khi nổ rồi trở lại màu cũ.
      ctx.globalAlpha = keyframes(blast, [[0, 0], [0.08, 1], [0.59, 1], [0.89, 0]]);
      drawArrow(ctx, arrow, badgeRadius, 0, BLOCKED_COLOR, 1, look);
    }
    ctx.restore();
  }
  for (const arrow of state.arrows) {
    const blast = blasts.get(arrow.arrowId);
    if (blast !== undefined) drawBoom(ctx, arrow, badgeRadius, blast);
  }
  for (const exit of exits) {
    const progress = clamp01((now - exit.start) / exit.duration);
    drawExit(ctx, exit, badgeRadius, progress);
  }
}

export const VICTORY_DURATION = 1200;

export function drawVictoryBurst(canvas, progress) {
  const ctx = canvas.getContext("2d");
  const size = Math.min(canvas.width, canvas.height);
  const t = clamp01(progress);
  if (!size || t === 0 || t === 1) return;

  const maxRadius = size * 0.44;
  const expansion = easeOut(clamp01((t - 0.12) / 0.88));
  const fade = 1 - clamp01((t - 0.65) / 0.35);
  const appear = clamp01(t / 0.15);

  ctx.save();
  ctx.resetTransform();
  ctx.translate(canvas.width / 2, canvas.height / 2);

  const glowRadius = size * (0.06 + expansion * 0.44);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, glowRadius);
  glow.addColorStop(0, "white");
  glow.addColorStop(0.25, "rgba(94,234,212,0.65)");
  glow.addColorStop(0.65, "rgba(45,212,191,0.25)");
  glow.addColorStop(1, "rgba(45,212,191,0)");
  ctx.globalAlpha = fade * appear;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowRadius, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = "#5EEAD4";
  ctx.lineWidth = size * 0.008;
  ctx.globalAlpha = (1 - expansion) * appear * fade;
  ctx.beginPath();
  ctx.arc(0, 0, maxRadius * expansion, 0, TAU);
  ctx.stroke();

  const arrowCount = 16;
  const length = size * 0.075 * expansion;
  ctx.globalAlpha = fade * appear;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < arrowCount; i++) {
    const angle = TAU * i / arrowCount;
    const distance = maxRadius * expansion * (i % 2 === 0 ? 1 : 0.78);
    const color = i % 2 === 0 ? "#14B8A6" : "#FBBF24";
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(distance, 0);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = size * 0.018;
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(length * 0.4, 0);
    ctx.lineTo(-length * 0.08, -length * 0.24);
    ctx.lineTo(-length * 0.08, length * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < 40; i++) {
    const angle = i * 2.39996;
    const distance = maxRadius * expansion * (0.4 + (i % 7) * 0.085);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    const sparkleSize = size * (0.004 + (i % 3) * 0.002);
    const twinkle = 0.5 + 0.5 * Math.sin(t * 18 + i);
    ctx.globalAlpha = fade * expansion * twinkle;
    ctx.fillStyle = i % 2 === 0 ? "#FCD34D" : "#2DD4BF";
    ctx.beginPath();
    ctx.moveTo(x, y - sparkleSize * 2);
    ctx.lineTo(x + sparkleSize * 0.5, y);
    ctx.lineTo(x, y + sparkleSize * 2);
    ctx.lineTo(x - sparkleSize * 0.5, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
