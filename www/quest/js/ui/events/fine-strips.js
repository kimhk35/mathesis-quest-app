// 「잘게 자르기」(대본 08-괴팅겐-리만 strip-1): 칠판(ev-fine-strips)에 그린 분필 곡선 y = x²(0부터 1까지) 아래에 그린 띠 조각
// (fx-strips-4 · fx-strips-16 · fx-strips-64 — 아래 띠는 금, 그 위로 튀어나온 위 띠의 끝은 은)을 바꿔 얹는다. 단계형 세 번(리만의 대사 한 줄에 누름 하나):
//   1번: 띠 4개 — 이름표 '아래 0.219 · 위 0.469'
//   2번: 띠 16개 — '아래 0.303 · 위 0.365'
//   3번: 띠 64개 — '아래 0.326 · 위 0.341', 곡선 끝 곁에 금박 점(금박 그림 fx-gold-leaf를 동그랗게 오림)이 빛나며 '1/3'
// 띠 조각은 칠판 그림과 같은 1536×1024 판이라 그대로 겹치면 좌표틀(STRIP_FRAME)에 맞는다. 그린 분필 곡선은 이 틀의 y = x²와 최대 2%쯤 어긋나고,
// 세로 2D 맞춤으로도 1% 아래가 되지 않아(rules/shapes.js stripFit — 1.42%) 띠를 옮기지 않는다(띠는 셈한 모양이 정답 · 사용자 눈 확인 목록).
// 움직임 줄임(정지 그림): 같은 칠판을 잘라 낸 칸(regionView — 그림 자르기, 코드로 그린 곡선 아님) 셋을 위아래로, 칸마다 그 띠와 이름표,
//   맨 아래 '모이는 값 1/3 ≈ 0.333'. 그림판 위 큰 분필 곡선·밑줄은 옆 칠판 결로 덮는다(chalkPatch).
// 폰(그림 가로 약 34~40%만 보임): 곡선 0~1이 그림의 43%라 다 들지 않는다 — 카메라를 곡선 가운데(EVENT_FOCUS)에 두고 그림판을 need만큼 줄인다(fitStage, 2D).
// 움직임은 clip-path 쓸기·opacity·scale(2D)뿐. 들어오는 움직임은 fill:'backwards' — 끝나면 CSS(.on)의 모습 그대로. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { regionView, chalkPatch } from './wave-stack.js';
import { artUrl } from '../art.js';
import { NARROW, put } from './line-order.js';
import { FINE_STRIPS as F, STRIP_IDS } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const SWEEP_MS = 900;
const FADE_MS = 350;
const TAG_MS = 380;
const px = (v, of) => (v / of) * 100;

/**
 * 좁은 화면에서 그림판을 줄여 그림 가로의 need(0~1)가 화면 폭에 들게 한다(그림판 높이를 줄이는 2D 줄임 — quest.css .art-stage.ev-fit).
 * 넓은 화면은 그대로. 되돌리는 함수를 준다(그림이 닫히며 옅어지는 중이면 그대로 둔다 — 튀지 않게).
 */
export function fitStage(stage, need) {
  stage.classList.add('ev-fit');
  stage.style.setProperty('--need', String(need));
  return () => {
    if (stage.closest('.stage-event.off')) return;
    stage.classList.remove('ev-fit');
    stage.style.removeProperty('--need');
  };
}
/**
 * 넓은 화면에서 그림 세로 y0~y1이 대화 상자 위에 다 들게 그림판을 맞춘다(quest.css .art-stage.ev-fit-wide — 그림판을 줄이고 옮기는 2D, 대화 상자가 바뀌면 부드럽게 따라간다).
 * 좁은 화면은 그대로(fitStage와 함께 쓰면 줄인 그림판의 위아래 가만 녹인다). → { undo(): 되돌리기, calm(on): 부드러운 전환을 끄고 바로 끝 자리로(건너뛰기 · 탭 가림) }
 */
