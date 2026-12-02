import './style.css';
import { setSpeed, wait } from './anim';
import { ScenePicker, ravensCookie, shouldPlayRavens } from './logic';
import { buildRoom } from './room';
import { NORMAL_SCENES, SCENES } from './scenes';
import { newStage, rewind } from './stage';
import type { SceneId } from './sweaters';

const app = document.querySelector<HTMLElement>('#app');
const dialog = document.querySelector<HTMLDialogElement>('#letter');
if (app === null || dialog === null) throw new Error('Missing #app or #letter in index.html');

const room = buildRoom(app);

const openLetter = (): void => {
  if (!dialog.open) dialog.showModal();
};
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

const show = async (): Promise<void> => {
  await document.fonts.ready;
  const picker = new ScenePicker(NORMAL_SCENES, Math.random);
  let first: SceneId | undefined = forced;
  if (first === undefined && shouldPlayRavens(new Date(), document.cookie)) first = 'ravens';
  await wait(800);
  for (;;) {
    let id: SceneId;
    if (first !== undefined) {
      id = first;
      if (id !== 'ravens') picker.markPlayed(id);
      first = undefined;
    } else {
      id = picker.next();
    }
    app.dataset.scene = id;
    const stage = newStage(room, () => {
      document.cookie = ravensCookie();
    });
    await SCENES[id](stage);
    await rewind(stage);
    await wait(700);
  }
};

void show();
