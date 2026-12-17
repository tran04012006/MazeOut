const saveKey = "mazeout.tet";

export function createFortuneDeck(cards, storage) {
  let saved;
  try {
    storage ??= globalThis.localStorage;
    saved = JSON.parse(storage?.getItem(saveKey) ?? "null");
  } catch {
    // A blocked or damaged save should still allow a fresh game.
  }

  const savedIds = Array.isArray(saved?.completed) ? saved.completed : [];
  const completed = new Set(cards.map((card) => card.levelId).filter((id) => savedIds.includes(id)));
  let selected = cards.find((card) =>
    card.levelId === saved?.selected && !completed.has(card.levelId)
  ) ?? null;

  function save() {
    try {
      storage?.setItem(saveKey, JSON.stringify({
        selected: selected?.levelId ?? null,
        completed: [...completed],
        finished: completed.size === cards.length,
      }));
    } catch {
      // Keep progress in this session if the browser denies storage.
    }
  }

  return {
    get selected() { return selected; },
    get finished() { return completed.size === cards.length; },
    get count() { return completed.size; },
    isCompleted(id) { return completed.has(id); },

    select(id) {
      if (selected || completed.has(id)) return false;
      const card = cards.find((item) => item.levelId === id);
      if (!card) return false;
      selected = card;
      save();
      return true;
    },

    finish(state) {
      if (!selected || state.levelId !== selected.levelId || state.status !== "GameCompleted") {
        return null;
      }
      const won = selected;
      completed.add(won.levelId);
      selected = null;
      save();
      return won;
    },
  };
}
