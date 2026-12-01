// 「의자와 사람」(대본 10-할레 can-1): 빈 세미나 방(ev-chair-room)에 그린 의자(fx-chair) 일곱과 손님 실루엣(fx-guest) 여섯을 놓는다.
// 단계형 세 번(칸토어의 대사 한 줄에 누름 하나):
//   1번: 문가에 손님 무리, 마루에 의자 일곱(세로 두 줄 4 + 3) — '세지 않고 견주기'
//   2번: 손님이 하나씩 의자(CHAIR_PAIR.seats)로 가 앉고, 앉을 때마다 금실(fx-gold-thread) 짧은 한 올이 그 손님과 제 의자를 잇는다(seatThread — 의자마다 제 자리 안이라 엇갈리지 않는다) — '사람 하나에 의자 하나'
//   3번: 남은 의자 하나가 빈 채 빛난다 — '빈 의자 하나 — 의자가 더 많다'
// 움직임 줄임(정지 그림): 누를 때마다 결과가 바로, 마지막 이름표는 대본 '정지 그림' 칸('사람 하나에 의자 하나 · 빈 의자 하나').
// 자리는 모두 rules/shapes.js(CHAIR_PAIR — 그림 가운데 34% 안, 대본 '폰' 칸의 세로 두 줄을 넓은 화면에서도 그대로). 넓은 화면은 문가~맨 아래 의자가 대화 상자 위에 다 들게 그림판을 맞춘다(fitWide).
// 앉은 손님 = 같은 실루엣을 허리 아래만 clip-path로 가린 것(그린 조각 그대로). 금실은 그린 금실 조각을 두 점 사이에 늘여 돌린 것(threadBetween, 2D rotate).
// 움직임은 translate·scale·opacity·filter·clip-path(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { artUrl } from '../art.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { CHAIR_ART, CHAIR_PAIR as C, GUEST_ART, SEATED_CUT, THREAD, chairBox, guestBox, seatThread, seatedBox, threadBetween } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const IN_MS = 600; // 무리와 의자가 놓이는 시간
const GAP_MS = 80;
const THREAD_MS = 420; // 금실이 뻗는 시간
const WALK_MS = 900; // 손님이 의자까지
const NEXT_MS = 520; // 손님 하나씩의 사이
const LIT_MS = 700;
const TAG_MS = 380;

