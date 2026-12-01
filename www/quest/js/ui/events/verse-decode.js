// 「노래 풀기」(대본 03-케랄라 song-1): 그린 야자잎 노래판(ev-verse-leaf) 위쪽 빈 나무 자리에 그린 야자잎 수 판(palm-leaf)이 놓인다.
// 누를 때마다 ① 낱말이 수로(수 판이 내려앉고 낱말·수 이름표) ② 뒤에서부터 읽어 2827433388233(수 판이 반 바퀴 돈다) ③ 지름 9000억으로 나누어 3.14159265359(수 판이 금빛으로 빛난다).
// 코드로 그린 모양은 없다 — 움직임은 그린 조각의 opacity·translate·rotate(2D)뿐. 움직임 없음 설정이면 앉은 모습만 보인다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';

const MOVE_MS = 800;
const EASE = 'cubic-bezier(.3,.6,.3,1)';
// 단계별 수 판 모습: 0 = 아직 안 옴, 1 = 내려앉음, 2 = 반 바퀴, 3 = 반 바퀴 + 빛
const LOOK = [
  { opacity: 0, translate: '0 -22%', rotate: '0deg' },
  { opacity: 1, translate: '0 0', rotate: '0deg' },
  { opacity: 1, translate: '0 0', rotate: '180deg' },
  { opacity: 1, translate: '0 0', rotate: '180deg' },
];

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const strip = el('div', { class: 'vd-strip' });
  strip.style.backgroundImage = `url("${artUrl('palm-leaf')}")`;
  const tag = el('p', { class: 'ev-tag vd-tag on', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-verse' }, strip, tag);
  const anims = animSet();
  let count = 0;
  let shown = 0;

  function look(k) {
    const l = LOOK[k];
    strip.style.opacity = String(l.opacity);
    strip.style.translate = l.translate;
    strip.style.rotate = l.rotate;
    strip.classList.toggle('glow', k === 3);
  }
  function show(k, animate) {
    const from = LOOK[shown];
    anims.finishAll();
    look(k);
    const text = T.tags[k - 1];
    tag.textContent = text;
    say(text.replace(/\n/g, ' '));
    if (animate && !reduced && shown !== k) {
      const to = LOOK[k];
      anims.add(strip.animate([
        { opacity: from.opacity, translate: from.translate, rotate: from.rotate },
        { opacity: to.opacity, translate: to.translate, rotate: to.rotate },
      ], { duration: MOVE_MS, easing: EASE }));
    }
    shown = k;
  }
  look(0);

  return {
    node,
    label: () => T.act,
    act() {
      if (count >= total) return;
      count += 1;
      sfx('stop');
      show(count, true);
    },
    finish() {
      anims.finishAll();
      if (count < total) { count = total; show(count, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
