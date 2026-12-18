const GATHER = 1400;

export async function fillMoneyBag() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const board = document.querySelector("#board");
  const area = board.getBoundingClientRect();
  const { width: w, height: h } = area;
  const bag = Math.min(w, h) * 0.5;
  const tall = bag * 0.8;
  const left = (w - bag) / 2;
  const top = h * 0.56;
  const size = bag * 0.17;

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
  stage.style.setProperty("--bag", `${bag}px`);
  scene.append(stage);

  const add = (tag, styles, html = "") => {
    const element = document.createElement(tag);
    Object.assign(element.style, styles);
    element.innerHTML = html;
    stage.append(element);
    return element;
  };
  const fadeIn = { duration: 350, delay: GATHER - 250, fill: "both" };

  // One dot flies from a random spot on the board to its place, then fades out.
  function dot(x, y, color) {
    const element = add("s", { background: color });
    element.animate(
      [
        {
          transform: `translate(${Math.random() * w}px, ${Math.random() * h}px)`,
          opacity: 0,
        },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(${x}px, ${y}px)`, opacity: 1, offset: 0.8 },
        { transform: `translate(${x}px, ${y}px)`, opacity: 0 },
      ],
      {
        duration: GATHER * (1 + Math.random() * 0.15),
        easing: "ease-in-out",
        fill: "both",
      },
    );
  }

  const solidBag = add(
    "div",
    { left: `${left}px`, top: `${top}px` },
    "<b>Lộc</b>",
  );
  solidBag.className = "money-bag";
  solidBag.animate([{ opacity: 0 }, { opacity: 1 }], fadeIn);

  // Body (ellipse), neck and gold tie.
  for (let i = 0; i < 180; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) / 2;
    dot(
      left + bag * (0.5 + Math.cos(angle) * radius),
      top + tall * (0.5 + Math.sin(angle) * radius),
      "#e0202a",
    );
  }
  for (let i = 0; i < 45; i++) {
    dot(
      left + bag * (0.25 + Math.random() * 0.5),
      top + tall * (Math.random() * 0.3 - 0.2),
      "#c30d18",
    );
    if (i < 20)
      dot(left + bag * (0.27 + i * 0.023), top + tall * 0.07, "#ffc62b");
  }

  for (let i = 0; i < 14; i++) {
    const x = w / 2 + ((i % 7) - 3) * size * 1.2;
    const y = h * (i < 7 ? 0.14 : 0.3) + (i % 2) * size * 0.4;
    for (let j = 0; j < 10; j++) {
      const angle = (j / 10) * Math.PI * 2;
      dot(
        x + Math.cos(angle) * size * 0.35,
        y + Math.sin(angle) * size * 0.35,
        "#ffd23f",
      );
    }
    const coin = add("i", {
      left: `${x - size / 2}px`,
      top: `${y - size / 2}px`,
      width: `${size}px`,
      height: `${size}px`,
    });
    coin.animate([{ opacity: 0 }, { opacity: 1 }], fadeIn);
    coin.animate(
      [
        { transform: "none", opacity: 1 },
        { opacity: 1, offset: 0.85 },
        {
          transform: `translate(${(w / 2 - x) * 0.85}px, ${top - tall * 0.1 - y}px) rotate(320deg)`,
          opacity: 0,
        },
      ],
      {
        duration: 900,
        delay: GATHER + 400 + i * 130,
        easing: "cubic-bezier(.45,0,.9,.6)",
        fill: "forwards",
      },
    );
  }

  board.style.visibility = "hidden";
  document.body.append(scene);
  await new Promise((resolve) => setTimeout(resolve, 5200));
  scene.remove();
  board.style.visibility = "";
}
