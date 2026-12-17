const GATHER = 1400;
const RISE = 1800;
const BLOOM = 800;

export function growClover() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const board = document.querySelector("#board");
  const area = board.getBoundingClientRect();
  const { width: w, height: h } = area;
  const leaf = Math.min(w, h) * 0.3;
  const x = w / 2;
  const y = h * 0.42;
  const sink = h * 0.3; // how far below its final spot the bud starts

  const scene = document.createElement("div");
  scene.className = "money-scene";
  scene.setAttribute("aria-hidden", "true");
  const stage = document.createElement("div");
  stage.className = "money-stage clover-stage";
  Object.assign(stage.style, {
    left: `${area.left}px`,
    top: `${area.top}px`,
    width: `${w}px`,
    height: `${h}px`,
  });
  scene.append(stage);

  const add = (parent, tag, className = "") => {
    const element = document.createElement(tag);
    element.className = className;
    parent.append(element);
    return element;
  };

  const clover = add(stage, "div", "clover");
  Object.assign(clover.style, { left: `${x}px`, top: `${y}px` });
  clover.style.setProperty("--leaf", `${leaf}px`);
  add(clover, "span", "clover-stem").style.height = `${h - y}px`;
  clover.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 350,
    delay: GATHER - 250,
    fill: "both",
  });
  clover.animate(
    [{ transform: `translateY(${sink}px)` }, { transform: "translateY(0)" }],
    { duration: RISE, delay: GATHER, easing: "ease-in-out", fill: "both" },
  );

  // Folded leaves point upwards as a bud, then spread to their own angle.
  for (const angle of [-120, 120, 0]) {
    add(clover, "div", "clover-leaf").animate(
      [
        { transform: `rotate(${angle * 0.1}deg) scale(0.45)` },
        { transform: `rotate(${angle}deg) scale(1.12)`, offset: 0.7 },
        { transform: `rotate(${angle}deg) scale(1)` },
      ],
      {
        duration: BLOOM,
        delay: GATHER + RISE,
        easing: "ease-out",
        fill: "both",
      },
    );
  }

  function dot(frames, options, color) {
    const element = add(stage, "s");
    element.style.background = color;
    element.animate(frames, {
      fill: "both",
      easing: "ease-in-out",
      ...options,
    });
  }
  const at = (px, py) => `translate(${px}px, ${py}px)`;

  // Dots gather into the bud and its stem.
  for (let i = 0; i < 180; i++) {
    const turn = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random());
    const stem = i % 4 === 0;
    const px = stem ? x : x + Math.cos(turn) * radius * leaf * 0.2;
    const py = stem
      ? y + sink + Math.random() * (h - y - sink)
      : y + sink - leaf * 0.22 + Math.sin(turn) * radius * leaf * 0.22;
    dot(
      [
        { transform: at(Math.random() * w, Math.random() * h), opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: at(px, py), opacity: 1, offset: 0.8 },
        { transform: at(px, py), opacity: 0 },
      ],
      { duration: GATHER },
      stem ? "#1f8a3b" : "#3fbf4f",
    );
  }

  // A ring of dots bursts out as the leaves open.
  for (let i = 0; i < 48; i++) {
    const turn = (i / 48) * Math.PI * 2;
    const reach = leaf * (i % 2 ? 1.5 : 1.2);
    dot(
      [
        { transform: at(x, y), opacity: 0 },
        { opacity: 1, offset: 0.15 },
        {
          transform: at(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach),
          opacity: 0,
        },
      ],
      { duration: 900, delay: GATHER + RISE + 200, easing: "ease-out" },
      i % 2 ? "#ffd23f" : "#3fbf4f",
    );
  }

  board.style.visibility = "hidden";
  document.body.append(scene);
  setTimeout(() => {
    scene.remove();
    board.style.visibility = "";
  }, 5200);
}
