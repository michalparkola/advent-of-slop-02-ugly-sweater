// The sweaters: colours, a pixel motif knitted on the chest, and the code that draws them.
import { el, g } from './svg';

export type SceneId = 'tree' | 'threads' | 'candles' | 'snowman' | 'gingerbread' | 'ravens';

export interface Sweater {
  id: SceneId;
  base: string;
  dark: string;
  band: string;
  band2: string;
  px: number;
  motif: string[];
  colors: Record<string, string>;
}

export const MOTIF_Y = -252;

export const SWEATERS: Record<SceneId, Sweater> = {
  tree: {
    id: 'tree',
    base: '#b3202c',
    dark: '#7d121b',
    band: '#f4ead2',
    band2: '#2f8a3b',
    px: 7,
    colors: { Y: '#ffd23f', G: '#2f8a3b', R: '#ff5a5f', W: '#f4ead2', B: '#6b3e1f' },
    motif: [
      '......Y......',
      '.....YYY.....',
      '......G......',
      '.....GGG.....',
      '....GRGGG....',
      '...GGGGGWG...',
      '....GGGGG....',
      '...GWGGGRG...',
      '..GGGGGGGGG..',
      '...GGRGGGG...',
      '..GGGGGWGGG..',
      '.GRGGGGGGGRG.',
      'GGGGGGGGGGGGG',
      '.....BBB.....',
      '.....BBB.....',
    ],
  },
  threads: {
    id: 'threads',
    base: '#d22630',
    dark: '#8f1620',
    band: '#ffffff',
    band2: '#1c6b3a',
    px: 7,
    colors: { B: '#f4ead2', N: '#8a5a33', K: '#1a1a1a', R: '#ff2a2a', W: '#ffffff' },
    motif: [
      'B.B.......B.B',
      'BBB.......BBB',
      '.BB.......BB.',
      '..BB.....BB..',
      '...BNNNNNB...',
      '...NNNNNNN...',
      '...NKNNNKN...',
      '...NNNNNNN...',
      '....NNNNN....',
      '....NNNNN....',
      '.....RRR.....',
      '.....RRR.....',
    ],
  },
  candles: {
    id: 'candles',
    base: '#1f6e3d',
    dark: '#12482a',
    band: '#ffd23f',
    band2: '#d22630',
    px: 7,
    colors: { Y: '#ffd23f', O: '#ff8c1a', C: '#f4ead2', H: '#d22630', L: '#7ccf6b' },
    motif: [
      '......Y......',
      '.....YOY.....',
      '..Y...O...Y..',
      '.YOY..C..YOY.',
      '..O..CCC..O..',
      '..C..CCC..C..',
      '.CCC.CCC.CCC.',
      '.CCC.CCC.CCC.',
      '.CCC.CCC.CCC.',
      '.CCC.CCC.CCC.',
      '.CCC.CCC.CCC.',
      'LLLLHLLLHLLLL',
      '.L.L.L.L.L.L.',
    ],
  },
  snowman: {
    id: 'snowman',
    base: '#1d3f8f',
    dark: '#12285e',
    band: '#ffffff',
    band2: '#8fd3ff',
    px: 7,
    colors: { K: '#1a1a1a', W: '#ffffff', O: '#ff8c1a', R: '#d22630', B: '#7a4a24' },
    motif: [
      '.....KKK.....',
      '.....KKK.....',
      '....KKKKK....',
      '....WWWWW....',
      '...WKWWWKW...',
      '...WWWOOWW...',
      '...WWKKKWW...',
      '....WWWWW....',
      '..R.RRRRR.R..',
      '..BWWWKWWWB..',
      '.B.WWWWWWW.B.',
      '..WWWWKWWWW..',
      '.WWWWWWWWWWW.',
      '.WWWWWKWWWWW.',
      '..WWWWWWWWW..',
    ],
  },
  gingerbread: {
    id: 'gingerbread',
    base: '#2f8a5b',
    dark: '#1c5a3a',
    band: '#f4ead2',
    band2: '#d22630',
    px: 6,
    colors: { B: '#b8692e', W: '#ffffff', R: '#d22630' },
    motif: [
      '.BBB...BBB...BBB.',
      '.WBW...WBW...WBW.',
      '.BBB...BBB...BBB.',
      'BBWBB.BBWBB.BBWBB',
      '.BRB...BRB...BRB.',
      '.B.B...B.B...B.B.',
      'BB.BB.BB.BB.BB.BB',
    ],
  },
  ravens: {
    id: 'ravens',
    base: '#3b1f4a',
    dark: '#22102c',
    band: '#9c8fb0',
    band2: '#c21d2c',
    px: 5.5,
    colors: { K: '#0c0a10', R: '#ff2233', O: '#6d6a75', M: '#efe6c8' },
    motif: [
      '........MM.........',
      '.........MM........',
      '.........MM........',
      '........MM.........',
      '....KKK.....KKK....',
      '...KKRKOOOOKRKK....',
      '..KKKKK.....KKKKK..',
      '.KKKKKK.....KKKKKK.',
      'KKKKKKK.....KKKKKKK',
      'KK.KKKK.....KKKK.KK',
      '...K.K.......K.K...',
    ],
  },
};


/** The centre of a motif cell, in the wearer's own coordinates. */
export const motifPoint = (sweater: Sweater, col: number, row: number): { x: number; y: number } => {
  const cols = sweater.motif[0]?.length ?? 0;
  const rows = sweater.motif.length;
  return {
    x: (col - cols / 2 + 0.5) * sweater.px,
    y: MOTIF_Y + (row - rows / 2 + 0.5) * sweater.px,
  };
};

/** All cells of one colour letter, as points in the wearer's coordinates. */
export const motifCells = (sweater: Sweater, letter: string): { x: number; y: number }[] => {
  const points: { x: number; y: number }[] = [];
  sweater.motif.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      if (ch === letter) points.push(motifPoint(sweater, col, row));
    });
  });
  return points;
};

// ---------------------------------------------------------------------------------------------------------------------
// Yarn: colour helpers
// ---------------------------------------------------------------------------------------------------------------------

type Attr = Record<string, string | number>;

const f = (v: number): number => Number(v.toFixed(2));

