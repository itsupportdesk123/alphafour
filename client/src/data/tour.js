/**
 * 360° virtual tour: Alphafour's own equirectangular panoramas (artist's impressions), linked
 * room-to-room. yaw/pitch in degrees (0 = image centre, positive yaw = right, positive pitch = up).
 * Images: source-media/panoramas/<id>.png → `npm run tour:images` (writes the files and the ?v= below).
 */
export const TOUR_SCENES = [
  {
    id: 'forecourt',
    name: 'Arrival Forecourt',
    caption: 'Landscaped forecourt and entrance at dusk',
    panorama: '/panoramas/forecourt.webp?v=b7cbaea1',
    thumbnail: '/panoramas/thumbs/forecourt.webp?v=4bc93c2f',
    view: { yaw: 0, pitch: 10 },
    links: [
      { to: 'grand-lobby', yaw: 0, pitch: -8 },
      { to: 'silk-showroom', yaw: -55, pitch: -8 },
    ],
    hotspots: [
      { id: 'roof-garden', yaw: 10, pitch: 65, title: 'Rooftop garden', description: 'Palms and planting around the roof terrace.' },
      { id: 'balconies', yaw: -12, pitch: 32, title: 'Planted balconies', description: 'Deep curved balconies with built-in planters.' },
      { id: 'water', yaw: 66, pitch: -28, title: 'Lit water feature', description: 'A still pool with a feature tree at the heart of the drive.' },
      { id: 'gate', yaw: -125, pitch: -10, title: 'Gated entry', description: 'Timber gates and a covered gatehouse on the drive.' },
    ],
  },
  {
    id: 'grand-lobby',
    name: 'Grand Lobby',
    caption: 'Double-height arrival lobby with concierge',
    panorama: '/panoramas/grand-lobby.webp?v=eeb5bf5c',
    thumbnail: '/panoramas/thumbs/grand-lobby.webp?v=38367631',
    view: { yaw: 0, pitch: 4 },
    links: [
      { to: 'forecourt', yaw: 0, pitch: -10 },
      { to: 'sales-gallery', yaw: -78, pitch: -8 },
      { to: 'rooftop-terrace', yaw: 100, pitch: -6 },
      { to: 'living-room', yaw: 125, pitch: -6 },
    ],
    hotspots: [
      { id: 'chandelier', yaw: 0, pitch: 52, title: 'Tiered ring chandelier', description: 'Four gold rings over the double-height lobby.' },
      { id: 'concierge', yaw: -112, pitch: -16, title: 'Concierge desk', description: 'Travertine and brass, facing the entrance.' },
      { id: 'walnut', yaw: -140, pitch: 28, title: 'Fluted walnut wall', description: 'Backlit walnut fluting the full height of the lobby.' },
      { id: 'mezzanine', yaw: 140, pitch: 40, title: 'Mezzanine lounge', description: 'An upper lounge overlooking the lobby.' },
    ],
  },
  {
    id: 'sales-gallery',
    name: 'Sales Gallery',
    caption: 'Reception and sales gallery with a scale model of the towers',
    panorama: '/panoramas/sales-gallery.webp?v=a6844756',
    thumbnail: '/panoramas/thumbs/sales-gallery.webp?v=14cbdeec',
    view: { yaw: 0, pitch: 0 },
    links: [{ to: 'grand-lobby', yaw: -85, pitch: -6 }],
    hotspots: [
      { id: 'model', yaw: 134, pitch: -4, title: 'Scale model', description: 'A lit model of the towers and their landscaping.' },
      { id: 'reception', yaw: 0, pitch: -15, title: 'Reception', description: 'A backlit stone counter in front of a walnut wall.' },
      { id: 'meeting', yaw: 100, pitch: -2, title: 'Glass meeting rooms', description: 'Private rooms for plans, pricing and paperwork.' },
      { id: 'lounge', yaw: -138, pitch: -22, title: 'Client lounge', description: 'Leather seating while you wait.' },
    ],
  },
  {
    id: 'living-room',
    name: 'Living Room',
    caption: 'Show-apartment living room opening to a city-view balcony',
    panorama: '/panoramas/living-room.webp?v=f517add8',
    thumbnail: '/panoramas/thumbs/living-room.webp?v=d02df091',
    view: { yaw: -30, pitch: -6 },
    links: [
      { to: 'master-suite', yaw: 58, pitch: -6 },
      { to: 'grand-lobby', yaw: -172, pitch: -6 },
    ],
    hotspots: [
      { id: 'balcony', yaw: -58, pitch: 6, title: 'City-view balcony', description: 'Floor-to-ceiling sliding glass opens onto the balcony.' },
      { id: 'media', yaw: -133, pitch: 4, title: 'Walnut media wall', description: 'Built-in shelving with concealed lighting.' },
      { id: 'dining', yaw: 92, pitch: -12, title: 'Dining for six', description: 'Set between the living room and the kitchen.' },
      { id: 'kitchen', yaw: 146, pitch: -10, title: 'Open kitchen', description: 'A stone-topped island with bar seating.' },
    ],
  },
  {
    id: 'master-suite',
    name: 'Master Bedroom',
    caption: 'Master bedroom with a wardrobe wall and study corner',
    panorama: '/panoramas/master-suite.webp?v=26e6c7a3',
    thumbnail: '/panoramas/thumbs/master-suite.webp?v=df34f80d',
    view: { yaw: 0, pitch: -8 },
    links: [{ to: 'living-room', yaw: 114, pitch: -6 }],
    hotspots: [
      { id: 'bed', yaw: 0, pitch: -24, title: 'King bed', description: 'A tall upholstered headboard with bedside lights.' },
      { id: 'wardrobe', yaw: 70, pitch: 8, title: 'Wardrobe wall', description: 'Full-height walnut wardrobes.' },
      { id: 'study', yaw: 152, pitch: -14, title: 'Study corner', description: 'A desk and shelving by the window.' },
      { id: 'view', yaw: -112, pitch: 4, title: 'City view', description: 'Full-height windows with sheer and blackout curtains.' },
    ],
  },
  {
    id: 'rooftop-terrace',
    name: 'Rooftop Terrace',
    caption: 'Rooftop terrace and lounge above the Chennai skyline',
    panorama: '/panoramas/rooftop-terrace.webp?v=1b9ed9c1',
    thumbnail: '/panoramas/thumbs/rooftop-terrace.webp?v=d5180296',
    view: { yaw: -20, pitch: -4 },
    links: [{ to: 'grand-lobby', yaw: -74, pitch: -6 }],
    hotspots: [
      { id: 'lounge', yaw: -22, pitch: -14, title: 'Pergola lounge', description: 'Outdoor seating under a slatted timber pergola.' },
      { id: 'skyline', yaw: 128, pitch: 6, title: 'Chennai skyline', description: 'City lights in every direction.' },
      { id: 'planters', yaw: -125, pitch: -22, title: 'Lit planters', description: 'Stone planters with warm LED strips underneath.' },
      { id: 'balustrade', yaw: 160, pitch: -22, title: 'Glass balustrade', description: 'Clear glass edges keep the view open.' },
    ],
  },
  {
    id: 'silk-showroom',
    name: 'Silk Showroom',
    caption: 'Silk saree showroom',
    panorama: '/panoramas/silk-showroom.webp?v=63a2f0ff',
    thumbnail: '/panoramas/thumbs/silk-showroom.webp?v=8a516b5e',
    view: { yaw: 0, pitch: -4 },
    links: [{ to: 'forecourt', yaw: -84, pitch: -4 }],
    hotspots: [
      { id: 'display', yaw: 0, pitch: -22, title: 'Central display', description: 'Silks laid out around a brass-edged table.' },
      { id: 'chandelier', yaw: 0, pitch: 42, title: 'Ring chandelier', description: 'Gold rings over the showroom floor.' },
      { id: 'counter', yaw: 92, pitch: -12, title: 'Billing counter', description: 'Maroon fluting with a brass edge.' },
      { id: 'bridal', yaw: 152, pitch: -8, title: 'Bridal silks', description: 'Silk sarees displayed in lattice niches.' },
      { id: 'seating', yaw: -60, pitch: -18, title: 'Seating area', description: 'Chairs for browsing in comfort.' },
    ],
  },
];

export const getScene = (id) => TOUR_SCENES.find((s) => s.id === id);
