// 「한 칼에 자른 선」(대본 09-베를린 ded-stone): 브라운슈바이크의 서재 — 책상 위에 세로로 세운 긴 나무 자(ev-cut-line, 그림에서 잰 CUT_RULER: 아래 끝 0, 위 끝 2)에
// 금실(fx-gold-thread를 자 길이에 맞춰 세운 것)을 얹어 선으로 삼고, 종이칼(fx-knife, 날끝이 왼쪽)이 오른쪽에서 들어온다. 단계형 세 번(데데킨트의 대사 한 줄에 누름 하나):
//   1번: 칼이 √2 자리로 들어오고 금실이 그 자리에서 짧게 빈다 — '분수만 있는 선: 1.414… 자리 — 빈틈'
//   2번: 빈 자리에 금박 점(원으로 오림)이 채워진다 — '다 채운 선: 칼끝에 점 하나'
//   3번: 칼이 1 자리로 옮겨 가고, 1/2 · 3/4 · 7/8의 작은 금박 점이 아래에서 차례로, 끝에 1의 점 — '칼끝의 점: 1'
// 움직임 줄임(정지 그림): 자 셋(가운데는 그린 자 그대로, 양옆은 그 자를 잘라 낸 세로 사본)을 나란히 — 빈틈 · 채움 · 1. 누를 때마다 하나씩 자른다. 이름표는 칼 아래(폰은 자 아래).
// 넓은 화면은 자의 두 끝이 다 들게 그림판을 조금 줄인다(fitWide — 사건 앞에 이미 떠 있던 그림이라 부드럽게). 금실이 나뭇결에 묻히지 않게 자의 사본을 2D filter로 어둡게 깐다(자 모양 그대로). 자리는 모두 rules/shapes.js(cutY · halvesUp · knifeBox)에서.
// 움직임은 translate·opacity·scale·clip-path(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { artUrl } from '../art.js';
import { NARROW, put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { CUT_ROPE, CUT_RULER as R, CUTS, KNIFE, LINE_CUT as L, cutY, halvesUp, knifeBox, ropeBox } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const IN_MS = 800; // 칼이 들어오는 시간
const GAP_MS = 350;
const DOT_MS = 450;
const TAG_MS = 380;
const RW = R.right - R.left;
const RH = R.bottom - R.top;
const ups = [1, 2, 3].map(halvesUp);
const yPct = (v) => (cutY(v, R) / H) * 100; // 그림판 안의 세로(%)

/** 그린 자를 잘라 낸 세로 사본(그림의 자 자리를 바탕으로) */
function wood(cls) {
  const e = el('div', { class: cls });
  e.style.backgroundImage = `url("${artUrl('ev-cut-line')}")`;
  e.style.backgroundSize = `${((W / RW) * 100).toFixed(3)}% ${((H / RH) * 100).toFixed(3)}%`;
  put(e, (R.left / W) * 100, (R.top / H) * 100, (RW / W) * 100, (RH / H) * 100);
  e.style.backgroundPosition = `${((R.left / (W - RW)) * 100).toFixed(4)}% ${((R.top / (H - RH)) * 100).toFixed(4)}%`;
  return e;
}
/** 금실 반쪽(위·아래): 자 길이에 맞춰 세운 금실 조각을 가는 띠로 잘라 보인다 */
function rope(side) {
  const { k } = ropeBox(R);
  const img = el('img', { class: 'lnc-thread', src: artUrl('fx-gold-thread'), alt: '', decoding: 'sync', draggable: 'false' });
  const thick = 0.42; // 세로(굵기) 배율 — 실의 굵은 빛만
  // 돌리는 축 = 고른 토막의 왼쪽 끝(x0, y) → 자의 아래 가운데(눈금 0). 자리는 그림판 크기의 %(가는 상자의 %로 놓으면 소수 픽셀이 몇 백 배로 커진다)
  Object.assign(img.style, {
    width: `${k * 100}%`, height: `${thick * 100}%`,
    left: `${((R.x - CUT_ROPE.x0 * k) / W) * 100}%`, top: `${((R.bottom - CUT_ROPE.y * thick) / H) * 100}%`,
    transformOrigin: `${(CUT_ROPE.x0 / CUT_ROPE.w) * 100}% ${(CUT_ROPE.y / CUT_ROPE.h) * 100}%`,
  });
  return el('div', { class: `lnc-rope ${side}` }, img); // 그림판 크기 — 보이는 가는 띠는 clip-path(clips)
}
function dot(cls, v, d) {
  const e = el('div', { class: cls, 'data-v': String(v) }, leafSheet('', 'circle(50%)', { pos: '40% 35%' }));
  put(e, (R.x / W) * 100, yPct(v), (d / W) * 100, (d / H) * 100);
  return e;
}
/** 자 한 벌(그림판 크기의 판 — 정지 그림의 양옆 자는 판째 옮긴다): 어둡게 깐 자 · 금실 두 반쪽 · 빈틈 상자(보임 시험이 재는 빈 상자) · 점들. copy면 자 자체의 사본도 */
function column(copy) {
  const up = rope('up');
  const down = rope('down');
  const gap = el('div', { class: 'lnc-gap' });
  put(gap, (R.left / W) * 100, yPct(CUTS[0]), (RW / W) * 100, (L.gap / H) * 100);
  const root = dot('lnc-dot root', CUTS[0], L.dot);
  const one = dot('lnc-dot one', 1, L.dot);
  const halves = ups.map((v) => dot('lnc-half', v, L.half));
  const node = el('div', { class: 'lnc-col' }, ...(copy ? [wood('lnc-wood')] : []), wood('lnc-shade'), up, down, gap, ...halves, root, one);
  return { node, up, down, gap, root, one, halves };
}
/** 금실 두 반쪽의 잘라 보이기: 자리 v에서 open(0~1)만큼 빈다. 이어졌을 때(0)는 조금 겹쳐 실금이 비치지 않는다 */
const clips = (v, open) => {
  const g = (((L.gap / 2) * open - L.lap * (1 - open)) * 100) / H;
  const [l, r] = [((R.x - L.rope) / W) * 100, 100 - ((R.x + L.rope) / W) * 100].map((p) => `${p.toFixed(3)}%`);
  const [t, b] = [(R.top / H) * 100, 100 - (R.bottom / H) * 100].map((p) => `${p.toFixed(3)}%`);
  return [`inset(${t} ${r} ${(100 - yPct(v) + g).toFixed(3)}% ${l})`, `inset(${(yPct(v) + g).toFixed(3)}% ${r} ${b} ${l})`];
};

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const wide = fitWide(stage, L.fit);
  const reduced = reducedMotion();
  const anims = animSet();
  const count = reduced ? 3 : 1;
  // 한 벌 = 자 + 칼 + 이름표. 움직임은 한 벌(그린 자 위), 정지 그림은 세 벌
  const sets = Array.from({ length: count }, (_, i) => {
    const col = column(reduced && i !== 1);
    const knife = el('img', { class: 'lnc-knife', src: artUrl('fx-knife'), alt: '', decoding: 'sync', draggable: 'false' });
    const tip = el('div', { class: 'lnc-tip' }); // 칼끝(보임 시험이 재는 빈 상자)
    const label = el('span', { class: 'lnc-label' });
    const ticks = T.halves.map((t, j) => el('span', { class: 'lnc-half-label', 'data-v': String(ups[j]), text: t }));
    [col.up.style.clipPath, col.down.style.clipPath] = clips(CUTS[0], 0);
    for (const e of [col.node, knife, tip, label]) e.dataset.k = String(i + 1);
    return { ...col, col: col.node, knife, tip, label, ticks };
  });
  const node = el('div', { class: `ev-layer ev-line-cut ${reduced ? 'still' : 'live'}` },
    ...sets.map((s) => s.col), ...sets.flatMap((s) => [s.knife, s.tip]), ...sets.flatMap((s) => [...s.ticks, s.label]));
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  const mode = () => (mq?.matches ? 'narrow' : 'wide');
  let cutAt = CUTS[0]; // 움직임: 칼이 지금 있는 자리
  function place() {
    const m = mode();
    const P = reduced ? L.still[m] : L.live[m];
    sets.forEach((s, i) => {
      const x = reduced ? P.x[i] : R.x;
      const v = reduced ? CUTS[i] : cutAt;
      const y = cutY(v, R);
      putBox(s.col, { left: x - R.x, top: 0, w: W, h: H });
      putBox(s.knife, knifeBox([x, y], P.k));
      putBox(s.tip, { left: x + L.off - 2, top: y - 8, w: 40, h: 16 });
      const under = P.labelY != null;
      s.label.classList.toggle('under', under);
      if (under) put(s.label, (x / W) * 100, (P.labelY / H) * 100);
      else put(s.label, ((x + P.label[0]) / W) * 100, ((y + P.label[1]) / H) * 100);
      s.ticks.forEach((t, j) => put(t, ((x - RW / 2 - 8) / W) * 100, (cutY(ups[j], R) / H) * 100));
    });
  }
  place();
  mq?.addEventListener?.('change', place);

  // 한 벌을 단계 n의 모습으로: 1 = 빈틈, 2 = 채움, 3 = 1
  function state(s, n) {
    const open = n === 1 ? 1 : 0;
    [s.up.style.clipPath, s.down.style.clipPath] = clips(n === 3 ? 1 : CUTS[0], open);
    s.gap.style.top = `${yPct(CUTS[n - 1])}%`;
    s.root.classList.toggle('on', n === 2);
    s.one.classList.toggle('on', n === 3);
    [...s.halves, ...s.ticks].forEach((e) => e.classList.toggle('on', n === 3));
    s.knife.classList.add('on');
    s.label.textContent = T.live[n - 1];
    s.label.classList.add('on');
  }
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    node.dataset.n = String(n);
    const from = cutAt;
    cutAt = CUTS[n - 1];
    place();
    if (reduced) sets.forEach((s, i) => { if (i < n) state(s, i + 1); });
    else state(sets[0], n);
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const s = sets[0];
    const fade = (e, delay, ms = TAG_MS) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, fill: 'backwards' }));
    const pop = (e, delay) => anims.add(e.animate([{ opacity: 0, scale: '.2' }, { opacity: 1, scale: '1.25', offset: 0.6 }, { opacity: 1, scale: '1' }], { duration: DOT_MS, delay, easing: 'ease-out', fill: 'backwards' }));
    const split = (a, b, delay) => [s.up, s.down].forEach((h, i) => anims.add(h.animate([{ clipPath: a[i] }, { clipPath: b[i] }], { duration: GAP_MS, delay, easing: 'ease-out', fill: 'backwards' })));
    if (n === 1) {
      anims.add(s.knife.animate([{ opacity: 0, translate: '34% 0' }, { opacity: 1, translate: '20% 0', offset: 0.35 }, { opacity: 1, translate: '0 0' }], { duration: IN_MS, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'backwards' }));
      split(clips(CUTS[0], 0), clips(CUTS[0], 1), IN_MS * 0.8);
      fade(s.label, IN_MS + GAP_MS * 0.6);
    } else if (n === 2) {
      pop(s.root, 120);
      split(clips(CUTS[0], 1), clips(CUTS[0], 0), 120 + DOT_MS * 0.5);
      fade(s.label, DOT_MS + 150);
    } else {
      // 칼이 뒤로 물러나 1 자리로 내려가고, 작은 점 셋이 아래에서 차례로 — 칼이 들어오며 1의 점
      const dy = `${((cutY(from, R) - cutY(1, R)) / (KNIFE.size * L.live[mode()].k)) * 100}%`;
      const back = '16%';
      anims.add(s.knife.animate([{ translate: `0 ${dy}` }, { translate: `${back} ${dy}`, offset: 0.25 }, { translate: `${back} 0`, offset: 0.6 }, { translate: `${back} 0`, offset: 0.75 }, { translate: '0 0' }], { duration: IN_MS * 2.4, easing: 'ease-in-out' }));
      anims.add(s.root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-in' }));
      s.halves.forEach((h, i) => { pop(h, 350 + i * 420); fade(s.ticks[i], 450 + i * 420); });
      pop(s.one, IN_MS * 2.4 - 100);
      fade(s.label, IN_MS * 2.4 + 200);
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
    destroy() { anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); wide.undo(); },
  };
}
