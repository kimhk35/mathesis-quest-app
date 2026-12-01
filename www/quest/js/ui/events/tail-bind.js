// 「고르게 묶기」(대본 09-베를린 wei-boss): 밤의 강의실 — 같은 칠판 그림(ev-saw-board)을 2D filter: brightness로 어둡게 한 사본 위에
// 셈해서 그린 물결 셋(fx-saw-3)이 솟아 있다(「쌓이는 물결」과 같은 자리). 단계형 세 번(바이어슈트라스의 대사 한 줄에 누름 하나):
//   1번: 금박 띠(곡선 ±1/4 — fx-gold-leaf를 셈한 모양 tailBand(420, 1/4)로 오림)가 온 폭에 한꺼번에(옅음 → 진함) 감긴다 — '물결 3개 뒤: 어디서나 1/4 이하'
//   2번: 띠가 곡선 쪽으로 줄어들며 실 굵기로 — '10개 뒤: 1/512 이하'
//   3번: 둘레 빛까지 걷혀 더 가늘고 더 밝은 실 — '20개 뒤: 1/524288 이하'
//   실(2·3번)은 물결 조각 그대로를 가림막(mask)으로 쓴 금박 결이라 곡선 모양은 셈한 그대로다(오린 띠는 촘촘한 물결 때문에 두께 바닥이 약 0.5라 실이 못 된다).
// 움직임 줄임(정지 그림): 처음엔 첫 줄의 곡선만, 다 누르면 같은 곡선 세 줄(두꺼운 띠 · 실 · 더 가는 실)과 이름표 셋. 〔그림〕 끝이 코시의 말 뒤라, 사건이 끝나도 그림과 마지막 모습이 남는다.
// 움직임은 opacity·clip-path(같은 꼭짓점 수의 띠 사이)·filter(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { artUrl } from '../art.js';
import { NARROW, put } from './line-order.js';
import { putBox, sawImg } from './saw-grow.js';
import { TAIL_BIND as B, SAW_FRAME, polygonClip, sawPlate, sawSpan, tailBand } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const WRAP_MS = 1100;
const THIN_MS = 1000;
const TAG_MS = 380;
const BAND = polygonClip(tailBand(B.cols, B.pad));
const CORE = polygonClip(tailBand(B.cols, 0)); // 띠가 줄어드는 끝(곡선을 겨우 감싼 모양) — 꼭짓점 수가 같아 이어서 변한다
const HALF = B.half[0]; // 띠까지 든 곡선 상자의 세로 반폭

