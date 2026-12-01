// 「반, 또 반」(설계서 10.13 표 1, 장면 school-2): intro-3 그림 속 모래 사다리 위에 모래 홈(fx-sand-groove)을 얹는다.
// '반으로 나누기'를 누를 때마다 지나온 길(밝게)이 남은 길의 절반만큼 늘어난다: --f = 1 − 2^−(k+1).
// 같은 홈 그림 두 겹 — 지나온 길(밝게, 왼쪽부터 --f만큼)과 남은 길(나머지). 2D rotate()+scale()만 쓴다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { fill } from '../../data/ui-text.js';

// 그림(1536×1024) 위 자리(%): 막대 끝 → 사다리 끝(사다리 두 가로대의 가운데 선, 사진을 크게 보며 맞춤: 762,734 → 1128,567).
// 홈 그림은 같은 크기 판의 가로 1.9%~96.6%, 높이 48.4%가 가운데 선.
export const HALVING = {
  from: { x: 49.3, y: 72.3 },
  to: { x: 74.0, y: 55.4 },
  groove: { x0: 1.9, x1: 96.6, y: 48.4 },
  thick: 0.55, // 세로 납작함(가로 배율에 대한 비) — 빛이 그림 속 홈 너비만큼
};
const STEP_MS = 600;

export function make({ T, sfx, def, say = () => {} }) {
  const { from, to, groove, thick } = HALVING;
  // 그림 판이 3:2라 % 좌표를 그대로 픽셀 비로 쓸 수 있다(가로 1.5 : 세로 1)
  const dx = (to.x - from.x) * 1.5;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) / 1.5; // 그림 폭에 대한 %
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const sx = len / (groove.x1 - groove.x0);

  const layer = (cls, k = 1) => {
    const img = el('img', { class: `hv-groove ${cls}`, src: artUrl('fx-sand-groove'), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, {
      left: `${from.x - groove.x0}%`,
      top: `${from.y - groove.y}%`,
      transformOrigin: `${groove.x0}% ${groove.y}%`,
      transform: `rotate(${angle.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${(sx * thick * k).toFixed(4)})`,
    });
    return img;
  };
  const halo = layer('halo', 2.4); // 흐린 빛 번짐(같은 그림을 넓게 흐리게)
  const done = layer('passed');
  const tag = el('p', { class: 'hv-tag', 'aria-hidden': 'true' }); // 보이는 이름표 — 읽기는 단추 묶음의 숨은 글(say)이 맡는다
  const node = el('div', { class: 'ev-layer ev-halving', 'aria-hidden': 'false' }, halo, done, tag);
  node.style.setProperty('--x0', String(groove.x0 / 100));
  node.style.setProperty('--xs', String((groove.x1 - groove.x0) / 100));
  node.style.setProperty('--f', '0');

  let count = 0;
  let f = 0;
  const anims = new Set();
  let held = [];

  function show(n) {
    const next = 1 - 2 ** -n;
    const old = f;
    f = next;
    node.style.setProperty('--f', String(next));
    tag.textContent = n > 10 ? T.more : fill(T.left, { n: `1/${2 ** n}` });
    say(tag.textContent);
    tag.classList.add('on');
    if (reducedMotion()) return;
    const a = node.animate([{ '--f': old }, { '--f': next }], { duration: STEP_MS, easing: 'cubic-bezier(.3,.7,.3,1)' });
    const b = halo.animate([{ opacity: 1 }, { opacity: 0.55 }], { duration: STEP_MS + 500, easing: 'ease-out' });
    const t = tag.animate([{ opacity: 0.2, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: 'ease-out' });
    for (const x of [a, b, t]) { anims.add(x); x.finished.then(() => anims.delete(x), () => anims.delete(x)); }
  }

  return {
    node,
    label: () => T.act,
    act() {
      count += 1;
      sfx('sand');
      show(count);
    },
    finish() {
      const n = def?.lines ?? 3;
      if (count < n) { count = n; show(count); }
    },
    end() {},
    pause() { held = [...anims].filter((a) => a.playState === 'running'); held.forEach((a) => a.pause()); },
    resume() { held.forEach((a) => { try { a.play(); } catch { /* 끝남 */ } }); held = []; },
    destroy() { anims.forEach((a) => a.cancel()); anims.clear(); node.remove(); },
  };
}
