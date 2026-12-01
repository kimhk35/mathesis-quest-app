// 「순서 고정」(대본 08-괴팅겐-리만 rie-boss): 밤의 하숙방 — 같은 책상 그림(ev-line-order)을 2D filter: brightness로 어둡게 한 사본을 깐다.
// 처음엔 그림자가 흩뿌린 마다바의 카드(fx-number-card 일곱 장, 2D로 돌려 흩뜨림)가 책상 위에 흩어져 있다. 단계형 세 번(대사 한 줄에 누름 하나):
//   1번: 카드가 한 줄로 서고, 금실(fx-gold-thread를 줄 길이에 맞춰 늘이고 양 끝을 잘라 냄)이 왼쪽부터 카드 위쪽을 차례로 꿰며 지나간다
//        — 줄 머리 'π/4(이 차례로만)', 이름표 '이 차례로는 π/4 하나'
//   2번: 위 줄 카드에서 부호가 떨어진 사본이 가운데 줄로 내려앉는다(1, 1/3, 1/5, …) — '끝없이 자람', '10장 2.13 · 100장 3.28 · 1000장 4.44 — 끝없이'
//   3번: 생각 조각(금박 그림 fx-gold-leaf를 조각 모양으로 오려 빛냄 — 7장 dir-stone 그림 없이)이 빛나고 아래 줄 1, 1/2, 1/4, …가 선다
//        — '2(순서와 상관없이)', '부호를 떼도 2 — 어떻게 섞어도 2'
// 움직임 줄임(정지 그림): 누를 때마다 결과가 바로 — 다 누르면 세 줄 쌓기와 줄 머리 셋. 〔사건〕 끝 뒤 해설 두 줄 동안에도 그림(사건 겹)이 남는다(stage.js).
// 자리(rules/shapes.js THREAD_ROWS·threadLayout): 넓은 화면은 줄 머리가 줄 왼쪽, 폰은 줄 위 — 줄마다 앞 석 장이 카메라 가운데. 화면 너비가 바뀌면 다시 놓는다.
// 움직임은 left·top·rotate·translate·scale·opacity·clip-path(2D)뿐. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet, watchFit } from './sand-board.js';
import { numberCard, put, NARROW } from './line-order.js';
import { threadLayout, THREAD_ROWS } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const PLATE = { x0: 34, x1: 1468, y: 471 }; // 금실 그림: 실은 가로 34~1468px, 가운데 선 높이 471px(thread-join.js와 같음)
const GATHER_MS = 800;
const THREAD_MS = 900;
const DROP_MS = 520;
const STEP_MS = 90;
const GLOW_MS = 900;
const TAG_MS = 400;
const PIECE_CLIP = 'polygon(40% 0, 100% 24%, 74% 52%, 96% 100%, 44% 80%, 0 94%, 16% 46%)'; // 모난 생각 조각(뾰족한 일곱 꼭짓점 — 깨진 결정 모양)

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const night = el('img', { class: 'to-night', src: artUrl('ev-line-order'), alt: '', decoding: 'async', draggable: 'false' });
  night.style.setProperty('--night', String(THREAD_ROWS.night));
  const rows = T.rows.map((texts, r) => [...texts, T.more].map((t, i) => numberCard('to-card', 'to-num', t, { 'data-row': String(r), 'data-i': String(i) })));
  const heads = T.heads.map((t, r) => el('span', { class: 'to-head', 'data-row': String(r), text: t }));
  const flows = T.flow.map((t, r) => el('span', { class: 'to-flow', 'data-row': String(r), text: t }));
  // 금실 = 줄 높이의 띠 상자(.to-thread, 넘치는 곳은 잘림) 안에 금실 그림 — 띠는 줄 길이만큼, 폰처럼 줄 끝이 화면 밖이면 보이는 그림판 가장자리에서 옅어지며 끝난다
  const threadImg = el('img', { class: 'to-thread-art', src: artUrl('fx-gold-thread'), alt: '', decoding: 'async', draggable: 'false' });
  const thread = el('div', { class: 'to-thread' }, threadImg);
  const leaf = el('div', { class: 'to-piece-leaf' });
  leaf.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  leaf.style.clipPath = PIECE_CLIP;
  const piece = el('div', { class: 'to-piece' }, leaf);
  const tag = el('p', { class: 'ev-tag on to-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-thread-order ${reduced ? 'still' : 'live'}` }, night, ...rows.flat(), thread, piece, ...heads, ...flows, tag);
  rows[0].forEach((c) => c.classList.add('on')); // 흩어진 카드는 처음부터 보인다
  let k = 0;
  let n = 0; // 지금 보이는 단계
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  let L = threadLayout(false);
  // 줄 0 카드: 단계 0이면 흩어진 자리(돌림), 1부터 줄 자리
  const cardAt = (r, i) => (r === 0 && n === 0 ? { x: L.scatter[i].x, y: L.scatter[i].y, rot: L.scatter[i].rot } : { x: L.rows[r].cards[i], y: L.rows[r].y, rot: 0 });
  function place() {
    const narrow = !!mq?.matches;
    L = threadLayout(narrow);
    node.style.setProperty('--card', String(L.card / 100));
    // 폰: 넷째 카드부터 옅게(앞 석 장만 또렷 — 가장자리에서 반쯤 잘린 카드가 실수처럼 보이지 않게)
    node.querySelectorAll('.h8-card').forEach((c) => {
      const i = Number(c.dataset.i);
      c.classList.toggle('far', narrow && i >= 3);
      c.style.setProperty('--fade', i === 3 ? '.6' : '.25');
    });
    rows.forEach((cs, r) => cs.forEach((c, i) => {
      const at = cardAt(r, i);
      put(c, at.x, at.y, L.card, L.h);
      c.style.rotate = `${at.rot}deg`;
    }));
    L.rows.forEach((R, r) => {
      put(heads[r], R.head, R.headY);
      heads[r].style.translate = narrow ? '0 -50%' : '-100% -50%';
      put(flows[r], R.flowX, R.flowY);
      flows[r].style.translate = narrow ? '-50% -50%' : '0 -50%';
    });
    // 금실 그림 판: 실(34~1468px)이 줄 전체(thread.x0~x1)에 오게 늘이고(그림과 같은 3:2라 높이 % = 폭 %), 가운데 선을 thread.y에.
    // 띠 상자는 x0에서 줄 끝(또는 화면에 보이는 그림판 오른쪽 끝 − 1%)까지
    const { x0, x1: full, y, band } = L.thread;
    const s = stage?.getBoundingClientRect?.();
    const seen = s?.width ? ((Math.min(globalThis.innerWidth || s.right, s.right) - s.left) / s.width) * 100 - 1 : 100;
    const x1 = Math.min(full, seen);
    const cw = x1 - x0;
    const tw = (full - x0) / ((PLATE.x1 - PLATE.x0) / W);
    put(thread, x0, y - band / 2, cw, band);
    put(threadImg, ((-(PLATE.x0 / W) * tw) / cw) * 100, ((band / 2 - (PLATE.y / H) * tw) / band) * 100, (tw / cw) * 100, (tw / band) * 100);
    const m = x1 < full ? 'linear-gradient(90deg, #000 88%, transparent)' : 'none';
    thread.style.webkitMaskImage = m;
    thread.style.maskImage = m;
    put(piece, L.piece.x, L.piece.y, L.piece.w, L.piece.h);
  }
  place();
  mq?.addEventListener?.('change', place);
  // 그림판이 자리 잡은 뒤(붙은 다음 그림 틀)와 크기가 바뀔 때 — 금실 띠를 보이는 그림판에 다시 맞춘다
  const unwatch = stage ? watchFit(stage, place) : () => {};

  function show(to, animate) {
    anims.finishAll();
    const from = n;
    const before = rows[0].map((c) => [c.style.left, c.style.top, c.style.rotate]);
    n = to;
    node.dataset.n = String(to);
    place();
    tag.textContent = T.tags[to - 1];
    say(T.tags[to - 1]);
    const fresh = [];
    const on = (e) => { if (!e.classList.contains('on')) { e.classList.add('on'); fresh.push(e); } };
    for (let r = 0; r < to; r++) { rows[r].forEach(on); on(heads[r]); on(flows[r]); }
    if (to >= 1) on(thread);
    if (to >= 3) on(piece);
    if (!animate || reduced) return;
    const fade = (e, delay) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay, fill: 'backwards' }));
    if (from === 0 && to >= 1) {
      // 흩어진 카드가 한 줄로 모이고(돌림이 풀림), 금실이 왼쪽 카드부터 차례로 꿴다
      rows[0].forEach((c, i) => {
        const [l, t, rot] = before[i];
        anims.add(c.animate([{ left: l, top: t, rotate: rot }, { left: c.style.left, top: c.style.top, rotate: c.style.rotate }], { duration: GATHER_MS, delay: i * 40, easing: 'cubic-bezier(.45,.05,.3,1)' }));
      });
      anims.add(thread.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: THREAD_MS, delay: GATHER_MS, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'backwards' }));
      fade(heads[0], GATHER_MS + THREAD_MS * 0.6);
      fade(flows[0], GATHER_MS + THREAD_MS);
    }
    const dropRow = (r, delay0) => {
      // 줄 r의 카드가 위 줄 자리에서 내려앉는다(부호가 떨어진 사본 / 조각이 비춘 새 줄)
      const dy = ((L.rows[r - 1].y - L.rows[r].y) / L.h) * 100;
      rows[r].forEach((c, i) => anims.add(c.animate([{ translate: `0 ${dy}%`, opacity: 0 }, { translate: `0 ${dy * 0.4}%`, opacity: 1, offset: 0.35 }, { translate: '0 0', opacity: 1 }],
        { duration: DROP_MS, delay: delay0 + i * STEP_MS, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' })));
      const after = delay0 + (rows[r].length - 1) * STEP_MS + DROP_MS;
      fade(heads[r], after);
      fade(flows[r], after + 150);
    };
    if (from < 2 && to >= 2) dropRow(1, from === 0 ? GATHER_MS + THREAD_MS : 0);
    if (from < 3 && to >= 3) {
      // 조각이 빛나며(커졌다 가라앉음) 나타나고, 그 빛 아래 새 줄이 선다
      anims.add(piece.animate([{ opacity: 0, scale: '0.4', filter: 'brightness(1)' }, { opacity: 1, scale: '1.25', filter: 'brightness(1.6)', offset: 0.55 }, { opacity: 1, scale: '1', filter: 'brightness(1)' }],
        { duration: GLOW_MS, easing: 'ease-out', fill: 'backwards' }));
      dropRow(2, GLOW_MS * 0.7);
    }
  }

  return {
    node,
    label: (m) => T.acts[Math.min(m, T.acts.length - 1)],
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
    destroy() { unwatch(); anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); },
  };
}