/** 그린 조각 하나: 상자 = 조각 그림의 칠해진 범위(A.paint), 그 안에 그림 전체를 맞춰 넣는다 */
export function paintedPiece(cls, id, A, attrs = {}) {
  const [l, t, r, b] = A.paint;
  const img = el('img', { class: 'p10-art', src: artUrl(id), alt: '', decoding: 'sync', draggable: 'false' });
  Object.assign(img.style, { width: `${(A.w / (r - l)) * 100}%`, height: `${(A.h / (b - t)) * 100}%`, left: `${(-l / (r - l)) * 100}%`, top: `${(-t / (b - t)) * 100}%` });
  return el('div', { class: cls, ...attrs }, img);
}
/** 금실 한 올(T = threadBetween): 상자 = 칠해진 실의 띠(길이 T.len, 굵기 thick 그림 px), 시작점을 축으로 T.angle만큼 돌린다. 바탕 = 그린 금실 조각 */
export function threadPiece(cls, T, thick, attrs = {}) {
  const e = el('div', { class: cls, ...attrs });
  const pw = THREAD.x1 - THREAD.x0;
  const ph = THREAD.y1 - THREAD.y0;
  e.style.backgroundImage = `url("${artUrl('fx-gold-thread')}")`;
  e.style.backgroundSize = `${((THREAD.w / pw) * 100).toFixed(3)}% ${((THREAD.h / ph) * 100).toFixed(3)}%`;
  e.style.backgroundPosition = `${((THREAD.x0 / (THREAD.w - pw)) * 100).toFixed(4)}% ${((THREAD.y0 / (THREAD.h - ph)) * 100).toFixed(4)}%`;
  putBox(e, { left: T.x, top: T.y - thick / 2, w: T.len, h: thick });
  e.style.transformOrigin = '0 50%';
  e.style.rotate = `${T.angle}deg`;
  return e;
}
/** 상자 q에 놓인 것을 상자 p에서 온 것처럼 보이게 하는 { translate, scale }(가운데 기준, q 상자의 %) */
export const fromBox = (p, q) => ({ translate: `${((p.left + p.w / 2 - q.left - q.w / 2) / q.w) * 100}% ${((p.top + p.h / 2 - q.top - q.h / 2) / q.h) * 100}%`, scale: String(p.w / q.w) });
export const HERE = { translate: '0% 0%', scale: '1' };

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, C.fit);
  const chairs = C.chairs.map((c, i) => {
    const e = paintedPiece('chp-chair', 'fx-chair', CHAIR_ART, { 'data-i': String(i) });
    putBox(e, chairBox(c));
    e.style.zIndex = String(Math.round(c.y));
    return e;
  });
  const door = C.guests.map(guestBox);
  const seat = C.seats.map((c) => seatedBox(C.chairs[c]));
  const guests = C.guests.map((g, i) => paintedPiece('chp-guest', 'fx-guest', GUEST_ART, { 'data-i': String(i) }));
  // 금실: 앉은 손님의 가슴께에서 그 의자 오른쪽 끝까지 짧은 한 올 — 손님과 의자 위(z)에
  const threads = C.seats.map((c, i) => {
    const t = threadPiece('chp-thread', threadBetween(...seatThread(C.chairs[c])), 7, { 'data-i': String(i) });
    t.style.zIndex = String(Math.round(C.chairs[c].y + 2));
    return t;
  });
  const label = el('span', { class: 'chp-label' });
  put(label, (C.label[0] / W) * 100, (C.label[1] / H) * 100);
  const node = el('div', { class: `ev-layer ev-chair-pair ${reduced ? 'still' : 'live'}` }, ...threads, ...chairs, ...guests, label);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function sitAt(i, sat) {
    const e = guests[i];
    putBox(e, sat ? seat[i] : door[i]);
    e.classList.toggle('sat', sat);
    e.style.clipPath = sat ? `inset(0 0 ${(SEATED_CUT * 100).toFixed(3)}% 0)` : '';
    e.style.zIndex = String(Math.round(sat ? C.chairs[C.seats[i]].y + 1 : C.guests[i].y));
  }
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    chairs.forEach((c) => c.classList.toggle('on', n >= 1));
    guests.forEach((g, i) => { g.classList.toggle('on', n >= 1); sitAt(i, n >= 2); });
    threads.forEach((t) => t.classList.toggle('on', n >= 2));
    chairs[C.empty].classList.toggle('lit', n >= 3);
    label.classList.toggle('on', n >= 1);
    label.textContent = reduced && n === total ? T.still : T.live[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const fade = (e, delay, ms = TAG_MS) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, fill: 'backwards' }));
    fade(label, n === 2 ? NEXT_MS * 5 + WALK_MS : n === 1 ? IN_MS : LIT_MS * 0.5);
    if (n === 1 && was === 0) {
      chairs.forEach((c, j) => anims.add(c.animate([{ opacity: 0, translate: '0% -12%' }, { opacity: 1, translate: '0% 0%' }], { duration: IN_MS, delay: j * GAP_MS, easing: 'ease-out', fill: 'backwards' })));
      guests.forEach((g, j) => anims.add(g.animate([{ opacity: 0, scale: '0.92' }, { opacity: 1, scale: '1' }], { duration: IN_MS, delay: 200 + j * GAP_MS, easing: 'ease-out', fill: 'backwards' })));
    } else if (n === 2) {
      guests.forEach((g, i) => {
        const t0 = i * NEXT_MS;
        const cut = g.style.clipPath;
        anims.add(g.animate([{ ...fromBox(door[i], seat[i]), clipPath: 'inset(0 0 0% 0)' }, { ...HERE, clipPath: 'inset(0 0 0% 0)', offset: 0.8 }, { ...HERE, clipPath: cut }],
          { duration: WALK_MS, delay: t0, easing: 'cubic-bezier(.4,.1,.35,1)', fill: 'backwards' }));
        // 앉는 순간 금실이 손님에게서 의자로 뻗는다
        anims.add(threads[i].animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: THREAD_MS, delay: t0 + WALK_MS * 0.9, easing: 'ease-out', fill: 'backwards' }));
      });
    } else if (n === 3) {
      const e = chairs[C.empty];
      const lit = getComputedStyle(e).filter;
      e.classList.remove('lit');
      const dim = getComputedStyle(e).filter;
      e.classList.add('lit');
      anims.add(e.animate([{ filter: dim }, { filter: lit, offset: 0.5 }, { filter: dim, offset: 0.7 }, { filter: lit }], { duration: LIT_MS * 1.6, easing: 'ease-in-out' }));
    }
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
