# Notes for whoever works on this next

Plan: docs/superpowers/specs/2026-12-23-cold-entry-design.md. Stages 1 (one house, one gun) and 2 (the team, 0.2.0) of 5 are out.

- `src/house` plans a house from a seed (no drawing, tested in node), `src/light` bakes its lamps in workers and relights in about 40 ms when a door or lamp changes, `src/sim` is the raid (no drawing; sends events), `src/gfx` and `src/view.js` draw, `src/audio.js` plays, `src/game.js` ties it together, `src/ui.js` has every menu.
- The team: `src/sim/team.js` decides what the three teammates do (follow, line up, clear corners, tie, patch up) without any orders, `src/sim/gear.js` has flashbangs and door charges, `src/gfx/kit.js` draws them, `src/bot.js` plays whole raids for the tests. "Alone" in the menu (`save.set.team`) switches the team off; a raid with the team has one more armed man on every level (`more` in `src/sim/rules.js`).
- People face +z at yaw 0. Forward is (sin yaw, 0, cos yaw), right is (-cos yaw, 0, sin yaw). The camera is turned by pi.
- The simulation never reads the picture except `p.shape`, `p.eyes`, `p.muzzle` (real bones of people you can see) and `raid.lumFn` (how bright a spot is).
- Checks: `npm test` (houses and whole raids, about a minute), `node scripts/controls.mjs keys|touch|pad|menu`, `npm run build && node scripts/built.mjs [url]`, `node scripts/update.mjs OLD_DIST` (someone with the last release gets the new one cleanly), pictures with `scripts/play.mjs` and `scripts/shot.mjs`.
- `?dev&fps` on the address shows the frame rate and exposes `G`.
- Raise `version` in package.json for every release, or players don't get the update notice. Pushing to main deploys.
- `public/tex`, `public/data` and `public/audio` are made by the scripts in `tools/`. Load them through `named()` in `src/files.js`: a build puts a print of the contents in each name, so old and new files never mix in a browser that kept them.

House rules from the owner: everything is real 3D; menus hold still and are easy to read; sprint while crouched stands up and runs; no high ringing sounds; frame limiter 30/45/60/90/120; phone as good looking as the Deck; settings can reset progress; the menu and the game say when an update is ready.
