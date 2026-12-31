# VETTA | Monte Riva & Nova Mare

Race five rivals through the Italian Alps or along the Nova Mare waterfront. Three laps, two camera angles and one goal — cross the line first.

**[Race Monte Riva](https://shreekantrauniyar.github.io/vetta-alpine/)** · **[Race Nova Mare](https://shreekantrauniyar.github.io/vetta-alpine/?map=city)**

| Circuit | Distance | Conditions |
|---|---:|---|
| Monte Riva | 2.49 km | Alpine climbs and fast bends in daylight |
| Nova Mare | 2.55 km | Waterfront straight, night streets and a cable-stayed bridge |

Pick a circuit from **Select map**, choose a difficulty, then select **Solo Race** or **Multiplayer**. Start on Easy for automatic corner braking and steering assistance.

![Monte Riva grandstand and car 07 — development render](assets/grid.png)

The game runs in a modern browser with WebGL 2, Web Audio and DecompressionStream. Use landscape mode on phones. Graphics and audio preferences and your fastest lap from completed races are stored in your browser.

## Drive

| Action | Keyboard | Standard controller |
|---|---|---|
| Switch circuit | T | Use the map cards |
| Difficulty | 1 / 2 / 3 | Use the difficulty buttons |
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

The build creates the circuit and textures, bundles the game, and exports both docs/ and the standalone HTML. Tests exercise geometry, race completion, recovery, controls, camera views, menu layout and release asset parity. A simulated PeerJS connection covers room setup, rematches and disconnects. Rendering budgets count visible meshes and triangles in selected views. These checks do not measure live GPU frame rates or network latency. The native canvas package uses local system fonts, so regenerated decals can differ slightly between platforms.

- src/sim.mjs runs the car physics and opponents at 120 fixed steps per second.
- src/scene.mjs, fans.mjs and pose.mjs handle rendering, spectators and cameras.
- src/main.mjs, hud.mjs, input.mjs and sound.mjs handle the race loop and player feedback.
- scripts/geo.mjs, alpine.mjs and art.mjs generate geometry and texture assets.
- scripts/template.html and build.cjs produce the web and offline versions.

## Deploy

GitHub Pages serves the main branch from /docs. After editing, run npm run check and commit the updated docs folder with your source. For another static host, use docs as the publish directory. Files use relative URLs and need no backend or API keys.

## Credits

Three.js is distributed under the [MIT license](THIRD_PARTY.txt). The environment lighting uses [Venice Sunset by Greg Zaal](https://polyhaven.com/a/venice_sunset) from Poly Haven (CC0). Engine and tire sounds are synthesized in the browser. The image above is a development render of the circuit.

## Difficulty and friends races

Choose **Easy** (1) for strong steering assistance, automatic corner braking and slower rivals. Hold the accelerator and steer to pass. **Medium** (2) reduces assistance. **Hard** (3) leaves steering and braking to you. Solo records are separate for each difficulty.

Select **Multiplayer** (F) on the main menu. Copy the private invite and send it to up to five friends. They open the link and select **Join race**. Wait for everyone before starting. The host selects difficulty, runs physics and controls pause and rematches. AI replaces disconnected drivers. Keep the host window active. Closing the host ends the room.

Online rooms use PeerJS 1.5.5 loaded from jsDelivr on demand, PeerJS Cloud signaling and WebRTC data channels. No voice or webcam is used. Treat the invite as private. Peer connections may expose network addresses to participants. Restricted networks can block connections. There is no dedicated game server. Solo racing has no external service dependency.

### Lighting and graphics

Static scenery uses baked vertex shading in both modes. Distant wheels share one draw call. The chase camera looks slightly into upcoming bends. The lap progress bar below the position counter resets at each lap. High Detail adds local planar asphalt reflections refreshed every third draw, quarter-resolution bloom, color grading and peripheral speed blur above 79 km/h. The HUD stays sharp. Performance mode releases these render targets. Devices without floating-point render targets use direct rendering.

### Nova Mare

[Race Nova Mare](https://shreekantrauniyar.github.io/vetta-alpine/?map=city) or select either illustrated card under **Select map** on the home screen (T toggles circuits). Switching circuits reloads the game. Each circuit has separate solo records for all three difficulties. Choose a circuit before creating a room so the invite carries the correct map.

The waterfront course uses batched geometry, repeated window textures and emissive trim. Only the selected course geometry downloads on the web. Rendering targets up to 60 fps with adaptive resolution. For lower GPU load use Performance (G). Actual speed and heat depend on hardware, browser and cooling.

Nova Mare runs at night with overhead lights, lit shop fronts and projected headlight and brake-light reflections. There is no falling rain. High Detail adds planar reflections to the wet pavement. Performance uses a shader approximation.
