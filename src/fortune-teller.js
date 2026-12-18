const MOODS = {
  idle: {
    quote: "Hãy chọn một lá bài nào!",
    pose: "Thầy bói vẫy quạt và chớp mắt",
  },
  thinking: {
    quote: "Hừm... để thầy xem nào...",
    pose: "Thầy bói chống cằm và nhíu mày",
  },
  blessing: {
    quote: "Chúc bạn năm mới vạn sự như ý!",
    pose: "Thầy bói cười tươi và xòe quạt",
  },
  encouraging: {
    quote: "Không sao, thử lại nhé!",
    pose: "Thầy bói gãi đầu và mỉm cười",
  },
};

let instanceCount = 0;

// Sparkle effect
function spark(x, y, size) {
  return `
    <path
      transform="translate(${x} ${y}) scale(${size / 10})"
      d="M0-10Q1.4-1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4-10 0Q-1.4-1.4 0-10Z"
      fill="#ffdc94"
    />
  `;
}

// Folding fan
function fan(x, y, open) {
  return `
    <g transform="translate(${x} ${y})">
      <g class="${open ? "ft-fan-open" : "ft-fan-wave"}">

        <g transform="${
          open ? "rotate(14) scale(1.13)" : "rotate(24) scale(.64 1)"
        }">

          <path
            d="M0 2L-65-38Q-49-74-21-77-9-95 7-83 36-93 65-38Z"
            fill="#a23e31"
            stroke-width="2.6"
          />

          <path
            d="M-61-39Q-47-71-20-73-9-89 8-79 33-88 61-39"
            fill="none"
            stroke="#f5c982"
            stroke-width="2.7"
          />

          <path
            d="M-51-53 0 2-34-67M-20-75 0 2-7-83M7-81 0 2l23-84M37-74 0 2l51-59"
            fill="none"
            stroke="#e7ab6c"
            stroke-width="1.35"
          />

          <path
            d="M-8-8 0 2l9-8"
            fill="#ecc486"
          />

          <circle
            cy="1"
            r="3.2"
            fill="#f5cb87"
            stroke-width="1.5"
          />

        </g>
      </g>
    </g>
  `;
}

function validateMood(mood) {
  if (!Object.hasOwn(MOODS, mood)) {
    throw new RangeError("Invalid fortune teller mood: " + mood);
  }
}

