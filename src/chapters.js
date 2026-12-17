const unlockKey = "mazeout.unlockedChapter";

export function createChapterProgress(chapters, storage) {
  let unlocked = chapters[0];
  try {
    storage ??= globalThis.localStorage;
    const savedId = storage?.getItem(unlockKey);
    unlocked = chapters.find((chapter) => chapter.id === savedId) ?? unlocked;
  } catch {
    // Storage can be unavailable in private browsing.
  }

  return {
    get unlocked() {
      return unlocked;
    },

    complete(chapter, status) {
      if (status !== "GameCompleted") return null;
      const index = chapters.indexOf(chapter);
      if (index < 0) return null;
      const next = chapters[index + 1];
      if (!next) return null;
      if (index + 1 > chapters.indexOf(unlocked)) {
        unlocked = next;
        try {
          storage?.setItem(unlockKey, next.id);
        } catch {
          // The unlock still lasts for the current page session.
        }
      }
      return next;
    },
  };
}
