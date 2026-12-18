const saveKey = "mazeout.tet";

export function createTetProgress(levels, storage) {
  let saved;
  try {
    storage ??= globalThis.localStorage;
    saved = JSON.parse(storage?.getItem(saveKey) ?? "null");
  } catch {
    // A blocked or damaged save should still allow a fresh game.
  }

  const savedIds = Array.isArray(saved?.completed) ? saved.completed : [];
  const matches = (entry, id) => id != null && (entry.levelId === id || entry.level?.legacyId === id);
  const completed = new Set(levels
    .filter((entry) => savedIds.some((id) => matches(entry, id)))
    .map((entry) => entry.levelId));
  const unfinished = (entry) => !completed.has(entry.levelId);
  // Older saves may have played the Tết levels in any order.
  let current = levels.find((entry) => matches(entry, saved?.selected) && unfinished(entry)) ?? null;

  function save() {
    try {
      storage?.setItem(saveKey, JSON.stringify({
        selected: current && unfinished(current) ? current.levelId : null,
        completed: [...completed],
        finished: completed.size === levels.length,
      }));
    } catch {
      // Keep progress in this session if the browser denies storage.
    }
  }

  return {
    get current() { return current; },
    get finished() { return completed.size === levels.length; },
    get count() { return completed.size; },
    get hasNext() { return levels.some((entry) => entry !== current && unfinished(entry)); },

    startNext() {
      if (current && unfinished(current)) return current;
      current = levels.find(unfinished) ?? null;
      save();
      return current;
    },

    finish(state) {
      if (!current || state.levelId !== current.levelId) return;
      if (state.status !== "LevelCompleted" && state.status !== "GameCompleted") return;
      completed.add(current.levelId);
      save();
    },
  };
}