function renderMoodParts(mood, id) {
  const blessing = mood === "blessing";
  const thinking = mood === "thinking";
  const encouraging = mood === "encouraging";

  const robe = `url(#${id}-robe)`;
  const skin = `url(#${id}-skin)`;

  // Facial expressions
  const face = blessing
    ? `
    <g>
      <path
        d="M302 177q8-12 17 0m41 0q9-12 17 0"
        fill="none"
      />

      <path
        d="M326 206q14 5 28 0-2 14-14 14t-14-14Z"
        fill="#883f42"
        stroke-width="1.5"
      />

      <path
        d="M331 209h18"
        stroke="#ffeed6"
        stroke-width="2"
      />
    </g>
  `
    : `
    <g>
      <path
        d="${
          thinking
            ? "M301 163q8 0 17 6m42 0q8-6 17-6m-39 48q5-3 10 0"
            : encouraging
              ? "M301 165q8-6 17-2m41 0q9-6 17-2m-44 48q8 8 17 0"
              : "M301 166q8-5 17-3m41 0q8-5 17-2m-43 47q8 5 15 0"
        }"
        fill="none"
        stroke-width="2.4"
      />

      <g class="${mood === "idle" ? "ft-blink" : ""}">

        <path
          d="${
            encouraging
              ? "M302 177q8-7 16 0m43 0q8-7 16 0"
              : "M302 176q8 5 16 0m43 0q8 5 16 0"
          }"
          fill="none"
          stroke-width="2.4"
        />

        ${
          encouraging
            ? ""
            : `
          <circle
            cx="${thinking ? 313 : 310}"
            cy="177"
            r="2.8"
            fill="#35261f"
            stroke="none"
          />

          <circle
            cx="${thinking ? 372 : 369}"
            cy="177"
            r="2.8"
            fill="#35261f"
            stroke="none"
          />
        `
        }

      </g>
    </g>
  `;

  // State-specific body poses
  let pose;

  // THINKING
  if (thinking) {
    pose = `
      <path
        d="M429 268q-14 23-37 24l-25-66-26 6q7 48 23 81 9 21 36 13 17-6 27-18"
        fill="${robe}"
      />

      <path
        d="M343 245l29-8"
        stroke="#e9be8b"
        stroke-width="3"
      />

      <path
        d="M344 237q-11-5-15-14-3-7 1-8 4-1 8 6l6 1q-1-9 3-13 3-3 6 0l1 7q9-4 13 3 3 6-4 13Z"
        fill="${skin}"
      />
    `;
  }

  // ENCOURAGING
  else if (encouraging) {
    pose = `
      <path
        d="M424 271q25-14 23-55l-6-64-26 3-9 76 5 25m1-88 31-3"
        fill="${robe}"
      />

      <path
        d="M414 166l29-2"
        stroke="#e9be8b"
        stroke-width="3"
      />

      <g class="ft-scratch">
        <path
          d="M419 157q-2-8-8-10l-13-6q-5-3-2-6 3-3 13 2l-11-12q-4-5 0-7 3-2 14 9l-6-12q-2-5 2-6 4-1 13 16l2-6q2-4 5-2 5 6 7 24l4 13Z"
          fill="${skin}"
        />

        <path
          d="M444 119l6-5m-3 16 8-1"
          stroke="#f4cf90"
          fill="none"
          stroke-width="2"
        />
      </g>
    `;
  }

  // IDLE / BLESSING
  else {
    pose = `
      <path
        d="${
          blessing
            ? "M423 271q14 10 35-1l28-39-20-17-41 33"
            : "M421 265q18 10 28-10l8-20 25 8q-4 42-30 62-15 10-31 3"
        }"
        fill="${robe}"
      />

      <path
        d="${blessing ? "M462 221l18 16" : "M452 247l25 9"}"
        stroke="#e9be8b"
        stroke-width="3"
      />

      ${fan(blessing ? 480 : 472, blessing ? 214 : 231, blessing)}

      <path
        ${blessing ? 'transform="translate(8 -17)"' : ""}
        d="M458 239q-4-9 0-15 3-5 6-1l-1 6 5-6q8-5 13 1 4 7-5 20Z"
        fill="${skin}"
      />
    `;
  }

  return { face, pose };
}