const rgb = (c: string): [number, number, number] => {
  const n = Number.parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const mix = (a: string, b: string, t: number): string => {
  const [ar, ag, ab] = rgb(a);
  const [br, bg, bb] = rgb(b);
  const h = (x: number, y: number): string => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${h(ar, br)}${h(ag, bg)}${h(ab, bb)}`;
};
const lighten = (c: string, t: number): string => mix(c, '#ffffff', t);
const darken = (c: string, t: number): string => mix(c, '#000000', t);

let idCount = 0;
const nextId = (prefix: string): string => {
  idCount += 1;
  return `${prefix}-${idCount}`;
};

const stop = (parent: Element, offset: number, colour: string, opacity = 1): void => {
  el('stop', { offset, 'stop-color': colour, 'stop-opacity': opacity }, parent);
};

// ---------------------------------------------------------------------------------------------------------------------
// The pattern book: one historic manner per sweater
// ---------------------------------------------------------------------------------------------------------------------

type Icon = 'star' | 'holly' | 'cross' | 'loop' | 'flame' | 'laurel' | 'flake' | 'knot' | 'heart' | 'swirl' | 'feather' | 'moon';

/**
 * Chart letters: 0 = the dark of the sweater, 1 = its band colour, 2 = its second band colour,
 * 3 = a third yarn, 4 = the gold (or silver, or icing) of the embroidery thread, . = bare ground.
 * Every chart row has an odd width and reads the same from both ends, so the repeat sits in the middle of the garment.
 */
interface Style {
  accent: string;
  gold: string;
  stem: string;
  leaf: string;
  berry: string;
  /** The yoke band: five rows, knitted in the manner of the sweater. */
  top: string[];
  /** The little band at the hem, the sleeves and the cuffs: three rows. */
  mini: string[];
  /** Two small embroidered figures that alternate on the chest. */
  art: [Icon, Icon];
}

const STYLES: Record<SceneId, Style> = {
  // Norwegian snowflake yoke, with holly and gold stars sewn over it.
  tree: {
    accent: '#ffd23f',
    gold: '#e9c24a',
    stem: '#3f9a4a',
    leaf: '#5cc06a',
    berry: '#f4ead2',
    top: ['....1....', '.1.121.1.', '1.12321.1', '.1.121.1.', '....1....'],
    mini: ['1...1', '.1.1.', '..2..'],
    art: ['star', 'holly'],
  },
  // Fair Isle trellis, worked in cream thread.
  threads: {
    accent: '#8a5a33',
    gold: '#e8d8a8',
    stem: '#f4ead2',
    leaf: '#e9d9b0',
    berry: '#8a5a33',
    top: ['1.....1', '.1...1.', '2.131.2', '.1...1.', '1.....1'],
    mini: ['.1.', '121', '.1.'],
    art: ['cross', 'loop'],
  },
  // Little flames in a row on a cream candle ledge, laurel sewn in gold.
  candles: {
    accent: '#f4ead2',
    gold: '#ffd23f',
    stem: '#9bdc8c',
    leaf: '#bfe8a4',
    berry: '#ff8c1a',
    top: ['..1..', '.121.', '.121.', '..3..', '33333'],
    mini: ['..1..', '.121.', '..1..'],
    art: ['flame', 'laurel'],
  },
  // Selbu stars, in white and ice blue, with silver snowflakes.
  snowman: {
    accent: '#d22630',
    gold: '#cfe8ff',
    stem: '#8fd3ff',
    leaf: '#ffffff',
    berry: '#d22630',
    top: ['1...3...1', '.1..3..1.', '..11311..', '.1..3..1.', '1...3...1'],
    mini: ['1.1.1', '.2.2.', '1.1.1'],
    art: ['flake', 'knot'],
  },
  // Red hearts piped with icing.
  gingerbread: {
    accent: '#b8692e',
    gold: '#f4ead2',
    stem: '#f4ead2',
    leaf: '#ffffff',
    berry: '#d22630',
    top: ['..22122..', '.2221222.', '..22122..', '...222...', '....2....'],
    mini: ['2.2.2', '.222.', '..2..'],
    art: ['heart', 'swirl'],
  },
  // Gothic crosses and lozenges, with feathers and crescent moons in antique thread.
  ravens: {
    accent: '#efe6c8',
    gold: '#c9b27a',
    stem: '#9c8fb0',
    leaf: '#b9a9d4',
    berry: '#c21d2c',
    top: ['....1....', '..1.2.1..', '.1.232.1.', '..1.2.1..', '....1....'],
    mini: ['1.2.1', '.121.', '..1..'],
    art: ['feather', 'moon'],
  },
};

// ---------------------------------------------------------------------------------------------------------------------
// Fabric: the wool itself, drawn as gradients and patterns that every sweater part shares
// ---------------------------------------------------------------------------------------------------------------------

interface Fabric {
  /** A fill for the body: light on the chest, darker at the edges. */
  body: string;
  /** A fill for a tube of sleeve: round, with a lit middle. */
  tube: string;
  /** Knitted V stitches in rows. */
  stitch: string;
  /** Flecks of lighter and darker fibre. */
  heather: string;
  /** One V stitch of three by three, for charted bands. */
  cell: string;
  /** Light from above, shade at the waist. */
  light: string;
  /** A soft glow on the chest. */
  glow: string;
}

const fabric = (parent: SVGGElement, sweater: Sweater): Fabric => {
  const { base, dark } = sweater;
  const defs = el('defs', {}, parent);
  const ids: Fabric = {
    body: nextId('wool-body'),
    tube: nextId('wool-tube'),
    stitch: nextId('wool-stitch'),
    heather: nextId('wool-heather'),
    cell: nextId('wool-cell'),
    light: nextId('wool-light'),
    glow: nextId('wool-glow'),
  };

  const body = el('radialGradient', { id: ids.body, cx: 0.5, cy: 0.36, r: 0.8 }, defs);
  stop(body, 0, lighten(base, 0.16));
  stop(body, 0.55, base);
  stop(body, 1, darken(base, 0.3));

  const tube = el('linearGradient', { id: ids.tube, x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  stop(tube, 0, darken(base, 0.34));
  stop(tube, 0.28, base);
  stop(tube, 0.52, lighten(base, 0.15));
  stop(tube, 0.8, base);
  stop(tube, 1, darken(base, 0.4));

  const stitch = el('pattern', { id: ids.stitch, width: 5, height: 6, patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M 0.3 0.4 L 2.5 5 L 4.7 0.4', fill: 'none', stroke: darken(base, 0.5), 'stroke-opacity': 0.4, 'stroke-width': 1.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, stitch);
  el('path', { d: 'M 0.9 0.2 L 2.5 3.4 M 4.1 0.2 L 2.5 3.4', fill: 'none', stroke: lighten(base, 0.45), 'stroke-opacity': 0.2, 'stroke-width': 0.7, 'stroke-linecap': 'round' }, stitch);

  const heather = el('pattern', { id: ids.heather, width: 19, height: 15, patternUnits: 'userSpaceOnUse' }, defs);
  const flecks: [number, number, number, number][] = [
    [2, 2, 0, 0], [7, 5, 1, 1], [12, 1.5, 0, 2], [16, 8, 1, 0], [4, 10, 0, 1], [10, 12.5, 1, 2], [17, 13, 0, 0], [1, 6.5, 1, 1], [13, 5.5, 0, 2],
  ];
  const fleckColours = [lighten(base, 0.45), darken(dark, 0.4), lighten(sweater.band, 0.1)];
  for (const [x, y, a, c] of flecks) {
    el('ellipse', { cx: x, cy: y, rx: 1.15, ry: 0.5, transform: `rotate(${a ? 28 : -24} ${x} ${y})`, fill: fleckColours[c] ?? '#fff', 'fill-opacity': c === 2 ? 0.22 : 0.3 }, heather);
  }

  const cell = el('pattern', { id: ids.cell, width: 3, height: 3, patternUnits: 'userSpaceOnUse' }, defs);
  el('path', { d: 'M 0.25 0.25 L 1.5 2.75 L 2.75 0.25', fill: 'none', stroke: '#000', 'stroke-opacity': 0.34, 'stroke-width': 0.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, cell);
  el('path', { d: 'M 0.6 0.1 L 1.4 1.7', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.28, 'stroke-width': 0.5, 'stroke-linecap': 'round' }, cell);

  const light = el('linearGradient', { id: ids.light, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  stop(light, 0, '#fff', 0.12);
  stop(light, 0.3, '#fff', 0);
  stop(light, 0.72, '#000', 0);
  stop(light, 1, '#000', 0.26);

  const glow = el('radialGradient', { id: ids.glow, cx: 0.5, cy: 0.5, r: 0.5 }, defs);
  stop(glow, 0, '#fff', 0.13);
  stop(glow, 1, '#fff', 0);
  return ids;
};

/** Heathered, stitched wool over a rectangle. */
const woolOver = (parent: Element, fab: Fabric, x: number, y: number, w: number, h: number): void => {
  el('rect', { x, y, width: w, height: h, fill: `url(#${fab.heather})` }, parent);
  el('rect', { x, y, width: w, height: h, fill: `url(#${fab.stitch})` }, parent);
};

// ---------------------------------------------------------------------------------------------------------------------
// Charted colourwork, knitted as rows of three-by-three stitches
// ---------------------------------------------------------------------------------------------------------------------

type Palette = Record<string, string>;

const palette = (sweater: Sweater): Palette => {
  const st = STYLES[sweater.id];
  return { '0': sweater.dark, '1': sweater.band, '2': sweater.band2, '3': st.accent, '4': st.gold };
};

/** A band of colourwork. `cols` is odd, and the repeat is centred on x = 0. */
const fairIsle = (parent: Element, rows: string[], y: number, cols: number, pal: Palette, fab: Fabric, cell = 3): void => {
  const mid = (cols - 1) / 2;
  const x0 = (-cols * cell) / 2;
  const width = cols * cell;
  const height = rows.length * cell;
  const paths: Record<string, string> = {};
  rows.forEach((row, r) => {
    const w = row.length;
    for (let i = 0; i < cols; i += 1) {
      const ch = row.charAt((((i - mid + (w - 1) / 2) % w) + w) % w);
      if (ch === '.' || pal[ch] === undefined) continue;
      paths[ch] = `${paths[ch] ?? ''}M ${f(x0 + i * cell)} ${f(y + r * cell)} h ${cell} v ${cell} h ${-cell} Z `;
    }
  });
  // The ground of the band is a deeper shade of the sweater, so the colours stand out of it.
  el('rect', { x: x0, y, width, height, fill: pal['0'] ?? '#000', 'fill-opacity': 0.5 }, parent);
  for (const [ch, d] of Object.entries(paths)) {
    const c = pal[ch] ?? '#fff';
    el('path', { d, fill: c, stroke: darken(c, 0.4), 'stroke-opacity': 0.55, 'stroke-width': 0.3 }, parent);
  }
  el('rect', { x: x0, y, width, height, fill: `url(#${fab.cell})` }, parent);
  // Light from above, shadow below, so the band sits proud of the fabric.
  el('rect', { x: x0, y, width, height: 0.9, fill: '#fff', 'fill-opacity': 0.22 }, parent);
  el('rect', { x: x0, y: y + height - 0.9, width, height: 1.2, fill: '#000', 'fill-opacity': 0.32 }, parent);
};

// ---------------------------------------------------------------------------------------------------------------------
// Embroidery: threads, knots and satin stitch sewn over the knitting
// ---------------------------------------------------------------------------------------------------------------------

/** A line of thread: a shadow under it, the thread, a glint on top. */
const thread = (parent: Element, d: string, colour: string, w = 1.5, dash?: string): void => {
  const common: Attr = { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (dash) common['stroke-dasharray'] = dash;
  el('path', { ...common, stroke: '#000', 'stroke-opacity': 0.32, 'stroke-width': w + 0.7, transform: 'translate(0.5 0.8)' }, parent);
  el('path', { ...common, stroke: colour, 'stroke-width': w }, parent);
  el('path', { ...common, stroke: lighten(colour, 0.55), 'stroke-opacity': 0.6, 'stroke-width': Math.max(0.4, w * 0.3), transform: 'translate(-0.2 -0.35)' }, parent);
};

/** A French knot. */
const knot = (parent: Element, x: number, y: number, r: number, colour: string): void => {
  el('circle', { cx: x + 0.5, cy: y + 0.8, r: r + 0.5, fill: '#000', 'fill-opacity': 0.3 }, parent);
  el('circle', { cx: x, cy: y, r, fill: colour, stroke: darken(colour, 0.35), 'stroke-width': 0.4 }, parent);
  el('path', { d: `M ${f(x - r * 0.55)} ${f(y + r * 0.2)} Q ${x} ${f(y - r * 0.7)} ${f(x + r * 0.55)} ${f(y + r * 0.2)}`, fill: 'none', stroke: darken(colour, 0.3), 'stroke-opacity': 0.6, 'stroke-width': r * 0.28, 'stroke-linecap': 'round' }, parent);
  el('circle', { cx: f(x - r * 0.35), cy: f(y - r * 0.4), r: f(r * 0.32), fill: lighten(colour, 0.65), 'fill-opacity': 0.85 }, parent);
};

/** A leaf in satin stitch: parallel threads laid across it, with a vein down the middle. */
const leaf = (parent: Element, x: number, y: number, angle: number, len: number, wid: number, colour: string): void => {
  const group = g(parent, { transform: `translate(${f(x)} ${f(y)}) rotate(${angle})` });
  const d = `M 0 0 Q ${f(len / 2)} ${f(-wid)} ${f(len)} 0 Q ${f(len / 2)} ${f(wid)} 0 0 Z`;
  el('path', { d, fill: '#000', 'fill-opacity': 0.28, transform: 'translate(0.5 0.8)' }, group);
  el('path', { d, fill: colour, stroke: darken(colour, 0.4), 'stroke-width': 0.5, 'stroke-linejoin': 'round' }, group);
  let lines = '';
  const steps = Math.max(4, Math.round(len / 1.3));
  for (let i = 1; i < steps; i += 1) {
    const u = i / steps;
    const h = 2 * u * (1 - u) * wid * 0.92;
    lines += `M ${f(len * u - 0.5)} ${f(-h)} L ${f(len * u + 0.6)} ${f(h)} `;
  }
  el('path', { d: lines, fill: 'none', stroke: lighten(colour, 0.5), 'stroke-opacity': 0.5, 'stroke-width': 0.4 }, group);
  el('path', { d: `M 0 0 L ${f(len * 0.94)} 0`, fill: 'none', stroke: darken(colour, 0.45), 'stroke-width': 0.6, 'stroke-linecap': 'round' }, group);
};

const star = (parent: Element, x: number, y: number, r: number, colour: string): void => {
  let d = '';
  let rays = '';
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.46 : r;
    d += `${i ? 'L' : 'M'} ${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)} `;
    if (!(i % 2)) rays += `M ${x} ${y} L ${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)} `;
  }
  d += 'Z';
  el('path', { d, fill: '#000', 'fill-opacity': 0.3, transform: 'translate(0.5 0.9)' }, parent);
  el('path', { d, fill: colour, stroke: darken(colour, 0.4), 'stroke-width': 0.5, 'stroke-linejoin': 'round' }, parent);
  el('path', { d: rays, fill: 'none', stroke: lighten(colour, 0.55), 'stroke-opacity': 0.6, 'stroke-width': 0.45 }, parent);
  knot(parent, x, y, r * 0.2, lighten(colour, 0.3));
};

const heart = (parent: Element, x: number, y: number, s: number, colour: string, piping: string): void => {
  const d = `M ${x} ${f(y + s * 0.95)} C ${f(x - s * 1.4)} ${f(y + s * 0.1)} ${f(x - s * 0.75)} ${f(y - s * 0.95)} ${x} ${f(y - s * 0.3)} C ${f(x + s * 0.75)} ${f(y - s * 0.95)} ${f(x + s * 1.4)} ${f(y + s * 0.1)} ${x} ${f(y + s * 0.95)} Z`;
  el('path', { d, fill: '#000', 'fill-opacity': 0.3, transform: 'translate(0.5 0.9)' }, parent);
  el('path', { d, fill: colour, stroke: piping, 'stroke-width': 1, 'stroke-linejoin': 'round' }, parent);
  el('path', { d: `M ${f(x - s * 0.7)} ${f(y - s * 0.2)} Q ${f(x - s * 0.55)} ${f(y - s * 0.55)} ${f(x - s * 0.2)} ${f(y - s * 0.5)}`, fill: 'none', stroke: lighten(colour, 0.6), 'stroke-opacity': 0.7, 'stroke-width': 0.7, 'stroke-linecap': 'round' }, parent);
};

/** One embroidered figure, about 12 units across, centred on (x, y). */
const icon = (parent: Element, kind: Icon, x: number, y: number, st: Style, s = 1): void => {
  switch (kind) {
    case 'star':
      star(parent, x, y, 6.2 * s, st.gold);
      break;
    case 'holly':
      leaf(parent, x - 0.5, y + 1.5, 205, 7.5 * s, 3.4 * s, st.leaf);
      leaf(parent, x + 0.5, y + 1.5, 335, 7.5 * s, 3.4 * s, st.leaf);
      for (const [dx, dy] of [[-1.5, 2.8], [1.5, 2.8], [0, 0.9]] as const) knot(parent, x + dx * s, y + dy * s, 1.5 * s, st.berry);
      break;
    case 'cross': {
      const r = 4.6 * s;
      thread(parent, `M ${f(x - r)} ${f(y - r)} L ${f(x + r)} ${f(y + r)} M ${f(x + r)} ${f(y - r)} L ${f(x - r)} ${f(y + r)} M ${x} ${f(y - r - 1)} L ${x} ${f(y + r + 1)} M ${f(x - r - 1)} ${y} L ${f(x + r + 1)} ${y}`, st.gold, 1.1);
      knot(parent, x, y, 1.4 * s, st.berry);
      break;
    }
    case 'loop':
      thread(parent, `M ${x - 6 * s} ${y + 2 * s} C ${x - 6 * s} ${y - 5 * s} ${x + 2 * s} ${y - 6 * s} ${x + s} ${y - s} C ${x} ${y + 3 * s} ${x - 5 * s} ${y + s} ${x - 2 * s} ${y - 3 * s} C ${x + s} ${y - 6 * s} ${x + 7 * s} ${y - 3 * s} ${x + 6 * s} ${y + 3 * s}`, st.gold, 1.2);
      knot(parent, x + 6 * s, y + 3 * s, 1.2 * s, st.berry);
      break;
    case 'flame': {
      const d = `M ${x} ${y - 7 * s} C ${x + 5 * s} ${y - 1.5 * s} ${x + 4.4 * s} ${y + 4.5 * s} ${x} ${y + 5.5 * s} C ${x - 4.4 * s} ${y + 4.5 * s} ${x - 5 * s} ${y - 1.5 * s} ${x} ${y - 7 * s} Z`;
      el('path', { d, fill: '#000', 'fill-opacity': 0.3, transform: 'translate(0.5 0.9)' }, parent);
      el('path', { d, fill: st.gold, stroke: '#b8731a', 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, parent);
      el('path', { d: `M ${x} ${y - 2 * s} C ${x + 2.4 * s} ${y + s} ${x + 2 * s} ${y + 3.6 * s} ${x} ${y + 4 * s} C ${x - 2 * s} ${y + 3.6 * s} ${x - 2.4 * s} ${y + s} ${x} ${y - 2 * s} Z`, fill: st.berry }, parent);
      break;
    }
    case 'laurel':
      thread(parent, `M ${x - 7 * s} ${y + 2 * s} Q ${x} ${y + 6.5 * s} ${x + 7 * s} ${y + 2 * s}`, st.stem, 1);
      for (const k of [-5, -2.4, 0.2, 2.8, 5.2]) {
        const lx = x + k * s;
        const u = (k + 7) / 14;
        const ly = y + 2 * s + 2 * u * (1 - u) * 4.5 * s;
        leaf(parent, lx, ly, k < 0 ? -125 : -55, 5.6 * s, 2.3 * s, st.leaf);
      }
      knot(parent, x, y - 4 * s, 1.5 * s, st.berry);
      break;
    case 'flake': {
      let d = '';
      for (let k = 0; k < 6; k += 1) {
        const a = (k * Math.PI) / 3 - Math.PI / 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const r = 6.4 * s;
        d += `M ${x} ${y} L ${f(x + ca * r)} ${f(y + sa * r)} `;
        for (const [t, l] of [[0.55, 2.8], [0.82, 1.8]] as const) {
          for (const side of [-1, 1]) {
            const b = a + side * 0.85;
            d += `M ${f(x + ca * r * t)} ${f(y + sa * r * t)} L ${f(x + ca * r * t + Math.cos(b) * l * s)} ${f(y + sa * r * t + Math.sin(b) * l * s)} `;
          }
        }
      }
      thread(parent, d, st.gold, 1);
      knot(parent, x, y, 1.5 * s, '#ffffff');
      break;
    }
    case 'knot':
      for (const [dx, dy, r] of [[0, 0, 2.2], [-3.6, 2.2, 1.5], [3.6, 2.2, 1.5], [0, -3.8, 1.5], [-4.5, -2.4, 1], [4.5, -2.4, 1]] as const) {
        knot(parent, x + dx * s, y + dy * s, r * s, dx === 0 && dy === 0 ? st.berry : st.gold);
      }
      break;
    case 'heart':
      heart(parent, x, y, 4.6 * s, st.berry, st.gold);
      break;
    case 'swirl':
      thread(parent, `M ${x} ${y} C ${x + 2.5 * s} ${y - 2.5 * s} ${x + 5 * s} ${y} ${x + 3 * s} ${y + 3 * s} C ${x + s} ${y + 5 * s} ${x - 3.5 * s} ${y + 3 * s} ${x - 3 * s} ${y - s} C ${x - 2.5 * s} ${y - 5 * s} ${x + 3 * s} ${y - 6.5 * s} ${x + 6.4 * s} ${y - 3 * s}`, st.gold, 1.5);
      knot(parent, x + 6.4 * s, y - 3 * s, 1.1 * s, st.gold);
      break;
    case 'feather': {
      const group = g(parent, { transform: `translate(${x} ${y}) rotate(28) scale(${s})` });
      let d = '';
      for (let k = 0; k < 6; k += 1) {
        const by = 6 - k * 2.5;
        d += `M 0 ${by} L -4.4 ${f(by - 2.6)} M 0 ${by} L 4.4 ${f(by - 2.6)} `;
      }
      thread(group, d, st.leaf, 0.8);
      thread(group, 'M 0 9 Q 2 0 0 -9', st.gold, 1.1);
      break;
    }
    case 'moon': {
      const r = 6 * s;
      const d = `M ${x} ${y - r} A ${r} ${r} 0 1 0 ${x} ${y + r} A ${f(r * 0.62)} ${r} 0 1 1 ${x} ${y - r} Z`;
      el('path', { d, fill: '#000', 'fill-opacity': 0.3, transform: 'translate(0.5 0.9)' }, parent);
      el('path', { d, fill: st.gold, stroke: darken(st.gold, 0.4), 'stroke-width': 0.5, 'stroke-linejoin': 'round' }, parent);
      el('path', { d: `M ${f(x - r * 0.5)} ${f(y - r * 0.6)} Q ${f(x - r * 0.9)} ${y} ${f(x - r * 0.5)} ${f(y + r * 0.6)}`, fill: 'none', stroke: lighten(st.gold, 0.6), 'stroke-opacity': 0.7, 'stroke-width': 0.7, 'stroke-linecap': 'round' }, parent);
      knot(parent, x + 5 * s, y - 4 * s, 1 * s, st.gold);
      break;
    }
  }
};

/** A vine that climbs between two heights, with a leaf at every turn and a berry at every third. */
const vine = (parent: Element, x: number, y0: number, y1: number, side: number, st: Style): void => {
  const step = 13;
  const amp = 3.4;
  let d = `M ${x} ${y0}`;
  const nodes: { y: number; dir: number }[] = [];
  for (let y = y0, k = 0; y + step <= y1 + 0.1; y += step, k += 1) {
    const dir = k % 2 ? 1 : -1;
    d += ` Q ${f(x + dir * amp * 2)} ${f(y + step / 2)} ${x} ${f(y + step)}`;
    nodes.push({ y: y + step, dir });
  }
  thread(parent, d, st.stem, 1.3);
  nodes.forEach((n, k) => {
    leaf(parent, x, n.y - 1.5, (n.dir * side > 0 ? -38 : 218) + (k % 2 ? 8 : -8), 8.4, 3.5, st.leaf);
    leaf(parent, x, n.y - 5, (n.dir * side > 0 ? 218 : -38) + (k % 2 ? -10 : 10), 6.4, 2.6, darken(st.leaf, 0.1));
    if (k % 3 === 1) knot(parent, x + n.dir * side * 2, n.y + 3.4, 1.7, st.berry);
  });
};

/** A row of small embroidered figures, joined by running stitches. */
const ornamentRow = (parent: Element, y: number, halfW: number, st: Style): void => {
  const gap = 17;
  const n = Math.max(3, Math.floor((halfW * 2) / gap) | 1);
  const xs = Array.from({ length: n }, (_v, i) => -halfW + (i * halfW * 2) / (n - 1));
  let line = '';
  xs.forEach((x, i) => {
    const next = xs[i + 1];
    if (next !== undefined) line += `M ${f(x + 6.5)} ${y} L ${f(next - 6.5)} ${y} `;
  });
  thread(parent, line, st.gold, 0.9, '2 2.4');
  xs.forEach((x, i) => {
    icon(parent, st.art[i % 2 === 0 ? 0 : 1], x, y, st, 1);
    const next = xs[i + 1];
    if (next !== undefined) knot(parent, (x + next) / 2, y, 1.1, st.gold);
  });
};

// ---------------------------------------------------------------------------------------------------------------------
// Cables, ribbing and soft folds
// ---------------------------------------------------------------------------------------------------------------------

const strand = (parent: Element, d: string, c: string, edge: string): void => {
  const common: Attr = { d, fill: 'none', 'stroke-linecap': 'round' };
  el('path', { ...common, stroke: edge, 'stroke-width': 6.2 }, parent);
  el('path', { ...common, stroke: c, 'stroke-width': 4.4 }, parent);
  el('path', { ...common, stroke: lighten(c, 0.5), 'stroke-opacity': 0.5, 'stroke-width': 1.2, transform: 'translate(-0.8 0)' }, parent);
  el('path', { ...common, stroke: edge, 'stroke-opacity': 0.35, 'stroke-width': 0.8, 'stroke-dasharray': '0.8 1.4', 'stroke-linecap': 'butt' }, parent);
};

/** An Aran rope cable between two purl troughs, twisted every twelve units. */
const cable = (parent: Element, cx: number, y0: number, y1: number, base: string): void => {
  const c = lighten(base, 0.2);
  const edge = darken(base, 0.55);
  el('rect', { x: cx - 9.5, y: y0, width: 19, height: y1 - y0, rx: 3, fill: darken(base, 0.45), 'fill-opacity': 0.4 }, parent);
  el('path', { d: `M ${cx - 11} ${y0} V ${y1} M ${cx + 11} ${y0} V ${y1}`, fill: 'none', stroke: edge, 'stroke-opacity': 0.65, 'stroke-width': 1.3, 'stroke-dasharray': '1.6 1.2' }, parent);
  for (let y = y0, i = 0; y + 12 <= y1 + 0.1; y += 12, i += 1) {
    const a = `M ${cx - 5} ${y} C ${cx - 5} ${y + 6} ${cx + 5} ${y + 6} ${cx + 5} ${y + 12}`;
    const b = `M ${cx + 5} ${y} C ${cx + 5} ${y + 6} ${cx - 5} ${y + 6} ${cx - 5} ${y + 12}`;
    const [under, over] = i % 2 ? [a, b] : [b, a];
    strand(parent, under, c, edge);
    strand(parent, over, c, edge);
  }
};

let clipCount = 0;
/** A group clipped to `d`, so knitted bands stop at the edge of the garment. */
const clipped = (parent: SVGGElement, d: string): SVGGElement => {
  clipCount += 1;
  const id = `knit-clip-${clipCount}`;
  el('path', { d }, el('clipPath', { id }, parent));
  return g(parent, { 'clip-path': `url(#${id})` });
};

/** Knit-and-purl ribbing: columns of little V stitches between dark purl troughs, for collars, cuffs and the hem. */
const ribs = (parent: SVGGElement, d: string, base: string, dark: string, x0: number, x1: number, y0: number, y1: number, step: number): void => {
  const band = clipped(parent, d);
  el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: dark }, band);
  const w = step * 0.66;
  let columns = '';
  let shade = '';
  let light = '';
  let glint = '';
  for (let x = x0; x < x1; x += step) {
    columns += `M ${f(x)} ${y0} h ${f(w)} V ${y1} h ${f(-w)} Z `;
    glint += `M ${f(x + w * 0.3)} ${y0} V ${y1} `;
    for (let y = y0; y < y1; y += 2.8) {
      shade += `M ${f(x + 0.3)} ${f(y)} l ${f(w / 2 - 0.3)} 2.4 l ${f(w / 2 - 0.3)} -2.4 `;
      light += `M ${f(x + 0.5)} ${f(y - 0.2)} l ${f(w / 2 - 0.5)} 1.8 `;
    }
  }
  el('path', { d: columns, fill: base }, band);
  el('path', { d: glint, fill: 'none', stroke: lighten(base, 0.3), 'stroke-opacity': 0.35, 'stroke-width': 0.7 }, band);
  el('path', { d: shade, fill: 'none', stroke: darken(base, 0.55), 'stroke-opacity': 0.55, 'stroke-width': 0.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, band);
  el('path', { d: light, fill: 'none', stroke: lighten(base, 0.5), 'stroke-opacity': 0.4, 'stroke-width': 0.6, 'stroke-linecap': 'round' }, band);
  // Purl troughs sink into shadow.
  el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: '#000', 'fill-opacity': 0.12 }, band);
};

