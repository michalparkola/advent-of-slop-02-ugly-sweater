// A click on the mantel clock zooms in on its dial. The viewer drags the hands, or uses the arrow keys,
// to set any time. The scene waits, frozen, until the view zooms back out.
import { ease, lerp, realTween, setPaused } from './anim';
import { dragHand, keyStep, pickHand, pointerAngle, warsawDayMs } from './logic';
import type { Room } from './room';
import { set } from './svg';

const CENTRE = { x: 860, y: 286 };
const FULL = [0, 0, 1600, 900];
const CLOSE = [CENTRE.x - 400 / 3, CENTRE.y - 75, 800 / 3, 150];
/** A press farther than this from the centre of the dial closes the zoom. */
const DIAL = 62;

export const clockZoom = (room: Room, onClosed: () => void): void => {
  const { svg, clock } = room;
  let state: 'out' | 'moving' | 'in' = 'out';
  let held: 'hour' | 'minute' | undefined;

  const hint = document.createElement('p');
  hint.className = 'clock-hint';
  hint.textContent = 'Drag the hands to set the clock. Arrow keys work too. Press Esc or click outside the dial to go back.';
  hint.hidden = true;
  document.body.append(hint);

  const view = (k: number): void => set(svg, { viewBox: FULL.map((v, i) => lerp(v, CLOSE[i] ?? v, k).toFixed(2)).join(' ') });

  /** Sets the time on the dial. The time a scene added stays added. */
  const setTime = (ms: number): void => {
    clock.offset = ms - warsawDayMs(new Date()) - clock.race;
  };

  const open = async (): Promise<void> => {
    if (state !== 'out') return;
    state = 'moving';
    setPaused(true);
    svg.classList.add('zoomed');
    await realTween(900, view, ease.inOut);
    state = 'in';
    hint.hidden = false;
  };

  const close = async (): Promise<void> => {
    if (state !== 'in') return;
    state = 'moving';
    held = undefined;
    hint.hidden = true;
    await realTween(800, (k) => view(1 - k), ease.inOut);
    svg.classList.remove('zoomed');
    state = 'out';
    setPaused(false);
    onClosed();
  };

  const onDial = (event: PointerEvent): { distance: number; angle: number } => {
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM()?.inverse());
    const dx = p.x - CENTRE.x;
    const dy = p.y - CENTRE.y;
    return { distance: Math.hypot(dx, dy), angle: pointerAngle(dx, dy) };
  };

  clock.node.addEventListener('click', () => void open());
  clock.node.addEventListener('keydown', (event) => {
    if (state === 'out' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      void open();
    }
  });

  svg.addEventListener('pointerdown', (event) => {
    if (state !== 'in') return;
    const { distance, angle } = onDial(event);
    if (distance > DIAL) {
      void close();
      return;
    }
    held = pickHand(distance, angle, clock.time());
    svg.setPointerCapture(event.pointerId);
    setTime(dragHand(clock.time(), held, angle));
  });
  svg.addEventListener('pointermove', (event) => {
    if (state !== 'in' || held === undefined) return;
    setTime(dragHand(clock.time(), held, onDial(event).angle));
  });
  const release = (): void => {
    held = undefined;
  };
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);

  document.addEventListener('keydown', (event) => {
    if (state !== 'in') return;
    if (event.key === 'Escape') {
      event.preventDefault();
      void close();
      return;
    }
    const step = keyStep(event.key);
    if (step !== undefined) {
      event.preventDefault();
      setTime(clock.time() + step);
    }
  });
};
