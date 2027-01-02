export const BRAND = {
  name: 'MORROW',
  full: 'Atelier Morrow',
  city: 'Copenhagen',
  established: 'MMXI',
  email: 'atelier@morrow.dk',
  address: 'Bredgade 24, 1260 Copenhagen',
};

/**
 * The promenade. Each chapter is a stretch of scroll carrying one photograph:
 * a slow push-in, a warm grade and a quiet dissolve into the next room.
 * Images are art-directed to the layout (wide for desktop, tall for phones).
 */
export const CHAPTERS = [
  {
    id: 'arrival',
    num: '01',
    label: 'Arrival',
    theme: 'light',
    location: 'Hall I — The Still House',
    photo: {
      name: 'arrival',
      alt: 'A double-height living room in oak and green marble, with a low travertine bench and afternoon light.',
      focus: '52% 50%',
      focusMobile: '50% 50%',
      drift: [0.9, -0.5],
      credit: 'Franco Debartolo / Unsplash',
    },
  },
  {
    id: 'signature',
    num: '02',
    label: 'Signature',
    theme: 'light',
    location: 'Gallery — Collection 04',
    photo: {
      name: 'signature',
      alt: 'A cream bouclé sofa with olive cushions and a sculptural travertine coffee table, framed by two abstract works.',
      focus: '50% 54%',
      focusMobile: '50% 50%',
      drift: [0.6, 0.4],
      credit: 'Rebecca Chandler / Unsplash',
    },
  },
  {
    id: 'interiors',
    num: '03',
    label: 'Interiors',
    theme: 'light',
    location: 'Salon — Afternoon Light',
    photo: {
      name: 'interiors',
      alt: 'A pale living room with ceiling-height linen curtains, herringbone oak floors and a woven lounge chair.',
      focus: '50% 55%',
      focusMobile: '50% 50%',
      drift: [0.5, -0.6],
      credit: 'EZcurtain Life / Unsplash',
    },
  },
  {
    id: 'studio',
    num: '04',
    label: 'Studio',
    theme: 'dark',
    location: 'The Studio — Object 02',
    photo: {
      name: 'studio',
      alt: 'A sculptural bouclé lounge chair in a dark, oak-lined room, lit by a single wall light.',
      focus: '52% 56%',
      focusMobile: '50% 50%',
      drift: [0.8, 0.3],
      credit: 'Valeria Boltneva / Pexels',
    },
  },
  {
    id: 'craft',
    num: '05',
    label: 'Craft',
    theme: 'dark',
    location: 'Material Archive — 4 Ateliers',
    photo: {
      name: 'craft',
      alt: 'A close study of oiled walnut, its grain and live edge lit at a raking angle.',
      focus: '50% 48%',
      focusMobile: '50% 50%',
      drift: [0.4, 0.8],
      credit: 'Brice Cooper / Unsplash',
    },
  },
  {
    id: 'collection',
    num: '06',
    label: 'Collection',
    theme: 'light',
    location: 'Casa Serena — Mallorca',
    photo: {
      name: 'collection',
      alt: 'A deep plaster arch in a Mallorcan house, framing an antique bench, a stone table and a brass chandelier.',
      focus: '50% 52%',
      focusMobile: '50% 50%',
      drift: [0.6, 0.5],
      credit: 'Agung Pandit Wiguna / Pexels',
    },
  },
  {
    id: 'philosophy',
    num: '07',
    label: 'Philosophy',
    theme: 'dark',
    location: 'The Dark Room — 30 Years',
    photo: {
      name: 'philosophy',
      alt: 'A quiet stone dining room at night, lit by low amber pendants and the last of the daylight.',
      focus: '52% 50%',
      focusMobile: '54% 50%',
      drift: [0.5, -0.4],
      credit: 'Oliver Guhr / Unsplash',
    },
  },
  {
    id: 'finale',
    num: '08',
    label: 'Finale',
    theme: 'dark',
    location: 'Dining Hall — Dusk',
    photo: {
      name: 'finale',
      alt: 'A long walnut dining table beneath three pendant lights in a darkened room, with the last sun across the floor.',
      focus: '50% 50%',
      focusMobile: '50% 52%',
      drift: [0.7, 0.5],
      credit: 'Poojan Thanekar / Unsplash',
    },
  },
];

/**
 * Placement is normalised to the visible photograph (0–1), so the labels
 * sit on the pieces in both the wide and tall crops.
 */
export const HOTSPOTS = [
  {
    chapter: 1,
    u: 0.3,
    v: 0.53,
    flip: true,
    index: '01',
    title: 'Séraphine',
    meta: 'Modular sofa · bouclé wool',
  },
  {
    chapter: 1,
    u: 0.36,
    v: 0.8,
    flip: true,
    index: '05',
    title: 'Vesper',
    meta: 'Coffee table · travertine',
  },
  {
    chapter: 3,
    u: 0.63,
    v: 0.54,
    index: '02',
    title: 'Halden 02',
    meta: 'Edition of 120 · solid oak',
  },
];

export const INTERACTIVE_MATERIALS = [
  { id: 'ivory', name: 'Ivory bouclé', note: 'Wool · Belgium', swatch: '#e5dbc8' },
  { id: 'olive', name: 'Olive linen', note: 'Washed flax · France', swatch: '#7a7a5f' },
  { id: 'cognac', name: 'Cognac leather', note: 'Vegetable tanned · Italy', swatch: '#8a5230' },
  { id: 'ink', name: 'Ink wool', note: 'Melton · England', swatch: '#3a3530' },
];
