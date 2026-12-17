import { canExit, createGameState } from "./game.js";

const directions = ["up", "right", "down", "left"];

export function nextArrowIntroduction(arrows, introducedTypes) {
  for (const arrow of arrows) {
    let type = "normal";
    if (arrow.bombCountdown !== undefined) type = "bomb";
    else if (arrow.partnerId !== undefined) type = "soulmate";
    if (!introducedTypes.has(type)) return type;
  }
  return null;
}

export async function loadLevels(file = "levels.json") {
  const response = await fetch(new URL(`../levels/${file}`, import.meta.url));
  if (!response.ok) {
    throw new Error(`Failed to load levels (HTTP ${response.status})`);
  }

  const levels = await response.json();
  validateLevels(levels);
  return levels;
}

export async function loadChapters() {
  const response = await fetch(new URL("../levels/chapters.json", import.meta.url));
  if (!response.ok) throw new Error(`Failed to load chapters (HTTP ${response.status})`);
  const chapters = await response.json();
  if (!Array.isArray(chapters) || !chapters[0]?.levelFile) {
    throw new Error("The first chapter requires a level file");
  }
  const ids = new Set();
  for (const chapter of chapters) {
    validateId(chapter?.id, ids, "Chapter");
    if (!chapter.name || !chapter.theme?.paper || !chapter.theme.ink || !chapter.theme.accent) {
      throw new Error(`Chapter "${chapter.id}" requires a name and theme`);
    }
  }
  const tet = chapters[1];
  const dialogueKeys = ["IDLE", "THINKING", "ENCOURAGING", "final"];
  if (!tet?.greeting || dialogueKeys.some((key) => !tet.dialogue?.[key])) {
    throw new Error("Missing Tết greeting or fortune teller dialogue");
  }
  return chapters;
}

export function splitChapterLevels(levels, cards) {
  const byId = new Map(levels.map((level) => [level.id, level]));
  if (!Array.isArray(cards) || !cards.length) throw new Error("Missing fortune cards");
  const fortunes = cards.map((card) => {
    const level = byId.get(card?.levelId);
    if (!level || !card.name || !card.blessing) {
      throw new Error("Each card needs a unique level, a name and a blessing");
    }
    byId.delete(card.levelId);
    return { ...card, level };
  });
  if (!byId.size) throw new Error("Missing Classic levels");
  return { classic: [...byId.values()], fortunes };
}

function validateId(id, seen, label) {
  if (typeof id !== "string" || !id.trim()) {
    throw new Error(`${label} requires a non-empty string ID`);
  }
  if (seen.has(id)) {
    throw new Error(`${label} has duplicate ID "${id}"`);
  }
  seen.add(id);
}

function validateSeconds(value, label) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive number of seconds`);
  }
}

function validateCells(cells, level, occupied, label) {
  if (!Array.isArray(cells) || !cells.length) {
    throw new Error(`${label} requires at least one cell`);
  }

  let previous;
  for (const cell of cells) {
    if (!Array.isArray(cell) || cell.length !== 2 || !cell.every(Number.isInteger)) {
      throw new Error(`${label} cells must be integer pairs [x, y]`);
    }
    const [x, y] = cell;
    if (x < 0 || x >= level.width || y < 0 || y >= level.height) {
      throw new Error(`${label} cell [${x}, ${y}] is out of bounds`);
    }
    const key = `${x},${y}`;
    if (occupied.has(key)) {
      throw new Error(`${label} overlaps another cell at [${x}, ${y}]`);
    }
    if (previous && Math.abs(x - previous[0]) + Math.abs(y - previous[1]) !== 1) {
      throw new Error(`${label} cells must be contiguous at [${x}, ${y}]`);
    }
    occupied.add(key);
    previous = cell;
  }
}

export function validateLevels(levels) {
  if (!Array.isArray(levels) || !levels.length) {
    throw new Error("Expected an array with at least one level");
  }

  const levelIds = new Set();
  for (const [index, level] of levels.entries()) {
    validateId(level?.id, levelIds, `Level at index ${index}`);
    const label = `Level "${level.id}"`;
    if (!Number.isInteger(level.width) || level.width <= 0 ||
        !Number.isInteger(level.height) || level.height <= 0) {
      throw new Error(`${label} width and height must be positive integers`);
    }
    validateSeconds(level.timeLimit, `${label} timeLimit`);
    if (!Array.isArray(level.arrows) || !level.arrows.length) {
      throw new Error(`${label} requires at least one arrow`);
    }

    const arrowIds = new Set();
    const occupied = new Set();
    for (const [i, arrow] of level.arrows.entries()) {
      validateId(arrow?.id, arrowIds, `${label} arrow at index ${i}`);
      const arrowLabel = `${label} arrow "${arrow.id}"`;
      if (!directions.includes(arrow.direction)) {
        throw new Error(`${arrowLabel} has an invalid direction`);
      }
      if (arrow.bombCountdown !== undefined) {
        validateSeconds(arrow.bombCountdown, `${arrowLabel} bombCountdown`);
      }
      validateCells(arrow.cells, level, occupied, arrowLabel);
    }
    for (const arrow of level.arrows) {
      if (arrow.partnerId === undefined) continue;
      const partner = level.arrows.find((item) => item.id === arrow.partnerId);
      if (!partner || partner === arrow || partner.partnerId !== arrow.id) {
        throw new Error(`${label} arrow "${arrow.id}" requires a reciprocal partner`);
      }
      if (arrow.bombCountdown !== undefined) {
        throw new Error(`${label} Soulmate arrow "${arrow.id}" cannot be a bomb`);
      }
      if (arrow.id < partner.id) {
        const pairOnly = createGameState({ ...level, arrows: [arrow, partner] });
        if (!canExit(pairOnly, arrow.id)) {
          throw new Error(`${label} Soulmate pair "${arrow.id}", "${partner.id}" cannot exit together`);
        }
      }
    }
  }
}
