// 「약속의 과녁」(대본 07-파리 cau-3): 과녁 가까이 그림(ev-promise-target)의 가운데 금박 점(1) 둘레에 그린 화살(fx-arrow) 넷 —
// 0.9 · 0.99 · 0.999 · 0.9999 — 이 서로 다른 쪽에서 날아와 꽂혀 있다. 단계형 세 번(대사 한 줄에 누름 하나):
//   1번: 오려 낸 금박 원(fx-gold-ring)이 1 둘레에 내려앉는다 — '거리 0.1'. 첫 화살은 테두리 위('안'이 아님), 둘째부터 금빛으로 밝다.
//   2번: 그림이 1 둘레로 10배 2D 확대(원·화살 크기는 그대로) — '거리 0.01', 첫 화살은 화면 밖으로 밀려나고 둘째는 테두리 위, 셋째부터 밝다.
//   3번: 다시 10배 — '거리 0.001', 넷째가 원 안. 그림 아래 글 줄 '거리 0.1 → 둘째부터 · 0.01 → 셋째부터 · 0.001 → 넷째부터'.
// 누름 p에서 화살 k의 촉과 1 사이 = r × 10^(p − k)(rules/shapes.js promiseOffsets) — 확대가 거리를 10배씩 키운다.
// 1 둘레 가운데는 그림에서 잰 PROMISE_CENTER(세로 약 43%) — 확대해도 가운데 고정. 폰 카메라도 그 점(EVENT_FOCUS), 원과 화살은 그 창 안.
// 움직임은 scale·left·top·opacity(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { arrowPiece } from './near-target.js';
import { ARROW, RING, PROMISE, PROMISE_CENTER, promiseOffsets } from '../../rules/shapes.js';

const ZOOM_MS = 1100;
const RING_MS = 700;
const { x: CX, y: CY } = PROMISE_CENTER;
const H = PROMISE.len * 1.5 * (ARROW.box[1] / ARROW.box[0]);
const rad = (a) => (a * Math.PI) / 180;
/** 화살 k가 촉에서 d만큼 떨어져 꽂혔을 때: 상자 왼쪽 위(그림 %)와 값 이름표 자리 */
function place(k, d) {
  const a = rad(PROMISE.angles[k - 1]);
  const tip = [CX + d * Math.cos(a), CY + d * Math.sin(a) * 1.5];
  const far = d + PROMISE.len + PROMISE.tagGap;
  return { left: tip[0] - PROMISE.len, top: tip[1] - H / 2, tag: [CX + far * Math.cos(a), CY + far * Math.sin(a) * 1.5] };
}
const OUT = PROMISE.r * PROMISE.zoom; // 이만큼 멀면 그림 밖으로 밀려난 화살

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const pic = el('img', { class: 'pt-pic', src: artUrl('ev-promise-target'), alt: '', decoding: 'async', draggable: 'false' });
  pic.style.transformOrigin = `${CX}% ${CY}%`;
  const zoom = el('div', { class: 'pt-zoom' }, pic);
  const arrows = [1, 2, 3, 4].map((k) => {
    const a = arrowPiece('pt-arrow', PROMISE.len);
    a.dataset.k = String(k);
    a.style.rotate = `${PROMISE.angles[k - 1] - 180}deg`;
    return a;
  });
  const vals = T.values.map((t, i) => el('span', { class: 'pt-val', 'data-k': String(i + 1), text: t }));
  // 금박 원: 판 폭 = r / RING.r(그림 폭 %), 원 가운데가 1 위
  const size = PROMISE.r / RING.r;
  const ringImg = el('img', { class: 'pt-ring', src: artUrl('fx-gold-ring'), alt: '', decoding: 'async', draggable: 'false' });
  Object.assign(ringImg.style, { width: `${size}%`, left: `${CX - RING.c[0] * size}%`, top: `${CY - RING.c[1] * size * 1.5}%` });
  const dist = el('span', { class: 'pt-dist' });
  Object.assign(dist.style, { left: `${CX + PROMISE.r + 0.8}%`, top: `${CY}%` });
  const sum = el('p', { class: 'ev-tag pt-sum', 'aria-hidden': 'true', text: T.summary });
  const tag = el('p', { class: 'ev-tag on pt-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-promise-target' }, zoom, ringImg, ...arrows, ...vals, dist, sum, tag);
  let k = 0;
  node.dataset.n = '0';

  // 누름 p의 자리에 화살·이름표를 놓는다(p = 0이면 아직 원이 없고 화살은 누름 1의 자리)
  function lay(p) {
    const d = promiseOffsets(Math.max(p, 1));
    arrows.forEach((a, i) => {
      const at = place(i + 1, d[i]);
      Object.assign(a.style, { left: `${at.left}%`, top: `${at.top}%` });
      Object.assign(vals[i].style, { left: `${at.tag[0]}%`, top: `${at.tag[1]}%` });
      const out = d[i] >= OUT - 1e-9;
      a.classList.toggle('out', out);
      vals[i].classList.toggle('out', out);
      a.classList.toggle('lit', p > 0 && d[i] < PROMISE.r - 1e-9);
      a.classList.toggle('rim', p > 0 && Math.abs(d[i] - PROMISE.r) < 1e-9);
    });
    pic.style.scale = String(PROMISE.zoom ** Math.max(p - 1, 0));
  }
  lay(0);
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const before = arrows.map((a, i) => [a.style.left, a.style.top, vals[i].style.left, vals[i].style.top, a.classList.contains('out')]);
    const scale0 = pic.style.scale || '1';
    const ringNew = !ringImg.classList.contains('on');
    lay(n);
    ringImg.classList.add('on');
    dist.textContent = T.dist[n - 1];
    dist.classList.add('on');
    sum.classList.toggle('on', n >= 3);
    node.dataset.n = String(n);
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    if (ringNew) anims.add(ringImg.animate([{ opacity: 0, scale: '1.5' }, { opacity: 1, scale: '1' }], { duration: RING_MS, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'backwards' }));
    if (scale0 !== pic.style.scale) {
      // 그림이 1 둘레로 10배 — 화살은 같은 비율로 가운데에서 멀어진다(밀려난 화살은 밖에서 옅어진다)
      const e = 'cubic-bezier(.45,.05,.4,1)';
      anims.add(pic.animate([{ scale: scale0 }, { scale: pic.style.scale }], { duration: ZOOM_MS, easing: 'cubic-bezier(.6,0,.4,1)' }));
      arrows.forEach((a, i) => {
        const [l, t, vl, vt, wasOut] = before[i];
        if (wasOut) return;
        const out = a.classList.contains('out');
        anims.add(a.animate([{ left: l, top: t, opacity: 1 }, { left: a.style.left, top: a.style.top, opacity: out ? 0 : 1 }], { duration: ZOOM_MS, easing: e }));
        anims.add(vals[i].animate([{ left: vl, top: vt, opacity: 1 }, { left: vals[i].style.left, top: vals[i].style.top, opacity: out ? 0 : 1 }], { duration: ZOOM_MS, easing: e }));
      });
    }
    const after = ringNew ? RING_MS * 0.6 : ZOOM_MS;
    anims.add(dist.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: after, fill: 'backwards' }));
    if (n >= 3) anims.add(sum.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: after + 200, fill: 'backwards' }));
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
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
