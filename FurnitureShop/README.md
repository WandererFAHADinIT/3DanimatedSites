# Atelier Morrow — Architectural Furniture Showcase

A refined, **editorial furniture showcase** designed around an eight-chapter full-bleed photographic promenade. Built with **zero runtime dependencies**, it pairs art-directed desktop and portrait photography with smooth scroll-driven transitions, adaptive light/dark typography, projected piece hotspots, and an interactive upholstery selector.

---

## Screenshots

### Hero — Arrival (Hall I)
![Atelier Morrow homepage hero featuring architectural living room photography and editorial serif typography](./screenshots/homepage.png)

### Signature Pieces — Collection 04
![Signature pieces chapter listing six furniture designs alongside projected photographic hotspots](./screenshots/products.png)

### Interactive Studio — Halden Lounge Chair
![The Studio chapter displaying the Halden lounge chair with the Cognac leather swatch selected and Halden 02 hotspot](./screenshots/interactions.png)

### Materials & Craft — Material Archive
![Materials and craft chapter displaying six honest material swatches and atelier craft facts](./screenshots/features.png)

### Responsive Mobile Layout
<p align="center">
  <img src="./screenshots/responsive.png" alt="Mobile responsive view of Atelier Morrow using art-directed portrait photography" width="320" />
</p>

---

## Technologies Used

- **HTML5 & Semantic Markup** — Accessible chapter sections, `<picture>` art-directed media switching, ARIA live regions, and `<noscript>` fallback
- **CSS3 Design System** — Custom properties, adaptive `light` / `dark` room themes, editorial typography scale, smooth reveal transitions, and responsive layouts
- **Vanilla JavaScript (ES Modules)** — Zero runtime dependencies; modular `Journey`, `createPhotoStage`, and `createUI` architecture
- **Vite (`8.3.8`)** — Fast development server and production build tooling
- **Self-Hosted Web Fonts (WOFF2)** — `Instrument Serif` (normal & italic) and `Inter` variable font
- **Optimized WebP Media** — Separate wide desktop (`-wide.webp`) and tall mobile (`-tall.webp`) images with lazy warmup loading

---

## Main Features

- **8-Chapter Photographic Promenade** — Seamless scroll journey through *Arrival*, *Signature*, *Interiors*, *Studio*, *Craft*, *Collection*, *Philosophy*, and *Finale* with subtle scale push-in, directional drift, pointer parallax, and crossfade dissolves.
- **Adaptive Light & Dark Themes** — Automatically transitions `data-theme` between `light` and `dark` ahead of chapter dissolves so typography always retains strong contrast over each photograph.
- **Projected Photographic Hotspots** — Pieces (*Séraphine*, *Vesper*, *Halden 02*) are anchored using normalized image coordinates so labels track accurately across screen sizes.
- **Interactive Upholstery Swatches** — In *The Studio*, visitors can toggle between **Ivory bouclé**, **Olive linen**, **Cognac leather**, and **Ink wool** with live provenance updates.
- **Materials & Craft Archive** — Six tactile material swatch cards (*European oak*, *Black walnut*, *Bouclé wool*, *Full-grain leather*, *Carrara marble*, *Brushed brass*) paired with atelier craft facts.
- **Progressive Media Loading** — Eagerly preloads only the active hero image (via `<link rel="preload">` for landscape or portrait media), then quietly warms adjacent rooms while idle.
- **Navigation & Accessibility** — Full-screen overlay menu with keyboard `Escape` support, chapter rail, bottom locator, scroll progress bar, and `prefers-reduced-motion` support.

---

## Project Structure

```text
FurnitureShop/
├── .gitignore
├── index.html                  # Eight-chapter editorial markup & intro loader
├── package.json
├── package-lock.json
├── README.md
├── public/
│   ├── fonts/                  # Self-hosted Instrument Serif & Inter WOFF2 files
│   └── images/                 # Art-directed *-wide.webp, *-tall.webp & swatches
├── screenshots/
│   ├── homepage.png            # Hero section (Arrival)
│   ├── products.png            # Signature pieces & hotspots
│   ├── interactions.png        # Studio chapter & active upholstery swatch
│   ├── features.png            # Materials & craft archive
│   └── responsive.png          # Mobile viewport layout
└── src/
    ├── data.js                 # Brand info, chapters, hotspots & material specs
    ├── journey.js              # Scroll-to-chapter state & eased progress tracker
    ├── main.js                 # Entry point & requestAnimationFrame loop
    ├── photoStage.js           # Layered photo renderer, parallax & projection
    ├── styles.css              # Design system, themes & responsive styling
    └── ui.js                   # Rail, hotspots, swatches, menu & theme switching
```

---

## Running Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173/`).

To create a production build:

```bash
npm run build
npm run preview
```

---

## Credits

Photography sourced under the Unsplash and Pexels licenses, with individual photographer attributions maintained in [`src/data.js`](./src/data.js).
