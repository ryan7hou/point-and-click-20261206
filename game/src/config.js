// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends
// on the screen size.

export const FIELD = { width: 1280, height: 720 };

export const WALK = { speed: 260, arrive: 6 };

export const PALETTE = {
  wallStone: '#3a3f4a',
  wallStoneDark: '#2c303a',
  floorWood: '#4a3626',
  floorWoodDark: '#3a2a1d',
  brass: '#c9a227',
  brassDark: '#8a6d1f',
  brassLight: '#f2d06b',
  lensGlass: '#9fc4d4',
  lensGlow: '#ffd76a',
  beam: 'rgba(255, 214, 106, 0.55)',
  sea: '#16324a',
  seaDark: '#0e2233',
  skyStorm: '#232c3d',
  ink: '#1d1a16',
  paper: '#f4ead2',
  paperDark: '#d9c9a3',
  text: '#f4ead2',
  textDim: '#b8ac8d',
  accent: '#e85d3d',
  accentSoft: '#f2a541',
  cat: '#6b6f76',
  catDark: '#4a4d54',
  cloak: '#2e4a3f',
  cloakDark: '#1f332b',
  scarf: '#c0392b',
  lantern: '#ffb347',
  hud: '#1a1d24',
  hudLine: '#3a3f4a',
  hotspot: 'rgba(242, 208, 107, 0.9)',
  dialogue: '#141210',
};

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'last-light.best-seconds';
