# Odisha: Footpaths & Folklore

A small, self-contained pixel-art exploration game built with Svelte, Vite, JavaScript, HTML Canvas, and original SVG artwork. Wander through Odisha, discover ten places, meet residents whose stories follow the presentation, and challenge a forest guardian after completing the trail quiz.

## Run locally

```sh
pnpm install
pnpm dev
```

Open the local URL printed by Vite. The project also supports `npm install` / `npm run dev`. To create and locally preview a production build:

```sh
pnpm build
pnpm preview
```

## Controls

| Input | Action |
| --- | --- |
| W / A / S / D or arrow keys | Walk |
| Shift | Run |
| E or Space | Talk / discover a nearby place |
| J | Attack with your equipped weapon |
| Q | Cycle between the bamboo staff, Sun Chakra, and Conch Pulse |
| Escape | Pause, leave the quiz, or stop the guided tour |
| Mouse wheel | Zoom |
| Click and drag | Pan the map |

The minimap marks your position and discovered places. Odisha Story Guide presents slides 1–11 once, in order. Architectural landmarks open dedicated story cards based on the deck's temple and cave slides. Meet Malati after visiting all ten places to take a four-question quiz about Odisha's festivals, dance, weaving, and food. Passing reveals the Forest Warden's western grove. Forest wisps and the Warden can be fought with three weapons; getting caught returns you to the trailhead. The settings menu toggles nearby labels and idle motion and adjusts the map scale.

## Project layout

- `src/game/` — update loop, movement, collision, and rendering
- `src/game/entities/` — player, roaming enemies, and selectable weapons
- `src/game/world/` — Odisha boundary, locations, residents, and obstacles
- `src/game/rendering/` — depth-sorted canvas renderer
- `src/components/` — UI components (the game interface is in `src/App.svelte`)
- `public/assets/` — original character sprites, map, and icon SVGs

## Map data and artwork

The Odisha state outline is derived from the Odisha ADM1 boundary published by the DataMeet India community and distributed by geoBoundaries. It is simplified for real-time point-in-polygon collision checks; its geographic source and license are retained here rather than presenting a hand-drawn guess as an exact administrative border.

- DataMeet India states map source: <https://projects.datameet.org/maps/states/>
- geoBoundaries dataset: <https://www.geoboundaries.org/>
- Boundary license: Creative Commons Attribution 2.5 India (CC BY 2.5 IN)

The SVG terrain, roads, rivers, decorative features, player, and residents are original game illustrations. Rivers and local terrain are stylized, not survey-grade hydrography. No game engine, remote runtime asset, or paid art is used.
