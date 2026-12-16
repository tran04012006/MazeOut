function pointerPosition({ clientX, clientY }, rect, board) {
  if (!board) return null;
  // Pointer coordinates and the canvas rectangle both use CSS pixels, even on HiDPI.
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;

  return {
    x: x * board.width / rect.width,
    y: y * board.height / rect.height,
  };
}

export function pointerToCell(event, rect, board) {
  const point = pointerPosition(event, rect, board);
  return point && { x: Math.floor(point.x), y: Math.floor(point.y) };
}

export function bindBoardInput(
  canvas,
  getBoard,
  onSelect,
  onPointerDown,
  onPointerMove
) {
  let press = null;
  let lastTrailTime = -Infinity;

  function cellAt(event) {
    return pointerToCell(event, canvas.getBoundingClientRect(), getBoard());
  }

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;

    const now = performance.now();
    if (now - lastTrailTime < 16) return;

    const point = pointerPosition(
      event,
      canvas.getBoundingClientRect(),
      getBoard()
    );
    if (!point) return;

    lastTrailTime = now;
    onPointerMove?.(point);
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const point = pointerPosition(event, canvas.getBoundingClientRect(), getBoard());
    if (!point) return;
    onPointerDown?.(point);
    if (press || !event.isPrimary) return;

    canvas.setPointerCapture(event.pointerId);
    press = { pointerId: event.pointerId, cell: { x: Math.floor(point.x), y: Math.floor(point.y) } };
  });

  canvas.addEventListener("pointerup", (event) => {
    if (event.pointerId !== press?.pointerId) return;
    const start = press.cell;
    press = null;
    const end = cellAt(event);
    if (event.button === 0 && end && start.x === end.x && start.y === end.y) {
      onSelect(end.x, end.y);
    }
  });

  function cancelPress(event) {
    if (event.pointerId === press?.pointerId) press = null;
  }

  canvas.addEventListener("pointercancel", cancelPress);
  canvas.addEventListener("lostpointercapture", cancelPress);

  return () => {
    press = null;
  };
}