/** A soft fold in the cloth: three strokes on top of each other, each narrower and darker. */
const fold = (parent: Element, d: string, w: number, colour = '#000'): void => {
  for (const [k, o] of [[2.6, 0.05], [1.6, 0.07], [0.7, 0.1]] as const) {
    el('path', { d, fill: 'none', stroke: colour, 'stroke-opacity': o, 'stroke-width': w * k, 'stroke-linecap': 'round' }, parent);
  }
};

/** A thin twisted cord, in two colours, along an edge. */
const cord = (parent: Element, d: string, a: string, b: string, w = 2): void => {
  const common: Attr = { d, fill: 'none', 'stroke-width': w };
  el('path', { ...common, stroke: '#000', 'stroke-opacity': 0.3, transform: 'translate(0 0.8)' }, parent);
  el('path', { ...common, stroke: a }, parent);
  el('path', { ...common, stroke: b, 'stroke-dasharray': `${f(w * 0.5)} ${f(w * 0.9)}`, 'stroke-dashoffset': 0.3 }, parent);
  el('path', { ...common, stroke: '#fff', 'stroke-opacity': 0.25, 'stroke-width': w * 0.25, transform: 'translate(0 -0.4)' }, parent);
};

// ---------------------------------------------------------------------------------------------------------------------
// The chest motif: every cell is a pixel, and also a knitted V stitch
// ---------------------------------------------------------------------------------------------------------------------

