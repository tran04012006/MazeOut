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
- [x] Implement new arrow type introduction popup
  - Detect newly introduced arrow types from level data
  - Display a tutorial popup before gameplay starts
  - Show an animated demonstration of the new arrow
  - Include a short explanation of its mechanics
  - Add a "Got it!" button to continue
  - Pause level timer and bomb countdowns during introduction
  - Prevent board interaction while the popup is visible
  - Start level entrance animation after dismissal
  - Avoid repeating introductions on restart

## Phase 8 — Level Solver
- [x] Implement solvability checker
- [x] Reuse existing game rules
- [x] Return a solution sequence when available
- [x] Test solvable and unsolvable configurations

## Phase 9 — Level Design
- [x] Create five original levels in the Open Lanes style
- [x] Increase difficulty progressively (5, 8, 16, 18 and 21 arrows with dependency depths of 1, 2, 5, 6 and 8)
- [x] Introduce bombs in Crossing Lanes, teach paired exits in Soulmate Connection and combine both mechanics in Center Release
- [x] Verify adding a sixth level without code changes (loaded a sixth JSON entry in memory and confirmed game completion after its last exit)

## Phase 10 — Testing
- [x] Verify startup module imports and initialize Open Lanes with five arrows
- [ ] Test edge cases
- [ ] Test restart consistency
- [ ] Test desktop and mobile layouts
- [ ] Test rapid input
- [ ] Test all five levels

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
