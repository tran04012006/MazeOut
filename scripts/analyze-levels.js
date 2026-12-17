import { readFile } from "node:fs/promises";
import { validateLevels } from "../src/levels.js";
import { analyzeLevel } from "../src/solver.js";
import {
  analyzeBombPressure,
  analyzeProfileTimePressure,
  estimateTimePressure,
  PLAYER_PROFILES,
  recommendTimeLimit,
  runSimulations,
} from "../src/player-simulator.js";

const file = new URL("../levels/levels.json", import.meta.url);
const levels = JSON.parse(await readFile(file, "utf8"));
validateLevels(levels);

function formatPressure(pressure) {
  return pressure == null ? "N/A" : `${(pressure * 100).toFixed(1)}%`;
}

const bombReport = [];
const report = levels.map((level) => {
  const analysis = analyzeLevel(level);
  const bombAnalysis = analyzeBombPressure(level);
  for (const bomb of bombAnalysis.bombs) {
    bombReport.push({
      level: level.levelId,
      bombId: bomb.id,
      countdown: bomb.deadline,
      disarmTime: bomb.disarmTime,
      recommendedCountdown: bomb.recommendedCountdown,
    });
  }
  if (bombAnalysis.unresolvedBombs) {
    const scheduled = new Set(bombAnalysis.bombs.map((bomb) => bomb.id));
    for (const arrow of level.arrows) {
      if (arrow.bombCountdown === undefined || scheduled.has(arrow.arrowId)) continue;
      bombReport.push({
        level: level.levelId,
        bombId: arrow.arrowId,
        countdown: arrow.bombCountdown,
        disarmTime: "N/A",
        recommendedCountdown: "N/A",
      });
    }
  }
  const timing = estimateTimePressure(level);
  const profiles = analyzeProfileTimePressure(level);
  const row = {
    level: level.levelId,
    arrows: level.arrows.length,
    solvable: analysis.solvable,
    depth: analysis.dependencyDepth,
    moves: analysis.minimumMoves,
    initialMoves: analysis.initialMoves,
    initialRatio: `${(analysis.initialMovesRatio * 100).toFixed(1)}%`,
    averageAvailableMoves: analysis.averageAvailableMoves?.toFixed(2) ?? "N/A",
    minimumAvailableMoves: analysis.minimumAvailableMoves ?? "N/A",
    forcedMovesCount: analysis.forcedMovesCount ?? "N/A",
    bombCount: bombAnalysis.bombCount,
    bombPressure: formatPressure(bombAnalysis.maxBombPressure),
    missedBombs: bombAnalysis.missedBombs,
    unresolvedBombs: bombAnalysis.unresolvedBombs,
    bombSlack: bombAnalysis.minimumSlack === null
      ? "N/A"
      : `${bombAnalysis.minimumSlack.toFixed(1)}s`,
    pressure: formatPressure(timing?.pressure),
    recommendedTimeLimit: recommendTimeLimit(level) ?? "N/A",
  };
  for (const [name, estimate] of Object.entries(profiles)) {
    row[`${name}Pressure`] = formatPressure(estimate?.pressure);
  }
  for (const [name, profile] of Object.entries(PLAYER_PROFILES)) {
    const { winRate } = runSimulations(level, profile);
    row[name] = `${(winRate * 100).toFixed(0)}%`;
  }
  return row;
});

console.table(report);
if (bombReport.length) {
  console.log("Bomb countdown recommendations (seconds)");
  console.table(bombReport);
}
