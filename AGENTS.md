# Project Instructions

## Project

An original grid-based arrow escape puzzle game. (Maze out)

The project is an individual game development assignment.

Prioritize correct gameplay, smooth interaction,
data-driven levels and maintainable code.

## Technology

- HTML5 Canvas 2D
- Vanilla JavaScript ES modules
- HTML and CSS
- JSON level configuration
- Node.js built-in testing
- GitHub Pages

No external dependencies.
No build step required for deployment.

## Architecture

- main.js handles initialization and integration.
- game.js contains pure gameplay logic.
- renderer.js handles drawing and animation.
- input.js handles pointer interactions.
- levels.js loads and validates level data.
- solver.js reuses gameplay rules.
- levels.json stores level configurations.

Keep gameplay independent from DOM and Canvas.

Never duplicate gameplay rules inside the solver.

Do not hardcode the number of levels.

## Development Rules

- Implement only the requested task.
- Preserve existing working behavior.
- Use simple and readable code.
- Avoid unnecessary classes and abstractions.
- Avoid unrelated refactoring.
- Do not introduce frameworks or dependencies.
- Use English identifiers.
- Use comments only for non-obvious logic.
- Use original code, visuals and level designs.

## Context Management

- Start with explicitly mentioned files.
- Read additional dependencies only when necessary.
- Use targeted searches.
- Avoid unrelated repository scans.
- Avoid reading generated files.
- Avoid repeating previously established context.

## Testing

- Run relevant automated tests.
- Test edge cases when applicable.
- Keep core logic testable in Node.js.
- Never claim unperformed tests passed.
- Distinguish automated tests from manual checks.

## Documentation

- Update the relevant completed task checklist.
- Suggest one concise AI usage log entry.
- Do not invent user contributions or corrections.

## Response Format

Respond in Vietnamese.

Keep the final response concise.

Include:
1. Summary of changes.
2. Modified files.
3. Test results.
4. Required manual verification.
5. Suggested commit message.
6. Suggested AI log entry.

Do not repeat full source code after editing.
Do not provide lengthy explanations unless requested.

## Token Efficiency Rules

### File Reading
- Inspect only files directly related to the current task.
- Use targeted search before reading files.
- Read only relevant functions or line ranges.
- Do not reread unchanged files.
- Use git diff to verify small modifications.
- Avoid scanning the entire repository.

### Testing
- Run only tests relevant to the current task.
- Avoid redundant test variations.
- Run full regression tests only for major changes
  or when explicitly requested.
- Limit terminal output to relevant results.
- Optimize token usage.
- Inspect only relevant code.
- Avoid redundant file reads, screenshots - and tests.
- Verify changes with targeted tests and git diff.
- Keep the response concise.
- Read only relevant code sections.
- Maximum 3 source files initially.
- No browser testing unless necessary.
- Maximum 2 screenshots by default.
- Use targeted tests only.
- Verify using git diff.
- Do not print full source code.
- Keep the final response under 150 words.

### Visual Verification
- Use screenshots only when visual verification is necessary.
- Prefer cropped screenshots at reasonable resolutions.
- Avoid repeated screenshots of unchanged UI.
- Recheck screenshots only when issues are detected
  or visual changes need confirmation.

### Implementation
- Keep changes minimal and focused.
- Do not refactor unrelated code.
- Avoid unnecessary documentation updates.
- Reuse existing knowledge from the current session.
- Do not print full source files in responses unless requested.

### Reporting
- Keep progress updates concise.
- Report only changed files, test results and remaining issues.
- Preserve correctness and required verification.