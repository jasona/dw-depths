# Darkwind Depths

A single-player isometric Three.js dungeon game set beneath Darkwind City. The six-depth story adapts *The Sixth Place* from [the world bible](darkwind-world-bible.md). Endless side passages are available after the ending.

## Play locally

Use Node.js 22.12 or later, npm and a WebGL 2 browser. From the project directory, run the following commands.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The game waits at the title until you start. The initial dependency installation uses the network. After setup, all game code, graphics, audio and fonts run locally. There are no runtime CDN requests.

To play the production build, run `npm run build` followed by `npm run preview`. For deployment, serve the contents of `dist/` at the root of an HTTP site. Opening the HTML directly from disk skips the server required for modules.

## Controls

| Action | Keyboard | Standard gamepad |
|---|---|---|
| Start or confirm | Enter | A |
| Move and face | WASD or arrows | Left stick |
| Sword combo | Tap Space up to three times | X |
| Dodge roll | Shift | B |
| Torch sweep | F | Y |
| Healing potion | Q | Right bumper |
| Use highlighted object | E | A |
| Pause or resume | Escape | Menu |
| Navigate or go back | Movement keys, Escape | Stick or D-pad, B |

Face an enemy before swinging. Attacks follow your last movement direction. Chain sword presses during recovery. A torch sweep scatters rats and slimes. Pause to read testimony, compare charter copies, review controls or toggle sound. A browser may require a click on the speaker button before playing audio.

The white map arrow marks your position. Gold markers point to objectives, blue to exits and grey to treasure. Bring your torch close to new wax. Use the sword to cut exposed bindings. Unlock the gate, then approach the stairs and interact again. Choose **Descend** at the shrine to continue without spending gold.

The game pauses on focus loss. Runs live in memory. Refreshing the page or returning to the title discards the current run.

## Verification

- `npm test` runs Node tests for generation, traversal, collision, combat, inactivity, progression and story outcomes.
- `npm run test:browser` launches headless Chrome against a temporary Vite server. Set `CHROME_CHANNEL=msedge` to use installed Edge. It exercises keyboard and simulated standard gamepad inputs, stages encounters to test story interactions, checks browser errors and saves screenshots under `.playtest/`. The reported frame rates are short samples.
- `window.__game.state()` returns the current run, hero, objective, inventory, evidence, target and encounter state.
- `window.__game.act(name, args)` accepts `start`, `move` with `{ x, z }` in screen coordinates, `stop`, `attack`, `torch`, `dodge`, `potion`, `interact`, `pause`, `resume`, `prev`, `next`, `confirm`, `back` and `mute`. Movement stays held until stopped. Actions use the same game rules as normal input.

## Project files

- `src/world.js` contains campaign text, procedural layouts and reachability checks.
- `src/game.js` implements combat, encounters, navigation, progression and game states.
- `src/render.js`, `src/scenery.js` and `src/actors.js` build and light instanced meshes, animate actors and apply the pixel and depth effects.
- `src/main.js`, `src/ui.js`, `src/style.css` and `src/sound.js` handle controls, menus, HUD and synthesized audio.

Three.js is MIT licensed. Cinzel, Alegreya and Pixelify Sans are served through Fontsource under the SIL Open Font License. The artwork and models are procedural geometry and SVG.
