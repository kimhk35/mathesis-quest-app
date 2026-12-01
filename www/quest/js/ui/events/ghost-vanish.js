// 「유령이 사라지는 순간」(대본 04-케임브리지-하노버 han-boss): 깊은 밤 서재 책상(ev-ghost-calc) 위에 셈 카드(card-blank) 셋이 차례로 놓이고,
// 카드 사이 뒤에서 무한소 유령(mon-infinitesimal-ghost)이 짙어졌다 옅어진다. 글자(2xo + o² · 2x + o · 2x)는 게임이 빈 카드 위에 얹는다.
// 단계형 세 번(대본 근거 메모 '카드 놓기 / o로 나누기 / o 지우기' — 줄 하나에 누름 하나):
//   1번: 첫 카드 '2xo + o²'가 놓이고 유령이 짙어진다. 2번: 둘째 카드 '2x + o', 유령이 숨을 크게 들이쉰다(짙기가 한 번 차올랐다 가라앉음).
//   3번: 셋째 카드 '2x'가 놓이며 o가 남은 앞의 두 카드는 흐려지고(짙기·흐림만) '2x' 카드만 또렷이 빛난다(대본 사건 표 ③). 유령이 거의 사라질 만큼 흐려졌다가 BACK_MS 뒤 다시 짙어진다(멈출 수 있는 사건 시계 — 탭이 가려지면 함께 멈춤).
// 유령은 모양을 바꾸지 않는다 — 짙기(opacity)만 바뀐다. 카드는 위에서 내려앉으며 나타난다(top·opacity, 2D).
// 움직임 줄임이면 결과만 바로 보인다(3번의 흐려짐 → 다시 짙어짐도 같은 때 움직임 없이 바뀐다 — 대사와 맞추려고).
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { GHOST } from '../../rules/shapes.js';

// 유령의 짙기: 처음(희미함) · 1번(짙어짐) · 2번(숨 들이쉼 뒤) · 3번(흐려짐) · 다시 짙어짐
export const LOOK = { faint: 0.18, thick: 0.78, breath: 0.92, gone: 0.06, back: 0.9 };
const DROP_MS = 520;
const FADE_MS = 700;
const BACK_MS = 1400; // 3번: 흐려진 뒤 다시 짙어지기까지
export const FADED = 0.22; // 3번: o가 남은 카드의 짙기
const FADED_FILTER = 'blur(1.5px) brightness(.8)';

export function make({ T, clock, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const ghost = el('img', { class: 'gv-ghost', src: artUrl('mon-infinitesimal-ghost'), alt: '', decoding: 'async', draggable: 'false' });
  Object.assign(ghost.style, { left: `${GHOST.ghost.x}%`, top: `${GHOST.ghost.base}%`, width: `${GHOST.ghost.w}%` });
  const cards = GHOST.cards.map((x, i) => {
    const c = el('div', { class: 'gv-card', 'data-i': String(i) },
      el('img', { src: artUrl('card-blank'), alt: '', decoding: 'async', draggable: 'false' }),
      el('span', { class: 'gv-glyph', text: T.cards[i] }));
    Object.assign(c.style, { left: `${x}%`, top: `${GHOST.base}%`, width: `${GHOST.card}%` });
    return c;
  });
  const tag = el('p', { class: 'ev-tag on gv-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-ghost-vanish' }, ghost, ...cards, tag);
  let k = 0;
  let pending = null; // 3번의 '다시 짙어짐'을 기다리는 시계 일(취소 함수)
  const cancel = () => { pending?.(); pending = null; };

  function look(state, animate, frames) {
    const to = LOOK[state];
    const from = Number(ghost.style.opacity || LOOK.faint);
    ghost.style.opacity = String(to);
    node.dataset.ghost = state;
    if (animate && !reduced) anims.add(ghost.animate(frames ?? [{ opacity: from }, { opacity: to }], { duration: FADE_MS, easing: 'ease-in-out' }));
  }
  look('faint', false);
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    cards.forEach((c, i) => c.classList.toggle('on', i < n));
    // 3번: o가 남은 카드는 흐려지고 2x만 남는다
    const last = n >= cards.length;
    const fading = cards.filter((c, i) => last && i < cards.length - 1 && !c.classList.contains('faded'));
    cards.forEach((c, i) => { c.classList.toggle('faded', last && i < cards.length - 1); c.classList.toggle('lit', last && i === cards.length - 1); });
    if (animate && !reduced) for (const c of fading) anims.add(c.animate([{ opacity: 1, filter: 'blur(0px) brightness(1)' }, { opacity: FADED, filter: FADED_FILTER }], { duration: FADE_MS, delay: DROP_MS * 0.6, easing: 'ease-in-out', fill: 'backwards' }));
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    if (animate && !reduced) {
      const c = cards[n - 1];
      anims.add(c.animate([{ opacity: 0, top: `${GHOST.base - 6}%` }, { opacity: 1, top: `${GHOST.base}%` }], { duration: DROP_MS, easing: 'cubic-bezier(.3,.8,.4,1)' }));
    }
    if (n === 1) look('thick', animate);
    // 숨을 크게 들이쉼: 짙기만 한 번 차올랐다가 가라앉는다
    else if (n === 2) look('breath', animate, [{ opacity: LOOK.thick }, { opacity: 1, offset: 0.45 }, { opacity: LOOK.breath }]);
    else if (n >= 3) look('gone', animate);
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      cancel();
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, cards.length), true);
      // 흐려졌다가, 다시 웃으며 짙어진다
      if (k >= cards.length && clock) pending = clock.after(BACK_MS, () => { pending = null; anims.finishAll(); look('back', true); });
    },
    finish() {
      cancel();
      anims.finishAll();
      if (k < total) { k = total; show(cards.length, false); }
      look('back', false);
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { cancel(); anims.cancelAll(); node.remove(); },
  };
}
