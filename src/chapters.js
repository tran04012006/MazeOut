const unlockKey = "mazeout.unlockedChapter";
const positionKey = "mazeout.position";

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

    restorePosition(levels) {
      let saved;
      try {
        saved = JSON.parse(storage?.getItem(positionKey) ?? "null");
      } catch {
        // A damaged position should not discard a valid chapter unlock.
      }
      const classic = chapters[0];
      // Older saves only tracked the unlocked chapter and Tết cards.
      const chapter = !saved || saved.chapterId === unlocked.id ? unlocked : classic;
      const savedId = saved?.classicLevelId;
      const index = levels.findIndex((level) =>
        level.levelId === savedId || (level.legacyId !== undefined && level.legacyId === savedId)
      );
      const fallback = chapter === classic ? 0 : levels.length - 1;
      return { chapter, levelIndex: index < 0 ? fallback : index };
    },

    savePosition(chapter, classicLevel) {
      try {
        storage?.setItem(positionKey, JSON.stringify({
          chapterId: chapter.id,
          classicLevelId: classicLevel.levelId,
        }));
      } catch {
        // Gameplay still works when local storage is blocked or full.
      }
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
