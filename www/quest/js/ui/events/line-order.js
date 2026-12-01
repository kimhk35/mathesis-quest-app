// 「줄 서는 순서」(대본 08-괴팅겐-리만 rie-1): 하숙방 빈 책상(ev-line-order) 위에 마다바의 카드(fx-number-card, 수는 게임 글)를 두 줄로 놓는다.
// 단계형 세 번(리만의 대사 한 줄에 누름 하나):
//   1번: 위 줄에 여덟 장(1, −1/3, 1/5, …, −1/15)이 차례로 놓이고, 줄 아래 흐름 이름표 '1 → 0.667 → 0.867 → … 0.785 쪽으로'. 줄 머리 '차례대로: 약 0.785(π/4)'
//   2번: 아래 줄에 첫 묶음 석 장(1, 1/5, −1/3), 그 아래 '0.867'. 줄 머리 '양수 둘, 음수 하나'
//   3번: 석 장씩 세 묶음이 더 붙고 흐름 이름표 '0.91 → 0.93 → 0.94 … 약 0.96 쪽으로', 줄 머리에 ': 약 0.96'
// 움직임 줄임(정지 그림): 누를 때마다 그 결과가 바로 — 다 누르면 두 줄과 줄 머리 둘, 첫 묶음 곁 '0.867'이 한 장에 있다.
// 자리(rules/shapes.js CARD_ROWS·lineOrderLayout)는 그림에서 잰 책상 윗면 안 — 넓은 화면은 가운데 70%, 폰은 줄 머리를 줄 위에 얹고
// 줄마다 앞 석 장을 카메라(EVENT_FOCUS, x 50%) 가운데 34% 창 안에 모은다(나머지 카드는 오른쪽으로 이어져 화면 밖). 화면 너비가 바뀌면 다시 놓는다.
// 움직임은 translate·opacity(2D)뿐이고, 들어오는 움직임은 fill:'backwards'라 끝나면 CSS(.on)의 자리·옅기 그대로다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { lineOrderLayout, NUMBER_CARD } from '../../rules/shapes.js';

export const NARROW = '(max-width:1023px),(orientation:portrait)';
const DROP_MS = 420;
const STEP_MS = 110; // 카드 한 장씩 놓이는 사이
const TAG_MS = 400;
const [PL, PT, PR, PB] = NUMBER_CARD.paint;

/** 그린 숫자 카드 한 장(그림이 상자에 꼭 차고, 수는 게임 글) — 8장 하숙방 사건이 함께 쓴다 */
export function numberCard(cls, numCls, text, attrs = {}) {
  const img = el('img', { class: 'h8-art', src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' });
  Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
  return el('div', { class: `h8-card ${cls}`, ...attrs }, img, el('span', { class: `h8-num ${numCls}`, text }));
}
/** 상자(그림 %) 놓기 */
export const put = (e, x, y, w, h) => Object.assign(e.style, { left: `${x}%`, top: `${y}%`, ...(w != null ? { width: `${w}%` } : {}), ...(h != null ? { height: `${h}%` } : {}) });

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const rows = [T.top, T.bottom].map((texts, r) => texts.map((t, i) => numberCard('lo-card', 'lo-num', t, { 'data-row': String(r), 'data-i': String(i) })));
  const heads = [0, 1].map((r) => el('span', { class: 'lo-head', 'data-row': String(r), text: T.heads[r === 0 ? 0 : 1] }));
  const flows = T.flow.map((t, r) => el('span', { class: 'lo-flow', 'data-row': String(r), text: t }));
  const first = el('span', { class: 'lo-first', text: T.first });
  const tag = el('p', { class: 'ev-tag on lo-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-line-order ${reduced ? 'still' : 'live'}` }, ...rows.flat(), ...heads, ...flows, first, tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  function place() {
    const narrow = !!mq?.matches;
    const L = lineOrderLayout(narrow);
    node.style.setProperty('--card', String(L.card / 100));
    // 폰: 넷째 카드부터 옅게(앞 석 장만 또렷 — 가장자리에서 반쯤 잘린 카드가 실수처럼 보이지 않게)
    node.querySelectorAll('.h8-card').forEach((c) => {
      const i = Number(c.dataset.i);
      c.classList.toggle('far', narrow && i >= 3);
      c.style.setProperty('--fade', i === 3 ? '.6' : '.25');
    });
    L.rows.forEach((R, r) => {
      rows[r].forEach((c, i) => put(c, R.cards[i], R.y, L.card, L.h));
      put(heads[r], R.head, R.headY);
      heads[r].style.translate = narrow ? '0 -50%' : '-100% -50%';
      put(flows[r], R.flowX, R.flowY);
      flows[r].style.translate = narrow ? '-50% -50%' : '0 -50%';
    });
    put(first, L.first.x, L.first.y);
  }
  place();
  mq?.addEventListener?.('change', place);

  // 누름 n에 놓이는 카드: 1 = 위 줄 여덟 장, 2 = 아래 줄 첫 묶음, 3 = 아래 줄 나머지 아홉 장
  const batch = (n) => (n === 1 ? rows[0] : n === 2 ? rows[1].slice(0, 3) : rows[1].slice(3));
  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    const fresh = [];
    for (let m = 1; m <= n; m++) for (const c of batch(m)) if (!c.classList.contains('on')) { c.classList.add('on'); fresh.push(c); }
    const labels = [];
    const turnOn = (e) => { if (!e.classList.contains('on')) { e.classList.add('on'); labels.push(e); } };
    turnOn(heads[0]);
    turnOn(flows[0]);
    if (n >= 2) { turnOn(heads[1]); turnOn(first); }
    if (n >= 3) { turnOn(flows[1]); heads[1].textContent = T.heads[2]; }
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    // 카드가 위에서 한 장씩 책상에 내려앉고, 이름표가 뒤따른다(3번: 묶음 사이를 조금 더 띄움)
    fresh.forEach((c, i) => {
      const delay = i * STEP_MS + (n === 3 ? Math.floor(i / 3) * 160 : 0);
      anims.add(c.animate([{ translate: '0 -70%', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: DROP_MS, delay, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' }));
    });
    const after = (fresh.length - 1) * STEP_MS + DROP_MS + (n === 3 ? 320 : 0);
    labels.forEach((e) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: after, fill: 'backwards' })));
    if (n === 3) anims.add(heads[1].animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: TAG_MS, delay: after, fill: 'backwards' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'card');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); },
  };
}