/** One leg of a V stitch: a slanted ellipse as a path. */
const stitchLeg = (cx: number, cy: number, rx: number, ry: number, phi: number): string => {
  const sn = Math.sin((phi * Math.PI) / 180);
  const cs = Math.cos((phi * Math.PI) / 180);
  const [x1, y1, x2, y2] = [f(cx + ry * sn), f(cy - ry * cs), f(cx - ry * sn), f(cy + ry * cs)];
  return `M ${x1} ${y1} A ${f(rx)} ${f(ry)} ${phi} 0 1 ${x2} ${y2} A ${f(rx)} ${f(ry)} ${phi} 0 1 ${x1} ${y1} Z`;
};

/**
 * The motif. Each cell is one group that carries `data-cell`, with a stitch inside it, so the scenes can
 * find the cells of one colour, fade them, light them up and hide them.
 */
const drawMotif = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const group = g(parent, { class: 'motif' });
  const s = sweater.px;
  const has = (row: number, col: number): boolean => sweater.colors[sweater.motif[row]?.charAt(col) ?? '.'] !== undefined;
  sweater.motif.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      const colour = sweater.colors[ch];
      if (colour === undefined) return;
      const p = motifPoint(sweater, col, row);
      const x = p.x - s / 2;
      const y = p.y - s / 2;
      const cell = g(group, { 'data-cell': ch });
      // A shadow falls only where the cell borders bare ground.
      if (!has(row, col + 1) || !has(row + 1, col)) {
        el('rect', { x: f(x + 0.9), y: f(y + 1.3), width: s + 0.4, height: s + 0.4, rx: 1.2, fill: '#000', 'fill-opacity': 0.3 }, cell);
      }
      el('rect', { x: f(x), y: f(y), width: s + 0.4, height: s + 0.4, rx: 1.2, fill: darken(colour, 0.4) }, cell);
      const ry = s * 0.56;
      const rx = s * 0.23;
      const cy = y + s * 0.5;
      const left = [x + s * 0.3, cy] as const;
      const right = [x + s * 0.7, cy] as const;
      el(
        'path',
        { d: `${stitchLeg(left[0], left[1], rx, ry, -17)} ${stitchLeg(right[0], right[1], rx, ry, 17)}`, fill: colour, stroke: darken(colour, 0.35), 'stroke-opacity': 0.8, 'stroke-width': 0.45 },
        cell,
      );
      const glint = (cx: number, phi: number, shift: number): string => {
        const sn = Math.sin((phi * Math.PI) / 180);
        const cs = Math.cos((phi * Math.PI) / 180);
        const pt = (t: number): string => `${f(cx - t * ry * sn + shift)} ${f(cy + t * ry * cs)}`;
        return `M ${pt(-0.7)} L ${pt(-0.05)}`;
      };
      el('path', { d: `${glint(left[0], -17, -rx * 0.4)} ${glint(right[0], 17, -rx * 0.4)}`, fill: 'none', stroke: lighten(colour, 0.55), 'stroke-opacity': 0.55, 'stroke-width': f(s * 0.09), 'stroke-linecap': 'round' }, cell);
    });
  });
  return group;
};

