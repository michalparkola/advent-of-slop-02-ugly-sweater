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

export const TORSO_PATH =
  'M -60 -340 Q 0 -324 60 -340 L 80 -332 Q 88 -252 84 -166 L -84 -166 Q -88 -252 -80 -332 Z';

/** The body of the sweater, drawn in the wearer's coordinates (shoulders at y -340, hem at y -166). */
export const drawTorso = (parent: SVGGElement, sweater: Sweater): { group: SVGGElement; motif: SVGGElement } => {
  const group = g(parent, { class: 'sweater-torso' });
  el('path', { d: TORSO_PATH, fill: sweater.base, stroke: sweater.dark, 'stroke-width': 3 }, group);
  drawBand(group, sweater, -318, 78);
  drawBand(group, sweater, -198, 82);
  const motif = drawMotif(group, sweater);
  el('path', { d: TORSO_PATH, fill: 'url(#knit)', 'pointer-events': 'none' }, group);
  // Ribbed hem and collar.
  el('rect', { x: -85, y: -178, width: 170, height: 16, rx: 5, fill: sweater.dark }, group);
  for (let x = -80; x <= 80; x += 7) {
    el('line', { x1: x, y1: -176, x2: x, y2: -164, stroke: sweater.base, 'stroke-width': 2, opacity: 0.5 }, group);
  }
  el('path', { d: 'M -34 -338 Q 0 -314 34 -338', fill: 'none', stroke: sweater.dark, 'stroke-width': 9 }, group);
  return { group, motif };
};

/** A sleeve on an arm that hangs down from the shoulder at (0, 0). */
export const drawSleeve = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const group = g(parent, { class: 'sweater-sleeve' });
  el('rect', { x: -21, y: -8, width: 42, height: 120, rx: 16, fill: sweater.base, stroke: sweater.dark, 'stroke-width': 3 }, group);
  el('rect', { x: -20, y: 44, width: 40, height: 7, fill: sweater.band }, group);
  el('rect', { x: -20, y: 54, width: 40, height: 4, fill: sweater.band2 }, group);
  el('rect', { x: -21, y: -8, width: 42, height: 120, rx: 16, fill: 'url(#knit)' }, group);
  el('rect', { x: -21, y: 100, width: 42, height: 16, rx: 6, fill: sweater.dark }, group);
  return group;
};

/** The whole sweater laid flat, centred on its chest, for when it is thrown off. */
export const drawFlatSweater = (parent: SVGGElement, sweater: Sweater): SVGGElement => {
  const group = g(parent, { class: 'flat-sweater' });
  const left = g(group, { transform: 'translate(-74 -84) rotate(58)' });
  drawSleeve(left, sweater);
  const right = g(group, { transform: 'translate(74 -84) rotate(-58)' });
  drawSleeve(right, sweater);
  const torso = g(group, { transform: `translate(0 ${-MOTIF_Y})` });
  drawTorso(torso, sweater);
  return group;
};
