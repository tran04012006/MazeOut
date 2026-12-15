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

## Create AI.Log.md
Vietnamese Markdown table with columns:
| Việc | Công cụ | AI làm gì | Bạn phải sửa gì |

Do it and constant update it whenever our speech has enough content to fill into this table.

Please ask me the content of any column that you don't know or you're not sure. Do not write fake content. Please ask me whether you should update this file or not
