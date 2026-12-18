# Task Decomposition

## Phase 0 — Gameplay Analysis
- [x] Identify core mechanics
- [x] Document observed rules (pending a playable build or reference material)
- [x] Create [GAME_RULES.md](docs/GAME_RULES.md) based on Maze out
- [x] Define win and lose conditions
- [x] Define project scope

## Phase 1 — Project Setup
- [x] Initialize repository
- [x] Organize stylesheets in `styles/`, game modules in `src/` and design documents in `docs/`.
- [x] Configure ES modules
- [x] Create basic HTML and CSS
- [x] Configure test command

## Phase 2 — Level Data
- [x] Define JSON schema for arrow shapes, directions, and level time limits
- [x] Number levels from 1 in play order and recognize previous IDs in Classic and Tết saves.
- [x] Distinguish `levelId` from `arrowId` in level data, validation and gameplay.
- [x] Implement level loading
- [x] Validate level configuration
- [x] Support dynamic level count

## Phase 3 — Core Game Logic
- [x] Define game state
- [x] Implement grid representation
- [x] Implement movement validation for arrows spanning one or more cells
- [x] Implement state transitions
- [x] Write unit tests
- [x] Add two 10-second freezes per round for the level timer and bomb countdowns.
- [x] Grant two hints once, share them across Classic and Tết, and refill only through purchases. Keep legal exits and Soulmate support.
- [x] Show booster controls and remaining uses, and test timing, availability and hint clearing.
- [x] Award 10 coins once per win in Classic and Tết, including replays.
- [x] Sell one freeze or hint for 20 coins when depleted, then activate it on the next press.
- [x] Persist coins, remaining hints and purchased freezes across reloads. Spend free freezes first.
- [x] Animate coin transfers and balance changes, respecting reduced motion.
- [x] Test rewards, duplicate events, purchases, storage failures and reloads.

### Booster UI Redesign

- [x] Move the wallet and boosters into the main game container.
- [x] Position the wallet close to the game board.
- [x] Position booster buttons close to the game board.
- [x] Replace Freeze text with a procedural Canvas icon.
- [x] Draw a frozen pocket watch icon.
- [x] Replace Hint text with a procedural Canvas icon.
- [x] Draw a glowing yellow light bulb icon.
- [x] Preserve booster count and purchase price badges.
- [x] Preserve wallet and booster gameplay logic.
- [x] Implement a responsive mobile layout.
- [x] Generate Freeze and Hint icons once on detached canvases and display them as centered images in both chapters.

### Power-up Visual Effects

#### Freeze Effect
- [x] Create a full-screen frost overlay using Canvas and CSS.
- [x] Generate ice crystals procedurally.
- [x] Animate frost appearance.
- [x] Synchronize frost visibility with Freeze duration.
- [x] Fade out frost when Freeze expires.
- [x] Keep board interactions available.

#### Hint Effect
- [x] Identify a valid arrow using existing gameplay logic.
- [x] Calculate Hint button screen coordinates.
- [x] Calculate target arrow head screen coordinates.
- [x] Animate a glowing particle along a curved path.
- [x] Add a sparkle trail.
- [x] Highlight the target arrow on arrival.
- [x] Cancel effects on restart or level transition.

#### Testing
- [x] Verify desktop and mobile coordinates with unit tests using sample rectangles.
- [x] Check that both overlays ignore pointer events in CSS.
- [x] Verify existing booster and gameplay rules with Node tests.
- [x] Support reduced-motion preferences.
- [ ] Manually verify alignment, timing and uninterrupted board input on desktop and mobile.

