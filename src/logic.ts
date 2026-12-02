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

/**
 * Hand angles in degrees, clockwise from 12, for the local time `now` plus `offsetMs`.
 * They are not wrapped, so a large offset gives whole extra turns.
 */
export const clockAngles = (now: Date, offsetMs: number): { hour: number; minute: number; second: number } => {
  const seconds = now.getSeconds() + now.getMilliseconds() / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const extra = offsetMs / 60_000;
  return {
    hour: ((now.getHours() % 12) * 60 + minutes + extra) * 0.5,
    minute: (minutes + extra) * 6,
    second: (seconds + offsetMs / 1000) * 6,
  };
};
