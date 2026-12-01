// 「선과 정사각형」(대본 10-할레 seen-1): 서재 책상 위 흰 종이(ev-letters-desk)에 세로로 세운 금실 선(fx-gold-thread)과 그 아래 금박 정사각형(fx-gold-leaf를 셈한 네모로 clip-path),
// 점 조각(fx-dot)을 놓는다. 편지 = 그린 편지 묶음 맨 위 장의 손글씨 조각을 오려 종이 왼쪽 위로 옮긴 것(그림을 옮길 뿐, 새로 그리지 않는다).
// 단계형 세 번(칸토어의 대사 한 줄에 누름 하나):
//   1번: 첫 편지가 펴지고, 선 위의 점 0.142857…이 자릿수를 번갈아 나눠 정사각형의 점(0.125…, 0.487…)으로 간다(금실 한 올이 둘을 잇는다) — '0.142857… → (0.125…, 0.487…)'
//   2번: 둘째 편지, 정사각형 위 짝 없는 점 하나가 깜박인다 — '데데킨트: 짝이 없는 점이 있네'
//   3번: 셋째 편지, 짝 없는 점이 사라지고 선과 정사각형 사이에 금실이 촘촘히(LINE_SQUARE.dense — 선 위의 점과 자릿수를 나눈 그 짝) — '고친 짝짓기: 남김없이'
// 움직임 줄임(정지 그림): 누를 때마다 결과가 바로, 이름표는 세 줄로 쌓인다(대본 '정지 그림' 칸 '아래에 이름표 세 줄').
// 자리는 모두 rules/shapes.js(LINE_SQUARE · linePoint · squarePoint · pairOf · splitDigits) — 선은 세로, 정사각형은 그 아래, 모두 그림 가운데 34% 안(넓은 화면도 같은 배치).
// 움직임은 translate·scale·rotate·opacity·filter·clip-path(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { artUrl } from '../art.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { paintedPiece, threadPiece, fromBox, HERE } from './chair-pair.js';
import { DOT_ART, LINE_SQUARE as L, bandClip, dotBox, linePoint, pairOf, polygonClip, squarePoint, threadBetween } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const LETTER_MS = 650; // 편지가 묶음에서 종이로 와서 펴지는 시간
const IN_MS = 500; // 선·정사각형이 놓이는 시간
const MOVE_MS = 900; // 점이 짝으로 가는 시간
const THREAD_MS = 420;
const BLINK_MS = 520;
const DENSE_GAP = 110;
const TAG_MS = 380;

