// 「짝수 짝짓기」(대본 10-할레 can-2): 어두워진 서재 책상(ev-number-cards) 위에 그린 수 카드(fx-num-card)를 위아래로 길게 쌓은 두 기둥으로 놓는다
// (왼쪽 자연수 n · 오른쪽 짝수 2n — 수는 게임이 얹는 글). 단계형 세 번(칸토어의 대사 한 줄에 누름 하나):
//   1번: 1·2·3과 2·4·6이 놓이고 같은 줄끼리 금실(fx-gold-thread)로 이어진다 — '1↔2 · 2↔4 · 3↔6'
//   2번: 4↔8, 5↔10이 더 이어지고 두 기둥 끝에 '…' 카드 — '어떤 수 n에도 짝 2n'
//   3번: 오른쪽 기둥(짝수) 전체가 빛난다 — '남는 짝수 없음 · 남는 자연수 없음'
// 움직임 줄임(정지 그림): 누를 때마다 결과가 바로, 마지막 이름표는 대본 '정지 그림' 칸('n ↔ 2n · 남는 것 없음').
// 자리는 모두 rules/shapes.js(EVEN_PAIR · cardSpot · evenPairs — 두 기둥이 그림 가운데 34% 안, 대본 '폰' 칸 배치를 넓은 화면에서도 그대로). 넓은 화면은 fitWide.
// 움직임은 translate·opacity·filter·clip-path(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { paintedPiece, threadPiece } from './chair-pair.js';
import { CARD_ART, EVEN_PAIR as E, cardSpot, evenPairs, threadBetween } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const DEAL_MS = 460; // 카드 한 장이 놓이는 시간
const GAP_MS = 160; // 줄마다의 사이
const THREAD_MS = 380;
const LIT_MS = 520;
const TAG_MS = 380;
const FIRST = 3; // 첫 누름에 놓이는 줄 수

export function make({ T, sfx, def, say = () => {}, stage }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, E.fit);
  const pairs = evenPairs(E.rows);
  const cards = [0, 1].map((col) => Array.from({ length: E.rows + 1 }, (_, i) => {
    const s = cardSpot(col, i);
    const text = i < E.rows ? String(pairs[i][col]) : T.more;
    const c = paintedPiece('ep-card', 'fx-num-card', CARD_ART, { 'data-col': String(col), 'data-i': String(i) });
    c.append(el('span', { class: `ep-num${i < E.rows ? '' : ' more'}`, text }));
    putBox(c, { left: s.x - s.w / 2, top: s.y - s.h / 2, w: s.w, h: s.h });
    return c;
  }));
  // 금실: 같은 줄의 두 카드 사이(가로로 짧게)
  const threads = pairs.map((_, i) => {
    const [a, b] = [cardSpot(0, i), cardSpot(1, i)];
    return threadPiece('ep-thread', threadBetween([a.x + a.w / 2 + 3, a.y], [b.x - b.w / 2 - 3, b.y]), 10, { 'data-i': String(i) });
  });
  const label = el('span', { class: 'ep-label' });
  put(label, (E.label[0] / W) * 100, (E.label[1] / H) * 100);
  const node = el('div', { class: `ev-layer ev-even-pair ${reduced ? 'still' : 'live'}` }, ...threads, ...cards.flat(), label);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const rowsAt = (n) => (n >= 2 ? E.rows + 1 : n >= 1 ? FIRST : 0); // 보이는 카드 줄 수('…' 포함)
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    const shown = rowsAt(n);
    cards.forEach((col, c) => col.forEach((e, i) => { e.classList.toggle('on', i < shown); e.classList.toggle('lit', c === 1 && n >= 3); }));
    threads.forEach((t, i) => t.classList.toggle('on', i < Math.min(shown, E.rows)));
    label.classList.toggle('on', n >= 1);
    label.textContent = reduced && n === total ? T.still : T.live[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const from = rowsAt(was);
    const fade = (e, delay, ms = TAG_MS) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, fill: 'backwards' }));
    for (let i = from; i < shown; i++) {
      const t0 = (i - from) * GAP_MS;
      cards.forEach((col, c) => anims.add(col[i].animate([{ opacity: 0, translate: `${c ? 30 : -30}% -10%` }, { opacity: 1, translate: '0% 0%' }], { duration: DEAL_MS, delay: t0, easing: 'ease-out', fill: 'backwards' })));
      if (i < E.rows) anims.add(threads[i].animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: THREAD_MS, delay: t0 + DEAL_MS, easing: 'ease-out', fill: 'backwards' }));
    }
    if (n >= 3 && was < 3) {
      cards[1].forEach((e, i) => {
        const lit = getComputedStyle(e).filter;
        e.classList.remove('lit');
        const dim = getComputedStyle(e).filter;
        e.classList.add('lit');
        anims.add(e.animate([{ filter: dim }, { filter: lit }], { duration: LIT_MS, delay: i * 90, easing: 'ease-out', fill: 'backwards' }));
      });
    }
    fade(label, n >= 3 ? LIT_MS : (shown - from) * GAP_MS + DEAL_MS);
  }

  return {
    node,
    label: (i) => T.acts[Math.min(i, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
      wide.calm(true);
    },
    end() {},
    pause() { anims.pause(); wide.calm(true); },
    resume() { anims.resume(); wide.calm(false); },
    destroy() { anims.cancelAll(); node.remove(); wide.undo(); },
  };
}
