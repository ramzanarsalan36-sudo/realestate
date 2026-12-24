# realestate

## Aurelia Heights

A browser-based architectural walkthrough of a fictional 15-storey apartment tower. Explore two example homes on each floor, the pool, roof terrace and lobby. Location, plans, areas, views and prices are illustrative.

### View the presentation

Open the site in a WebGL 2 browser. To present offline, build the project and open Aurelia.html directly in Chrome or Edge.

- Select a floor and a home, or zoom toward a balcony.
- Drag to look around. Use the thumbstick, WASD or arrows to walk.
- Tap a clear spot on the floor or choose a room for guided navigation. Drag to take control.
- Choose Exit flat to return to the tower. Change time of day outside before entering.

### Development

Run `npm ci` and `npm run build` with Node 22 or newer. Serve the folder with `python -m http.server 8150 --bind 127.0.0.1`. Visit http://127.0.0.1:8150/. The static entry is index.html, with app.js and the WebP files in the same folder. The standalone version embeds those assets.

Run `npm test` for connectivity checks. Run `npm run test:browser` on Windows with Chrome installed to test the built file and generate local screenshots.

### Lighting

The supplied volume textures contain precomputed ambient visibility, sky visibility and emissive response for the two floor plans. Runtime lighting adds shadows, materials and planar reflections. The environment map contributes reflections. Interior movement always uses geometry.

After major geometry changes, regenerate the volumes with `./bake.ps1` in PowerShell using Node, clang++ with C++17 support and FFmpeg with libwebp. Then build again. Allow space for intermediate geometry files.

Built with Three.js. See Three-license.txt. AI-generated textures, lighting reference and skyline are concept artwork.
