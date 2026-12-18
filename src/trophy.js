const GATHER = 1600; // các chấm bay về và ghép thành cúp
const SPIN = 3000; // cúp xoay vòng vòng có hào quang
const BURST = 1200; // tia sáng bung ra ở cuối
const DOTS = 460;
const COLORS = ["#ffd23f", "#ffb703", "#fff1a8", "#e09f00", "#ffe27a"];

// Lấy ngẫu nhiên các điểm 3D trên bề mặt cúp (toạ độ đơn vị: x, y ∈ [-1, 1]).
function trophyPoints(n) {
  const pts = [];
  const rand = Math.random;
  while (pts.length < n) {
    const pick = rand();
    const a = rand() * Math.PI * 2;
    if (pick < 0.5) {
      // Thân cúp (tròn xoay), rộng ở trên, thon dần xuống dưới.
      const y = -1 + rand() * 1.1;
      const t = (y + 1) / 1.1;
      const r = 0.62 * (1 - 0.45 * t * t) * (0.88 + 0.12 * rand());
      pts.push([r * Math.cos(a), y, r * Math.sin(a)]);
    } else if (pick < 0.7) {
      // Hai quai cầm bên hông.
      const side = rand() < 0.5 ? -1 : 1;
      const arc = (rand() - 0.5) * Math.PI;
      const rad = 0.18 + 0.12 * rand();
      pts.push([
        side * 0.6 + side * Math.cos(arc) * rad,
        -0.5 + Math.sin(arc) * rad * 1.3,
        (rand() - 0.5) * 0.12,
      ]);
    } else if (pick < 0.78) {
      // Cuống cúp.
      const y = 0.1 + rand() * 0.45;
      const r = 0.1 + 0.03 * rand();
      pts.push([r * Math.cos(a), y, r * Math.sin(a)]);
    } else if (pick < 0.88) {
      // Đế trên loe dần.
      const y = 0.55 + rand() * 0.2;
      const r = (0.25 + ((y - 0.55) / 0.2) * 0.2) * (0.9 + 0.1 * rand());
      pts.push([r * Math.cos(a), y, r * Math.sin(a)]);
    } else {
      // Đế dưới (dạng đĩa).
      const y = 0.75 + rand() * 0.2;
      const r = 0.55 * Math.sqrt(rand());
      pts.push([r * Math.cos(a), y, r * Math.sin(a)]);
    }
  }
  return pts;
}

