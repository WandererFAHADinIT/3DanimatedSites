# 3D Animated Sites — Frontend Portfolio

A curated collection of interactive frontend and 3D web experiences showcasing real-time WebGL storytelling, scroll-driven choreography, editorial design systems, and responsive visual craft.

---

## Projects

<table>
  <tr>
    <td width="50%" valign="top">
      <h3><a href="./AnimeMerchandise">AnimeMerchandise — Hoshimori Drop 07</a></h3>
      <p>
        <a href="./AnimeMerchandise">
          <img src="./AnimeMerchandise/screenshots/homepage.png" alt="Hoshimori Drop 07 hero preview" width="100%" />
        </a>
      </p>
      <p>
        An eight-chapter nocturnal anime collectibles experience powered by a continuous Three.js WebGL camera flight, cel-shaded 3D models with ink outlines, bloom post-processing, projected product tags, and a drag-to-rotate 1/7 scale figure vitrine with live colourway switching.
      </p>
      <p><strong>Stack:</strong> Three.js · Lenis · Vite · Vanilla JS · GLSL · CSS3</p>
      <p><a href="./AnimeMerchandise">Explore Project →</a> · <a href="./AnimeMerchandise/ReadMe.md">Read Documentation</a></p>
    </td>
    <td width="50%" valign="top">
      <h3><a href="./FurnitureShop">FurnitureShop — Atelier Morrow</a></h3>
      <p>
        <a href="./FurnitureShop">
          <img src="./FurnitureShop/screenshots/homepage.png" alt="Atelier Morrow hero preview" width="100%" />
        </a>
      </p>
      <p>
        An editorial Copenhagen furniture showcase structured as an eight-chapter full-bleed photographic promenade. Built with zero runtime dependencies, featuring scroll-linked crossfades and parallax, adaptive light/dark themes, projected furniture hotspots, interactive upholstery swatches, and art-directed responsive WebP photography.
      </p>
      <p><strong>Stack:</strong> Vite · Vanilla ES Modules · HTML5 · CSS3 · WebP · WOFF2</p>
      <p><a href="./FurnitureShop">Explore Project →</a> · <a href="./FurnitureShop/README.md">Read Documentation</a></p>
    </td>
  </tr>
</table>

---

## Repository Structure

```text
3DanimatedSites/
├── README.md                   # Portfolio overview (this file)
├── AnimeMerchandise/           # Hoshimori — Drop 07 (Three.js + Lenis)
│   ├── ReadMe.md
│   ├── screenshots/
│   └── src/
└── FurnitureShop/              # Atelier Morrow (Editorial Scroll Showcase)
    ├── README.md
    ├── screenshots/
    ├── public/
    └── src/
```

---

## Getting Started

Each project is self-contained with its own `package.json` and lockfile. Navigate into any project folder, install dependencies, and start its Vite dev server:

```bash
cd FurnitureShop   # or AnimeMerchandise
npm install
npm run dev
```

> **Note:** For `AnimeMerchandise`, open the dev server at `/index1.html` (its HTML entry point).
