// 「삼각형 채우기」(대본 02-시라쿠사 sand-2): 모래판 위 포물선 활꼴(엷은 금박 + 밝은 금박 테두리)에
// '삼각형 넣기'를 누를 때마다 『포물선의 구적』의 삼각형을 진한 금박으로 더한다 — level 0~3, 1·2·4·8개(넓이는 1, 1/4, 1/16, 1/64).
// 모든 모양은 그린 금박(fx-gold-leaf)을 rules/shapes.js의 정확한 꼭짓점(포물선 위 점)으로 자른 것이다.
import { el, reducedMotion } from '../dom.js';
import { fill } from '../../data/ui-text.js';
import { parabolaTriangles, parabolaSegment, insetPolygon, polygonClip, bandClip } from '../../rules/shapes.js';
import { fitOnSand, watchFit, leafSheet, animSet, SHEETS } from './sand-board.js';

// 단계마다 같은 금박의 빛깔을 달리한다(선 없이 구별): 0 = 짙은 호박빛, 1 = 맑은 금, 2 = 엷고 밝은 금, 3 = 붉은 구릿빛.
// 활꼴 바탕(.ev-segment)은 어느 단계보다 엷고 하얗게.
export const TRIFILL = {
  levels: 4, rim: 0.016,
  tints: ['brightness(.74) saturate(1.45) sepia(.12) hue-rotate(-8deg)', 'brightness(1) saturate(1.05)', 'brightness(1.35) saturate(.8)', 'brightness(.85) saturate(1.35) hue-rotate(-12deg)'],
};
const SEGMENT_TINT = 'brightness(1.5) saturate(.45)';
const OP = { segment: 0.3, tri: 0.97 };
const NEW_MS = 1200; // 새로 넣은 단계의 반짝임이 남는 시간(다음 누름이면 바로 꺼짐)
const STEP_MS = 680;
const STAGGER = 90;

// 활꼴 상자: 가로 2 : 세로 1. 보이는 모래 가운데보다 조금 위(아래에 이름표 자리)
const size = (w, h) => { const bh = Math.min(h * 0.74, (w * 0.92) / 2); return [bh * 2, bh]; };
const place = (V, bw, bh) => [V.l + (V.w - bw) / 2, V.t + (V.h - bh) * 0.3];

export function make({ stage, T, clock, sfx, def, say = () => {} }) {
  const { levels, rim, tints } = TRIFILL;
  const seg = parabolaSegment(120);
  const segment = leafSheet('ev-segment', polygonClip(seg), { pos: '50% 40%', light: 1.05 });
  segment.style.opacity = String(OP.segment);
  segment.style.filter = SEGMENT_TINT;
  const edge = leafSheet('ev-segment-rim', bandClip(seg, insetPolygon(seg, rim, 2, 1)), { pos: '20% 80%', light: 1.4 });
  const tris = el('div', { class: 'tf-tris' });
  const tag = el('p', { class: 'ev-tag tf-tag', 'aria-hidden': 'true' });
  const shapes = el('div', { class: 'tf-shapes' }, segment, tris, el('div', { class: 'tf-glow' }, edge));
  const fit = el('div', { class: 'sb-fit tf-fit' }, shapes, tag);
  const node = el('div', { class: 'ev-layer ev-sand ev-trifill', 'aria-hidden': 'false' }, fit);
  const anims = animSet();
  const stop = watchFit(stage, () => fitOnSand(stage, fit, size, place));
  fitOnSand(stage, fit, size, place);

  let count = 0; // 넣은 단계 수(0~4)
  let unglow = null; // 새 단계 반짝임 끄기 예약(멈출 수 있는 사건 시계)
  const dim = () => { unglow?.(); unglow = null; tris.querySelectorAll('.tf-cell.new').forEach((c) => c.classList.remove('new')); };

  function addLevel(level, animate) {
    parabolaTriangles(level).forEach((t, i) => {
      const [pos] = SHEETS[(level * 3 + i) % SHEETS.length];
      const tint = tints[level % tints.length];
      const tri = leafSheet(`ev-tri lv${level}`, polygonClip(t), { pos });
      tri.style.opacity = String(OP.tri);
      tri.style.filter = tint;
      const cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
      const cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
      tri.style.transformOrigin = `${(cx * 100).toFixed(2)}% ${(cy * 100).toFixed(2)}%`;
      // 삼각형마다 제 모양을 따르는 얇은 그늘(감싼 겹의 filter drop-shadow) — 붙어 있는 조각이 한 장씩 구별된다
      tris.append(el('div', { class: `tf-cell new lv${level}` }, tri));
      if (!animate) return;
      // 틈 속에서 작게 반짝이며 자라 제자리를 채운다(2D scale·filter·opacity만). 여럿이면 왼쪽부터 차례로.
      anims.add(tri.animate([
        { opacity: 0, scale: 0.3, filter: `${tint} brightness(2.2)` },
        { opacity: OP.tri, scale: 1.04, filter: `${tint} brightness(1.5)`, offset: 0.6 },
        { opacity: OP.tri, scale: 1, filter: `${tint} brightness(1)` },
      ], { duration: STEP_MS, delay: i * STAGGER, easing: 'cubic-bezier(.25,.7,.3,1)', fill: 'backwards' }));
    });
  }

  function show(k, animate) {
    const n = 2 ** (k - 1);
    tag.textContent = fill(T.tag, { n, sum: T.sums?.[k - 1] ?? '' });
    tag.classList.add('on');
    say(tag.textContent);
    if (animate) {
      anims.add(edge.animate([{ filter: 'brightness(2)' }, { filter: 'brightness(1.4)' }], { duration: STEP_MS + n * STAGGER, easing: 'ease-out' }));
      anims.add(tag.animate([{ opacity: 0.2, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: 'ease-out' }));
    }
  }

  return {
    node,
    label: () => T.act,
    act() {
      if (count >= levels) return;
      anims.finishAll(); // 빨리 누르면 앞 삼각형을 다 놓고 다음으로
      dim();
      count += 1;
      sfx('sand');
      const animate = !reducedMotion();
      addLevel(count - 1, animate);
      show(count, animate);
      unglow = clock?.after(NEW_MS, () => { unglow = null; dim(); }) ?? null;
    },
    finish() {
      const n = Math.min(def?.lines ?? levels, levels);
      if (count >= n) return;
      anims.finishAll();
      dim();
      while (count < n) { addLevel(count, false); count += 1; }
      show(count, false);
      dim(); // 건너뛰면 반짝임 없이 마지막 모양
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { unglow?.(); stop(); anims.cancelAll(); node.remove(); },
  };
}
