# VETTA | Monte Riva GT

Race five rivals around a 2.49 km alpine circuit. Three laps, two camera angles and one goal — cross the line first.

**[Play on GitHub Pages](https://shreekantrauniyar.github.io/vetta-alpine/)**

![Monte Riva grandstand and car 07 — development render](assets/grid.png)

The game runs in a modern browser with WebGL 2, Web Audio and DecompressionStream. Use landscape mode on phones. Graphics and audio preferences and your fastest lap from completed races are stored in your browser.

## Drive

| Action | Keyboard | Standard controller |
|---|---|---|
| Start or resume | Enter | A |
| Accelerate | W or ↑ | RT |
| Brake, then reverse | S or ↓ | LT |
| Steer | A / D or ← / → | Left stick |
| Handbrake | Space | X |
| Change camera | C | Y |
| Recover on track | R | B |
| Pause | P or Escape | Menu |
| Restart | N | RB |
| Main menu | Q | View |
| Audio / graphics | M / G | Use the menu buttons |

On touchscreens, hold Gas while steering with your other thumb. Hold Brake at a standstill to reverse. Tap Reset to return to the road. Switch to Performance in the menu to reduce resolution and disable dynamic shadows.

## Run locally

Use Node.js 22 or newer. The checked-in site needs no package install to preview.

```sh
npm start
```

Open [localhost:8080](http://127.0.0.1:8080). Serve the docs directory over HTTP. To play directly from disk, build and open release/Vetta-GT.html.

## Develop and test

```sh
npm ci
npm run check
```

The build creates the circuit and textures, bundles the game, and exports both docs/ and the standalone HTML. Tests exercise geometry, race completion, recovery, controls and release asset parity. The native canvas package uses local system fonts, so regenerated decals can differ slightly between platforms.

- src/sim.mjs runs the car physics and opponents at 120 fixed steps per second.
- src/scene.mjs, fans.mjs and pose.mjs handle rendering, spectators and cameras.
- src/main.mjs, hud.mjs, input.mjs and sound.mjs handle the race loop and player feedback.
- scripts/geo.mjs, alpine.mjs and art.mjs generate geometry and texture assets.
- scripts/template.html and build.cjs produce the web and offline versions.

## Deploy

GitHub Pages serves the main branch from /docs. After editing, run npm run check and commit the updated docs folder with your source. For another static host, use docs as the publish directory. Files use relative URLs and need no backend or API keys.

## Credits

Three.js is distributed under the [MIT license](THIRD_PARTY.txt). The environment lighting uses [Venice Sunset by Greg Zaal](https://polyhaven.com/a/venice_sunset) from Poly Haven (CC0). Engine and tire sounds are synthesized in the browser. The image above is a development render of the circuit.
