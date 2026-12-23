# Notes for whoever works on this next

Plan: docs/superpowers/specs/2026-12-23-cold-entry-design.md. This is stage 1 of 5.

- `src/house` plans a house from a seed (no drawing, tested in node), `src/light` bakes its lamps in workers and relights in about 40 ms when a door or lamp changes, `src/sim` is the raid (no drawing; sends events), `src/gfx` and `src/view.js` draw, `src/audio.js` plays, `src/game.js` ties it together, `src/ui.js` has every menu.
- People face +z at yaw 0. Forward is (sin yaw, 0, cos yaw), right is (-cos yaw, 0, sin yaw). The camera is turned by pi.
- The simulation never reads the picture except `p.shape`, `p.eyes`, `p.muzzle` (real bones of people you can see) and `raid.lumFn` (how bright a spot is).
- Checks: `npm test` (houses and whole raids, about a minute), `node scripts/controls.mjs keys|touch|pad|menu`, `npm run build && node scripts/built.mjs [url]`, pictures with `scripts/play.mjs` and `scripts/shot.mjs`.
- `?dev&fps` on the address shows the frame rate and exposes `G`.
- Raise `version` in package.json for every release, or players don't get the update notice. Pushing to main deploys.
- `public/tex`, `public/data` and `public/audio` are made by the scripts in `tools/`.

House rules from the owner: everything is real 3D; menus hold still and are easy to read; sprint while crouched stands up and runs; no high ringing sounds; frame limiter 30/45/60/90/120; phone as good looking as the Deck; settings can reset progress; the menu and the game say when an update is ready.
