// 「글자 세기」(대본 04-케임브리지-하노버 post-1): 역참 탁자(ev-letter-cards) 위에 흐트러진 빈 카드(card-blank) 열여섯 장 — 카드마다 글자 하나.
// 누를 때마다 대본 그대로 묶는다: ① a 여섯 장 → '6a' ② e 열세 장 → '13e', u 열두 장 → '12u' ③ 나머지 모두 → 봉인 줄
// 6a cc d æ 13e ff 7i 3l 9n 4o 4q rr 4s 8t 12u x(대본의 묶음 그대로 — 실제 라틴어 문장과 대조하지 않는다).
// 묶인 카드는 두 줄 봉인 칸으로 옮겨 가 똑바로 서고 금빛이 돈다. 자리는 rules/shapes.js letterPos(그림 %). 글자는 게임이 카드 위에 얹는다.
// 움직임은 left·top·rotate(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { LETTER_GROUPS, LETTER, letterPos, letterOf } from '../../rules/shapes.js';

// 단계마다 묶는 카드(LETTER_GROUPS의 번호) — 대본: a / e·u / 전체
const STEPS = [[0], [4, 14], LETTER_GROUPS.map((_, i) => i).filter((i) => ![0, 4, 14].includes(i))];
const MOVE_MS = 750;
const STAGGER_MS = 45;

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? STEPS.length;
  const reduced = reducedMotion();
  const anims = animSet();
  const cards = LETTER_GROUPS.map((g, i) => {
    const glyph = el('span', { class: 'lc-glyph', text: letterOf(g).ch });
    const c = el('div', { class: 'lc-card', 'data-i': String(i) }, el('img', { src: artUrl('card-blank'), alt: '', decoding: 'async', draggable: 'false' }), glyph);
    c.style.width = `${LETTER.card}%`;
    return c;
  });
  const tag = el('p', { class: 'ev-tag on lc-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-letter-count' }, ...cards, tag);
  let k = 0;

  function place(i, grouped) {
    const p = letterPos(i, grouped);
    const c = cards[i];
    c.style.left = `${p.x}%`;
    c.style.top = `${p.y}%`;
    c.style.rotate = `${p.rot}deg`;
    c.classList.toggle('lit', grouped);
    c.lastChild.textContent = grouped ? LETTER_GROUPS[i] : letterOf(LETTER_GROUPS[i]).ch;
  }
  cards.forEach((_, i) => place(i, false));
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const moving = STEPS.slice(0, n).flat().filter((i) => !cards[i].classList.contains('lit'));
    const from = moving.map((i) => ({ left: cards[i].style.left, top: cards[i].style.top, rotate: cards[i].style.rotate }));
    for (let s = 0; s < n; s++) for (const i of STEPS[s]) place(i, true);
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    moving.forEach((i, j) => {
      const c = cards[i];
      anims.add(c.animate([from[j], { left: c.style.left, top: c.style.top, rotate: c.style.rotate }],
        { duration: MOVE_MS, delay: j * STAGGER_MS, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }));
    });
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'whoosh');
      show(k, true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(k, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
