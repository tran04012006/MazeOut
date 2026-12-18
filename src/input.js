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
  onPointerMove,
  onHighlight,
  getArrowAt = ({ x, y }) => `${x},${y}`,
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

  canvas.addEventListener("pointermove", (event) => {
    if (!event.isPrimary) return;
    if (press && press.pointerId !== event.pointerId) return;
    if (!press && event.pointerType !== "mouse") return;

    const cell = cellAt(event);
    const onPressedArrow = press && cell && getArrowAt(cell) === press.arrowId;
    onHighlight?.(!press || onPressedArrow ? cell : null);
  });

  canvas.addEventListener("pointerleave", (event) => {
    if (event.isPrimary && (!press || press.pointerId === event.pointerId)) {
      onHighlight?.(null);
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const point = pointerPosition(event, canvas.getBoundingClientRect(), getBoard());
    if (!point) return;
    onPointerDown?.(point);
    if (press || !event.isPrimary) return;

    canvas.setPointerCapture(event.pointerId);
    const cell = { x: Math.floor(point.x), y: Math.floor(point.y) };
    press = { pointerId: event.pointerId, cell, arrowId: getArrowAt(cell) };
    onHighlight?.(cell);
  });

  canvas.addEventListener("pointerup", (event) => {
    if (event.pointerId !== press?.pointerId) return;
    const start = press;
    const end = cellAt(event);
    press = null;
    onHighlight?.(null);
    if (event.button !== 0 || !end || start.arrowId == null) return;
    if (getArrowAt(end) === start.arrowId) {
      onSelect(start.cell.x, start.cell.y);
    }
  });

  function cancelPress(event) {
    if (event.pointerId !== press?.pointerId) return;
    press = null;
    onHighlight?.(null);
  }

  canvas.addEventListener("pointercancel", cancelPress);
  canvas.addEventListener("lostpointercapture", cancelPress);

  return () => {
    press = null;
    onHighlight?.(null);
  };
}