export function fitWide(stage, [y0, y1]) {
  stage.classList.add('ev-fit-wide');
  stage.style.setProperty('--y0', String(y0));
  stage.style.setProperty('--y1', String(y1));
  return {
    calm(on) { stage.classList.toggle('ev-calm', on); if (on) stage.getBoundingClientRect(); },
    undo() {
      if (stage.closest('.stage-event.off')) return;
      stage.classList.remove('ev-fit-wide', 'ev-calm');
      stage.style.removeProperty('--y0');
      stage.style.removeProperty('--y1');
    },
  };
}
/** 그림 크기 판(그림판 전체)에 꼭 맞는 조각 그림 */
const fullPiece = (cls, id) => el('img', { class: cls, src: artUrl(id), alt: '', decoding: 'async', draggable: 'false', 'data-strips': id });

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const undoFit = reduced ? () => {} : fitStage(stage, F.need);
  // 움직임: 칠판 칸(liveView — 같은 그림을 잘라 담은 칸) 안에 띠 조각 셋(한 번에 하나)·곡선 상자(보임 시험용 빈 상자)·금박 점.
  //   넓은 화면은 칠판 아래쪽(곡선 0 곁)이 대화 상자 뒤로 숨어서 칸을 0.78배로 줄여 위로 올리고(LIVE.wide), 그림판 위 큰 분필은 칠판 결로 덮는다.
  //   폰은 칸이 제자리 그대로(1배) — 그림판 자체를 줄인다(fitStage).
  const R = F.region;
  const o = [(R[0] + R[2]) / 2, (R[1] + R[3]) / 2];
  const LIVE = { wide: { c: [o[0], F.liveWide.y], s: F.liveWide.s }, narrow: { c: o, s: 1 } };
  const liveView = regionView('fs-live-view', 'ev-fine-strips', R, o, LIVE);
  const strips = STRIP_IDS.map((id) => fullPiece('fs-strips', id));
  const [cx0, cy0, cx1, cy1] = F.curve;
  const curve = el('div', { class: 'fs-curve' });
  put(curve, px(cx0, W), px(cy0, H), px(cx1 - cx0, W), px(cy1 - cy0, H));
  const dot = el('div', { class: 'fs-dot' }, leafSheet('fs-dot-leaf', 'circle(50% at 50% 50%)', { pos: '40% 35%', light: 1.15 }));
  put(dot, px(F.dot.x - F.dot.d / 2, W), px(F.dot.y - F.dot.d / 2, H), px(F.dot.d, W), px(F.dot.d, H));
  liveView.inner.append(...strips, curve, dot);
  const live = el('span', { class: 'fs-label fs-live' });
  const third = el('span', { class: 'fs-label fs-third', text: T.third });
  // 정지 그림: 칸 셋(같은 칠판을 잘라 담은 칸 + 그 띠 조각), 칸마다 이름표, 맨 아래 '모이는 값'
  const rowModes = (i) => Object.fromEntries(['wide', 'narrow'].map((m) => [m, { c: [(F.still[m].x / 100) * W, (F.still[m].y[i] / 100) * H], s: F.still[m].s }]));
  const rows = STRIP_IDS.map((id, i) => {
    const r = regionView('fs-row', 'ev-fine-strips', R, o, rowModes(i));
    r.view.dataset.k = String(i + 1);
    r.inner.append(fullPiece('fs-row-strips', id));
    return r.view;
  });
  const rowLabels = T.still.map((t, i) => el('span', { class: 'fs-label fs-row-label', 'data-k': String(i + 1), text: t }));
  const totalLabel = el('span', { class: 'fs-label fs-total', text: T.total });
  // 그림판 위 큰 분필 곡선·밑줄을 옆 칠판 결로 덮는 조각: 정지 그림은 늘, 움직임은 넓은 화면에서만(칸을 줄여 올렸으므로)
  const pcls = reduced ? 'fs-patch' : 'fs-patch fs-wide';
  const patches = [chalkPatch('ev-fine-strips', F.patch.curve, 13, F.patch.shift.curve, pcls), chalkPatch('ev-fine-strips', F.patch.base, 9, F.patch.shift.base, pcls)];
  const tag = el('p', { class: 'ev-tag on fs-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-fine-strips ${reduced ? 'still' : 'live'}` },
    ...patches, ...(reduced ? rows : [liveView.view]), live, third, ...(reduced ? [...rowLabels, totalLabel] : []), tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  function place() {
    const m = mq?.matches ? 'narrow' : 'wide';
    put(live, ...F.live[m]);
    // '1/3'은 금박 점 왼쪽(칸 안의 점 자리를 화면 너비마다 옮긴 곳)
    const L = LIVE[m];
    const d = [L.c[0] + (F.dot.x - o[0]) * L.s, L.c[1] + (F.dot.y - o[1]) * L.s];
    put(third, px(d[0] - (F.dot.d / 2 + 10) * L.s, W), px(d[1], H));
    const S = F.still[m];
    rowLabels.forEach((l, i) => put(l, S.lx, S.y[i]));
    put(totalLabel, ...S.total);
    totalLabel.classList.toggle('mid', m === 'narrow');
  }
  place();
  mq?.addEventListener?.('change', place);

  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    const prev = strips.findIndex((s) => s.classList.contains('on'));
    strips.forEach((s, i) => s.classList.toggle('on', i === n - 1));
    live.textContent = T.live[n - 1];
    live.classList.add('on');
    for (const e of [dot, third]) e.classList.toggle('on', n >= 3);
    rows.forEach((r, i) => r.classList.toggle('on', i < n));
    rowLabels.forEach((l, i) => l.classList.toggle('on', i < n));
    totalLabel.classList.toggle('on', n >= 3);
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    // 새 띠가 왼쪽(x = 0)에서 오른쪽(x = 1)으로 쓸려 나타나고, 앞 띠는 옅어진다
    if (prev >= 0 && prev !== n - 1) anims.add(strips[prev].animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-out' }));
    const l = px(cx0 - 8, W);
    const r = 100 - px(cx1 + 8, W);
    anims.add(strips[n - 1].animate([{ clipPath: `inset(0 ${100 - l}% 0 ${l}%)` }, { clipPath: `inset(0 ${r}% 0 ${l}%)` }], { duration: SWEEP_MS, delay: FADE_MS * 0.4, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'backwards' }));
    anims.add(live.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: SWEEP_MS * 0.7, fill: 'backwards' }));
    if (n >= 3) {
      anims.add(dot.animate([{ opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1.35, offset: 0.6 }, { opacity: 1, scale: 1 }], { duration: 700, delay: SWEEP_MS, easing: 'ease-out', fill: 'backwards' }));
      anims.add(third.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: SWEEP_MS + 300, fill: 'backwards' }));
    }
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
    destroy() { anims.cancelAll(); mq?.removeEventListener?.('change', place); undoFit(); node.remove(); },
  };
}
