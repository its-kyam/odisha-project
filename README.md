# Odisha: Footpaths & Folklore

A small, self-contained pixel-art exploration game built with Svelte, Vite, JavaScript, HTML Canvas, and original SVG artwork. Wander through Odisha, find ten places, chat with local residents, and shoo away a few mischievous forest wisps.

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
| J | Swing the bamboo staff |
| Escape | Pause / return to the pause menu |
| Mouse wheel | Zoom |
| Click and drag | Pan the map |

The minimap marks your position and discovered places. A small number of forest wisps roam the interior: face one and tap J twice to send it off with a trail charm. Wisps can nip back, but getting caught only returns you to the trailhead. There are no levels, gear trees, or combat quests. The settings menu toggles nearby labels and idle motion and adjusts the map scale.

## Project layout

- `src/game/` — update loop, movement, collision, and rendering
- `src/game/entities/` — player, roaming wisps, and bamboo-staff combat
- `src/game/world/` — Odisha boundary, world coordinates, locations, and obstacles
- `src/game/rendering/` — depth-sorted canvas renderer
- `src/components/` — UI components (the game interface is in `src/App.svelte`)
- `public/assets/` — original character sprites, map, and icon SVGs

## Map data and artwork

The Odisha state outline is derived from the Odisha ADM1 boundary published by the DataMeet India community and distributed by geoBoundaries. It is simplified for real-time point-in-polygon collision checks; its geographic source and license are retained here rather than presenting a hand-drawn guess as an exact administrative border.

- DataMeet India states map source: <https://projects.datameet.org/maps/states/>
- geoBoundaries dataset: <https://www.geoboundaries.org/>
- Boundary license: Creative Commons Attribution 2.5 India (CC BY 2.5 IN)

The SVG terrain, roads, rivers, decorative features, player, and residents are original game illustrations. Rivers and local terrain are stylized, not survey-grade hydrography. No game engine, remote runtime asset, or paid art is used.
