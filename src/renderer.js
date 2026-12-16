const angles = { up: -Math.PI / 2, right: 0, down: Math.PI / 2, left: Math.PI };

function drawArrow(ctx, arrow, badgeRadius) {
  const [x, y] = arrow.cells[0];
  ctx.save();
  ctx.translate(x + 0.5, y + 0.5);
  ctx.strokeStyle = ctx.fillStyle = "#101317";
  ctx.lineWidth = 0.145;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 1; i < arrow.cells.length; i++) {
    const [cx, cy] = arrow.cells[i];
    ctx.lineTo(cx - x, cy - y);
  }
  ctx.rotate(angles[arrow.direction]);
  // A single-cell arrow needs a short shaft of its own.
  ctx.moveTo(arrow.cells.length === 1 ? -0.34 : 0, 0);
  ctx.lineTo(0.12, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0.4, 0);
  ctx.lineTo(-0.015, -0.255);
  ctx.lineTo(-0.015, 0.255);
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

export function renderBoard(canvas, state) {
  canvas.style.setProperty("--board-ratio", state.width / state.height);
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);

  // Draw in grid coordinates so each cell spans one unit at every resolution.
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / state.width, 0, 0, canvas.height / state.height, 0, 0);
  const cellSize = rect.width / state.width;
  const badgeRadius = Math.min(0.27, Math.max(0.17, 8 / cellSize));
  for (const arrow of state.arrows) {
    drawArrow(ctx, arrow, badgeRadius);
  }
}
