// Keep a static image in each button even when the board changes chapters.
export function renderBoosterIcons() {
  for (const [id, draw] of [
    ["freeze-icon", drawFreezeIcon],
    ["hint-icon", drawHintIcon],
  ]) {
    const image = document.getElementById(id);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 120;
    draw(canvas);
    image.src = canvas.toDataURL();
  }
}

function prepareIcon(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(canvas.width / 100, 0, 0, canvas.height / 100, 0, 0);
  ctx.clearRect(0, 0, 100, 100);
  return ctx;
}

export function drawFreezeIcon(canvas) {
  const ctx = prepareIcon(canvas);

  const ice = ctx.createLinearGradient(8, 5, 92, 95);

  ice.addColorStop(0, "#f2fdff");
  ice.addColorStop(0.45, "#9fe6ff");
  ice.addColorStop(1, "#268ac2");

  ctx.beginPath();
  ctx.roundRect(8, 9, 84, 82, 15);
  ctx.fillStyle = ice;
  ctx.fill();

  ctx.strokeStyle = "#5aafd8";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(50, 23, 11, 8, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "#607784";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(50, 55, 29, 0, Math.PI * 2);
  ctx.fillStyle = "#748794";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(50, 55, 25, 0, Math.PI * 2);
  ctx.fillStyle = "#fff9e5";
  ctx.fill();

  ctx.strokeStyle = "#50606a";

  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;

    ctx.beginPath();
    ctx.moveTo(
      50 + Math.cos(angle) * 20,
      55 + Math.sin(angle) * 20
    );
    ctx.lineTo(
      50 + Math.cos(angle) * 23,
      55 + Math.sin(angle) * 23
    );
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(50, 37);
  ctx.lineTo(50, 55);
  ctx.lineTo(64, 63);
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.fillStyle = "#bdeeff35";
  ctx.beginPath();
  ctx.roundRect(8, 9, 84, 82, 15);
  ctx.fill();

  ctx.strokeStyle = "#ffffffbb";
  ctx.lineWidth = 2;

  const cracks = [
    [[10, 15], [27, 32], [16, 47]],
    [[85, 12], [73, 27], [84, 43]],
    [[10, 80], [25, 65], [32, 69]],
    [[85, 88], [70, 75], [79, 67]]
  ];

  for (const crack of cracks) {
    ctx.beginPath();

    crack.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.stroke();
  }
}

export function drawHintIcon(canvas) {
  const ctx = prepareIcon(canvas);

  const glass = ctx.createRadialGradient(36, 25, 2, 50, 40, 40);

  glass.addColorStop(0, "#fffde0");
  glass.addColorStop(0.5, "#ffed65");
  glass.addColorStop(1, "#ffcb20");

  ctx.beginPath();

  ctx.moveTo(34, 68);
  ctx.bezierCurveTo(34, 58, 20, 57, 20, 35);
  ctx.bezierCurveTo(20, -1, 80, -1, 80, 35);
  ctx.bezierCurveTo(80, 57, 66, 58, 66, 68);

  ctx.closePath();

  ctx.save();
  ctx.shadowColor = "#ffd238";
  ctx.shadowBlur = 9;
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "#e4b529";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const metal = ctx.createLinearGradient(34, 0, 66, 0);

  metal.addColorStop(0, "#61676f");
  metal.addColorStop(0.5, "#f1f4fa");
  metal.addColorStop(1, "#727782");

  ctx.beginPath();
  ctx.roundRect(34, 67, 32, 22, 4);
  ctx.fillStyle = metal;
  ctx.fill();

  for (let y = 71; y <= 85; y += 5) {
    ctx.beginPath();
    ctx.moveTo(34, y);
    ctx.lineTo(66, y);
    ctx.strokeStyle = "#555e68";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.roundRect(41, 88, 18, 7, 3);
  ctx.fillStyle = "#606d7d";
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(36, 24, 8, 12, 0.6, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff60";
  ctx.fill();
}
