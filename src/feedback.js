const defaults = {
  streakLength: 8,
  streakWindowMs: 5000,
  comebackMs: 10000,
  mistakeLimit: 2,
  cooldownMs: 5000,
};

export const feedbackMessages = {
  streak: "Good job!",
  comeback: "Wonderful!",
  encouragement: "Don't give up!",
};

export function createFeedbackTracker(options = {}) {
  const settings = { ...defaults, ...options };
  const successes = [];
  let lastSuccess = 0;
  let mistakes = 0;
  let nextFeedbackAt = 0;

  // Time starts when the board becomes interactive and excludes pauses.
  return function recordSelection(success, now) {
    let type;
    if (success) {
      const sinceSuccess = now - lastSuccess;
      lastSuccess = now;
      successes.push(now);
      while (successes.length && now - successes[0] > settings.streakWindowMs) {
        successes.shift();
      }
      if (successes.length >= settings.streakLength) type = "streak";
      else if (sinceSuccess >= settings.comebackMs) type = "comeback";
    } else {
      successes.length = 0;
      mistakes++;
      if (mistakes > settings.mistakeLimit) type = "encouragement";
    }

    if (!type || now < nextFeedbackAt) return null;
    if (type === "streak") successes.length = 0;
    if (type === "encouragement") mistakes = 0;
    nextFeedbackAt = now + settings.cooldownMs;
    return type;
  };
}
