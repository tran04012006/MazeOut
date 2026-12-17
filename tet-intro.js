let activeIntro = null;

export function showTetIntro() {
  // Prevent duplicate introduction screens.
  if (activeIntro) {
    return activeIntro;
  }

  // Create introduction screen.
  const dialog = document.createElement("dialog");

  dialog.className = "tet-intro";

  dialog.setAttribute("aria-labelledby", "tet-intro-title");

  dialog.innerHTML = `
    <div
      class="tet-intro__petals"
      aria-hidden="true"
    ></div>

    <div class="tet-intro__content">

      <p class="tet-intro__chapter">
        CHAPTER II
      </p>

      <h1
        id="tet-intro-title"
        class="tet-intro__title"
      >
        Tết Việt
      </h1>

      <p class="tet-intro__subtitle">
        A New Year, A New Journey
      </p>

      <div
        class="tet-intro__ornament"
        aria-hidden="true"
      >
        ━━━━ ✦ ━━━━
      </div>

      <button
        class="tet-intro__enter"
        type="button"
      >
        Enter Tết
      </button>

    </div>
  `;

  const petals = dialog.querySelector(".tet-intro__petals");

  const enterButton = dialog.querySelector(".tet-intro__enter");

  // Generate falling flowers.
  for (let i = 0; i < 12; i++) {
    const petal = document.createElement("span");

    petal.className = "tet-intro__petal";
    petal.textContent = "✿";

    petal.style.setProperty("--x", `${Math.random() * 100}%`);

    petal.style.setProperty("--size", `${18 + Math.random() * 18}px`);

    petal.style.setProperty("--duration", `${5 + Math.random() * 5}s`);

    petal.style.setProperty("--delay", `-${Math.random() * 7}s`);

    petals.append(petal);
  }

  // Prevent closing the introduction with Escape.
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
  });

  // Display introduction screen.
  document.body.append(dialog);

  dialog.showModal();

  enterButton.focus();

  activeIntro = new Promise((resolve) => {
    // Cleanup after introduction closes.
    dialog.addEventListener(
      "close",
      () => {
        dialog.remove();

        activeIntro = null;

        resolve();
      },
      { once: true },
    );

    // Enter Tet button.
    enterButton.addEventListener(
      "click",
      () => {
        enterButton.disabled = true;

        dialog.classList.add("tet-intro--leaving");

        const reducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;

        setTimeout(
          () => {
            dialog.close();
          },
          reducedMotion ? 0 : 450,
        );
      },
      { once: true },
    );
  });

  return activeIntro;
}
