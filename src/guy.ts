// A cartoon person seen from the front, with joints that scenes can move.
import { ease, lerp, onTick, pick, tween } from './anim';
import { INK, el, g, mix, painted, set } from './svg';
import { TORSO_PATH, drawSleeve, drawTorso, type Sweater } from './sweaters';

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

const INKED = { stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round' } as const;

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
  private readonly armL: { arm: SVGGElement; fore: SVGGElement };
  private readonly armR: { arm: SVGGElement; fore: SVGGElement };
  private readonly head: SVGGElement;
  private readonly face: SVGGElement;
  private readonly sweaterParts: SVGGElement[] = [];
  private readonly stopTick: () => void;
  private static count = 0;
  /** Painted fills for this guy's skin, hair and trousers. */
  private readonly skinPaint: string;
  private readonly hairPaint: string;
  private readonly pantsPaint: string;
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
  private sway = 0;
  private liftL = 0;
  private liftR = 0;

  constructor(
    parent: SVGGElement,
    readonly look: Look,
    readonly sweater: Sweater | 'janitor',
  ) {
    this.root = g(parent, { class: 'guy' });
    Guy.count += 1;
    this.skinPaint = painted(this.root, look.skin, 0.28, 0.3);
    this.hairPaint = painted(this.root, look.hair, 0.35, 0.4);
    this.pantsPaint = painted(this.root, look.pants, 0.2, 0.4);
    el('ellipse', { cx: 6, cy: 2, rx: 92, ry: 17, fill: 'url(#floor-shadow)', class: 'shadow' }, this.root);
    this.body = g(this.root);

    this.legL = this.leg(-1);
    this.legR = this.leg(1);
    // Hips: the top of the trousers, under the hem.
    el('path', { d: 'M -54 -204 L 54 -204 Q 58 -178 52 -160 Q 26 -150 0 -158 Q -26 -150 -52 -160 Q -58 -178 -54 -204 Z', fill: painted(this.root, look.pants), ...INKED }, this.body);

    const jacket = sweater === 'janitor';
    const top = jacket ? AHTI_LOOK.tee : look.tee;
    el('path', { d: 'M -15 -372 L 15 -372 L 18 -344 Q 0 -336 -18 -344 Z', fill: this.skinPaint, ...INKED }, this.body);
    el('path', { d: 'M -15 -364 Q 0 -352 15 -364 L 15 -356 Q 0 -346 -15 -356 Z', fill: '#000', opacity: 0.12 }, this.body);
    el('path', { d: TORSO_PATH, fill: painted(this.root, top), ...INKED }, this.body);
    el('path', { d: TORSO_PATH, fill: 'url(#shade)' }, this.body);
    if (jacket) {
      this.drawOveralls();
    } else {
      const { group, motif } = drawTorso(this.body, sweater);
      this.sweaterParts.push(group);
      this.motif = motif;
      this.torso = group;
    }

    this.armL = this.arm(-1, jacket ? undefined : sweater);
    this.armR = this.arm(1, jacket ? undefined : sweater);

    this.head = g(this.body);
    this.drawHead(jacket);
    this.face = g(this.head);
    this.setFace(jacket ? 'grim' : 'smile');

    this.stopTick = onTick((dt) => this.tick(dt));
    this.apply();
  }

  /** A trouser leg that hangs from the hip, with a shoe that points outwards. `side` is -1 or 1. */
  private leg(side: number): SVGGElement {
    const outer = g(this.body, { transform: `scale(${side} 1)` });
    const leg = g(outer);
    const pants = this.look.pants;
    const trouser = 'M -26 0 L 24 0 Q 25 80 19 164 L -21 164 Q -28 80 -26 0 Z';
    el('path', { d: trouser, fill: this.pantsPaint }, leg);
    el('path', { d: trouser, fill: 'url(#shade)' }, leg);
    // A pressed crease with a lit edge, and the break of the cloth over the shoe.
    el('path', { d: 'M -3 10 Q -2 90 -1 160', fill: 'none', stroke: INK, 'stroke-width': 2, opacity: 0.35 }, leg);
    el('path', { d: 'M -6 14 Q -5 90 -4 156', fill: 'none', stroke: '#fff', 'stroke-width': 1.4, opacity: 0.14 }, leg);
    el('path', { d: 'M -22 150 Q 0 158 20 150 M -18 126 Q -6 132 2 126', fill: 'none', stroke: INK, 'stroke-width': 2, opacity: 0.3, 'stroke-linecap': 'round' }, leg);
    el('path', { d: trouser, fill: 'none', ...INKED }, leg);
    // The shoe: toe out, heel under the leg, polished.
    el('path', { d: 'M 16 160 Q 22 170 20 180 L -36 180 Q -48 180 -46 171 Q -44 162 -28 160 Z', fill: '#3a2414', ...INKED }, leg);
    el('path', { d: 'M 18 176 L -38 176 Q -46 176 -45 172', fill: 'none', stroke: '#120a06', 'stroke-width': 4, 'stroke-linecap': 'round' }, leg);
    el('path', { d: 'M -38 166 Q -31 162 -22 163', fill: 'none', stroke: '#ffe2b0', 'stroke-width': 2.4, opacity: 0.45, 'stroke-linecap': 'round' }, leg);
    return leg;
  }

  /**
   * An arm in two parts that hangs from the shoulder. It is drawn as the left arm;
   * the right one is the same arm in a mirrored group.
   */
  private arm(mirror: number, sweater: Sweater | undefined): { arm: SVGGElement; fore: SVGGElement } {
    const side = g(this.body, { transform: `scale(${-mirror} 1)` });
    const arm = g(side);
    const skin = this.look.skin;
    const tee = sweater ? this.look.tee : AHTI_LOOK.tee;
    const upperArm = 'M -17 0 Q -17 -16 0 -16 Q 17 -16 17 0 Q 17 40 13 74 L -13 74 Q -17 40 -17 0 Z';
    void skin;
    el('path', { d: upperArm, fill: this.skinPaint, ...INKED }, arm);
    el('path', { d: 'M -21 0 Q -21 -20 0 -20 Q 21 -20 21 0 L 20 40 Q 0 46 -20 40 Z', fill: painted(this.root, tee), ...INKED }, arm);
    const fore = g(arm);
    el('circle', { cx: 0, cy: 0, r: 14.5, fill: INK }, fore);
    el('circle', { cx: 0, cy: 0, r: 13, fill: this.skinPaint }, fore);
    el('path', { d: 'M -13 0 Q -14 34 -10 62 L 10 62 Q 14 34 13 0', fill: this.skinPaint, ...INKED }, fore);
    // A mitten of a hand with the thumb towards the body.
    const hand = g(fore, { transform: 'translate(0 60)' });
    el('path', { d: 'M 8 2 C 17 2 21 12 15 18 C 11 16 9 11 8 7 Z', fill: this.skinPaint, ...INKED, 'stroke-width': 2.5 }, hand);
    el('path', { d: 'M -12 -2 C -15 14 -11 28 0 29 C 11 29 13 16 12 -2 Z', fill: this.skinPaint, ...INKED, 'stroke-width': 2.5 }, hand);
    el('path', { d: 'M -6 16 L -6 25 M 0 17 L 0 27 M 6 16 L 6 24', stroke: INK, 'stroke-opacity': 0.55, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, hand);
    el('path', { d: 'M -8 3 Q -10 12 -7 20', fill: 'none', stroke: '#fff3e0', 'stroke-width': 2, opacity: 0.35, 'stroke-linecap': 'round' }, hand);
    if (sweater) this.sweaterParts.push(...drawSleeve(arm, fore, sweater));
    else el('path', { d: upperArm, fill: 'url(#shade)' }, arm);
    // The sleeve goes under the hand.
    fore.append(hand);
    return { arm, fore };
  }

  private drawOveralls(): void {
    const blue = AHTI_LOOK.pants;
    const denim = painted(this.root, blue);
    el('path', { d: 'M -60 -290 H 60 L 80 -166 H -80 Z', fill: denim, ...INKED }, this.body);
    el('rect', { x: -48, y: -300, width: 96, height: 70, rx: 6, fill: denim, ...INKED }, this.body);
    el('path', { d: 'M -44 -294 H 44 M -56 -284 L -74 -172 M 56 -284 L 74 -172', fill: 'none', stroke: '#d9c27a', 'stroke-width': 1.4, 'stroke-dasharray': '4 3', opacity: 0.7 }, this.body);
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
    for (const x of [-1, 1]) {
      el('path', { d: `M ${x * 40} -10 Q ${x * 56} -14 ${x * 54} 4 Q ${x * 52} 20 ${x * 40} 18 Z`, fill: this.skinPaint, ...INKED }, this.head);
      el('path', { d: `M ${x * 44} -4 Q ${x * 51} -4 ${x * 49} 6`, fill: 'none', stroke: mix(skin, INK, 0.5), 'stroke-width': 2, 'stroke-linecap': 'round' }, this.head);
    }
    const headPath = 'M 0 -52 C 30 -52 46 -32 46 -4 C 46 22 36 40 20 48 Q 0 56 -20 48 C -36 40 -46 22 -46 -4 C -46 -32 -30 -52 0 -52 Z';
    el('path', { d: headPath, fill: this.skinPaint }, this.head);
    // Firelight on the cheek that faces the hearth.
    el('path', { d: 'M 32 -40 C 44 -26 48 -4 42 18 C 36 36 24 46 10 50 Q 30 52 40 30 C 50 8 46 -22 32 -40 Z', fill: '#ffb35c', opacity: 0.22 }, this.head);
    const blush = el('radialGradient', { id: `blush-${Guy.count}` }, this.root);
    el('stop', { offset: 0, 'stop-color': '#ff5f5f', 'stop-opacity': 0.42 }, blush);
    el('stop', { offset: 1, 'stop-color': '#ff5f5f', 'stop-opacity': 0 }, blush);
    el('ellipse', { cx: -27, cy: 14, rx: 13, ry: 8, fill: `url(#blush-${Guy.count})` }, this.head);
    el('ellipse', { cx: 27, cy: 14, rx: 13, ry: 8, fill: `url(#blush-${Guy.count})` }, this.head);
    el('path', { d: 'M -1 -2 Q -8 9 -3 12 Q 2 14 6 10', fill: 'none', stroke: mix(skin, INK, 0.55), 'stroke-width': 2.5, 'stroke-linecap': 'round' }, this.head);
    el('circle', { cx: -4, cy: 4, r: 2.2, fill: '#fff6ea', opacity: 0.55 }, this.head);
    el('path', { d: headPath, fill: 'none', ...INKED }, this.head);
    if (beard) {
      el('path', { d: 'M -44 6 Q -40 62 0 64 Q 40 62 44 6 Q 30 30 0 32 Q -30 30 -44 6 Z', fill: this.hairPaint, ...INKED }, this.head);
      el('path', { d: 'M -30 34 Q -24 48 -16 52 M -12 40 Q -8 52 -2 56 M 10 42 Q 14 52 20 52 M 28 34 Q 30 42 34 46', fill: 'none', stroke: mix(hair, INK, 0.45), 'stroke-width': 1.8, 'stroke-linecap': 'round' }, this.head);
    }
    if (janitor) {
      el('path', { d: 'M -22 22 Q 0 12 22 22 Q 12 28 0 24 Q -12 28 -22 22 Z', fill: this.hairPaint, ...INKED, 'stroke-width': 2 }, this.head);
      el('path', { d: 'M -48 -16 Q -46 -62 0 -62 Q 46 -62 48 -16 Z', fill: painted(this.root, '#24395a'), ...INKED }, this.head);
      el('path', { d: 'M -48 -18 Q 10 -26 76 -10 Q 30 -2 -48 -12 Z', fill: '#1b2b44', ...INKED }, this.head);
      el('path', { d: 'M -30 -50 Q -6 -58 18 -52', fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: 0.2, 'stroke-linecap': 'round' }, this.head);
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
    el('path', { d: hairPaths[hairStyle], fill: this.hairPaint, ...INKED }, this.head);
    if (hairStyle !== 'bald') {
      // Combed strands and the sheen of the lamps on top.
      el('path', { d: 'M -30 -30 Q -20 -44 -2 -46 M -16 -24 Q -4 -38 14 -40 M 6 -30 Q 22 -40 34 -34', fill: 'none', stroke: mix(hair, INK, 0.5), 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0.8 }, this.head);
      el('path', { d: 'M -28 -42 Q -10 -52 10 -50', fill: 'none', stroke: mix(hair, '#fff3dc', 0.6), 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.55 }, this.head);
    } else {
      el('ellipse', { cx: -14, cy: -38, rx: 12, ry: 6, transform: 'rotate(-18 -14 -38)', fill: '#fff6ea', opacity: 0.35 }, this.head);
    }
  }

  setFace(face: Face): void {
    this.face.replaceChildren();
    const ink = INK;
    const f = this.face;
    const eyes = (r: number, y = -4): void => {
      for (const x of [-17, 17]) {
        el('ellipse', { cx: x, cy: y, rx: r * 0.9, ry: r * 1.15, fill: ink }, f);
        el('circle', { cx: x - r * 0.3, cy: y - r * 0.45, r: Math.max(1.1, r * 0.34), fill: '#fffdf6' }, f);
      }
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
        mouth('M -17 16 Q 0 32 17 16 Q 0 22 -17 16 Z', '#7a2a24');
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
      // Seen from the front: each knee lifts in turn, and the body rocks over the standing foot.
      this.phase += dt * 0.012 * this.walking;
      const step = Math.sin(this.phase);
      this.liftL = Math.max(0, step) * 22;
      this.liftR = Math.max(0, -step) * 22;
      this.sway = step * 2.2;
      this.bob = -Math.abs(step) * 7;
    } else {
      this.bob *= 0.8;
      this.sway *= 0.8;
      this.liftL *= 0.7;
      this.liftR *= 0.7;
    }
    this.apply();
  }

  apply(): void {
    const jitterX = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    const jitterY = this.shake ? (Math.random() - 0.5) * this.shake : 0;
    set(this.root, { transform: `translate(${this.x} ${this.y}) scale(${this.s})` });
    set(this.body, { transform: `rotate(${this.rot + this.sway}) translate(${jitterX} ${this.bob + jitterY})` });
    // A lifted leg is shorter: the knee comes towards the viewer.
    set(this.legL, { transform: `translate(-28 -180) rotate(${this.legL_}) scale(1 ${1 - this.liftL / 180})` });
    set(this.legR, { transform: `translate(-28 -180) rotate(${-this.legR_}) scale(1 ${1 - this.liftR / 180})` });
    this.pose(this.armL, this.armL_);
    this.pose(this.armR, this.armR_);
    set(this.head, { transform: `translate(0 -398) rotate(${this.headTilt})` });
  }

  /** The elbow bends more as the arm goes up, so raised hands come in over the head. */
  private pose(parts: { arm: SVGGElement; fore: SVGGElement }, raise: number): void {
    set(parts.arm, { transform: `translate(-72 -330) rotate(${raise})` });
    set(parts.fore, { transform: `translate(0 72) rotate(${-(8 + raise * 0.16)})` });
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
