// Rules of the show, kept apart from the drawing so they can be tested.

/** Chooses the next sweater: each variant once per round, never the same one twice in a row. */
export class ScenePicker<T extends string> {
  private pool: T[] = [];
  private last: T | undefined;

  constructor(
    private readonly all: readonly T[],
    private readonly random: () => number,
  ) {}

  /** Records a scene that played outside the picker, such as the midnight one. */
  markPlayed(id: T): void {
    this.pool = this.pool.filter((x) => x !== id);
    this.last = id;
  }

  next(): T {
    if (this.pool.length === 0) this.pool = [...this.all];
    const candidates = this.pool.filter((x) => x !== this.last);
    const choices = candidates.length > 0 ? candidates : this.pool;
    const index = Math.min(choices.length - 1, Math.floor(this.random() * choices.length));
    const chosen = choices[index] as T;
    this.pool = this.pool.filter((x) => x !== chosen);
    this.last = chosen;
    return chosen;
  }
}

const warsawHour = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Warsaw',
  hour: '2-digit',
  hourCycle: 'h23',
});

/** True from 00:00 to 00:59 on the clocks of Warsaw. */
export const isMidnightHourInWarsaw = (date: Date): boolean => Number(warsawHour.format(date)) === 0;

export const RAVENS_COOKIE = 'aos02_ravens_seen';

export const hasSeenRavens = (cookies: string): boolean =>
  cookies.split(';').some((part) => part.trim().split('=')[0] === RAVENS_COOKIE);

/** The cookie to write once the viewer has watched the ravens. It lasts ten years. */
export const ravensCookie = (): string =>
  `${RAVENS_COOKIE}=1; max-age=${10 * 365 * 24 * 3600}; path=/; SameSite=Lax`;

export const shouldPlayRavens = (date: Date, cookies: string): boolean =>
  isMidnightHourInWarsaw(date) && !hasSeenRavens(cookies);

export const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const warsawParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Warsaw',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Milliseconds since midnight on the clocks of Warsaw. The mantel clock shows this time. */
export const warsawDayMs = (date: Date): number => {
  const part = (type: string): number => Number(warsawParts.formatToParts(date).find((p) => p.type === type)?.value ?? 0);
  return ((part('hour') * 60 + part('minute')) * 60 + part('second')) * 1000 + date.getUTCMilliseconds();
};

const wrapDay = (ms: number): number => ((ms % DAY) + DAY) % DAY;

/** True when a clock time, in milliseconds since midnight, is in the ravens' hour. Times wrap at a day. */
export const isRavensHourOnClock = (ms: number): boolean => wrapDay(ms) < HOUR;

/** The dial shows a moon from 18:00 to 05:59, so 00:30 and 12:30 look different. */
export const isNight = (ms: number): boolean => {
  const t = wrapDay(ms);
  return t < 6 * HOUR || t >= 18 * HOUR;
};

/**
 * Hand angles in degrees, clockwise from 12, for a clock time in milliseconds since midnight.
 * They are not wrapped, so a time past one day gives whole extra turns.
 */
export const clockAngles = (ms: number): { hour: number; minute: number; second: number } => ({
  hour: ms / 120_000,
  minute: ms / 10_000,
  second: ms * 0.006,
});

/** The new clock time when a hand is dragged to `angle`. The hand takes the short way round. */
export const dragHand = (ms: number, hand: 'hour' | 'minute', angle: number): number => {
  const perDegree = hand === 'hour' ? 120_000 : 10_000;
  const current = clockAngles(ms)[hand];
  const delta = ((((angle - current) % 360) + 540) % 360) - 180;
  return Math.round(ms + delta * perDegree);
};

/** The angle of a point on the dial, in degrees clockwise from 12. `dx` and `dy` are from the centre, y down. */
export const pointerAngle = (dx: number, dy: number): number => ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

/** The tip of the hour hand is this far from the centre of the dial. */
export const HOUR_HAND_REACH = 34;

/** The hand a press on the dial takes hold of: the minute hand past the hour hand's tip, else the nearer one. */
export const pickHand = (distance: number, angle: number, ms: number): 'hour' | 'minute' => {
  if (distance > HOUR_HAND_REACH) return 'minute';
  const gap = (hand: number): number => Math.abs(((((angle - hand) % 360) + 540) % 360) - 180);
  const a = clockAngles(ms);
  return gap(a.hour) <= gap(a.minute) ? 'hour' : 'minute';
};

/** How far an arrow key moves the clock: a minute to the side, an hour up or down. */
export const keyStep = (key: string): number | undefined =>
  ({ ArrowRight: 60_000, ArrowLeft: -60_000, ArrowUp: HOUR, ArrowDown: -HOUR })[key];
