import { createFortuneTeller } from "../fortune-teller.js";

const transitions = {
  IDLE: { play: "THINKING", finale: "BLESSING" },
  THINKING: { win: "BLESSING", lose: "ENCOURAGING", finale: "BLESSING" },
  ENCOURAGING: { play: "THINKING" },
  BLESSING: { play: "THINKING", wait: "IDLE" },
};

export function nextTellerState(state, event) {
  return transitions[state][event] ?? state;
}

export function createTeller(room, dialogue) {
  const portrait = createFortuneTeller(room.querySelector(".teller-portrait"));
  const speech = room.querySelector("#teller-speech");
  const text = speech.querySelector("span");
  let state = "IDLE";
  let typingTimer;
  let idleTimer;

  function setState(next) {
    state = next;
    room.dataset.state = state;
    portrait.setMood(state.toLowerCase());
  }

  function reset() {
    clearTimeout(typingTimer);
    clearTimeout(idleTimer);
    setState("IDLE");
  }

  function speak(event, blessing) {
    clearTimeout(typingTimer);
    clearTimeout(idleTimer);
    setState(nextTellerState(state, event));
    const line = event === "finale" ? dialogue.final : blessing ?? dialogue[state];
    speech.setAttribute("aria-label", line);
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 36;
    let length = delay ? 1 : line.length;
    function type() {
      text.textContent = line.slice(0, length);
      if (length < line.length) {
        length++;
        typingTimer = setTimeout(type, delay);
      }
    }
    type();
    if (event === "win") {
      idleTimer = setTimeout(() => speak("wait"), line.length * delay + 4000);
    }
  }

  return { speak, reset };
}

export function celebrate(room) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const confetti = document.createElement("div");
  confetti.className = "tet-confetti";
  confetti.setAttribute("aria-hidden", "true");
  room.append(confetti);
  for (let i = 0; i < 54; i++) {
    const petal = document.createElement("span");
    petal.textContent = i % 3 === 0 ? "✿" : "◆";
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.animationDelay = `${Math.random() * 1.4}s`;
    confetti.append(petal);
  }
  setTimeout(() => confetti.remove(), 4500);
}
