// 「동전 더미 밀기」(대본 04-케임브리지-하노버 cavalieri): 볼로냐의 탁자 그림(ev-coin-table) 위에 그린 은화(coin-side) 열 닢씩 두 더미.
// 첫 누름(더미 밀기): 오른쪽 더미가 옆으로 비스듬히 밀린다 — 위 동전일수록 더 많이 비켜 선다. 이름표 '동전 10닢'은 그대로.
// 둘째 누름(단면 맞추기): 조금 더 비스듬해지고, 같은 높이(아래에서 일곱째)의 두 동전이 함께 금빛으로 빛난다 — 높이마다 단면이 같다.
// 자리는 rules/shapes.js coinPos(그림 %). 움직임은 left(2D)·밝기뿐, 코드로 그린 선·도형은 없다. 움직임 줄임이면 결과만 바로 보인다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { coinPos, COINS } from '../../rules/shapes.js';

const PUSH_MS = 900;
const STAGGER_MS = 35; // 아래 동전부터 차례로(위가 조금 늦게 따라와 '밀리는' 느낌)

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 2;
  const reduced = reducedMotion();
  const anims = animSet();
  const fill = (s) => s.replaceAll('{n}', String(COINS.n));
  const stacks = [0, 1].map((s) => Array.from({ length: COINS.n }, (_, i) => {
    const img = el('img', { class: 'cs-coin', src: artUrl('coin-side'), alt: '', decoding: 'async', draggable: 'false', 'data-stack': String(s), 'data-i': String(i) });
    img.style.width = `${COINS.w}%`;
    img.style.translate = `-50% -${COINS.bottom}%`;
    return img;
  }));
  const counts = [0, 1].map((s) => {
    const p = el('p', { class: 'ev-tag on cs-count', 'aria-hidden': 'true', text: fill(T.count) });
    p.style.left = `${COINS.xs[s]}%`;
    return p;
  });
  const tag = el('p', { class: 'ev-tag on cs-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-coin-slide' }, ...stacks.flat(), ...counts, tag);
  let pushes = 0;

  function place(p) {
    stacks.forEach((coins, s) => coins.forEach((img, i) => {
      const c = coinPos(s, i, p);
      img.style.left = `${c.x}%`;
      img.style.top = `${c.y}%`;
    }));
  }
  function light(on) { for (const coins of stacks) coins[COINS.lit].classList.toggle('lit', on); }
  place(0);
  say(T.start);

  function show(p, animate) {
    anims.finishAll();
    const from = stacks[1].map((img) => img.style.left);
    place(p);
    light(p >= 2);
    const text = fill(T.tags[p - 1]);
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    stacks[1].forEach((img, i) => {
      if (from[i] === img.style.left) return;
      anims.add(img.animate([{ left: from[i] }, { left: img.style.left }], { duration: PUSH_MS, delay: i * STAGGER_MS, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' }));
    });
  }

  return {
    node,
    label: (k, last) => (last ? T.last : T.act),
    act() {
      if (pushes >= total) return;
      pushes += 1;
      sfx(pushes === total ? 'join' : 'coin');
      show(pushes, true);
    },
    finish() {
      anims.finishAll();
      if (pushes < total) { pushes = total; show(pushes, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