// ---------------------------------------------------------------------------------------------------------------------
// The body
// ---------------------------------------------------------------------------------------------------------------------

/** The body of the sweater: sloped shoulders, a little slack at the waist, a ribbed hem and collar. */
export const TORSO_PATH =
  'M -20 -353 Q 0 -345 20 -353 L 56 -342 Q 78 -336 83 -316 Q 88 -282 81 -250 Q 77 -222 82 -196 L 84 -180 L -84 -180 L -82 -196 Q -77 -222 -81 -250 Q -88 -282 -83 -316 Q -78 -336 -56 -342 Z';
const HEM_PATH = 'M -84 -184 Q 0 -176 84 -184 L 77 -160 Q 0 -153 -77 -160 Z';
const COLLAR_PATH = 'M -31 -354 Q 0 -360 31 -354 Q 24 -330 0 -328 Q -24 -330 -31 -354 Z M -20 -350 Q 0 -339 20 -350 Q 0 -355 -20 -350 Z';

/** Free chest between the yoke band and the hem band, where embroidery may go. */
const CHEST_TOP = -306;
const CHEST_BOTTOM = -203;

/** Embroidery sewn over the chest around the motif: vines up both sides, and rows of figures where the chest is bare. */
const embroider = (parent: Element, sweater: Sweater): void => {
  const st = STYLES[sweater.id];
  const cols = sweater.motif[0]?.length ?? 0;
  const half = (cols * sweater.px) / 2;
  const height = sweater.motif.length * sweater.px;
  const top = MOTIF_Y - height / 2;
  const bottom = MOTIF_Y + height / 2;
  const vx = Math.min(half + 9, 56);
  vine(parent, -vx, CHEST_TOP + 2, CHEST_BOTTOM, -1, st);
  vine(parent, vx, CHEST_TOP + 2, CHEST_BOTTOM, 1, st);
  const regions: [number, number][] = [
    [CHEST_TOP, top - 2],
    [bottom + 2, CHEST_BOTTOM],
  ];
  for (const [a, b] of regions) {
    const room = b - a;
    if (room < 13) continue;
    const rows = Math.max(1, Math.floor(room / 14));
    for (let k = 0; k < rows; k += 1) ornamentRow(parent, a + (room * (k + 0.5)) / rows, vx - 10, st);
  }
};