## Phase 4 — Canvas Rendering
- [x] Render the board
- [x] Render continuous arrow paths and triangular heads using the [shared board style](docs/LEVEL_DESIGN.md#visual-style-for-every-level)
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
- [x] Use one main menu button to play the first level, resume Classic or Tết, or replay a completed game.
- [x] Implement next level
- [x] Implement final completion state
- [x] Configure Classic and Tết chapters and themes
- [x] Restore the active chapter and level after reload, starting a fresh attempt and preserving Tết progress.
- [x] Show the main menu after the MazeOut logo on every page load. Start the saved board, timer and bombs only after Play or Resume.

### Tết chapter
- [x] Enter Tết directly after the Center Release victory burst without an introduction dialog.
- [x] Center the board and HUD against the Tết room and wooden desk, removing the teller and cards.
- [x] Play the configured Tết levels in order and resume older saves, skipping completed levels.
- [x] Show static wishes and the next-level action immediately after a win, with a final New Year greeting.
- [x] Use English for booster tooltips, accessible labels, chapter and level names, and New Year wishes.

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

### Sound Manager

#### 1. Audio assets
- [x] Verify the exact case and nonzero size of `assets/audio/music/classic (1).mp3` and the eight original MP3s in `assets/audio/sfx/`.

#### 2. Centralized playback
- [x] Preload music and independently decode each SFX in `src/sound-manager.js`. A failed clip does not prevent other clips from playing.
- [x] Unlock playback on user interaction and allow later interactions to retry blocked playback.

#### 3. Background music
- [x] Stream one looping `classic (1).mp3` across Classic and Tết. Pause, resume, restart and level changes retain the same music instance.

#### 4. Gameplay sounds
- [x] Choose among `Arrow-1.mp3` through `Arrow-4.mp3` without consecutive repeats. Trigger once per successful exit action, including Soulmate pairs.
- [x] Trigger `Blocked-tap.mp3` on a confirmed blocked move and `Freeze-power.mp3` when the freeze overlay activates.
- [x] Trigger `Transition-whoosh.mp3` once at board entrance or chapter transition, including Classic to Tết.
- [x] Trigger `Victory.mp3` at the guarded win event alongside the board burst or Tết reward.

#### 5. Mixing and playback control
- [x] Limit simultaneous effects to six voices and mix both channels through a compressor.
- [x] Lower music during audible victory playback and restore the current music setting when the cue ends.

#### 6. Persistent settings
- [x] Provide independent Music and Effects sliders and a global Mute all checkbox in the pause menu.
- [x] Apply settings to active audio immediately and restore valid saved preferences from localStorage.

#### 7. Testing
- [x] Check asset paths and exercise gated playback, one looping music instance, arrow variation, concurrent voice limits, missing SFX, victory volume restoration and settings persistence in Node.
- [ ] On desktop and mobile, verify first-interaction autoplay behavior, continuous music through pause/restart and both chapters, and settings after reload.
- [ ] Listen for one cue per normal or Soulmate exit, blocked move, freeze activation, transition and victory. Check visual timing and rapid taps.
- [ ] Verify audio loading and playback on the deployed GitHub Pages site.

#### 8. Additional audio assets
- [x] Verify exact paths, casing and nonzero sizes of `button-click.mp3`, `bomb-explosion.mp3` and `level-lose.mp3` in `assets/audio/sfx/`.
- [x] Register and independently preload the three new SFX.
- [x] Exclude redundant audio assets.

#### 9. Additional audio integration
- [x] Trigger `button-click.mp3` on enabled UI buttons using only the click event.
- [x] Prevent duplicate button cues and exclude gameplay arrows.
- [x] Trigger `bomb-explosion.mp3` once per explosion alongside the visual effect.
- [x] Trigger `level-lose.mp3` once on `OutOfHearts` per round. Reset on a new round and keep the `TimeOut` extension silent.
- [x] Reuse existing volume, mute and voice limit controls.

#### 10. Additional audio testing
- [x] Test button, explosion and loss cues in Node with mocked Web Audio, including missing and undecodable clips.
- [x] Recheck the existing music, arrow, victory, mixing and settings tests in Node.
- [ ] Verify audio synchronization on desktop and mobile.
- [ ] Verify audio playback on GitHub Pages.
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

### Bomb Pressure Analyzer
- [x] Analyze bomb disarm order.
- [x] Estimate bomb disarm time.
- [x] Calculate bomb pressure and slack.
- [x] Detect missed bomb deadlines.
- [x] Recommend whole-second countdowns using a configurable target pressure (75% by default).
- [x] Report current and suggested countdowns per bomb without modifying level data.
- [x] Apply the approved countdowns to all 11 bombs in Crossing Lanes, Center Release and Thành Công.
- [x] Integrate metrics into the level report.
- [x] Add unit tests.

## Phase 9 — Level Design
- [x] Create five original Classic levels in the Open Lanes style
- [x] Increase Classic difficulty progressively (5, 8, 16, 18 and 49 arrows with dependency depths of 1, 2, 5, 6 and 29)
- [x] Replace Center Release with the supplied 22 × 17 board and verify its 46-move solution.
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
- [ ] Check board centering, touch alignment and Tết level transitions on devices
- [ ] Test rapid input
- [x] Validate all nine levels and replay solver solutions with Node.js

## Level Editor

Open `/editor/` relative to the game root, for example `http://localhost:8174/editor/` with `npm run dev`. The editor loads `levels/levels.json` into memory. Export changes before leaving the page.

### Phase 1 — Editor Foundation
- [x] Create a standalone page in `editor/` with HTML, CSS, Canvas and vanilla ES modules.
- [x] Keep editable levels, selection, drawing state and undo history separate from gameplay.
- [x] Configure grid dimensions and reject changes that would clip arrows.
- [x] Snap drawing and selection to cells using the game's pointer mapping.

### Phase 2 — Arrow Editing
- [x] Draw from tail to head, fill skipped cells and retrace to shorten the path.
- [x] Detect direction from the final segment and allow manual changes for single-cell arrows.
- [x] Select an arrow by any occupied cell.
- [x] Delete arrows and remove reciprocal Soulmate links.
- [x] Reject overlapping paths, self-intersections and invalid pairings without losing the previous draft.

### Phase 3 — Level Data Management
- [x] Import a JSON level object or an array of levels and switch between drafts.
- [x] Export a single object for insertion into the level list or download the complete array.
- [x] Configure level ID, dimensions, time limit, Bomb countdowns and Soulmate pairs.
- [x] Reuse `validateLevels` for imports, populated drafts and exports.
- [x] Show solvability, move count, initial choices, forced moves and dependency depth using `analyzeLevel`.
- [x] Playtest a separate copy using the game rules, timers and renderer.

### Editor verification
- [x] Run Node tests for path editing, validation, paired deletion, playtest timing and JSON round trips.
- [ ] Verify drawing, selection, resizing and undo with mouse and touch.
- [ ] Check Bomb and Soulmate playtests, retry and return to the unchanged draft in a browser.
- [ ] Download and reimport both JSON formats locally and on GitHub Pages.