export function showTrophy() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const board = document.querySelector("#board");
  const area = board.getBoundingClientRect();
  const { width: w, height: h } = area;
  const size = Math.min(w, h) * 0.5; // chiều cao cúp
  const S = size / 2;
  const cx = w / 2;
  const cy = h * 0.45;
  const total = GATHER + SPIN;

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

  const add = (parent, tag, className, styles = {}) => {
    const element = document.createElement(tag);
    element.className = className;
    Object.assign(element.style, styles);
    parent.append(element);
    return element;
  };
  const at3 = (x, y, z = 0) => `translate3d(${x}px, ${y}px, ${z}px)`;
  const centered = (d) => ({
    left: `${cx - d / 2}px`,
    top: `${cy - d / 2}px`,
    width: `${d}px`,
    height: `${d}px`,
    position: "absolute",
    borderRadius: "50%",
    pointerEvents: "none",
  });

  // ---- Hào quang (nằm phía sau cúp) ----
  const glow = add(stage, "div", "trophy-glow", {
    ...centered(size * 2.4),
    background:
      "radial-gradient(circle, rgba(255,230,130,.9) 0%, rgba(255,190,40,.35) 40%, rgba(255,190,40,0) 70%)",
  });
  glow.animate(
    [
      { opacity: 0, transform: "scale(0.4)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    { duration: 700, delay: GATHER - 500, easing: "ease-out", fill: "both" },
  );
  glow.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], {
    duration: 900,
    delay: GATHER + 200,
    iterations: 4,
    easing: "ease-in-out",
  });

  const rays = add(stage, "div", "trophy-rays", {
    ...centered(size * 3.2),
    background:
      "repeating-conic-gradient(from 0deg, rgba(255,215,80,.55) 0deg 6deg, rgba(255,215,80,0) 6deg 20deg)",
    WebkitMaskImage: "radial-gradient(circle, #000 12%, transparent 68%)",
    maskImage: "radial-gradient(circle, #000 12%, transparent 68%)",
  });
  rays.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 700,
    delay: GATHER - 400,
    fill: "both",
  });
  rays.animate([{ rotate: "0deg" }, { rotate: "360deg" }], {
    duration: SPIN + BURST,
    delay: GATHER - 400,
    easing: "linear",
    fill: "both",
  });

  // ---- Cúp 3D làm từ các chấm ----
  const holder = add(stage, "div", "trophy-holder", {
    position: "absolute",
    left: `${cx}px`,
    top: `${cy}px`,
    width: "0px",
    height: "0px",
    perspective: "900px",
  });
  const trophy = add(holder, "div", "trophy", {
    position: "absolute",
    left: "0px",
    top: "0px",
    width: "0px",
    height: "0px",
    transformStyle: "preserve-3d",
  });
  // Xoay nhiều vòng và dừng lại ở mặt trước.
  trophy.animate(
    [{ transform: "rotateY(0deg)" }, { transform: "rotateY(1080deg)" }],
    { duration: total, easing: "ease-in-out", fill: "both" },
  );

  for (const [ux, uy, uz] of trophyPoints(DOTS)) {
    const d = 4 + Math.random() * 3;
    const dot = add(trophy, "s", "", {
      position: "absolute",
      left: `${-d / 2}px`,
      top: `${-d / 2}px`,
      width: `${d}px`,
      height: `${d}px`,
      borderRadius: "50%",
      background: COLORS[Math.floor(Math.random() * COLORS.length)],
      boxShadow: "0 0 6px rgba(255,200,60,.9)",
    });
    const px = ux * S,
      py = uy * S,
      pz = uz * S;
    dot.animate(
      [
        {
          transform: at3(
            (Math.random() - 0.5) * w,
            (Math.random() - 0.5) * h,
            (Math.random() - 0.5) * size * 2,
          ),
          opacity: 0,
        },
        { opacity: 1, offset: 0.2 },
        { transform: at3(px, py, pz), opacity: 1, offset: 0.85 },
        { transform: at3(px, py, pz), opacity: 1 },
      ],
      { duration: GATHER, easing: "ease-in-out", fill: "both" },
    );
    // Lấp lánh nhẹ khi cúp đã thành hình.
    dot.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], {
      duration: 500 + Math.random() * 500,
      delay: GATHER + Math.random() * 600,
      iterations: 6,
    });
  }

  // ---- Vòng sáng + tia sáng bung ra khi cúp dừng xoay ----
  const ring = add(stage, "div", "trophy-ring", {
    ...centered(size * 1.2),
    border: "3px solid #ffd23f",
    boxSizing: "border-box",
  });
  ring.animate(
    [
      { transform: "scale(0.3)", opacity: 1 },
      { transform: "scale(2)", opacity: 0 },
    ],
    { duration: BURST, delay: total, easing: "ease-out", fill: "both" },
  );

  for (let i = 0; i < 48; i++) {
    const turn = (i / 48) * Math.PI * 2;
    const reach = size * (i % 2 ? 1.2 : 0.95);
    const spark = add(stage, "s", "", {
      position: "absolute",
      left: "0px",
      top: "0px",
      width: "6px",
      height: "6px",
      borderRadius: "50%",
      background: i % 2 ? "#ffd23f" : "#fff1a8",
    });
    spark.animate(
      [
        { transform: at3(cx, cy), opacity: 0 },
        { opacity: 1, offset: 0.15 },
        {
          transform: at3(
            cx + Math.cos(turn) * reach,
            cy + Math.sin(turn) * reach,
          ),
          opacity: 0,
        },
      ],
      { duration: 900, delay: total, easing: "ease-out", fill: "both" },
    );
  }

  // Mờ dần toàn cảnh ở cuối rồi dọn dẹp.
  const end = total + BURST;
  stage.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 400,
    delay: end - 400,
    fill: "both",
  });

  board.style.visibility = "hidden";
  document.body.append(scene);
  setTimeout(() => {
    scene.remove();
    board.style.visibility = "";
  }, end + 100);
}
