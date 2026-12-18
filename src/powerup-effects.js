function createOverlay(className) {
  const canvas = document.createElement("canvas");
  canvas.className = className;
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  return canvas;
}

function resizeCanvas(canvas) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

function drawIceBranch(ctx, x, y, angle, length, depth) {
  if (depth === 0) return;
  const dx = Math.cos(angle) * length;
  const dy = Math.sin(angle) * length;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx, y + dy);
  ctx.lineWidth = depth * 0.55;
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.18 + depth * 0.16})`;
  ctx.stroke();

  for (const t of [0.4, 0.7]) {
    const bx = x + dx * t;
    const by = y + dy * t;
    drawIceBranch(ctx, bx, by, angle + 0.8, length * 0.42, depth - 1);
    drawIceBranch(ctx, bx, by, angle - 0.8, length * 0.42, depth - 1);
  }
}

export function createFreezeEffect() {
  const canvas = createOverlay("freeze-overlay");

  function draw() {
    const { ctx, width, height } = resizeCanvas(canvas);
    const length = Math.min(width, height) * 0.21;
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      drawIceBranch(ctx, width * t, 0, Math.PI / 2, length, 3);
      drawIceBranch(ctx, width * t, height, -Math.PI / 2, length, 3);
      drawIceBranch(ctx, 0, height * t, 0, length, 3);
      drawIceBranch(ctx, width, height * t, Math.PI, length, 3);
    }
  }

  return {
    show() {
      draw();
      canvas.classList.add("active");
      window.addEventListener("resize", draw);
    },
    hide() {
      canvas.classList.remove("active");
      window.removeEventListener("resize", draw);
    },
  };
}

// Both rectangles and the overlay's drawing units are in CSS pixels.
export function getHintPath(button, board, state, arrow) {
  const [x, y] = arrow.cells[0];
  const start = {
    x: button.left + button.width / 2,
    y: button.top + button.height / 2,
  };
  const end = {
    x: board.left + (x + 0.5) * board.width / state.width,
    y: board.top + (y + 0.5) * board.height / state.height,
  };
  const control = {
    x: Math.min((start.x + end.x) / 2 + 70, Math.max(button.right, board.right)),
    y: Math.max(0, (start.y + end.y) / 2 - 80),
  };
  return { start, control, end };
}

function drawSpark(ctx, x, y, size) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const radius = i % 2 === 0 ? size : size * 0.35;
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

function drawTrail(ctx, { start, control, end }, progress) {
  ctx.shadowColor = "#ffdc55";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#fff3ad";
  for (let i = 8; i >= 0; i--) {
    const t = progress - i * 0.035;
    if (t < 0) continue;
    const u = 1 - t;
    const x = u * u * start.x + 2 * u * t * control.x + t * t * end.x;
    const y = u * u * start.y + 2 * u * t * control.y + t * t * end.y;
    ctx.globalAlpha = 1 - i / 9;
    drawSpark(ctx, x, y, 9 - i);
  }
}

function drawFlash(ctx, target, progress) {
  ctx.globalAlpha = 1 - progress;
  ctx.strokeStyle = "#ffcf48";
  ctx.lineWidth = 3;
  ctx.shadowColor = "#ffcf48";
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 12 + progress * 18, 0, Math.PI * 2);
  ctx.stroke();
}

export function createHintEffect(onArrival) {
  const canvas = createOverlay("hint-overlay");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frameId;
  let flying = false;

  function cancel() {
    if (frameId === undefined) return;
    cancelAnimationFrame(frameId);
    frameId = undefined;
    flying = false;
    canvas.width = 0;
  }

  function play(button, board, getState, arrowId) {
    cancel();
    if (reducedMotion.matches) return;
    const startedAt = performance.now();
    const duration = 750;
    const flashDuration = 650;
    let surface = resizeCanvas(canvas);
    flying = true;

    function animate(now) {
      const state = getState();
      const arrow = state.arrows.find((item) => item.arrowId === arrowId);
      if (!arrow || state.status !== "Playing" || state.hintId !== arrowId) {
        cancel();
        return;
      }
      const elapsed = Math.max(0, now - startedAt);
      if (flying && (elapsed >= duration || reducedMotion.matches)) {
        flying = false;
        onArrival();
      }
      if (elapsed >= duration + flashDuration || reducedMotion.matches) {
        cancel();
        return;
      }
      if (
        canvas.clientWidth !== surface.width ||
        canvas.clientHeight !== surface.height
      ) {
        surface = resizeCanvas(canvas);
      }
      const { ctx, width, height } = surface;
      const path = getHintPath(
        button.getBoundingClientRect(),
        board.getBoundingClientRect(),
        state,
        arrow,
      );
      ctx.clearRect(0, 0, width, height);
      if (flying) drawTrail(ctx, path, elapsed / duration);
      else drawFlash(ctx, path.end, (elapsed - duration) / flashDuration);
      frameId = requestAnimationFrame(animate);
    }

    frameId = requestAnimationFrame(animate);
  }

  return {
    play,
    cancel,
    get flying() { return flying; },
  };
}
