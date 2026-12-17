const FLIGHT_DURATION = 750;
const READING_DURATION = 2200;

// Flies the revealed card into the teller's hand and lets the teller study it.
export async function readCard(button, room, teller) {
  const sprite = room.querySelector("#teller");
  const name = button.textContent;
  const from = button.getBoundingClientRect();
  const destination = sprite.querySelector(".reading-card");
  const to = destination.getBoundingClientRect();
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  // The bounding box includes rotation. Scale to the card's unrotated width.
  const { width, rotate } = getComputedStyle(destination);
  const scale = parseFloat(width) / from.width;

  const card = document.createElement("div");
  card.className = "held-card";
  card.setAttribute("aria-hidden", "true");
  const label = document.createElement("span");
  label.textContent = name;
  card.append(label);
  Object.assign(card.style, {
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
  });
  const thought = document.createElement("div");
  thought.className = "teller-thought";
  thought.setAttribute("aria-hidden", "true");
  thought.innerHTML = "<i></i><i></i><i></i>";

  room.append(card);
  button.style.visibility = "hidden";
  try {
    await card.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${dx * 0.4}px, ${dy * 0.5 - from.height * 0.6}px) scale(1.1) rotate(10deg) rotateY(90deg)`,
        },
        {
          transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(${rotate}) rotateY(180deg)`,
        },
      ],
      { duration: FLIGHT_DURATION, easing: "ease-in-out", fill: "forwards" },
    ).finished;

  } finally {
    card.remove();
    button.style.visibility = "";
  }

  // The THINKING sprite holds the card until the teller changes state.
  teller.speak("play", `${name}… Để thầy xem quẻ này nào.`);
  sprite.append(thought);
  try {
    await new Promise((resolve) => setTimeout(resolve, READING_DURATION));
  } finally {
    thought.remove();
  }
}