/** 묶음 k(1 = 띠, 2 = 실, 3 = 더 가는 실): 곡선 상자(x 0~2, 세로 ±2)와 그 안에서 조각 판 크기로 넘치는 금박 */
function bind(k) {
  const leaf = leafSheet('tb-leaf', k === 1 ? BAND : 'none', { pos: ['30% 40%', '60% 30%', '45% 70%'][k - 1] });
  leaf.style.removeProperty('--light'); // 밝기는 CSS(단계마다)
  if (k > 1) { // 가림막도 그린 조각(fx-saw-3) 그대로
    const m = `url("${artUrl('fx-saw-3')}")`;
    leaf.style.webkitMaskImage = m;
    leaf.style.maskImage = m;
  }
  const bw = 2 * SAW_FRAME.unit;
  const bh = 2 * HALF * SAW_FRAME.one;
  put(leaf, (-SAW_FRAME.x0 / bw) * 100, (-(SAW_FRAME.y0 - HALF * SAW_FRAME.one) / bh) * 100, (SAW_FRAME.w / bw) * 100, (SAW_FRAME.h / bh) * 100);
  return el('div', { class: 'tb-bind', 'data-k': String(k) }, leaf);
}

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const night = el('img', { class: 'to-night', src: artUrl('ev-saw-board'), alt: '', decoding: 'async', draggable: 'false' });
  night.style.setProperty('--night', String(B.night));
  // 움직임: 묶음 셋(한 번에 하나) 위에 곡선 조각, 곡선 상자(.tb-span — 보임 시험이 재는 빈 상자)
  const binds = [1, 2, 3].map(bind);
  const wave = sawImg('tb-wave', 'fx-saw-3');
  const span = el('div', { class: 'tb-span' });
  const live = el('div', { class: 'tb-live' }, binds[0], wave, binds[1], binds[2], span);
  const label = el('span', { class: 'tb-label' });
  // 정지 그림: 줄 셋(곡선 + 그 묶음)과 이름표 셋
  const rows = [1, 2, 3].map((k) => {
    const b = bind(k);
    if (k > 1) b.classList.add('on'); // 둘째·셋째 줄의 묶음은 줄과 함께 보인다(첫 줄은 곡선이 먼저 보이고 띠는 누름 1에)
    const w = sawImg('tb-wave', 'fx-saw-3');
    return { b, w, s: el('div', { class: 'tb-span' }), k };
  });
  const rowNodes = rows.map(({ b, w, s, k }) => el('div', { class: 'tb-row', 'data-k': String(k) }, ...(k === 1 ? [b, w] : [w, b]), s));
  const rowLabels = T.live.map((t, i) => el('span', { class: 'tb-row-label', 'data-k': String(i + 1), text: t }));
  const tag = el('p', { class: 'ev-tag on tb-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-tail-bind ${reduced ? 'still' : 'live'}` }, night, ...(reduced ? [...rowNodes, ...rowLabels] : [live, label]), tag);
  rowNodes[0].classList.add('on'); // 누르기 전: 밤의 칠판에 솟은 톱니(곡선)만
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  function place() {
    const m = mq?.matches ? 'narrow' : 'wide';
    const P = B.live[m];
    putBox(wave, sawPlate(P.c, P.s));
    putBox(span, sawSpan(P.c, P.s, HALF));
    binds.forEach((b) => putBox(b, sawSpan(P.c, P.s, HALF)));
    put(label, (P.c[0] / W) * 100, (P.labels[0] / H) * 100);
    const R = B.rows[m];
    rows.forEach(({ b, w, s }, i) => {
      const c = [R.x, R.y[i]];
      putBox(w, sawPlate(c, R.s));
      putBox(b, sawSpan(c, R.s, HALF));
      putBox(s, sawSpan(c, R.s, B.half[i]));
    });
    rowLabels.forEach((l, i) => {
      l.classList.toggle('mid', m === 'narrow');
      put(l, ((R.lx ?? R.x) / W) * 100, ((R.labels?.[i] ?? R.y[i]) / H) * 100);
    });
  }
  place();
  mq?.addEventListener?.('change', place);

  function show(n, animate) {
    anims.finishAll();
    const prev = binds.findIndex((b) => b.classList.contains('on'));
    node.dataset.n = String(n);
    binds.forEach((b, i) => b.classList.toggle('on', i === n - 1));
    label.textContent = T.live[n - 1];
    label.classList.add('on');
    rowNodes.forEach((r, i) => r.classList.toggle('on', i < n));
    rows[0].b.classList.add('on');
    rowLabels.forEach((l, i) => l.classList.toggle('on', i < n));
    tag.textContent = T.heads[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const now = binds[n - 1];
    const fade = (e, ms, delay) => anims.add(e.animate([{ opacity: 0 }, { opacity: getComputedStyle(e).opacity }], { duration: ms, delay, easing: 'ease-out', fill: 'backwards' }));
    if (n === 1) fade(now, WRAP_MS, 0); // 온 폭에 한꺼번에: 옅음 → 진함
    else {
      if (prev === 0) { // 띠가 곡선으로 줄어들며 옅어진다(실은 그 뒤에 드러난다)
        anims.add(binds[0].animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: THIN_MS, easing: 'linear' }));
        anims.add(binds[0].firstChild.animate([{ clipPath: BAND }, { clipPath: CORE, offset: 0.75 }, { clipPath: CORE }], { duration: THIN_MS, easing: 'ease-in-out' }));
      } else if (prev > 0) anims.add(binds[prev].animate([{ opacity: 1 }, { opacity: 0 }], { duration: THIN_MS * 0.7, easing: 'ease-in' }));
      fade(now, THIN_MS * 0.6, prev === 0 ? THIN_MS * 0.5 : 0);
      // 묶이는 순간 실이 온 폭에서 한꺼번에 빛난다
      const lit = getComputedStyle(now.firstChild).filter;
      anims.add(now.firstChild.animate([{ filter: `${lit} brightness(1.7)` }, { filter: lit }], { duration: 700, delay: THIN_MS * 0.6, easing: 'ease-out', fill: 'backwards' }));
    }
    fade(label, TAG_MS, n === 1 ? WRAP_MS * 0.7 : THIN_MS);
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
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); },
  };
}
