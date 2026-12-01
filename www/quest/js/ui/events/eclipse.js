// 「일식」(대본 03-케랄라 eclipse-1): 그린 하늘(ev-eclipse-sky)의 해 앞으로 그린 달(moon-disc)이 지나간다.
// 누를 때마다 달이 해에 가까워진다: 조금(약 28%) → 반(약 55%) → 거의 다(약 87%, 가는 금빛 초승달이 남는다). 온통 가리는 일은 없다.
// 사람들의 이야기를 존중해 그림에는 괴물·판정이 없다 — 달과 해, 짧은 이름표만. 움직임은 달의 left·top(2D) 한 가지.
// 좌표는 그림(1536×1024)에서 잰 값: 해 가운데 (767,229) 반지름 23px, 달 그림 안 어두운 원의 가운데 (50.3%, 48.1%).
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';

const MOVE_MS = 1000;
const EASE = 'cubic-bezier(.3,.6,.3,1)';
const SUN = { x: 767, y: 229 };
const ANGLE = (35 * Math.PI) / 180; // 달은 해의 오른쪽 아래에서 다가온다(그린 달의 금빛 테두리가 왼쪽 위로 비치게)
const DIST = [76, 30, 19, 7]; // 해·달 가운데 사이(px): 처음 · 조금 · 반 · 거의 다
const spot = (k) => ({ left: `${((SUN.x + DIST[k] * Math.cos(ANGLE)) / 1536) * 100}%`, top: `${((SUN.y + DIST[k] * Math.sin(ANGLE)) / 1024) * 100}%` });

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const moon = el('img', { class: 'ec-moon', src: artUrl('moon-disc'), alt: '', decoding: 'async', draggable: 'false' });
  const tag = el('p', { class: 'ev-tag ec-tag on', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-eclipse' }, moon, tag);
  const anims = animSet();
  let count = 0;
  let shown = 0;
  Object.assign(moon.style, spot(0));

  function show(k, animate) {
    const from = spot(shown);
    anims.finishAll();
    const to = spot(k);
    Object.assign(moon.style, to);
    const text = T.tags[k - 1];
    tag.textContent = text;
    say(text);
    if (animate && !reduced && shown !== k) anims.add(moon.animate([from, to], { duration: MOVE_MS, easing: EASE }));
    shown = k;
  }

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
