// 「점들의 길이」(대본 10-할레 leb-stone): 1902년 낭시 교실 칠판 앞에 세로로 세운 나무 자(ev-measure-rule — 그림에서 잰 MEASURE_RULER, 아래 끝 0 · 위 끝 1).
// 점 조각(fx-dot)을 분수 자리(COVER_DOTS = 1/2 · 1/3 · 2/3 · 1/4 · 3/4 — 한 줄로 세운 차례)에 놓고, 점마다 금박 덮개(fx-gold-leaf를 셈한 네모로 clip-path)를 하나씩 씌운다.
// 덮개 길이 = coverLengths(eps): k번째 점에 eps / 2^(k+1) — 다 이어도 eps. 단계형 세 번(르베그의 대사 한 줄에 누름 하나):
//   1번: 덮개 1/20 · 1/40 · 1/80 … — '덮개를 다 이어도 1/10'
//   2번: 덮개가 더 작아진다(1/200 · 1/400 …) — '다 이어도 1/100'
//   3번: 덮개가 보이지 않을 만큼 줄어든다(점만 남는다) — '얼마든지 작게 — 분수 점 모두의 길이는 0'
// 너무 짧은 덮개(그림 2px 아래)는 2px로 보인다(POINT_LENGTH.min — 그래도 있음을 보이려고). 움직임 줄임(정지 그림): 자 셋을 나란히(가운데는 그린 자 그대로,
// 양옆은 그 자를 잘라 낸 세로 사본 — 9장 line-cut과 같은 길) — 덮개 1/10 · 1/100 · 0, 누를 때마다 하나씩, 자마다 이름표(대본 '정지 그림' 칸).
// 자는 세로(9장 line-cut 교훈), 자리는 모두 rules/shapes.js(MEASURE_RULER · rulerY · coverBox · coverLengths · POINT_LENGTH) — 그림 가운데 34% 안.
// 움직임은 scale·opacity(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { paintedPiece } from './chair-pair.js';
import { cutPiece } from './line-square.js';
import { COVER_DOTS, DOT_ART, MEASURE_RULER as R, POINT_LENGTH as P, coverBox, coverLengths, dotBox, polygonClip, rulerY } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const DOT_MS = 380;
const DOT_GAP = 140;
const COVER_MS = 520;
const COVER_GAP = 160;
const TAG_MS = 380;
const RULER = [[R.left, R.top], [R.right, R.top], [R.right, R.bottom], [R.left, R.bottom]];

/** 자 한 벌(가로 x): 사본 자(copy일 때) · 점 · 덮개 · 이름표 */
function column(x, copy, i) {
  const wood = copy ? cutPiece('plg-wood', 'ev-measure-rule', RULER, { 'data-k': String(i) }) : null;
  if (wood) putBox(wood.e, { ...wood.box, left: x - (R.right - R.left) / 2 });
  const dots = COVER_DOTS.map((v, j) => {
    const e = paintedPiece('plg-dot', 'fx-dot', DOT_ART, { 'data-k': String(i), 'data-j': String(j) });
    putBox(e, dotBox([x, rulerY(v)], P.dot));
    return e;
  });
  const covers = COVER_DOTS.map((_, j) => el('div', { class: 'plg-cover', 'data-k': String(i), 'data-j': String(j) },
    leafSheet('', polygonClip([[0, 0], [1, 0], [1, 1], [0, 1]]), { pos: `${30 + j * 9}% 45%` })));
  const label = el('span', { class: 'plg-label', 'data-k': String(i) });
  put(label, (x / W) * 100, (P.label / H) * 100);
  const nodes = [...(wood ? [wood.e] : []), ...dots, ...covers, label];
  return { x, wood: wood?.e ?? null, dots, covers, label, nodes };
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, P.fit);
  const sets = reduced ? P.still.map((x, i) => column(x, x !== R.x, i)) : [column(R.x, false, 0)];
  const node = el('div', { class: `ev-layer ev-point-length ${reduced ? 'still' : 'live'}` }, ...sets.flatMap((s) => s.nodes));
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  /** 한 벌을 덮개 합 eps의 모습으로(0 = 덮개 없음) */
  function state(s, eps, text) {
    const L = coverLengths(eps, COVER_DOTS.length);
    s.wood?.classList.add('on');
    s.dots.forEach((d) => d.classList.add('on'));
    s.covers.forEach((c, j) => {
      c.classList.toggle('on', eps > 0);
      putBox(c, coverBox(s.x, COVER_DOTS[j], eps > 0 ? L[j] : 0));
    });
    s.label.classList.add('on');
    s.label.textContent = text;
  }
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    const before = sets[0].covers.map((c) => c.getBoundingClientRect().height);
    if (reduced) sets.forEach((s, i) => { if (i < n) state(s, P.eps[i], T.still[i]); });
    else state(sets[0], P.eps[n - 1], T.live[n - 1]);
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const s = sets[0];
    const fade = (e, delay) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay, fill: 'backwards' }));
    if (n === 1 && was === 0) {
      s.dots.forEach((d, j) => anims.add(d.animate([{ opacity: 0, scale: '0.3' }, { opacity: 1, scale: '1' }], { duration: DOT_MS, delay: j * DOT_GAP, easing: 'ease-out', fill: 'backwards' })));
      const t0 = DOT_MS + COVER_DOTS.length * DOT_GAP;
      s.covers.forEach((c, j) => anims.add(c.animate([{ opacity: 0, scale: '1.6 4' }, { opacity: 1, scale: '1 1' }], { duration: COVER_MS, delay: t0 + j * COVER_GAP, easing: 'ease-out', fill: 'backwards' })));
      fade(s.label, t0 + COVER_DOTS.length * COVER_GAP);
    } else {
      // 덮개가 지난 길이에서 줄어든다(3번은 0까지 — 끝에는 보이지 않는다)
      s.covers.forEach((c, j) => {
        const now = c.getBoundingClientRect().height || 1;
        const from = before[j] ? before[j] / now : 1;
        if (n === 3) anims.add(c.animate([{ opacity: 1, scale: `1 ${from}` }, { opacity: 0, scale: '0.6 0' }], { duration: COVER_MS * 1.4, delay: j * COVER_GAP, easing: 'ease-in' }));
        else anims.add(c.animate([{ scale: `1 ${from}` }, { scale: '1 1' }], { duration: COVER_MS * 1.4, delay: j * COVER_GAP, easing: 'ease-in-out', fill: 'backwards' }));
      });
      fade(s.label, COVER_MS);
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
