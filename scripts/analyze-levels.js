import { readFile } from "node:fs/promises";
import { validateLevels } from "../src/levels.js";
import { analyzeLevel } from "../src/solver.js";
import {
  estimateTimePressure,
  PLAYER_PROFILES,
  runSimulations,
} from "../src/player-simulator.js";

const file = new URL("../levels/levels.json", import.meta.url);
const levels = JSON.parse(await readFile(file, "utf8"));
validateLevels(levels);

const report = levels.map((level) => {
  const analysis = analyzeLevel(level);
  const timing = estimateTimePressure(level);
  const row = {
    level: level.id,
    arrows: level.arrows.length,
    solvable: analysis.solvable,
    depth: analysis.dependencyDepth,
    moves: analysis.minimumMoves,
    initialMoves: analysis.initialMoves,
    initialRatio: `${(analysis.initialMovesRatio * 100).toFixed(1)}%`,
    averageAvailableMoves: analysis.averageAvailableMoves?.toFixed(2) ?? "N/A",
    minimumAvailableMoves: analysis.minimumAvailableMoves ?? "N/A",
    forcedMovesCount: analysis.forcedMovesCount ?? "N/A",
    pressure: timing ? `${(timing.pressure * 100).toFixed(1)}%` : "N/A",
  };
  for (const [name, profile] of Object.entries(PLAYER_PROFILES)) {
    const { winRate } = runSimulations(level, profile);
    row[name] = `${(winRate * 100).toFixed(0)}%`;
  }
  return row;
});

console.table(report);
