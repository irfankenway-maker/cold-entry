# Cold Entry

Raids by day or night through a different home every time. A photorealistic first-person game that runs in the browser, on a phone in landscape, on a computer and with a controller.

- Every home is generated from a number: floors, rooms, doors, furniture, lamps and who is inside. American homes (ranch, two-storey, trailer, shotgun), British ones (townhouse, two-up two-down, 1930s semi, council flat), shacks in a slum, homes in Singapore (HDB flats, a maisonette, a terrace house, a semi-D and a bungalow), and larger buildings: an apartment block, a hotel and a mansion.
- Lamps light the rooms for real. Opening a door lets the light out, shooting a lamp takes it away.
- Night vision, a lamp and laser only your goggles can see, a white lamp that gives you away.
- People hear, look, hide, give up, or pretend to. Residents live there too.
- Bullets go through doors and thin walls.

## Run it

```
npm install
npm run dev      # http://localhost:5173
npm test
npm run build
```

## Steam Deck

1. In Desktop Mode, download `Cold-Entry-SteamDeck.AppImage` from the [latest release](https://github.com/irfankenway-maker/cold-entry/releases/latest).
2. Right-click the file, choose Properties, then Permissions, and tick "Is executable".
3. Right-click it again and choose "Add to Steam".
4. Go back to Gaming Mode and start it from Library, Non-Steam. If the sticks don't respond, open the controller settings there and pick the "Gamepad with Joystick Trackpad" template.

It fetches new versions by itself, puts its own pictures in the Steam library (Steam shows them after a restart), and Settings, Controller buttons, changes what every button does. To build it yourself: `npm install`, then `npm install && npm run build` inside `desktop/`.

## Where it comes from

Everything in it is original: the houses, weapons and code were made for this game. It builds on free sources:

- Scanned surfaces and some furniture: [Poly Haven](https://polyhaven.com) (CC0)
- Gunshots and gun handling: [Free Firearm Sound Library](https://github.com/buddingmonkey/FreeFirearmsSFXLibrary) by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney (CC0)
- Bodies and clothes: [MakeHuman](http://www.makehumancommunity.org) (CC0)
- Movement: the [CMU motion capture database](http://mocap.cs.cmu.edu), created with funding from NSF EIA-0196217
- Voices: spoken by [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0)
- Drawing: [three.js](https://threejs.org) (MIT). Lettering: Barlow (OFL)

So far: homes from America, Britain, Singapore and the slums by day or night, chosen by category, a team of three who act on their own, a career with ten guns and their parts, Free Play, and music made by the code in `tools/music.py`.
