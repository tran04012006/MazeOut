// Đường nứt zíc zắc chạy từ trên xuống giữa trái tim
const CRACK = [
  [50, 0],
  [42, 22],
  [58, 40],
  [41, 60],
  [56, 78],
  [50, 100],
];
const points = (list) =>
  `polygon(${list.map(([x, y]) => `${x}% ${y}%`).join(", ")})`;
const HALVES = [
  {
    side: -1,
    clip: points([[-20, -20], [50, -20], ...CRACK, [50, 120], [-20, 120]]),
  },
  {
    side: 1,
    clip: points([[120, -20], [50, -20], ...CRACK, [50, 120], [120, 120]]),
  },
];

/**
 * Làm trái tim vỡ đôi rồi biến mất, sau đó để lại trái tim rỗng.
 * @param {SVGElement} heart thẻ <svg> của trái tim sắp mất
 */
export function breakHeart(heart, duration = 900) {
  if (!heart || heart.classList.contains("empty")) return Promise.resolve();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    heart.classList.add("empty");
    return Promise.resolve();
  }

  // Chụp vị trí và màu TRƯỚC khi chuyển sang .empty
  const rect = heart.getBoundingClientRect();
  const style = getComputedStyle(heart);
  const halves = HALVES.map(({ side, clip }) => {
    const half = heart.cloneNode(true);
    half.removeAttribute("id");
    half.setAttribute("aria-hidden", "true");
    for (const name of ["--heart-fill", "--heart-edge"]) {
      half.style.setProperty(name, style.getPropertyValue(name));
    }
    Object.assign(half.style, {
      position: "fixed",
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: "0",
      pointerEvents: "none",
      zIndex: "1000",
      color: style.color,
      fill: style.fill,
      stroke: style.stroke,
      clipPath: clip,
      transformOrigin: "50% 90%",
    });
    return { half, side };
  });

  heart.classList.add("empty");
  const w = rect.width;
  return Promise.all(
    halves.map(({ half, side }) => {
      document.body.append(half);
      const at = (x, y, deg, scale = 1) =>
        `translate(${side * x * w}px, ${y * w}px) rotate(${side * deg}deg) scale(${scale})`;
      const animation = half.animate(
        [
          { offset: 0, transform: at(0, 0, 0), opacity: 1 },
          { offset: 0.15, transform: at(0, 0, 0, 1.2), opacity: 1 },
          {
            offset: 0.35,
            transform: at(0.18, -0.05, 16, 1.1),
            opacity: 1,
            easing: "ease-in",
          },
          { offset: 1, transform: at(0.55, 1.2, 55, 0.7), opacity: 0 },
        ],
        { duration, easing: "ease-out", fill: "forwards" },
      );
      return animation.finished.catch(() => {}).finally(() => half.remove());
    }),
  );
}
