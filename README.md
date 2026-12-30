# HITI: The Ninth Night

Nayan Tamrakar carries a copper lamp through Maru in Kathmandu. When he lights the ninth wick, the city stays dark. A sunrise becomes a clue.

This repository contains the Phase 1 interactive design book and weather preview for an original Newar adventure. It includes the story, maps, encounters and lighting studies. Movement and combat are still in design.

## Open the preview

1. From **Code**, choose **Download ZIP** and extract the folder.
2. Open `index.html` in a browser. Keep the `assets` and `src` folders beside it. It works offline.
3. Press **Play cycle** to follow Maru from dawn to night. Use **Enlarge** for a wider view.
4. Pick a mini-boss or Kichkandi under **Preview sequence** to see the planned conditions for that fight. Maru stands in for each arena.
5. Use **Light** and **Weather** to compare individual combinations. **Reduce motion** pauses atmospheric animation and removes lightning pulses.

Use **Design book** or **Boss roster** to jump from the preview to the story, maps and encounters.

## Project files

| Path | Contents |
| --- | --- |
| `index.html` | Interactive book, story, map artwork and preview controls |
| `assets/` | Four Maru lighting studies, cover and Nayan artwork |
| `src/atlas.js` | Map navigation, story entries and search |
| `src/weather.js` | Exploration, ten mini-bosses and Kichkandi's three phases |
| `src/preview.css` | Desktop, mobile and print layouts |

## Development

Use Node.js 18 or newer to check the preview and make a portable copy. There are no packages to install.

```sh
node tests/preview.mjs
node tools/pack.mjs
```

The checks exercise the weather controls with a simulated clock and verify internal links and assets. For a visual check, open `index.html` and try **Dusk** with **Storm**. Watch the rain pass across both upper corners and confirm that the health bar and map remain readable.

The packer writes `dist/HITI-The-Ninth-Night.html` with all six images, scripts and styles embedded. Edit the source files and rebuild when you need a single file to share.
