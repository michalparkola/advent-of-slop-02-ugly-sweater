export const NS = 'http://www.w3.org/2000/svg';

type Attrs = Record<string, string | number>;

export function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  parent?: Element,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  parent?.append(node);
  return node;
}

export const g = (parent: Element, attrs: Attrs = {}): SVGGElement => el('g', attrs, parent);

export const set = (node: Element, attrs: Attrs): void => {
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
};

/** The printer's ink that outlines every figure and effect. */
export const INK = '#1d130d';

const channels = (hex: string): number[] => {
  const h = hex.slice(1);
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => Number.parseInt(full.slice(i, i + 2), 16));
};

/** The colour `t` of the way from `a` to `b`, as #rrggbb. */
export const mix = (a: string, b: string, t: number): string => {
  const ca = channels(a);
  const cb = channels(b);
  return `#${ca.map((v, i) => Math.round(v + ((cb[i] ?? 0) - v) * t).toString(16).padStart(2, '0')).join('')}`;
};

let gradientCount = 0;
/**
 * A painted radial gradient for one colour: lit from the upper left by the lamps, shadowed at the far edge.
 * It is put in `parent` and returns its url.
 */
export const painted = (parent: Element, colour: string, light = 0.3, dark = 0.38): string => {
  gradientCount += 1;
  const id = `paint-${gradientCount}`;
  const grad = el('radialGradient', { id, cx: 0.36, cy: 0.28, r: 0.85, fx: 0.32, fy: 0.22 }, parent);
  el('stop', { offset: 0, 'stop-color': mix(colour, '#fff1d6', light) }, grad);
  el('stop', { offset: 0.5, 'stop-color': colour }, grad);
  el('stop', { offset: 1, 'stop-color': mix(colour, '#1a0b08', dark) }, grad);
  return `url(#${id})`;
};
