# Project Instructions

## Project

MazeOut — An original grid-based arrow escape puzzle game.
Individual game development assignment.

Prioritize correct gameplay, smooth interaction,
data-driven levels and maintainable code.

## Technology

- HTML5 Canvas 2D
- Vanilla JavaScript ES modules
- HTML, CSS and JSON
- Node.js built-in testing
- GitHub Pages
- No external dependencies or build steps.

## Architecture

- main.js: Initialization and integration.
- game.js: Pure gameplay logic.
- renderer.js: Drawing and animation.
- input.js: Pointer interactions.
- levels.js: Level loading and validation.
- solver.js: Solvability checking using existing gameplay rules.
- levels.json: Level configurations.

Keep gameplay independent from DOM and Canvas.
Never duplicate gameplay rules or hardcode level counts.

## Development Rules

- Implement only the requested task.
- Preserve existing working behavior.
- Keep code simple, readable and maintainable.
- Avoid unnecessary abstractions and unrelated refactoring.
- Use English identifiers.
- Comment only non-obvious logic.
- Use original code, visuals and level designs.

## Token Efficiency

- Start with explicitly mentioned files.
- Inspect at most 3 source files initially.
- Expand scope only when necessary.
- Use targeted searches and relevant line ranges.
- Do not reread unchanged files.
- Avoid repository-wide scans and generated files.
- Reuse established session context.
- Keep terminal output minimal.
- Verify modifications using git diff.

## Testing Policy

### Allowed by Default

- Static code inspection.
- Syntax checking.
- Relevant existing Node.js unit tests.
- Git diff inspection.

### Forbidden Unless Explicitly Requested

- Browser launching and automation.
- Playwright, Puppeteer and Selenium.
- Game-playtesting tools and skills.
- Screenshots and gameplay recordings.
- Pixel-level and Canvas image analysis.
- Simulated mouse, keyboard or touch interactions.
- Temporary testing scripts.
- Local development servers.
- Full regression testing.

These restrictions apply to all tasks, including
animation, rendering, UI and gameplay changes.

I perform manual gameplay testing.
Do not ask for browser testing permission.
Never claim unperformed tests passed.

## Documentation

- Update the relevant task checklist after completion.
- Suggest one concise AI usage log entry.
- Avoid unrelated documentation changes.
- Never invent user contributions or corrections.

## Response Format

Respond in Vietnamese, under 150 words.

Include:
1. Summary of changes.
2. Modified files.
3. Test results.
4. Manual verification checklist (maximum 3 items if needed).
5. Suggested commit message.
6. Suggested AI usage log entry.

Clearly state unverified behavior.
Keep progress updates concise.
Do not repeat full source code unless requested.