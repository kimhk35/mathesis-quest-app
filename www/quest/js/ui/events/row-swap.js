// 「줄 바꾸기」(대본 07-파리 dir-stone): 센 강변 책 노점 탁자(ev-row-swap) 위에 끝없는 합 두 줄을 숫자 카드(fx-number-card, 글은 게임이 얹음)로 늘어놓는다 —
// 줄마다 앞 네 장 + '…' 카드, 줄 머리(왼쪽 끝)에 합의 이름표. 단계형 두 번(해설 한 줄에 누름 하나):
//   1번: 윗줄 1, 1/2, 1/4, 1/8 → 1/4, 1, 1/8, 1/2로 자리를 바꾼다 — 머리 '2'는 그대로
//   2번: 아랫줄 1, −1/2, 1/3, −1/4 → 1, −1/2, −1/4, 1/3('양수 하나, 음수 둘')로 — 머리 '약 0.69'가 '약 0.35'로
// 움직임 줄임(정지 그림): 네 줄(윗줄 전·뒤, 아랫줄 전·뒤)을 나란히, 줄 머리마다 '2'·'2'·'약 0.69'·'약 0.35'. 바뀐 줄은 누를 때 나타난다.
// 카드 묶음(머리 + 앞 네 장)은 그림 가운데로 모은다 — 폰(그림 가로 약 35~40%)에서도 머리 이름표와 앞 네 장이 화면 안('…' 카드는 가장자리).
// 자리(rules/shapes.js ROW_SWAP.layout)는 넓은·좁은 화면이 다르다 — 화면 너비가 바뀌면 다시 놓는다.
// 움직임은 left·translate·opacity(2D)뿐. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { ROW_SWAP, NUMBER_CARD } from '../../rules/shapes.js';

const MOVE_MS = 900;
const HEAD_MS = 500;
const [PL, PT, PR, PB] = NUMBER_CARD.paint;
const ASPECT = (PR - PL) / (PB - PT); // 그린 카드의 가로/세로
const NARROW = '(max-width:1023px),(orientation:portrait)';

function card(text, row, v) {
  const img = el('img', { class: 'rw-card-art', src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' });
  Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
  return el('div', { class: 'rw-card', 'data-row': row, 'data-v': v }, img, el('span', { class: 'rw-num', text }));
}

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 2;
  const reduced = reducedMotion();
  const anims = animSet();
  const kind = reduced ? 'still' : 'live';
  // 줄: 움직임이 있으면 두 줄(윗줄·아랫줄 — 카드가 자리를 바꿈), 정지 그림은 네 줄(바꾸기 전·뒤가 따로)
  const SPEC = reduced
    ? [['top', 'before', 0], ['top', 'after', 1], ['bottom', 'before', 2], ['bottom', 'after', 3]]
    : [['top', 'before', 0], ['bottom', 'before', 1]];
  const heads = [T.heads[0], T.heads[0], T.heads[1], T.heads[2]];
  const rows = SPEC.map(([which, when, r]) => {
    const R = ROW_SWAP[which];
    const texts = T[which];
    const cards = R.values.map((_, i) => {
      const c = card(texts[i], String(r), texts[i]);
      c.dataset.slot = String(R[when].indexOf(i));
      return c;
    });
    const more = card(T.more, String(r), T.more);
    more.dataset.slot = '4';
    const head = el('span', { class: 'rw-head', 'data-row': String(r), text: reduced ? heads[r] : which === 'top' ? T.heads[0] : T.heads[1] });
    const row = el('div', { class: 'rw-row', 'data-row': String(r), 'data-which': which, 'data-when': when }, head, ...cards, more);
    return { which, when, r, cards, more, head, row };
  });
  const tag = el('p', { class: 'ev-tag on rw-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-row-swap ${kind}` }, ...rows.map((x) => x.row), tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  // 자리 놓기: 카드 왼쪽 = 묶음 왼쪽 + 머리 칸 + 자리 × (카드 + 틈), 줄 위 끝 = rows[r]
  const mq = globalThis.matchMedia?.(NARROW);
  let L = null;
  const slotX = (s) => L.x0 + L.head + s * (L.card + L.gap);
  function place() {
    const lay = ROW_SWAP.layout[mq?.matches ? 'narrow' : 'wide'][kind];
    const span = lay.head + 4 * lay.card + 3 * lay.gap;
    L = { ...lay, x0: ROW_SWAP.x - span / 2, h: (lay.card * 1.5) / ASPECT };
    node.style.setProperty('--card', String(lay.card / 100));
    rows.forEach(({ r, cards, more, head }, i) => {
      const y = L.rows[reduced ? r : i];
      for (const c of [...cards, more]) Object.assign(c.style, { left: `${slotX(Number(c.dataset.slot))}%`, top: `${y}%`, width: `${L.card}%`, height: `${L.h}%` });
      Object.assign(head.style, { left: `${L.x0}%`, top: `${y + L.h / 2}%`, width: `${L.head - L.gap}%` });
    });
  }
  place();
  mq?.addEventListener?.('change', place);

  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (reduced) {
      // 정지 그림: 바뀐 줄(윗줄 뒤 = 1, 아랫줄 뒤 = 3)이 나타난다
      rows.forEach((x) => x.row.classList.toggle('on', x.when === 'before' || (x.r === 1 && n >= 1) || (x.r === 3 && n >= 2)));
      return;
    }
    const x = rows[n - 1];
    if (!x || x.when !== 'before') return;
    x.when = 'after';
    x.row.dataset.when = 'after';
    const R = ROW_SWAP[x.which];
    x.cards.forEach((c, i) => {
      const from = Number(c.dataset.slot);
      const to = R.after.indexOf(i);
      c.dataset.slot = String(to);
      c.style.left = `${slotX(to)}%`;
      if (!animate || from === to) return;
      // 오른쪽으로 가는 카드는 위로, 왼쪽으로 가는 카드는 아래로 비켜 지나간다(서로 겹치지 않게)
      const hop = to > from ? '-62%' : '62%';
      anims.add(c.animate([{ left: `${slotX(from)}%`, translate: '0 0' }, { translate: `0 ${hop}`, offset: 0.5 }, { left: `${slotX(to)}%`, translate: '0 0' }],
        { duration: MOVE_MS, easing: 'cubic-bezier(.45,.05,.4,1)' }));
    });
    // 아랫줄: 머리 이름표가 '약 0.69'에서 '약 0.35'로 / 윗줄: '2' 그대로(한 번 반짝)
    if (x.which === 'bottom') x.head.textContent = T.heads[2];
    if (animate) anims.add(x.head.animate([{ opacity: 1, scale: '1' }, { opacity: 0.2, scale: '0.9', offset: 0.4 }, { opacity: 1, scale: '1.12', offset: 0.75 }, { opacity: 1, scale: '1' }], { duration: HEAD_MS + MOVE_MS * 0.6, delay: MOVE_MS * 0.4 }));
  }

  // 처음: 움직임이 있으면 두 줄, 정지 그림은 바꾸기 전 두 줄(뒤 줄은 누를 때 나타남)
  rows.forEach((x) => x.row.classList.toggle('on', !reduced || x.when === 'before'));

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'card');
      show(Math.min(k, 2), true);
    },
    finish() {
      anims.finishAll();
      while (k < total) { k += 1; show(Math.min(k, 2), false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); },
  };
}
