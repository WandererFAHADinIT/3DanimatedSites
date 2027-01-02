# Hoshimori — Drop 07: Last Train to Dawn

An interactive **3D animated anime merchandise showcase** built as a continuous WebGL camera flight through eight nocturnal chapters. Scroll guides the viewer from a moonlit torii gate into a floating collectibles vault, three themed collection worlds, an interactive 1/7 scale figure vitrine, and a live drop departures board.

---

## Screenshots

### Hero — The Gate
![Hoshimori homepage hero featuring a cel-shaded torii gate, moon, floating lanterns, and Kitsune Ronin figure](./screenshots/homepage.png)

### Products — The Vault
![The Vault chapter displaying 3D floating collectibles with projected interactive product tags](./screenshots/products.png)

### Collection Showcase — Ember Shrine
![Ember Shrine chapter with crimson lantern lighting, Fox-Fire print, and collection item list](./screenshots/features.png)

### 3D Interactive Exhibition — Kitsune Ronin 1/7
![Interactive Exhibition chapter showing the Tide colourway Kitsune Ronin figure in a vitrine with an open hotspot tooltip](./screenshots/interactions.png)

### Responsive Mobile Layout
<p align="center">
  <img src="./screenshots/responsive.png" alt="Mobile responsive view of Hoshimori Drop 07 hero section" width="320" />
</p>

---

## Technologies Used

- **Three.js (`0.170.0`)** — Real-time WebGL rendering, custom GLSL shaders, procedural sky/stars/water, cel-shaded `MeshToonMaterial` collectibles with inverted-hull ink outlines, and `EffectComposer` post-processing (`RenderPass`, `UnrealBloomPass`, `OutputPass`)
- **Lenis (`1.1.18`)** — Smooth inertial scrolling synchronized with the 3D camera path
- **Vite (`5.4.11`)** — Development server and ES module bundler
- **HTML5 / CSS3 / Vanilla JavaScript (ES Modules)** — Chapter HUD, projected 2D product tags and hotspots, custom cursor, loader curtain, and responsive styling
- **Typography (Google Fonts)** — `Syne`, `Shippori Mincho B1`, `Space Mono`, and `Manrope`

---

## Main Features

- **Continuous 8-Chapter 3D Walkthrough** — One uninterrupted `CatmullRomCurve3` camera path spanning *The Gate*, *The Vault*, *Ember Shrine*, *Tidal Archive*, *Sakura Static*, *Exhibition*, *The Drop*, and *Moonrise*, with per-chapter lighting, fog, and sky color grading.
- **Cel-Shaded 3D Collectibles** — Hand-built procedural Three.js models using 3-band toon shading and inverted-hull ink outlines for a vinyl-collectible aesthetic.
- **Projected Interactive Product Tags** — In *The Vault*, product tags track 3D collectible positions in screen space and flip automatically to stay inside the viewport. Clicking a tag adds the item to the visual collection counter with a toast notification.
- **Interactive Figure Exhibition** — Drag to rotate the 1/7 *Kitsune Ronin* figure inside its vitrine, switch live between **Ember**, **Tide**, and **Sakura** colourways, and click projected hotspots (*Hand-sculpted face*, *Die-cast tsuba*, *Resin fox tails*, *Numbered base*) to inspect details.
- **Drop Countdown & Departures Board** — Live countdown timer, JST clock, flip-animated departures board rows, waitlist button state, and newsletter form feedback.
- **Accessibility & Fallback** — Respects `prefers-reduced-motion` and falls back to an art-directed CSS gradient layout when WebGL is unavailable.
- **Responsive Design** — Dedicated mobile camera offsets, tag positioning, and touch-friendly controls.

---

## Project Structure

```text
AnimeMerchandise/
├── .gitignore
├── index1.html                 # Application HTML entry point
├── package.json
├── package-lock.json
├── ReadMe.md
├── screenshots/
│   ├── homepage.png            # Hero section (The Gate)
│   ├── products.png            # 3D collectibles showcase (The Vault)
│   ├── features.png            # Ember Shrine collection chapter
│   ├── interactions.png        # Exhibition vitrine & colourway switcher
│   └── responsive.png          # Mobile viewport layout
└── src/
    ├── main.js                 # Boot sequence, Lenis scroll, HUD, UI interactions
    ├── products.js             # Cel-shaded 3D collectible builders & colourways
    ├── style.css               # Visual design system, typography, responsive rules
    ├── textures.js             # Procedural canvas textures (moon, plaques, prints)
    └── world.js                # Three.js scene, shaders, camera path, post-processing
```

---

## Running Locally

```bash
npm install
npm run dev
```

Because the HTML entry file is `index1.html`, open the running Vite dev server at:

```text
http://localhost:5173/index1.html
```

To create a production build:

```bash
npm run build
npm run preview
```

---

> *Note: Hoshimori Goods is a fictional brand concept created for frontend showcase purposes.*
