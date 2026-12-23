# Cold Entry: design and stage 1 plan

## Why
Irfan wants the tension, realism, night vision goggles and night raids of a house-clearing mission, in houses that are new every time. The phone must look as nice as the Steam Deck. The game is original: no names, places, characters or art from other games.

## Decided by Irfan
Townhouses at night first. Teammates act on their own (stage 2). One or two hits drop anyone on Normal. Civilians, and mistakes cost you. A career of short raids. Weapon handling realistic but smooth. In-game frame limit 30/45/60/90/120. Public repository, live on Vercel.

## Not in stage 1
Teammates, unlocks, attachments to choose, other buildings, Steam Deck file, soundtrack, movable controls.

## Approaches
Three.js (picked): one game for Deck and phone, and the updater, controls and installer are proven in the sibling games. Godot: better lighting on the Deck, but its web version only has the simpler renderer. Unreal: best look, but no phone browser version.

## Parts
| Part | What it does |
| --- | --- |
| `src/house/` | Plans a townhouse from a seed: floors, rooms, doors, windows, stairs, furniture, lamps, people. Pure, tested in node. |
| `src/light/` | Bounced light. Each lightmap texel and probe keeps where its rays landed, so light can be worked out again in a worker when a door opens or a lamp is shot. |
| `src/sim/` | Everything that moves: player, bullets, doors, armed people, civilians. No DOM, no three.js. |
| `src/gfx/` | Renderer, one shared surface shader, gun light with shadows, infrared light and laser, night vision, bloom, film look. |
| `src/view/` | Draws the weapon and hands, people, doors, sparks, holes, blood. |
| `src/ui/`, `src/input.js`, `src/audio.js` | Screens, touch, keys, controller, sound. |
| `tools/` | Python and Blender scripts that turn CC0 sources into the files in `public/`. |

Units are metres; y is up; the street is at z < 0; yaw 0 looks towards +z.

## Checks
- `npm test`: thousands of houses (every room reached, no blocked doors, nobody beside a door they can't see), simulation rules.
- `node scripts/play.mjs`: a real raid in a browser with touch, keys and a pretend controller, with pictures.
- Speed can only be judged on the phone and the Deck; the game has its own smoothness test.
