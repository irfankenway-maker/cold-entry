# Cold Entry

Night raids through a different townhouse every time. A photorealistic first-person game that runs in the browser, on a phone in landscape, on a computer and with a controller.

- Every house is generated from a number: floors, rooms, doors, furniture, lamps and who is inside.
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

Everything in it is original: the houses, weapons, sounds and code were made for this game. It builds on free sources:

- Scanned surfaces and some furniture: [Poly Haven](https://polyhaven.com) (CC0)
- Bodies and clothes: [MakeHuman](http://www.makehumancommunity.org) (CC0)
- Movement: the [CMU motion capture database](http://mocap.cs.cmu.edu), created with funding from NSF EIA-0196217
- Voices: spoken by [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0)
- Drawing: [three.js](https://threejs.org) (MIT). Lettering: Barlow (OFL)

This is stage 1: one house at a time and one weapon.
