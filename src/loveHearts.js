const GATHER = 1400;
const RISE = 1800;
const TIE = 900;

export function tieHearts() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const board = document.querySelector("#board");
  const area = board.getBoundingClientRect();
  const { width: w, height: h } = area;
  const size = Math.min(w, h) * 0.28;
  const y = h * 0.4;
  const sink = h * 0.3; // how far below their final spot the hearts start
  const spread = size * 0.9; // half the final distance between the hearts

  const scene = document.createElement("div");
  scene.className = "money-scene";
  scene.setAttribute("aria-hidden", "true");
  const stage = document.createElement("div");
  stage.className = "money-stage";
  Object.assign(stage.style, {
    left: `${area.left}px`,
    top: `${area.top}px`,
    width: `${w}px`,
    height: `${h}px`,
  });
  scene.append(stage);

  const add = (tag, className, styles = {}) => {
    const element = document.createElement(tag);
    element.className = className;
    Object.assign(element.style, styles);
    stage.append(element);
    return element;
  };
  const at = (px, py) => `translate(${px}px, ${py}px)`;

  function dot(frames, options, color) {
    const element = add("s", "", { background: color });
    element.animate(frames, {
      fill: "both",
      easing: "ease-in-out",
      ...options,
    });
  }

  for (const side of [-1, 1]) {
    const x = w / 2 + side * spread;
    const startX = w / 2 + side * size * 0.45;
    const heart = add("div", "love-heart", {
      left: `${x - size / 2}px`,
      top: `${y - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
    });
    heart.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 350,
      delay: GATHER - 250,
      fill: "both",
    });
    heart.animate(
      [
        {
          transform: `${at(startX - x, sink)} rotate(${side * -12}deg) scale(0.6)`,
        },
        { transform: "translate(0px, 0px) rotate(0deg) scale(1)" },
      ],
      { duration: RISE, delay: GATHER, easing: "ease-in-out", fill: "both" },
    );
    // Heartbeat once the thread has tied them.
    heart.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], {
      duration: 500,
      delay: GATHER + RISE + TIE,
      iterations: 2,
    });

    // Dots gather into the small heart at its starting spot.
    for (let i = 0; i < 90; i++) {
      const t = Math.random() * Math.PI * 2;
      const r = (Math.sqrt(Math.random()) * size * 0.3) / 17;
      const px = startX + 16 * Math.sin(t) ** 3 * r;
      const py =
        y +
        sink -
        (13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t)) *
          r;
      dot(
        [
          { transform: at(Math.random() * w, Math.random() * h), opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { transform: at(px, py), opacity: 1, offset: 0.8 },
          { transform: at(px, py), opacity: 0 },
        ],
        { duration: GATHER },
        i % 3 ? "#e8233f" : "#ff6f8b",
      );
    }
  }

  // The red thread runs from one heart's tip to the other's.
  const thread = add("span", "love-thread", {
    left: `${w / 2 - spread}px`,
    top: `${y + size / 2 - 3}px`,
    width: `${spread * 2}px`,
    height: `${size * 0.6}px`,
  });
  thread.animate(
    [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
    {
      duration: TIE,
      delay: GATHER + RISE,
      easing: "ease-in-out",
      fill: "both",
    },
  );

  for (let i = 0; i < 48; i++) {
    const turn = (i / 48) * Math.PI * 2;
    const reach = size * (i % 2 ? 1.7 : 1.4);
    dot(
      [
        { transform: at(w / 2, y), opacity: 0 },
        { opacity: 1, offset: 0.15 },
        {
          transform: at(
            w / 2 + Math.cos(turn) * reach,
            y + Math.sin(turn) * reach,
          ),
          opacity: 0,
        },
      ],
      { duration: 900, delay: GATHER + RISE + TIE, easing: "ease-out" },
      i % 2 ? "#ffd23f" : "#ff6f8b",
    );
  }

  board.style.visibility = "hidden";
  document.body.append(scene);
  setTimeout(() => {
    scene.remove();
    board.style.visibility = "";
  }, 5400);
}
