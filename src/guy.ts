// A cartoon person seen from the front, with joints that scenes can move.
import { ease, lerp, onTick, pick, tween } from './anim';
import { el, g, set } from './svg';
import { drawSleeve, drawTorso, type Sweater } from './sweaters';

export type Face = 'smile' | 'smug' | 'worried' | 'scream' | 'dead' | 'whistle' | 'grim';

export interface Look {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'curly' | 'bald' | 'spiky' | 'swoop';
  beard: boolean;
  pants: string;
  tee: string;
}

const SKINS = ['#f2c9a5', '#e0ac85', '#c68a5f', '#8d5a3b', '#5e3a24', '#f6d7bd'];
const HAIRS = ['#2b1b10', '#5a3418', '#c8892e', '#e3c27a', '#1a1a1a', '#8a8a8a', '#a8351c'];
const PANTS = ['#2c3e66', '#3a3a3a', '#5c4a32', '#28384a', '#4a2b2b'];

export const randomLook = (): Look => ({
  skin: pick(SKINS),
  hair: pick(HAIRS),
  hairStyle: pick(['short', 'curly', 'bald', 'spiky', 'swoop'] as const),
  beard: Math.random() < 0.3,
  pants: pick(PANTS),
  tee: '#f3f1ea',
});

export const AHTI_LOOK: Look = {
  skin: '#efc3a0',
  hair: '#d8d0c0',
  hairStyle: 'short',
  beard: false,
  pants: '#2f4a73',
  tee: '#3e5f8f',
};

export class Guy {
  readonly root: SVGGElement;
  private readonly body: SVGGElement;
  private readonly legL: SVGGElement;
  private readonly legR: SVGGElement;
  private readonly armL: SVGGElement;
  private readonly armR: SVGGElement;
  private readonly head: SVGGElement;
  private readonly face: SVGGElement;
  private readonly sweaterParts: SVGGElement[] = [];
  private readonly stopTick: () => void;
  /** The knitted motif on the chest and the sweater body it is on, if the guy wears a sweater. */
  motif: SVGGElement | undefined;
  torso: SVGGElement | undefined;

  x = 0;
  y = 0;
  s = 1;
  /** Outward raise of each arm and swing of each leg, in degrees. */
  armL_ = 6;
  armR_ = 6;
  legL_ = 0;
  legR_ = 0;
  rot = 0;
  headTilt = 0;
  shake = 0;
  walking = 0;
  private phase = 0;
  private bob = 0;

  constructor(
    parent: SVGGElement,
    readonly look: Look,
    readonly sweater: Sweater | 'janitor',
  ) {
    this.root = g(parent, { class: 'guy' });
    el('ellipse', { cx: 0, cy: 0, rx: 74, ry: 13, fill: '#000', opacity: 0.28, class: 'shadow' }, this.root);
    this.body = g(this.root);

    this.legL = this.leg(-24);
    this.legR = this.leg(24);

    const jacket = sweater === 'janitor';
    const top = jacket ? AHTI_LOOK.tee : look.tee;
    el('path', { d: 'M -58 -340 Q 0 -326 58 -340 L 76 -330 Q 82 -252 80 -166 L -80 -166 Q -82 -252 -76 -330 Z', fill: top }, this.body);
    el('rect', { x: -15, y: -360, width: 30, height: 32, rx: 8, fill: look.skin }, this.body);
    if (jacket) {
      this.drawOveralls();
    } else {
      const { group, motif } = drawTorso(this.body, sweater);
      this.sweaterParts.push(group);
      this.motif = motif;
      this.torso = group;
    }

    this.armL = this.arm(-76, jacket ? undefined : sweater);
    this.armR = this.arm(76, jacket ? undefined : sweater);

    this.head = g(this.body);
    this.drawHead(jacket);
    this.face = g(this.head);
    this.setFace(jacket ? 'grim' : 'smile');

    this.stopTick = onTick((dt) => this.tick(dt));
    this.apply();
  }

  private leg(x: number): SVGGElement {
    const leg = g(this.body);
    el('rect', { x: -18, y: 0, width: 36, height: 160, rx: 11, fill: this.look.pants }, leg);
    el('ellipse', { cx: 0, cy: 164, rx: 27, ry: 13, fill: '#231610' }, leg);
    leg.dataset.x = String(x);
    return leg;
  }

  private arm(x: number, sweater: Sweater | undefined): SVGGElement {
    const arm = g(this.body);
    el('rect', { x: -14, y: 0, width: 28, height: 120, rx: 12, fill: this.look.skin }, arm);
    el('rect', { x: -19, y: -8, width: 38, height: 44, rx: 13, fill: sweater ? this.look.tee : AHTI_LOOK.tee }, arm);
    if (sweater) this.sweaterParts.push(drawSleeve(arm, sweater));
    el('circle', { cx: 0, cy: 132, r: 17, fill: this.look.skin }, arm);
    arm.dataset.x = String(x);
    return arm;
  }