/** Chain stitch and running stitch that follow the neckline over the shoulders, with gold knots. */
const yokeThreads = (parent: Element, sweater: Sweater): void => {
  const st = STYLES[sweater.id];
  thread(parent, 'M -76 -319 Q -73 -332 -54 -336 L -22 -346 Q 0 -340 22 -346 L 54 -336 Q 73 -332 76 -319', st.gold, 2.2, '0.1 3.1');
  thread(parent, 'M -79 -314 Q -77 -326 -56 -331 L -22 -340 Q 0 -334 22 -340 L 56 -331 Q 77 -326 79 -314', sweater.band, 1, '3 2.2');
  for (const side of [-1, 1]) {
    knot(parent, side * 54, -336.5, 1.7, st.gold);
    knot(parent, side * 38, -341.2, 1.5, st.gold);
    knot(parent, side * 71, -327, 1.5, st.gold);
  }
};

/** The body of the sweater, drawn in the wearer's coordinates (shoulders at y -340, hem at y -160). */
export const drawTorso = (parent: SVGGElement, sweater: Sweater): { group: SVGGElement; motif: SVGGElement } => {
  const st = STYLES[sweater.id];
  const pal = palette(sweater);
  const group = g(parent, { class: 'sweater-torso' });
  const fab = fabric(group, sweater);
  el('path', { d: TORSO_PATH, fill: `url(#${fab.body})`, stroke: sweater.dark, 'stroke-width': 3, 'stroke-linejoin': 'round' }, group);

  const body = clipped(group, TORSO_PATH);
  woolOver(body, fab, -92, -360, 184, 210);
  // Aran cables climb the flanks, and a gold thread follows the yoke.
  for (const side of [-1, 1]) cable(body, side * 68, CHEST_TOP, CHEST_BOTTOM - 4, sweater.base);
  yokeThreads(body, sweater);
  // The charted bands: a yoke of five rows at the shoulders, and a narrow one above the hem.
  fairIsle(body, ['4', ...st.top, '4'], -329, 61, pal, fab);
  fairIsle(body, ['4', ...st.mini, '4'], -199, 61, pal, fab);
  embroider(body, sweater);
  // A seam, stitched, where the sleeve meets the body.
  for (const side of [-1, 1]) {
    el('path', { d: `M ${side * 56} -342 C ${side * 70} -338 ${side * 80} -324 ${side * 83} -302`, fill: 'none', stroke: darken(sweater.base, 0.5), 'stroke-opacity': 0.6, 'stroke-width': 1.1, 'stroke-dasharray': '2.2 1.6' }, body);
  }

  const motif = drawMotif(group, sweater);

  // Light from above, a glow on the chest, round shading to the sides, and soft folds in the cloth.
  el('path', { d: TORSO_PATH, fill: `url(#${fab.light})`, 'pointer-events': 'none' }, group);
  el('ellipse', { cx: 0, cy: -262, rx: 74, ry: 62, fill: `url(#${fab.glow})`, 'pointer-events': 'none' }, group);
  el('path', { d: TORSO_PATH, fill: 'url(#shade)', 'pointer-events': 'none' }, group);
  const folds = clipped(group, TORSO_PATH);
  fold(folds, 'M -76 -302 Q -62 -276 -71 -248', 2.5, sweater.dark);
  fold(folds, 'M 76 -302 Q 62 -276 71 -248', 2.5, sweater.dark);
  fold(folds, 'M -60 -190 Q -50 -200 -38 -190', 2.2);
  fold(folds, 'M 30 -191 Q 44 -201 56 -190', 2.2);
  fold(folds, 'M -44 -226 Q -30 -214 -36 -200', 3.2);
  fold(folds, 'M 40 -232 Q 54 -216 46 -200', 3.2);
  fold(folds, 'M -14 -300 Q -6 -270 -10 -236', 4.2);
  el('path', { d: 'M -24 -292 Q -18 -262 -22 -232', fill: 'none', stroke: '#fff', 'stroke-opacity': 0.05, 'stroke-width': 9, 'stroke-linecap': 'round' }, folds);

  // The ribbed hem, with a twisted cord above it and a scalloped edge below.
  el('path', { d: HEM_PATH, fill: sweater.dark, stroke: sweater.dark, 'stroke-width': 2, 'stroke-linejoin': 'round' }, group);
  ribs(group, HEM_PATH, sweater.base, sweater.dark, -84, 84, -186, -150, 5);
  cord(group, 'M -83 -183.5 Q 0 -175.5 83 -183.5', sweater.band, sweater.band2, 2.2);
  for (let x = -73; x <= 73; x += 6) {
    const y = -160 + 3.5 * (1 - (x / 77) ** 2);
    el('circle', { cx: x, cy: f(y - 0.4), r: 3.1, fill: sweater.base, stroke: sweater.dark, 'stroke-width': 0.9 }, group);
  }
  el('path', { d: HEM_PATH, fill: `url(#${fab.light})`, 'pointer-events': 'none' }, group);

  // The collar: a rolled rib, a cord on the neck edge, and a chain of gold stitches beneath it.
  el('path', { d: COLLAR_PATH, fill: sweater.dark, 'fill-rule': 'evenodd' }, group);
  ribs(group, COLLAR_PATH, sweater.base, sweater.dark, -32, 32, -362, -326, 4);
  cord(group, 'M -20 -350 Q 0 -339 20 -350', sweater.band, sweater.band2, 2.4);
  cord(group, 'M -30 -352 Q -24 -331 0 -329 Q 24 -331 30 -352', sweater.band2, sweater.band, 1.8);
  thread(group, 'M -26 -343 Q -20 -332 0 -333 Q 20 -332 26 -343', st.gold, 1.2, '0.1 2.6');
  return { group, motif };
};

