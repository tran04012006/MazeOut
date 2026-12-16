export function pointerToCell({ clientX, clientY }, rect, board) {
  // Pointer coordinates and the canvas rectangle both use CSS pixels, even on HiDPI.
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;

  return {
    x: Math.floor(x * board.width / rect.width),
    y: Math.floor(y * board.height / rect.height),
  };
}

export function bindBoardInput(canvas, getBoard, onSelect) {
  let press = null;

  function cellAt(event) {
    return pointerToCell(event, canvas.getBoundingClientRect(), getBoard());
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (press || !event.isPrimary || event.button !== 0) return;
    const cell = cellAt(event);
    if (!cell) return;

    canvas.setPointerCapture(event.pointerId);
    press = { pointerId: event.pointerId, cell };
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
