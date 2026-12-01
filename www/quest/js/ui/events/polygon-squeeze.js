// 「원 조이기」(대본 02-시라쿠사 sand-1): 모래판 위 금박 원(점 192개 고리)을 안팎 정다각형이 조인다.
// '변 늘리기'를 누를 때마다 n = 6, 12, 24, 48, 96 — 바깥 다각형(변이 원에 접함)은 엷은 금박 한 장,
// 안쪽 다각형(꼭짓점이 원 위)은 진한 금박 한 장, 원은 밝은 금박 고리. 셋 다 그린 금박을 정확한 꼭짓점으로 자른 것이다.
// 원의 자리: 보이는 모래의 가운데, 반지름 = 그 짧은 변의 40%(바깥 육각형 꼭짓점이 상자의 3.8~96.2% — sand-board.js fitOnSand).
// 이름표는 상자 왼쪽 위 모서리(모래 구석) — 원·다각형과 겹치지 않는다.
import { el, reducedMotion } from '../dom.js';
import { fill } from '../../data/ui-text.js';
import { regularPolygon, polygonClip, ringClip } from '../../rules/shapes.js';
import { fitOnSand, watchFit, leafSheet, animSet } from './sand-board.js';

export const SQUEEZE = { r: 0.4, ring: 0.0065, sides: [6, 12, 24, 48, 96] };
const STEP_MS = 760;
const INNER_LIGHT = 0.97;
const square = (w, h) => { const side = Math.min(w, h); return [side, side]; }; // 보이는 모래 안의 가장 큰 정사각형
const OP = { outer: 0.42, inner: 0.95 }; // 바깥은 엷게, 안쪽은 진하게

export function make({ stage, T, sfx, def, say = () => {} }) {
  const { r, ring, sides } = SQUEEZE;
  const RING_LIGHT = 1.22; // 원: 엷고 밝은 금(채도를 낮춰 안쪽 진한 금박과 구별 — quest.css .ev-circle)
  const ringSheet = leafSheet('ev-circle', ringClip(0.5, 0.5, r + ring, r - ring, 192), { pos: '40% 30%', light: RING_LIGHT });
  const circle = el('div', { class: 'sq-glow' }, ringSheet);
  const polys = el('div', { class: 'sq-polys' });
  const tag = el('p', { class: 'ev-tag sq-tag', 'aria-hidden': 'true' });
  const fit = el('div', { class: 'sb-fit sq-fit' }, polys, circle, tag);
  const node = el('div', { class: 'ev-layer ev-sand ev-squeeze', 'aria-hidden': 'false' }, fit);
  const anims = animSet();
  const stop = watchFit(stage, () => fitOnSand(stage, fit, square));
  fitOnSand(stage, fit, square);

  let count = 0;
  let cur = null; // {outer, inner}

  function show(k, animate) {
    const n = sides[Math.min(k, sides.length) - 1];
    anims.finishAll(); // 빨리 누르면 앞 걸음을 끝내고(옛 모양을 치우고) 다음으로
    const outer = leafSheet('ev-poly outer', polygonClip(regularPolygon(n, 0.5, 0.5, r, false)), { pos: '70% 60%', light: 1.04 });
    const inner = leafSheet('ev-poly inner', polygonClip(regularPolygon(n, 0.5, 0.5, r, true)), { pos: '25% 70%', light: INNER_LIGHT });
    outer.style.opacity = String(OP.outer);
    inner.style.opacity = String(OP.inner);
    const old = cur;
    cur = { outer, inner };
    polys.append(outer, inner);
    tag.textContent = fill(T.tag, { n });
    tag.classList.add('on');
    say(tag.textContent);
    if (!animate || reducedMotion()) { old?.outer.remove(); old?.inner.remove(); return; }
    const ease = 'cubic-bezier(.25,.7,.3,1)';
    // 새 금박: 원 가운데에서 살짝 커지며 내려앉고, 한 번 반짝인다(2D scale·filter·opacity만)
    anims.add(outer.animate([{ opacity: 0, scale: 1.06 }, { opacity: OP.outer, scale: 1 }], { duration: STEP_MS, easing: ease }));
    anims.add(inner.animate([{ opacity: 0, scale: 0.94, filter: 'brightness(1.9)' }, { opacity: OP.inner, scale: 1, filter: `brightness(${INNER_LIGHT})` }], { duration: STEP_MS, easing: ease }));
    anims.add(ringSheet.animate([{ filter: 'brightness(1.9) saturate(.72)' }, { filter: `brightness(${RING_LIGHT}) saturate(.72)` }], { duration: STEP_MS + 300, easing: 'ease-out' }));
    anims.add(tag.animate([{ opacity: 0.2, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 380, easing: 'ease-out' }));
    if (old) {
      for (const e of [old.outer, old.inner]) {
        const a = anims.add(e.animate([{ opacity: e.style.opacity }, { opacity: 0 }], { duration: STEP_MS * 0.8, easing: 'ease-in', fill: 'forwards' }));
        a.finished.then(() => e.remove(), () => e.remove());
      }
    }
  }

  return {
    node,
    label: () => T.act,
    act() {
      if (count >= sides.length) return;
      count += 1;
      sfx('sand');
      show(count, true);
    },
    finish() {
      const n = def?.lines ?? sides.length;
      if (count < n) { count = n; show(count, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { stop(); anims.cancelAll(); node.remove(); },
  };
}