  private drawOveralls(): void {
    const blue = AHTI_LOOK.pants;
    el('path', { d: 'M -60 -290 H 60 L 80 -166 H -80 Z', fill: blue }, this.body);
    el('rect', { x: -48, y: -300, width: 96, height: 70, rx: 6, fill: blue }, this.body);
    el('path', { d: 'M -48 -296 L -60 -340 M 48 -296 L 60 -340', stroke: blue, 'stroke-width': 14 }, this.body);
    el('circle', { cx: -44, cy: -292, r: 5, fill: '#d9c27a' }, this.body);
    el('circle', { cx: 44, cy: -292, r: 5, fill: '#d9c27a' }, this.body);
    el('rect', { x: -26, y: -276, width: 52, height: 30, rx: 3, fill: '#24395a' }, this.body);
    el('rect', { x: -22, y: -272, width: 44, height: 14, rx: 2, fill: '#f3f1ea' }, this.body);
    const tag = el('text', { x: 0, y: -261, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#24395a', 'font-family': 'system-ui, sans-serif' }, this.body);
    tag.textContent = 'AHTI';
  }

  private drawHead(janitor: boolean): void {
    const { skin, hair, hairStyle, beard } = this.look;
    set(this.head, { transform: 'translate(0 -398)' });
    el('ellipse', { cx: -45, cy: 4, rx: 9, ry: 13, fill: skin }, this.head);
    el('ellipse', { cx: 45, cy: 4, rx: 9, ry: 13, fill: skin }, this.head);
    el('ellipse', { cx: 0, cy: 0, rx: 46, ry: 50, fill: skin }, this.head);
    el('ellipse', { cx: -26, cy: 16, rx: 9, ry: 5, fill: '#ff7a7a', opacity: 0.35 }, this.head);
    el('ellipse', { cx: 26, cy: 16, rx: 9, ry: 5, fill: '#ff7a7a', opacity: 0.35 }, this.head);
    if (beard) {
      el('path', { d: 'M -44 6 Q -40 62 0 64 Q 40 62 44 6 Q 30 30 0 32 Q -30 30 -44 6 Z', fill: hair }, this.head);
    }
    if (janitor) {
      el('path', { d: 'M -22 22 Q 0 12 22 22 Q 12 28 0 24 Q -12 28 -22 22 Z', fill: hair }, this.head);
      el('path', { d: 'M -48 -16 Q -46 -62 0 -62 Q 46 -62 48 -16 Z', fill: '#24395a' }, this.head);
      el('path', { d: 'M -48 -18 Q 10 -26 76 -10 Q 30 -2 -48 -12 Z', fill: '#1b2b44' }, this.head);
      return;
    }
    const hairPaths: Record<Look['hairStyle'], string> = {
      short: 'M -46 -8 Q -50 -56 0 -54 Q 50 -56 46 -8 Q 38 -34 0 -36 Q -38 -34 -46 -8 Z',
      curly:
        'M -50 -4 Q -64 -30 -40 -44 Q -36 -66 -10 -60 Q 10 -76 28 -58 Q 56 -60 52 -32 Q 64 -14 48 -2 Q 40 -30 0 -32 Q -40 -30 -50 -4 Z',
      bald: 'M -46 -6 Q -48 -18 -40 -22 L -40 -6 Z M 46 -6 Q 48 -18 40 -22 L 40 -6 Z',
      spiky: 'M -46 -6 L -50 -40 L -30 -38 L -24 -66 L -6 -44 L 8 -70 L 18 -44 L 40 -60 L 38 -34 L 52 -30 L 46 -6 Q 30 -32 0 -34 Q -30 -32 -46 -6 Z',
      swoop: 'M -46 -4 Q -54 -58 6 -58 Q 58 -56 48 -10 Q 44 -30 20 -34 Q -10 -18 -46 -4 Z',
    };
    el('path', { d: hairPaths[hairStyle], fill: hair }, this.head);
  }

  setFace(face: Face): void {
    this.face.replaceChildren();
    const ink = '#2a1a12';
    const f = this.face;
    const eyes = (r: number, y = -4): void => {
      el('circle', { cx: -17, cy: y, r, fill: ink }, f);
      el('circle', { cx: 17, cy: y, r, fill: ink }, f);
    };
    const brows = (d: string): void => {
      el('path', { d, fill: 'none', stroke: ink, 'stroke-width': 4, 'stroke-linecap': 'round' }, f);
    };
    const mouth = (d: string, fill = 'none'): void => {
      el('path', { d, fill, stroke: ink, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, f);
    };
    switch (face) {
      case 'smile':
        eyes(4.5);
        brows('M -26 -18 Q -17 -24 -8 -19 M 8 -19 Q 17 -24 26 -18');
        mouth('M -17 16 Q 0 32 17 16');
        break;
      case 'smug':
        eyes(4.5);
        brows('M -26 -20 Q -17 -26 -8 -21 M 8 -26 Q 17 -32 26 -26');
        mouth('M -14 20 Q 4 28 18 14');
        break;
      case 'worried':
        el('circle', { cx: -17, cy: -4, r: 7, fill: '#fff' }, f);
        el('circle', { cx: 17, cy: -4, r: 7, fill: '#fff' }, f);
        eyes(3.5);
        brows('M -26 -18 Q -18 -20 -9 -27 M 9 -27 Q 18 -20 26 -18');
        mouth('M -14 22 Q -7 16 0 22 Q 7 28 14 22');
        break;
      case 'scream':
        el('circle', { cx: -17, cy: -6, r: 11, fill: '#fff', stroke: ink, 'stroke-width': 2 }, f);
        el('circle', { cx: 17, cy: -6, r: 11, fill: '#fff', stroke: ink, 'stroke-width': 2 }, f);
        eyes(3, -6);
        brows('M -28 -26 Q -18 -34 -8 -30 M 8 -30 Q 18 -34 28 -26');
        mouth('M -12 14 Q 0 6 12 14 Q 16 34 0 40 Q -16 34 -12 14 Z', '#5a1018');
        break;
      case 'dead':
        brows('M -24 -12 L -10 2 M -10 -12 L -24 2 M 10 -12 L 24 2 M 24 -12 L 10 2');
        mouth('M -14 22 H 14');
        el('path', { d: 'M 2 22 Q 4 34 10 30 Q 12 24 10 22 Z', fill: '#e2667a' }, f);
        break;
      case 'whistle':
        eyes(4.5);
        brows('M -26 -20 Q -17 -26 -8 -21 M 8 -21 Q 17 -26 26 -20');
        el('ellipse', { cx: 6, cy: 22, rx: 5, ry: 6, fill: ink }, f);
        break;
      case 'grim':
        eyes(4.5, -2);
        brows('M -26 -14 L -8 -12 M 8 -12 L 26 -14');
        mouth('M -12 34 H 12');
        break;
    }
  }

  /** A point given in the guy's own coordinates, in room coordinates. Ignores falls. */
  world(lx: number, ly: number): { x: number; y: number } {
    return { x: this.x + lx * this.s, y: this.y + (ly + this.bob) * this.s };
  }

  private tick(dt: number): void {
    if (this.walking > 0) {
      this.phase += dt * 0.012 * this.walking;
      const swing = Math.sin(this.phase);
      this.legL_ = swing * 20;
      this.legR_ = -swing * 20;
      this.bob = -Math.abs(Math.cos(this.phase)) * 9;
    } else {
      this.bob *= 0.8;
    }
    this.apply();
  }

  apply(): void {
    const jitterX = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const jitterY = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    set(this.root, { transform: `translate(${this.x} ${this.y}) scale(${this.s})` });
    set(this.body, { transform: `rotate(${this.rot}) translate(${jitterX} ${this.bob + jitterY})` });
    set(this.legL, { transform: `translate(-24 -172) rotate(${this.legL_})` });
    set(this.legR, { transform: `translate(24 -172) rotate(${this.legR_})` });
    set(this.armL, { transform: `translate(-76 -326) rotate(${this.armL_})` });
    set(this.armR, { transform: `translate(76 -326) rotate(${-this.armR_})` });
    set(this.head, { transform: `translate(0 -398) rotate(${this.headTilt})` });
  }

  /** Walks or runs to a spot; `s` is the size there, smaller further back in the room. */
  async walkTo(x: number, y: number, s: number, duration: number, pace = 1): Promise<void> {
    const from = { x: this.x, y: this.y, s: this.s };
    this.walking = pace;
    await tween(
      duration,
      (k) => {
        this.x = lerp(from.x, x, k);
        this.y = lerp(from.y, y, k);
        this.s = lerp(from.s, s, k);
      },
      ease.linear,
    );
    this.walking = 0;
    this.legL_ = 0;
    this.legR_ = 0;
  }

  /** Moves the arms to new raise angles. */
  arms(left: number, right: number, duration: number): Promise<void> {
    const from = [this.armL_, this.armR_] as const;
    return tween(duration, (k) => {
      this.armL_ = lerp(from[0], left, k);
      this.armR_ = lerp(from[1], right, k);
    });
  }

  hideSweater(): void {
    for (const part of this.sweaterParts) part.style.display = 'none';
  }

  /** Applies an SVG filter from the room's defs, or none. */
  filter(id: string | null): void {
    if (id === null) this.body.removeAttribute('filter');
    else set(this.body, { filter: `url(#${id})` });
  }

  remove(): void {
    this.stopTick();
    this.root.remove();
  }
}
