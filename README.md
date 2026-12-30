# HITI: The Ninth Night

Nayan Tamrakar carries a copper lamp through Maru in Kathmandu. When he lights the ninth wick, the city stays dark. A sunrise becomes a clue.

## Play Maru · Phase 2

Download the repository with **Code → Download ZIP**, extract it, and open [game/index.html](game/index.html) in a browser. Keep the game folder intact. No install or local server is required. The root [index.html](index.html) still opens the Phase 1 design book.

Start in Maru square. Walk left to the copper shop and interact under the sign to face the Hollow Hands. Alternatively, light the lamp to reveal hidden footholds, then collect all three blue wicks on the upper route for an extra heart. Hold jump to reach a balcony. Rope onto a gold ring and steer, then release to leap.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Move | A / D or arrows, hold Shift to walk | Left stick or D-pad |
| Jump | Space, W or ↑ | A |
| Drop through ledge | ↓ + jump | Down + A |
| Lamplight Sword or parry | J | X |
| Toggle copper lamp | K | Y |
| Rope | Hold L | Hold RB |
| Enter shop or talk | E | B |
| Pause and controls | Esc or P | Start |
| Fullscreen / mute | F / M | Pause menu |

On a touchscreen use landscape orientation and the on-screen buttons. Press pause for help, sound, screen shake and restart options. Progress lasts for the current session.

### A day in Maru

In the square, open the pause menu to set **Time of day** and **Weather** independently. Automatic mode covers a full day in two minutes. Weather changes every 15 seconds on a separate schedule. Try daylight with rain, then a clear night. The workshop has its own weather and pauses the street clock.

- Approach the pigeons, run past a cat or stop near a shopper. Villagers visit stalls, greet each other, dance, pray and seek cover. Look for umbrellas in showers, shawls in cooler weather, and bats and rats after dark.
- Hold toward the edge of a balcony while falling to pull up. Hold into either outside wall to slide, then jump to kick off. Both foreground buildings have walkable roof slopes. Distant buildings are scenery.
- Turn on the lamp and let its light spread. Blue platforms support Nayan as their outlines brighten. Nearest details emerge first and fade after the lamp goes out.

### The Hollow Hands

Listen for two taps. Move out of the red mark or time a sword strike just before the hand lands. Raise the lamp and slash the glowing knot twice while the hand rests. After three threads break, jump over the shockwaves. Hold the rope when the last thread snaps to catch the bowl. A miss rewinds one thread. Win or lose, the workshop can be replayed.

This slice includes the square, an optional rooftop route and the first workshop battle. The larger city and the other encounters remain in the design book. The square cycles through dawn, day, dusk and night with clear skies, clouds, wind, rain, storms and mist.

![Maru at dusk, with the copper workshop on the left and Nayan approaching the square](assets/maru-dusk.png)

## Design and art

- [The Ninth Night design book](docs/HITI-The-Ninth-Night.pdf) covers the story, maps, equipment and encounters. Pages 49–52 show the expanded Maru layout, time of day and boss weather.
- [Kathmandu boss gallery](docs/HITI-Kathmandu-Boss-Gallery.pdf) contains ten mini-bosses and Kichkandi's three phases. Open the PDF in a PDF reader to follow its portrait links.
- [Maru combat study](concepts/maru-combat-wide.png) shows Nayan facing the Hollow Hands. [Early exploration study](concepts/maru-exploration.png) shows the street before the camera pulled back.

The PDFs use compressed illustrations. The original PNGs are in [assets](assets/) and [concepts](concepts/). Early studies document the design process. The interactive preview shows the current camera and equipment.

## Open the Phase 1 preview

1. From **Code**, choose **Download ZIP** and extract the folder.
2. Open `index.html` in a browser. Keep the `assets` and `src` folders beside it. It works offline.
3. Press **Play cycle** to follow Maru from dawn to night. Use **Enlarge** for a wider view.
4. Pick a mini-boss or Kichkandi under **Preview sequence** to see the planned conditions for that fight. Maru stands in for each arena.
5. Use **Light** and **Weather** to compare individual combinations. **Reduce motion** pauses atmospheric animation and removes lightning pulses.

Use **Design book** or **Boss roster** to jump from the preview to the story, maps and encounters.

## Project files

| Path | Contents |
| --- | --- |
| `game/` | Playable Maru, simulation, rendering, controls and sprites |
| `index.html` | Interactive book, story, map artwork and preview controls |
| `assets/` | Four Maru lighting studies, cover and Nayan artwork |
| `src/atlas.js` | Map navigation, story entries and search |
| `src/weather.js` | Exploration, ten mini-bosses and Kichkandi's three phases |
| `src/preview.css` | Desktop, mobile and print layouts |

## Development

Use Node.js 18 or newer to check the preview and make a portable copy. There are no packages to install.

```sh
node tests/maru.mjs
node tests/life.mjs
node tools/game.mjs
node tests/standalone.cjs
node tests/preview.mjs
node tools/pack.mjs
```

Run these commands from the repository root. The game packer creates `dist/HITI-Maru.html` with all game assets embedded. The gameplay tests run a fixed-step simulation and check both the parry and dodge routes, losses, retries and the three wicks. The standalone smoke test runs the packaged scripts with simulated inputs and a stubbed canvas.

The Phase 1 checks exercise the weather controls with a simulated clock and verify internal links and assets. For a visual check, open `index.html` and try **Dusk** with **Storm**. Watch the rain pass across both upper corners and confirm that the health bar and map remain readable.

The packer writes `dist/HITI-The-Ninth-Night.html` with all six images, scripts and styles embedded. Edit the source files and rebuild when you need a single file to share.
