import './style.css';
import { setSpeed, wait } from './anim';
import { clockZoom } from './clockzoom';
import { ScenePicker, hasSeenRavens, isRavensHourOnClock, ravensCookie, shouldPlayRavens } from './logic';
import { buildRoom } from './room';
import { NORMAL_SCENES, SCENES } from './scenes';
import { abandon, newStage, rewind } from './stage';
import type { SceneId } from './sweaters';

const app = document.querySelector<HTMLElement>('#app');
const dialog = document.querySelector<HTMLDialogElement>('#letter');
if (app === null || dialog === null) throw new Error('Missing #app or #letter in index.html');

const room = buildRoom(app);
// The ravens burned the letter. It stays burned.
if (hasSeenRavens(document.cookie)) room.letterGone();

const openLetter = (): void => {
  if (!dialog.open) dialog.showModal();
};
const letterButton = document.querySelector<HTMLButtonElement>('#read-letter')!;
letterButton.addEventListener('click', openLetter);
document.querySelector('#set-clock')?.addEventListener('click', () => {
  room.clock.node.focus();
  room.clock.node.dispatchEvent(new Event('click'));
});
room.letter.addEventListener('click', openLetter);
room.letter.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openLetter();
  }
});
// A click on the backdrop, outside the paper, closes the letter.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

// Switches for development only: ?scene=ravens plays that sweater first, ?speed=3 plays faster.
let forced: SceneId | undefined;
if (import.meta.env.DEV) {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene');
  if (scene !== null && scene in SCENES) forced = scene as SceneId;
  const speed = Number(params.get('speed'));
  if (speed > 0) setSpeed(speed);
}

// The clock set to the ravens' hour calls them at once, if this viewer has not met them yet.
let current: SceneId | undefined;
let ravensCalled = false;
let cut: (() => void) | undefined;
clockZoom(room, () => {
  if (current === 'ravens' || !isRavensHourOnClock(room.clock.time()) || hasSeenRavens(document.cookie)) return;
  ravensCalled = true;
  cut?.();
});

const show = async (): Promise<void> => {
  await document.fonts.ready;
  const picker = new ScenePicker(NORMAL_SCENES, Math.random);
  let first: SceneId | undefined = forced;
  if (first === undefined && shouldPlayRavens(new Date(), document.cookie)) first = 'ravens';
  await wait(800);
  for (;;) {
    let id: SceneId;
    if (ravensCalled) {
      id = 'ravens';
      ravensCalled = false;
    } else if (first !== undefined) {
      id = first;
      if (id !== 'ravens') picker.markPlayed(id);
      first = undefined;
    } else {
      id = picker.next();
    }
    app.dataset.scene = id;
    current = id;
    const stage = newStage(room, () => {
      document.cookie = ravensCookie();
    });
    const played = (async () => {
      await SCENES[id](stage);
      await rewind(stage);
      return 'played' as const;
    })();
    const stopped = new Promise<'cut'>((resolve) => (cut = () => resolve('cut')));
    const result = await Promise.race([played, stopped]);
    cut = undefined;
    current = undefined;
    if (result === 'cut') {
      abandon(stage);
      await wait(400);
      continue;
    }
    await wait(700);
  }
};

void show();
