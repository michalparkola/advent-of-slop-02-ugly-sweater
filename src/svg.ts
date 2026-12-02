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