/** 그림(art)의 한 조각을 잘라 낸 사본: 상자 = 자를 둘레 [l, t, r, b](그림 px), 그 안을 poly(그림 px) 모양으로 오린다 */
export function cutPiece(cls, art, poly, attrs = {}) {
  const [l, t] = [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1]))];
  const [r, b] = [Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1]))];
  const e = el('div', { class: cls, ...attrs });
  e.style.backgroundImage = `url("${artUrl(art)}")`;
  e.style.backgroundSize = `${((W / (r - l)) * 100).toFixed(3)}% ${((H / (b - t)) * 100).toFixed(3)}%`;
  e.style.backgroundPosition = `${((l / (W - (r - l))) * 100).toFixed(4)}% ${((t / (H - (b - t))) * 100).toFixed(4)}%`;
  e.style.clipPath = polygonClip(poly.map(([x, y]) => [(x - l) / (r - l), (y - t) / (b - t)]));
  return { e, box: { left: l, top: t, w: r - l, h: b - t } };
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, L.fit);
  // 편지 셋: 같은 손글씨 조각을 종이 왼쪽 위(at)에 k배로, 조금씩 기울여
  const letters = L.letter.at.map(([x, y], i) => {
    const { e, box } = cutPiece('lsq-letter', 'ev-letters-desk', L.letter.clip, { 'data-i': String(i) });
    const k = L.letter.k;
    const to = { left: x - (box.w * k) / 2, top: y - (box.h * k) / 2, w: box.w * k, h: box.h * k };
    putBox(e, to);
    e.style.rotate = `${L.letter.tilt[i]}deg`;
    e.style.zIndex = String(10 + i);
    return { e, from: box, to };
  });
  // 세로 금실 선(아래 0 → 위 1)과 금박 정사각형(옅은 판 + 테두리)
  const line = threadPiece('lsq-line', threadBetween(linePoint(0), linePoint(1)), 10);
  const q = L.square;
  const square = el('div', { class: 'lsq-square' },
    leafSheet('lsq-fill', polygonClip([[0, 0], [1, 0], [1, 1], [0, 1]]), { pos: '30% 40%' }),
    leafSheet('lsq-rim', bandClip([[0, 0], [1, 0], [1, 1], [0, 1]], [[0.035, 0.035], [0.965, 0.035], [0.965, 0.965], [0.035, 0.965]]), { pos: '60% 30%', light: 1.1 }));
  putBox(square, { left: q.left, top: q.top, w: q.size, h: q.size });
  const dot = (cls, p, attrs = {}) => {
    const e = paintedPiece(cls, 'fx-dot', DOT_ART, attrs);
    putBox(e, dotBox(p, L.dot));
    return e;
  };
  const [from, to] = pairOf(L.point);
  const seed = dot('lsq-dot', from, { 'data-at': 'line' }); // 선 위의 점 0.142857…
  const mate = dot('lsq-dot', to, { 'data-at': 'square' }); // 그 짝(0.125…, 0.487…)
  const pair = threadPiece('lsq-pair', threadBetween(from, to), 6);
  const lone = dot('lsq-lone', squarePoint(L.lone));
  const dense = L.dense.map((s, i) => threadPiece('lsq-dense', threadBetween(...pairOf(s)), 5, { 'data-i': String(i) }));
  const labels = [0, 1, 2].map((i) => {
    const e = el('span', { class: 'lsq-label', 'data-i': String(i) });
    put(e, (L.label[0] / W) * 100, ((L.label[1] + (reduced ? i * L.gap : 0)) / H) * 100);
    return e;
  });
  const node = el('div', { class: `ev-layer ev-line-square ${reduced ? 'still' : 'live'}` },
    ...letters.map((x) => x.e), square, line, ...dense, pair, seed, mate, lone, ...labels);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    letters.forEach((x, i) => x.e.classList.toggle('on', n > i));
    for (const e of [line, square, seed, mate, pair]) e.classList.toggle('on', n >= 1);
    lone.classList.toggle('on', n === 2);
    dense.forEach((e) => e.classList.toggle('on', n >= 3));
    labels.forEach((e, i) => {
      const on = reduced ? i < n : i === 0;
      e.classList.toggle('on', on);
      e.textContent = on ? T.live[reduced ? i : n - 1] : '';
    });
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const L0 = letters[n - 1];
    const lt = L.letter.tilt[n - 1];
    anims.add(L0.e.animate([{ ...fromBox(L0.from, L0.to), rotate: '-18deg', opacity: 0.6 }, { ...HERE, scale: '1 0.35', rotate: `${lt}deg`, opacity: 1, offset: 0.6 }, { ...HERE, rotate: `${lt}deg`, opacity: 1 }],
      { duration: LETTER_MS, easing: 'ease-out', fill: 'backwards' }));
    const fade = (e, delay, ms = TAG_MS) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, fill: 'backwards' }));
    if (n === 1 && was === 0) {
      anims.add(line.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: IN_MS, delay: LETTER_MS * 0.6, easing: 'ease-out', fill: 'backwards' }));
      fade(square, LETTER_MS * 0.6, IN_MS);
      fade(seed, LETTER_MS * 0.6 + IN_MS);
      const t0 = LETTER_MS * 0.6 + IN_MS + 200;
      const fb = dotBox(from, L.dot);
      const tb = dotBox(to, L.dot);
      anims.add(mate.animate([{ ...fromBox(fb, tb), opacity: 1 }, { ...HERE, opacity: 1 }], { duration: MOVE_MS, delay: t0, easing: 'cubic-bezier(.4,.1,.35,1)', fill: 'backwards' }));
      anims.add(pair.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: MOVE_MS, delay: t0, easing: 'cubic-bezier(.4,.1,.35,1)', fill: 'backwards' }));
      fade(labels[0], t0 + MOVE_MS);
    } else if (n === 2) {
      anims.add(lone.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0.25, offset: 0.5 }, { opacity: 1, offset: 0.75 }, { opacity: 0.25, offset: 0.88 }, { opacity: 1 }],
        { duration: BLINK_MS * 3, delay: LETTER_MS * 0.6, fill: 'backwards' }));
      fade(labels[0], LETTER_MS * 0.6);
    } else if (n === 3) {
      anims.add(lone.animate([{ opacity: 1, scale: '1' }, { opacity: 0, scale: '0.3' }], { duration: TAG_MS, delay: LETTER_MS * 0.6 }));
      const t0 = LETTER_MS * 0.6 + TAG_MS;
      dense.forEach((e, i) => anims.add(e.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: THREAD_MS, delay: t0 + i * DENSE_GAP, easing: 'ease-out', fill: 'backwards' })));
      fade(labels[0], t0 + dense.length * DENSE_GAP);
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
