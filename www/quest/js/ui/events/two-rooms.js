// 「같은 강의, 두 방」(대본 09-베를린 sun-1): 위는 강의실 책상, 아래는 서재 책상인 그림(ev-two-rooms)에 그린 쪽지(fx-lecture-slip)를 눕혀 놓는다.
// 단계형 세 번(코발렙스카야·바이어슈트라스의 대사 한 줄에 누름 하나):
//   처음: 두 책상 한가운데 쪽지 묶음(강의실 여섯 · 서재 셋)
//   1번: 강의실에 여섯 장, 서재에 첫째·셋째·여섯째 — 둘째·넷째·다섯째 자리는 빈 자국. 이름표 '강의실 6 · 서재 3'
//   2번: 강의실의 둘째·넷째·다섯째가 빛나고, 베낀 금빛 쪽지 셋이 그 자리에서 서재의 빈 자리로 미끄러져 내려온다(아직 조금 비뚤다, 이름표는 걷힌다)
//   3번: 새 셋이 줄을 맞춘다 — 두 책상에 여섯 장씩 같은 차례, '강의실 6 · 서재 6'
// 움직임 줄임(정지 그림): 누를 때마다 그 결과가 바로. 빈 자국은 같은 쪽지 조각을 어둡고 흐리게 한 것(2D filter).
// 자리는 모두 rules/shapes.js(slipSpots · slipPile — 그림에서 잰 책상 면 안, 두 줄 세 장씩 그림 가운데 34% 안). 넓은 화면은 두 책상이 대화 상자 위에 다 들게 그림판을 맞춘다(fitWide).
//   폰은 그림 세로가 대화 상자 위에 다 들고 여섯 장이 화면 폭(34.6%) 안이라 그림판을 더 줄이지 않는다.
// 움직임은 translate·scale·rotate·opacity·filter(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { artUrl } from '../art.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { SLIP, SLIP_HAVE, SLIP_MISSING, TWO_ROOMS as R, slipImg, slipPile, slipSpots } from '../../rules/shapes.js';

const DEAL_MS = 620; // 묶음에서 제자리로
const GAP_MS = 70;
const LIT_MS = 450; // 강의실 쪽지가 밝아지는 시간
const SLIDE_MS = 1250; // 베낀 쪽지가 내려오는 시간
const NEXT_MS = 260; // 한 장씩의 사이
const TAG_MS = 380;

/** 쪽지 한 장: 상자 = 눕힌 쪽지의 칠해진 범위(q), 그 안에 돌리고 눕힌 조각 그림 */
function slip(cls, q, data) {
  const I = slipImg(q);
  const art = el('img', { class: 'tr-art', src: artUrl('fx-lecture-slip'), alt: '', decoding: 'sync', draggable: 'false' });
  put(art, (I.left / q.w) * 100, (I.top / q.h) * 100, (I.size / q.w) * 100, (I.size / q.h) * 100);
  art.style.transformOrigin = I.origin.map((v) => `${(v * 100).toFixed(3)}%`).join(' ');
  art.style.transform = `scaleY(${SLIP.flat}) rotate(${SLIP.tilt + q.turn}deg)`;
  const e = el('div', { class: cls, ...data }, art);
  at(e, q);
  return e;
}
const at = (e, q) => putBox(e, { left: q.x - q.w / 2, top: q.y - q.h / 2, w: q.w, h: q.h });
/** 자리 q에 놓인 쪽지를 자리 p에서 온 것처럼 보이게 하는 { translate, scale }(q 상자의 %) */
const from = (p, q) => ({ translate: `${((p.x - q.x) / q.w) * 100}% ${((p.y - q.y) / q.h) * 100}%`, scale: String(p.w / q.w) });
const HERE = { translate: '0% 0%', scale: '1' };

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, R.fit);
  const spots = [slipSpots(0), slipSpots(1)];
  const piles = [slipPile(0), slipPile(1)];
  const one = (room, i, cls = '') => ({ room, i, q: spots[room][i - 1], p: piles[room][i - 1], e: slip(`tr-slip${cls}`, spots[room][i - 1], { 'data-room': String(room), 'data-i': String(i) }) });
  const own = [...[1, 2, 3, 4, 5, 6].map((i) => one(0, i)), ...SLIP_HAVE.map((i) => one(1, i))];
  const copies = SLIP_MISSING.map((i) => one(1, i, ' new'));
  const gaps = SLIP_MISSING.map((i) => slip('tr-gap', spots[1][i - 1], { 'data-i': String(i) }));
  const label = el('span', { class: 'tr-label' });
  put(label, (R.label[0] / 1536) * 100, (R.label[1] / 1024) * 100);
  const node = el('div', { class: `ev-layer ev-two-rooms ${reduced ? 'still' : 'live'}` }, ...gaps, ...own.map((s) => s.e), ...copies.map((s) => s.e), label);
  own.forEach((s) => { s.e.classList.add('on'); at(s.e, s.p); }); // 누르기 전: 책상 한가운데 묶음
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    const skew = getComputedStyle(copies[0].e).rotate; // 줄 맞추기 앞의 비뚠 각(quest.css .askew 한 곳에)
    node.dataset.n = String(n);
    own.forEach((s) => {
      at(s.e, s.q);
      s.e.classList.toggle('lit', n === 2 && s.room === 0 && SLIP_MISSING.includes(s.i));
    });
    gaps.forEach((g) => g.classList.toggle('on', n === 1));
    copies.forEach((s) => { s.e.classList.toggle('on', n >= 2); s.e.classList.toggle('askew', n === 2); });
    label.classList.toggle('on', n !== 2);
    if (n !== 2) label.textContent = T.live[n === 1 ? 0 : 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const fade = (e, delay, ms = TAG_MS) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, fill: 'backwards' }));
    if (n === 1 && was === 0) {
      own.forEach((s, j) => anims.add(s.e.animate([from(s.p, s.q), HERE], { duration: DEAL_MS, delay: (j % 6) * GAP_MS, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' })));
      const end = DEAL_MS + 5 * GAP_MS;
      gaps.forEach((g) => fade(g, end - 150));
      fade(label, end);
    } else if (n === 2) {
      own.filter((s) => s.e.classList.contains('lit')).forEach((s) => {
        const lit = [s.e, s.e.firstChild].map((e) => getComputedStyle(e).filter);
        s.e.classList.remove('lit');
        const dim = [s.e, s.e.firstChild].map((e) => getComputedStyle(e).filter);
        s.e.classList.add('lit');
        [s.e, s.e.firstChild].forEach((e, j) => anims.add(e.animate([{ filter: dim[j] }, { filter: lit[j] }], { duration: LIT_MS, easing: 'ease-out' })));
      });
      copies.forEach((s, j) => {
        const t = { duration: SLIDE_MS, delay: LIT_MS * 0.8 + j * NEXT_MS, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'backwards' };
        const start = from(spots[0][s.i - 1], s.q);
        anims.add(s.e.animate([{ ...start, rotate: '0deg' }, { ...HERE, rotate: getComputedStyle(s.e).rotate }], t));
        anims.add(s.e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1 }], t));
        anims.add(gaps[j].animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], t));
      });
      anims.add(label.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-in' }));
    } else if (n === 3) {
      copies.forEach((s, j) => anims.add(s.e.animate([{ rotate: skew, scale: '1' }, { rotate: '-1deg', scale: '1.05', offset: 0.6 }, { rotate: '0deg', scale: '1' }], { duration: 700, delay: j * 120, easing: 'ease-in-out', fill: 'backwards' })));
      fade(label, 800);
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
