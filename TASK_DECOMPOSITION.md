# Task Decomposition

## Phase 0 — Gameplay Analysis
- [x] Identify core mechanics
- [x] Document observed rules (pending a playable build or reference material)
- [x] Create GAME_RULES.md based on Maze out
- [x] Define win and lose conditions
- [x] Define project scope

## Phase 1 — Project Setup
- [x] Initialize repository
- [x] Create project structure
- [x] Configure ES modules
- [x] Create basic HTML and CSS
- [x] Configure test command

## Phase 2 — Level Data
- [x] Define JSON schema for arrow shapes, directions, and level time limits
- [x] Implement level loading
- [x] Validate level configuration
- [x] Support dynamic level count

## Phase 3 — Core Game Logic
- [x] Define game state
- [x] Implement grid representation
- [x] Implement movement validation for arrows spanning one or more cells
- [x] Implement state transitions
- [x] Write unit tests

## Phase 4 — Canvas Rendering
- [x] Render the board
- [x] Render continuous arrow paths and triangular heads using the [shared board style](LEVEL_DESIGN.md#visual-style-for-every-level)
- [x] Support responsive canvas
- [x] Support high-DPI displays

## Phase 5 — Input and Interaction
- [x] Implement pointer events
- [x] Convert screen coordinates to grid coordinates
- [x] Handle valid interactions
- [x] Handle invalid interactions
- [x] Highlight the whole arrow on hover or press and select it on release over the same arrow

## Phase 6 — Game Flow
- [x] Implement win condition
- [x] Implement heart loss and the countdown
- [x] Implement out-of-hearts and timeout dialogs with Continue
- [x] Implement restart
- [x] Add the countdown and heart icons, Pause, Resume and main menu
- [x] Implement next level
- [x] Implement final completion state
- [x] Configure Classic and Tết chapters and themes

### Tết fortune teller
- [x] Separate Classic from the four Tết card levels, unlock after Center Release and regression-test the boundary and solutions.
- [x] Replace the drawing preview with a layered responsive room, flat playmat and victory transition.
- [x] Wait for Enter Tết after the Classic victory burst and return directly to the room after card wins.
- [x] Connect the card flip, selection lock, pause, replay, defeat and saved progress to the existing game.
- [x] Animate the teller's four states with configurable typewritten dialogue, blessings and a saved festive finale.
- [x] Flip the flying card into the teller's hand and keep it visible throughout the THINKING state.
- [x] Draw the Tết room, wooden desk, playmat and cards in CSS.
- [x] Place the SVG fortune teller behind the desk and sync all four moods with gameplay while keeping the existing speech bubble.
- [x] Keep one SVG per teller, crossfade facial expressions and poses, pause hidden animations and respect reduced motion.
- [x] Play the money bag animation after winning Tài Lộc, before showing the blessing.
- [x] Show the trophy after winning Thành Công.

## Phase 7 — Animation and Feedback
- [x] Implement concurrent arrow exit animations
- [x] Implement invalid move feedback
- [x] Center animated text over the board for quick streaks, comebacks and repeated mistakes with a shared cooldown and per-level tracking
- [x] Prevent repeated input on animating arrows and disable board input during outcome dialogs
- [x] Improve interaction smoothness
- [x] Implement pointer click and tap effects
- [x] Implement arrow color transition during successful exit
- [x] Implement sparkling particle trails following arrow tails
- [x] Reveal arrows one at a time from tail to tip at level start
- [x] Add effect that follows the mouse cursor
- [x] Implement level completion arrow burst animation
  - Emit glowing arrows radially from the board center
  - Add an expanding light pulse and sparkling particles
  - Apply smooth easing and fade-out transitions
  - Trigger after the final arrow finishes exiting
  - Display the victory dialog after the animation ends
  - Support both LevelCompleted and GameCompleted
- [x] Remove the Normal, Bomb and Soulmate tutorials and start the level entrance directly.

## Phase 8 — Level Solver
- [x] Implement solvability checker
- [x] Reuse existing game rules
- [x] Return a solution sequence when available
- [x] Test solvable and unsolvable configurations

### Automated Level Analysis (5/6)
- [x] Task 1 — Dependency Depth Analyzer
- [x] Task 2 — Time Pressure Analyzer
  - [x] Estimate pressure for each player profile using its seconds per move.
- [x] Task 3 — Bomb Priority Solver
- [x] Task 4 — Automated Player Simulator
  - [x] Count failures by reason and calculate the timeout rate across all rounds.
- [x] Task 5 — Level Difficulty Report (`npm run analyze`)
  - [x] Recommend a time limit in whole seconds for each solvable level using 80% target pressure by default.
  - [x] Apply the recommended time limits to all Classic and Tết levels.
  - [x] Display beginner, intermediate and expert pressure alongside the default estimate.
- [ ] Task 6 — Manual Playtest & Calibration
  - Compare observed move times, mistakes and win rates with the three assumed player profiles.
  - Check the pressure estimate (2 seconds per move plus 1 second for the last exit) separately from bomb deadlines.

Run `npm run analyze` to validate every level in `levels/levels.json` and simulate 100 rounds per profile per level. Win rates vary between runs. Bomb priority follows blockers of the most urgent bomb and does not guarantee an optimal schedule.

#### Level Difficulty Analyzer
- [x] Implement wave-based level analysis.
- [x] Calculate initial available moves.
- [x] Report initial available moves as a percentage of all move groups, counting each Soulmate pair once.
- [x] Calculate and report Average Available Moves by counting legal move groups before each move in wave order.
- [x] Report Minimum Available Moves across turns with at least two move groups remaining.
- [x] Report Forced Moves Count for turns with only one legal choice and at least two move groups remaining.
- [x] Calculate minimum moves.
- [x] Calculate dependency depth.
- [x] Support Soulmate arrow pairs.
- [x] Detect unsolvable levels.
- [x] Write unit tests for difficulty analysis.

## Phase 9 — Level Design
- [x] Create five original Classic levels in the Open Lanes style
- [x] Increase Classic difficulty progressively (5, 8, 16, 18 and 21 arrows with dependency depths of 1, 2, 5, 6 and 9)
- [x] Introduce bombs in Crossing Lanes, teach paired exits in Soulmate Connection and combine both mechanics in Center Release
- [x] Verify that adding levels beyond the first five requires only JSON changes for loading and solving
- [x] Add four Tết boards to `levels/levels.json` and validate their cells, head directions, bomb timers and Soulmate pairs
- [x] Check starting moves, dependency depth and full solutions using the gameplay rules. Each Soulmate pair counts as one move.

| Level | Board | Arrows | Starting moves | Depth | Solution moves | Time limit |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 6 · Tài Lộc | 19 × 19 | 22 | 13 | 3 | 22 | 57 s |
| 7 · May Mắn | 27 × 28 | 38 | 15 | 5 | 38 | 97 s |
| 8 · Nhân Duyên | 21 × 18 | 24 | 10 | 4 | 21 | 54 s |
| 9 · Thành Công | 21 × 20 | 27 | 11 | 6 | 27 | 69 s |

## Phase 10 — Testing
- [x] Verify startup module imports and initialize Open Lanes with five arrows
- [ ] Test edge cases
- [ ] Test restart consistency
- [ ] Test desktop and mobile layouts
- [ ] Check the room fade, card flips, teller poses, touch alignment and final celebration on devices
- [ ] Test rapid input
- [x] Validate all nine levels and replay solver solutions with Node.js
- [ ] Manually play all five Classic levels and four Tết levels on desktop and mobile

## Phase 11 — Deployment
- [ ] Prepare GitHub Pages
- [ ] Verify relative asset paths
- [ ] Verify production gameplay

## Phase 12 — Submission
- [ ] Complete one-page README
- [ ] Review AI usage log
- [ ] Verify public repository
- [ ] Verify playable link
- [ ] Record optional demo video
