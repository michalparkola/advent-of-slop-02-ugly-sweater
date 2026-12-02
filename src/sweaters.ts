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

const drawMotif = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const group = g(parent, { class: 'motif' });
  sweater.motif.forEach((line, row) => {
    [...line].forEach((ch, col) => {
      const colour = sweater.colors[ch];
      if (colour === undefined) return;
      const p = motifPoint(sweater, col, row);
      el(
        'rect',
        {
          x: p.x - sweater.px / 2,
          y: p.y - sweater.px / 2,
          width: sweater.px + 0.4,
          height: sweater.px + 0.4,
          rx: 1.2,
          fill: colour,
          'data-cell': ch,
        },
        group,
      );
    });
  });
  return group;
};

let clipCount = 0;
/** A group clipped to `d`, so knitted bands stop at the edge of the garment. */
const clipped = (parent: SVGGElement, d: string): SVGGElement => {
  clipCount += 1;
  const id = `knit-clip-${clipCount}`;
  el('path', { d }, el('clipPath', { id }, parent));
  return g(parent, { 'clip-path': `url(#${id})` });
};

/** A zigzag band of knitted pixels across the body. */
const drawBand = (parent: SVGGElement, sweater: Sweater, y: number, half: number): void => {
  const px = 6;
  for (let row = 0; row < 3; row += 1) {
    for (let i = 0; i * px < half * 2; i += 1) {
      const x = -half + i * px;
      const zig = (i + row) % 4 === 0 || (i - row + 400) % 4 === 0;
      if (row === 1 && i % 2 === 0) {
        el('rect', { x, y: y + row * px, width: px, height: px, fill: sweater.band2 }, parent);
      } else if (row !== 1 && zig) {
        el('rect', { x, y: y + row * px, width: px, height: px, fill: sweater.band }, parent);
      }
    }
  }
};

/** Vertical rib lines between two edges, for collars, cuffs and the hem. */
const ribs = (parent: SVGGElement, d: string, colour: string, x0: number, x1: number, y0: number, y1: number, step: number): void => {
  const band = clipped(parent, d);
  let lines = '';
  for (let x = x0; x <= x1; x += step) lines += `M ${x} ${y0} L ${x} ${y1} `;
  el('path', { d: lines, stroke: colour, 'stroke-width': 1.6, opacity: 0.45 }, band);
};

/** The body of the sweater: sloped shoulders, a little slack at the waist, a ribbed hem and collar. */
export const TORSO_PATH =
  'M -20 -353 Q 0 -345 20 -353 L 56 -342 Q 78 -336 83 -316 Q 88 -282 81 -250 Q 77 -222 82 -196 L 84 -180 L -84 -180 L -82 -196 Q -77 -222 -81 -250 Q -88 -282 -83 -316 Q -78 -336 -56 -342 Z';
const HEM_PATH = 'M -84 -184 Q 0 -176 84 -184 L 77 -160 Q 0 -153 -77 -160 Z';
const COLLAR_PATH = 'M -31 -354 Q 0 -360 31 -354 Q 24 -330 0 -328 Q -24 -330 -31 -354 Z M -20 -350 Q 0 -339 20 -350 Q 0 -355 -20 -350 Z';

/** The body of the sweater, drawn in the wearer's coordinates (shoulders at y -340, hem at y -160). */
export const drawTorso = (parent: SVGGElement, sweater: Sweater): { group: SVGGElement; motif: SVGGElement } => {
  const group = g(parent, { class: 'sweater-torso' });
  el('path', { d: TORSO_PATH, fill: sweater.base, stroke: sweater.dark, 'stroke-width': 3, 'stroke-linejoin': 'round' }, group);
  const bands = clipped(group, TORSO_PATH);
  drawBand(bands, sweater, -326, 90);
  drawBand(bands, sweater, -198, 90);
  const motif = drawMotif(group, sweater);
  el('path', { d: TORSO_PATH, fill: 'url(#knit)', 'pointer-events': 'none' }, group);
  el('path', { d: TORSO_PATH, fill: 'url(#shade)', 'pointer-events': 'none' }, group);
  // Folds where the arms meet the body, and slack above the hem.
  el(
    'path',
    { d: 'M -74 -300 Q -62 -276 -70 -250 M 74 -300 Q 62 -276 70 -250 M -60 -190 Q -50 -200 -38 -190 M 30 -191 Q 44 -201 56 -190', fill: 'none', stroke: sweater.dark, 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: 0.55 },
    group,
  );
  el('path', { d: HEM_PATH, fill: sweater.dark, stroke: sweater.dark, 'stroke-width': 2, 'stroke-linejoin': 'round' }, group);
  ribs(group, HEM_PATH, sweater.base, -84, 84, -186, -150, 5);
  el('path', { d: COLLAR_PATH, fill: sweater.dark, 'fill-rule': 'evenodd' }, group);
  ribs(group, COLLAR_PATH, sweater.base, -32, 32, -362, -326, 4);
  return { group, motif };
};

const UPPER_SLEEVE = 'M -23 0 Q -23 -21 0 -21 Q 23 -21 23 0 Q 23 40 18 76 L -18 76 Q -23 40 -23 0 Z';
const FORE_SLEEVE = 'M -19 -6 Q -20 28 -16 50 L 16 50 Q 20 28 19 -6 Z';
const CUFF = 'M -17 46 L 17 46 L 15 64 Q 0 67 -15 64 Z';

/** The upper sleeve, on an arm that hangs down from the shoulder at (0, 0). */
const drawUpperSleeve = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const group = g(parent, { class: 'sweater-sleeve' });
  el('path', { d: UPPER_SLEEVE, fill: sweater.base, stroke: sweater.dark, 'stroke-width': 3 }, group);
  const band = clipped(group, UPPER_SLEEVE);
  el('rect', { x: -24, y: 34, width: 48, height: 7, fill: sweater.band }, band);
  el('rect', { x: -24, y: 44, width: 48, height: 4, fill: sweater.band2 }, band);
  el('path', { d: UPPER_SLEEVE, fill: 'url(#knit)' }, group);
  el('path', { d: UPPER_SLEEVE, fill: 'url(#shade)' }, group);
  return group;
};

/** The lower sleeve with its cuff, on a forearm that starts at the elbow at (0, 0). */
const drawForeSleeve = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const group = g(parent, { class: 'sweater-sleeve' });
  el('circle', { cx: 0, cy: 0, r: 19, fill: sweater.base }, group);
  el('path', { d: FORE_SLEEVE, fill: sweater.base, stroke: sweater.dark, 'stroke-width': 3 }, group);
  el('path', { d: FORE_SLEEVE, fill: 'url(#knit)' }, group);
  el('path', { d: FORE_SLEEVE, fill: 'url(#shade)' }, group);
  el('path', { d: CUFF, fill: sweater.dark }, group);
  ribs(group, CUFF, sweater.base, -17, 17, 44, 68, 4);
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