// ---------------------------------------------------------------------------------------------------------------------
// The sleeves
// ---------------------------------------------------------------------------------------------------------------------

const UPPER_SLEEVE = 'M -23 0 Q -23 -21 0 -21 Q 23 -21 23 0 Q 23 40 18 76 L -18 76 Q -23 40 -23 0 Z';
const FORE_SLEEVE = 'M -19 -6 Q -20 28 -16 50 L 16 50 Q 20 28 19 -6 Z';
const CUFF = 'M -17 46 L 17 46 L 15 64 Q 0 67 -15 64 Z';

/** The upper sleeve, on an arm that hangs down from the shoulder at (0, 0). */
const drawUpperSleeve = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const st = STYLES[sweater.id];
  const pal = palette(sweater);
  const group = g(parent, { class: 'sweater-sleeve' });
  const fab = fabric(group, sweater);
  el('path', { d: UPPER_SLEEVE, fill: `url(#${fab.tube})`, stroke: sweater.dark, 'stroke-width': 3, 'stroke-linejoin': 'round' }, group);
  const body = clipped(group, UPPER_SLEEVE);
  woolOver(body, fab, -25, -22, 50, 100);
  // A rope cable down the arm between two purl lines, and a stitched gold arc over the shoulder.
  cable(body, 0, -12, 32, sweater.base);
  for (const side of [-1, 1]) el('path', { d: `M ${side * 17} -10 V 32`, fill: 'none', stroke: darken(sweater.base, 0.5), 'stroke-opacity': 0.5, 'stroke-width': 1.2, 'stroke-dasharray': '1.6 1.4' }, body);
  thread(body, 'M -19 -2 Q 0 -17 19 -2', st.gold, 1.6, '0.1 2.8');
  fairIsle(body, ['4', ...st.mini, '4'], 33, 17, pal, fab);
  // Below the band, a single sprig of embroidery.
  icon(body, st.art[0], 0, 61, st, 0.75);
  knot(body, -9, 61, 1.2, st.gold);
  knot(body, 9, 61, 1.2, st.gold);
  el('path', { d: UPPER_SLEEVE, fill: `url(#${fab.light})` }, group);
  el('path', { d: UPPER_SLEEVE, fill: 'url(#shade)' }, group);
  const folds = clipped(group, UPPER_SLEEVE);
  fold(folds, 'M -16 50 Q -6 54 -10 70', 2);
  fold(folds, 'M 15 52 Q 6 58 10 72', 2);
  return group;
};

