# MazeOut Gameplay Rules

MazeOut is an original grid-based arrow escape puzzle. This document describes the planned gameplay. Observations from a playable build or reference are pending.

## Board and moves

Each level starts with a rectangular grid and at least one arrow. An arrow occupies one or more cells and can be straight, L-shaped, or have multiple bends. Its head points up, right, down, or left and determines its fixed exit direction.

- Clicking or tapping any occupied cell selects the whole arrow. The arrow slides in its fixed direction, keeping its shape until it clears the board. Check the path of every cell in the shape. The move is blocked if any of those paths crosses a cell occupied by another arrow before leaving the board.
- A legal move frees the arrow's cells immediately and starts its exit animation. Other arrows can use the freed cells while the animation plays.
- A blocked move leaves every arrow in place and deducts one heart. Clicking or tapping an empty cell or outside the board has no effect.

## Concurrent interaction and feedback

- Each arrow has its own animation state. Several arrows can exit simultaneously. The player can select other available arrows during an exit or blocked-move animation.
- An exiting arrow cannot be selected again. A blocked arrow briefly turns red and shakes, then returns to its usual color and position. Inputs on that arrow are ignored until the feedback ends. The recommended duration is 200–300 milliseconds.
- The heart display updates as soon as a blocked move is accepted. Each subsequent accepted blocked move on the same arrow also costs one heart.

## Hearts and countdown

- Each level starts with three hearts and a time limit defined in the level data. The HUD displays both values, with zero as the minimum.
- The countdown starts immediately when the level begins and runs only in `Playing`, including during exit and feedback animations.
- Losing the last heart immediately enters `OutOfHearts`. Running out of time immediately enters `TimeOut`.

## Outcomes and Continue

| State | When it applies | Available actions |
| --- | --- | --- |
| `Playing` | The level is active. | Select an arrow or restart. |
| `OutOfHearts` | The heart count reaches zero. | Continue with exactly one heart or restart. |
| `TimeOut` | The countdown reaches zero. | Continue with 30 additional seconds or restart. |
| `LevelCompleted` | The last arrow clears the board and another level is available. | Open the next level or restart. |
| `GameCompleted` | The last arrow clears the board on the final loaded level. | Restart the current level. |

Winning takes effect when the final exit animation finishes while the game is in `Playing`. The countdown stops immediately, and the board stops accepting moves. If a loss dialog is already open, any unfinished exits resume only after the player chooses Continue.

While a loss dialog is open, the countdown and active animations are paused, the board is preserved, and only dialog actions are accepted. Continue returns to `Playing` with the same board. Continuing from `OutOfHearts` preserves the remaining time. Continuing from `TimeOut` preserves the remaining hearts.

## Restart

Restart is available during play and after a win or loss. It restores the current level's starting board, resets hearts to three and time to the level's initial limit, cancels all active animations, clears temporary effects and input locks, and closes any outcome dialog. The game returns to `Playing` and the countdown starts immediately.

## Project scope

- A single-player browser game with click and tap controls, responsive Canvas rendering, exit animations, and feedback for blocked moves.
- Five original levels at launch, arranged in increasing difficulty. JSON data controls level order and count so adding a sixth level requires no code changes.
- A solvability checker that returns a sequence of legal exits and reuses the gameplay rules. All shipped levels must have a solution.
- Vanilla JavaScript ES modules, HTML, CSS, and Node.js tests for game logic. The game runs on GitHub Pages without external dependencies or a build step.
