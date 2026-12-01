// 「쌓이는 물결」(대본 09-베를린 wei-1): 강의실의 빈 칠판(ev-saw-board) 위에 셈해서 그린 물결 조각(fx-saw-1 · fx-saw-2 · fx-saw-3 —
// f(x) = cos πx + ½cos 13πx + ¼cos 169πx의 앞 하나·둘·셋, x 0~2)을 바꿔 얹는다. 단계형 세 번(바이어슈트라스의 대사 한 줄에 누름 하나):
//   1번: 물결 하나 — 이름표 '높이 1 · 가파름 3.1'
//   2번: 둘을 더한 꼴 — '+ 높이 1/2 · 가파름 20.4'
//   3번: 셋을 더한 꼴 — '+ 높이 1/4 · 가파름 132.7'과 '높이를 다 더해도 2를 못 넘음'
// 움직임 줄임(정지 그림): 세 꼴을 위아래 세 줄로 쌓고 줄마다 이름표(넓은 화면은 줄 오른쪽, 폰은 줄 아래). 누를 때마다 한 줄씩.
// 자리(rules/shapes.js SAW_GROW·sawPlate·sawSpan)는 그림에서 잰 칠판 안쪽(SAW_BOARD) — 넓은 화면은 세로 −2~2가 대화 상자 위에 다 들게 줄여 올리고,
// 폰은 곡선 한 바퀴를 그림 가로의 33%로(카메라 EVENT_FOCUS 가운데). 화면 너비가 바뀌면 다시 놓는다.
// 움직임은 clip-path 쓸기·opacity(2D)뿐, 들어오는 움직임은 fill:'backwards' — 끝나면 CSS(.on)의 모습 그대로. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { artUrl } from '../art.js';
import { NARROW, put } from './line-order.js';
import { SAW_FRAME, SAW_GROW as G, SAW_IDS, sawPlate, sawSpan } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const SWEEP_MS = 1100; // 새 물결이 왼쪽(x = 0)에서 오른쪽(x = 2)으로 그려져 나타나는 시간
const FADE_MS = 450;
const TAG_MS = 380;
/** 그림 px 상자를 그림판의 %로 놓기 */
export const putBox = (e, b) => put(e, (b.left / W) * 100, (b.top / H) * 100, (b.w / W) * 100, (b.h / H) * 100);
/** 셈해서 그린 물결 조각 하나(판 1920×1280) */
export const sawImg = (cls, id) => el('img', { class: cls, src: artUrl(id), alt: '', decoding: 'sync', draggable: 'false', 'data-saw': id }); // 큰 판이라 누른 뒤에야 풀리면 한 박자 늦게 뜬다 → sync
// 판에서 곡선이 있는 가로(x 0~2)의 양 끝(%) — 선의 둥근 끝이 잘리지 않게 조금 넓게
const L0 = ((SAW_FRAME.x0 - 24) / SAW_FRAME.w) * 100;
const R0 = 100 - ((SAW_FRAME.x0 + 2 * SAW_FRAME.unit + 24) / SAW_FRAME.w) * 100;

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  // 움직임: 같은 자리에 조각 셋(한 번에 하나), 곡선 상자(.sg-span — 보임 시험이 재는 빈 상자), 이름표 둘
  const waves = SAW_IDS.map((id) => sawImg('sg-wave', id));
  const span = el('div', { class: 'sg-span' });
  const live = el('div', { class: 'sg-live' }, ...waves, span);
  const label = el('span', { class: 'sg-label' });
  const sum = el('span', { class: 'sg-label sg-total', text: T.total });
  // 정지 그림: 줄 셋과 이름표 셋
  const rows = SAW_IDS.map((id, i) => el('div', { class: 'sg-row', 'data-k': String(i + 1) }, sawImg('sg-row-wave', id), el('div', { class: 'sg-span' })));
  const rowLabels = T.still.map((t, i) => el('span', { class: 'sg-row-label', 'data-k': String(i + 1), text: t }));
  const tag = el('p', { class: 'ev-tag on sg-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-saw-grow ${reduced ? 'still' : 'live'}` }, ...(reduced ? [...rows, ...rowLabels] : [live, label, sum]), tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  function place() {
    const m = mq?.matches ? 'narrow' : 'wide';
    const P = G.live[m];
    waves.forEach((w) => putBox(w, sawPlate(P.c, P.s)));
    putBox(span, sawSpan(P.c, P.s, G.half[2]));
    [label, sum].forEach((e, i) => put(e, (P.c[0] / W) * 100, (P.labels[i] / H) * 100));
    const R = G.rows[m];
    rows.forEach((r, i) => {
      const c = [R.x, R.y[i]];
      putBox(r.children[0], sawPlate(c, R.s));
      putBox(r.children[1], sawSpan(c, R.s, G.half[i]));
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
    node.dataset.n = String(n);
    const prev = waves.findIndex((w) => w.classList.contains('on'));
    waves.forEach((w, i) => w.classList.toggle('on', i === n - 1));
    label.textContent = T.live[n - 1];
    label.classList.add('on');
    sum.classList.toggle('on', n >= 3);
    rows.forEach((r, i) => r.classList.toggle('on', i < n));
    rowLabels.forEach((l, i) => l.classList.toggle('on', i < n));
    tag.textContent = T.heads[n - 1]; // 위 띠는 짧게(폰에서 곡선을 안 가리게) — 다 적은 글은 화면 읽기로
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    // 앞 물결은 옅어지고, 새 물결이 왼쪽 끝에서 오른쪽 끝으로 그려져 나간다(잘라 보이기만 — 2D)
    if (prev >= 0 && prev !== n - 1) anims.add(waves[prev].animate([{ opacity: 1 }, { opacity: 0 }], { duration: SWEEP_MS * 0.8, easing: 'ease-in' }));
    anims.add(waves[n - 1].animate([{ clipPath: `inset(0 ${100 - L0}% 0 ${L0}%)` }, { clipPath: `inset(0 ${R0}% 0 ${L0}%)` }], { duration: SWEEP_MS, delay: FADE_MS * 0.4, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'backwards' }));
    const fade = (e, delay) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay, fill: 'backwards' }));
    fade(label, SWEEP_MS * 0.8);
    if (n >= 3) fade(sum, SWEEP_MS + 350);
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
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