/** The lower sleeve with its cuff, on a forearm that starts at the elbow at (0, 0). */
const drawForeSleeve = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const st = STYLES[sweater.id];
  const pal = palette(sweater);
  const group = g(parent, { class: 'sweater-sleeve' });
  const fab = fabric(group, sweater);
  el('circle', { cx: 0, cy: 0, r: 19, fill: `url(#${fab.tube})` }, group);
  el('path', { d: FORE_SLEEVE, fill: `url(#${fab.tube})`, stroke: sweater.dark, 'stroke-width': 3 }, group);
  const body = clipped(group, FORE_SLEEVE);
  woolOver(body, fab, -22, -8, 44, 60);
  cable(body, 0, 8, 32, sweater.base);
  for (const side of [-1, 1]) el('path', { d: `M ${side * 14} 8 V 32`, fill: 'none', stroke: darken(sweater.base, 0.5), 'stroke-opacity': 0.5, 'stroke-width': 1.2, 'stroke-dasharray': '1.6 1.4' }, body);
  // At the elbow, a small lazy-daisy rosette.
  for (let k = 0; k < 8; k += 1) {
    const a = (k * 45 * Math.PI) / 180;
    leaf(body, f(Math.cos(a) * 1.6), f(Math.sin(a) * 1.6 - 1), k * 45, 6.2, 2.4, k % 2 ? st.leaf : st.gold);
  }
  knot(body, 0, -1, 2, st.berry);
  fairIsle(body, ['4', ...st.mini, '4'], 31, 15, pal, fab);
  el('path', { d: FORE_SLEEVE, fill: `url(#${fab.light})` }, group);
  el('path', { d: FORE_SLEEVE, fill: 'url(#shade)' }, group);
  // The cuff: knit-and-purl rib, a cord on top, a scalloped edge at the bottom.
  el('path', { d: CUFF, fill: sweater.dark }, group);
  ribs(group, CUFF, sweater.base, sweater.dark, -17, 17, 44, 68, 4);
  cord(group, 'M -17 47 L 17 47', sweater.band, sweater.band2, 2);
  for (let x = -12; x <= 12; x += 4.8) {
    el('circle', { cx: x, cy: f(65.2 - 0.9 + 2.5 * (1 - (x / 15) ** 2) * 0.4), r: 2.5, fill: sweater.base, stroke: sweater.dark, 'stroke-width': 0.8 }, group);
  }
  return group;
};

/** Both parts of one sleeve: on the upper arm and on the forearm. */
export const drawSleeve = (upper: SVGGElement, fore: SVGGElement, sweater: Sweater): SVGGElement[] => [
  drawUpperSleeve(upper, sweater),
  drawForeSleeve(fore, sweater),
];

/** The whole sweater laid flat, centred on its chest, for when it is thrown off. */
export const drawFlatSweater = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const group = g(parent, { class: 'flat-sweater' });
  for (const side of [-1, 1]) {
    const sleeve = g(group, { transform: `translate(${side * 70} -80) rotate(${-side * 62})` });
    drawForeSleeve(g(sleeve, { transform: 'translate(0 70) rotate(4)' }), sweater);
    drawUpperSleeve(sleeve, sweater);
  }
  const torso = g(group, { transform: `translate(0 ${-MOTIF_Y})` });
  drawTorso(torso, sweater);
  return group;
};