export function renderFortuneTeller(mood = "idle", id = "ft") {
  validateMood(mood);
  const robe = `url(#${id}-robe)`;
  const skin = `url(#${id}-skin)`;
  const hat = `url(#${id}-hat)`;
  const parts = Object.keys(MOODS).map((name) => ({
    name,
    ...renderMoodParts(name, id),
  }));

  function layers(part) {
    return parts.map((item) => `
      <g class="ft-mood-layer ft-mood-${item.name} ft-${part}">
        ${item[part]}
      </g>
    `).join("");
  }

  return `
    <svg
      class="fortune-character"
      data-mood="${mood}"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="200 45 365 320"
      role="img"
      aria-label="${MOODS[mood].pose}"
    >

      <defs>

        <linearGradient
          id="${id}-robe"
          x2=".85"
          y2="1"
        >
          <stop stop-color="#457469"/>
          <stop offset="1" stop-color="#24443c"/>
        </linearGradient>

        <linearGradient
          id="${id}-hat"
          x2=".65"
          y2="1"
        >
          <stop stop-color="#45433a"/>
          <stop offset="1" stop-color="#231f1a"/>
        </linearGradient>

        <linearGradient
          id="${id}-skin"
          x2=".6"
          y2="1"
        >
          <stop stop-color="#ffe2ba"/>
          <stop offset="1" stop-color="#eaaa98"/>
        </linearGradient>

      </defs>

      <g
        stroke="#35261f"
        stroke-width="3"
        stroke-linejoin="round"
        stroke-linecap="round"
      >

        <!-- Hair and body -->

        <path
          d="M280 158q-9 25 2 47 7 13 31 17h57q20-9 28-21 8-18 1-43Z"
          fill="#352823"
        />

        <path
          d="M307 230c-28 1-49 14-66 37l-33 61 59 30h146l48-28-26-63c-16-23-38-36-64-37Z"
          fill="${robe}"
        />

        <path
          d="M314 215h53v29q-27 17-53 0Z"
          fill="${skin}"
        />

        <path
          d="M312 229q28 14 57 0v16q-1 15 23 24l-9 61h-35v-53q0-15 11-27-26 7-47-8Z"
          fill="#27463f"
        />

        <path
          d="M313 241q26 13 51 4-6 17 25 25l-9 56m-113-60q-18 31-27 63m172-69q17 33 26 66"
          fill="none"
          stroke="#e4bb88"
          stroke-width="2"
        />

        ${[264, 282, 300]
          .map(
            (y, i) => `
          <circle
            cx="${374 + i * 3}"
            cy="${y}"
            r="3.2"
            fill="#e4bb88"
            stroke="none"
          />
        `,
          )
          .join("")}

        <!-- Lotus embroidery -->

        <g
          transform="translate(290 286)"
          fill="none"
          stroke="#e4bb88"
          stroke-width="1.3"
        >
          <path
            d="M0 8C-8 4-7-3 0-9 7-3 8 4 0 8Zm0 0C-8 8-13 4-14-2c6-1 11 2 14 10Zm0 0C8 8 13 4 14-2 8-3 3 0 0 8ZM-7 11H7"
          />
        </g>

        <!-- Face -->

        <path
          d="M286 160q-21-5-17 16 3 12 15 12m113-28q21-5 17 16-3 12-15 12"
          fill="#e8a28d"
        />

        <path
          d="M285 138q13-17 54-18 39-1 58 20l1 33c1 30-24 58-57 58s-58-24-58-54Z"
          fill="${skin}"
        />

        <path
          d="M286 167q-8-13-6-24h21q-1 13-15 24Zm109 0q8-13 6-24h-21q1 13 15 24Z"
          fill="#40302a"
        />

        <path
          d="M332 181q-5 10-2 13 4 3 9 0"
          fill="none"
          stroke="#a65e62"
          stroke-width="2"
        />

        <ellipse
          cx="300"
          cy="192"
          rx="9"
          ry="4"
          fill="#e38d91"
          opacity=".65"
          stroke="none"
        />

        <ellipse
          cx="381"
          cy="192"
          rx="9"
          ry="4"
          fill="#e38d91"
          opacity=".65"
          stroke="none"
        />

        <path
          d="M314 203q11-12 26-3 15-9 26 3-9 7-26 1-17 6-26-1Zm16 19q10 3 21 0-1 9-10 13-9-4-11-13Z"
          fill="#4c352c"
          stroke="none"
        />

        ${layers("face")}

        <!-- Traditional hat -->

        <path
          d="M271 143q-8-20 3-43l8-13q25-17 61-16 39 0 59 17l8 15q9 20 2 39-14 15-70 15t-71-14Z"
          fill="${hat}"
        />

        <path
          d="M282 87q54 29 120 1m-124 6q55 31 128 1m-132 7q57 32 135 1m-138 7q60 34 141 0m-142 8q62 34 144 0m-145 9q63 33 146-1m-145 10q61 32 143-1"
          fill="none"
          stroke="#ad9275"
          stroke-opacity=".65"
          stroke-width="2"
        />

        <!-- State-specific animation pose -->

        ${layers("pose")}

        <!-- Left hand -->

        <path
          d="M237 311q9-11 30-7l21 6q5 3 2 7l-15-1 11 5q4 5-2 7l-18-3q-17 10-29 1Z"
          fill="${skin}"
        />

      </g>

      <!-- Victory sparkles -->

      <g class="ft-mood-layer ft-mood-blessing">
        <g class="ft-twinkle">
          ${[
            [233, 135],
            [426, 111],
            [272, 56],
            [412, 53],
            [282, 286],
            [399, 279],
          ]
            .map(([x, y], i) => spark(x, y, i % 2 ? 9 : 14))
            .join("")}
        </g>
      </g>

    </svg>
  `;
}

// Fortune Teller Controller

export function createFortuneTeller(container, dialogue = null) {
  const id = "maze-ft-" + ++instanceCount;
  container.innerHTML = renderFortuneTeller("idle", id);
  const portrait = container.querySelector(".fortune-character");
  let currentMood = null;

  function setMood(mood) {
    validateMood(mood);
    if (mood === currentMood) return;

    currentMood = mood;
    portrait.dataset.mood = mood;
    portrait.setAttribute("aria-label", MOODS[mood].pose);

    if (dialogue) {
      dialogue.textContent = MOODS[mood].quote;
    }
  }

  setMood("idle");

  return {
    setMood,
    getMood: () => currentMood,
  };
}
