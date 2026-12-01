// 「좁쌀 자루」(설계서 10.13 표 5, 장면 millet-1): ev-market-millet 그림의 빈 계산대 위에 좁쌀 자루(millet-sack, 오려 낸 그림)를 세운다.
// '한 알 떨어뜨리기': 자루 아가리에서 좁쌀 한 알(자루 그림의 흘러나온 알 하나만 둥글게 잘라 보인 것)이 튀어 올라
//   계산대로 700ms 떨어진다 — '톡', 소리 물결(fx-sound-ripple)은 거의 보이지 않는다(scale .05, 옅기 .1), '소리: 없음'.
// '자루째 쏟기'(마지막 누름): 자루가 왼쪽으로 2D rotate(-35deg) 1.4초 기울고, 아가리에서 좁쌀 덩이(자루 위 알 더미를 잘라 보인 것)가
//   폭포처럼 쏟아져 계산대에 '쏟은 더미'(scale 0 → 1)가 쌓인다. 소리 물결이 scale 0 → 1.2·옅기 1로 퍼지고 메아리 둘이 더 번진다 — '와르르르!'.
// 좌표는 모두 그림(1536×1024) %. 자루 판은 정사각형(그림 폭의 SACK.w %, 높이로는 ×1.5 %).
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './drag.js';

// 자루: 계산대 빈 곳(가운데 오른쪽 — 저울과 오른쪽 작은 자루 사이), 바닥이 계산대 앞쪽(y 70%)에 닿는다. 자루 그림의 바닥 = 판 높이 93%
export const SACK = { left: 55.5, top: 45.5, w: 17.5 };
const SH = SACK.w * 1.5; // 판 높이(그림 높이 %)
// 자루 그림(판 %) 속 알: 흘러나온 알 하나(463,353 · 반지름 약 10.5px / 1024)와 아가리 위 알 더미(가운데 49% 19%)
const GRAIN = { x: 45.2, y: 34.5, r: 1.05 };
const HEAP = { x: 49, y: 19, rx: 25, ry: 10.5 };
const PIVOT = { x: 8, y: 90 }; // 쏟을 때 기우는 축(자루 왼쪽 아래 귀퉁이)
const TILT = -35;
const HEAP_FULL = '1.7 1.4'; // 쏟은 더미는 자루 아가리 더미보다 넓게 퍼진다
const GRAIN_SCALE = 3.2; // 한 알은 작아도 눈에 띄게(그린 알 그대로 키움)
// 알 두 개의 길: 아가리(from) → 계산대(to), 꼭대기는 누른 뒤 22% 때
const DROPS = [
  { from: { x: 63.4, y: 50 }, to: { x: 52.6, y: 67.4 } },
  { from: { x: 62, y: 49.6 }, to: { x: 50.2, y: 68.6 } },
];
const SPOUT = { x: 51.6, y: 55.4 }; // 기운 자루의 왼쪽 입술(쏟아지는 곳)
const PILE = { x: 48.6, y: 67.6 }; // 쏟은 더미 가운데(계산대 위)
const RIPPLE = { w: 30, cx: 49, cy: 47, squash: 0.5 }; // 물결 판 폭(그림 폭 %), 물결 그림의 가운데(판 %), 계산대에 눕힘
const DROP_MS = 700;
const TIP_MS = 1400;

// 그림 % 점 → 자루 판(같은 크기의 사본) 안의 점 p(판 %)를 그 점으로 옮기는 translate(판 크기에 대한 %)
const shift = (p, to) => `${(((to.x - (SACK.left + (p.x / 100) * SACK.w)) / SACK.w) * 100).toFixed(2)}% ${(((to.y - (SACK.top + (p.y / 100) * SH)) / SH) * 100).toFixed(2)}%`;
// 자루 판 점 p를 축(PIVOT) 둘레로 deg만큼 돌린 자리(판 %, 판이 정사각형이라 그대로 돌린다)
function turn(p, deg) {
  const a = (deg * Math.PI) / 180;
  const dx = p.x - PIVOT.x;
  const dy = p.y - PIVOT.y;
  return { x: PIVOT.x + dx * Math.cos(a) - dy * Math.sin(a), y: PIVOT.y + dx * Math.sin(a) + dy * Math.cos(a) };
}
const onPic = (p) => ({ x: SACK.left + (p.x / 100) * SACK.w, y: SACK.top + (p.y / 100) * SH });

export function make({ T, sfx, def, say = () => {} }) {
  const reduced = reducedMotion();
  const total = def?.lines ?? 3;
  const anims = animSet();
  const sackImg = (cls) => {
    const img = el('img', { class: `mp-cut ${cls}`, src: artUrl('millet-sack'), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, { left: `${SACK.left}%`, top: `${SACK.top}%`, width: `${SACK.w}%` });
    return img;
  };
  const rippleImg = (cls) => {
    const img = el('img', { class: `mp-ripple ${cls}`, src: artUrl('fx-sound-ripple'), alt: '', decoding: 'async', draggable: 'false' });
    return img;
  };

  const sack = sackImg('mp-sack');
  sack.style.transformOrigin = `${PIVOT.x}% ${PIVOT.y}%`;
  const heap = sackImg('mp-heap');
  heap.style.transformOrigin = `${HEAP.x}% ${HEAP.y + HEAP.ry}%`;
  heap.style.translate = shift(HEAP, PILE);
  heap.style.scale = '0';
  const grains = DROPS.map(() => {
    const g = sackImg('mp-grain');
    g.style.transformOrigin = `${GRAIN.x}% ${GRAIN.y}%`;
    g.style.clipPath = `circle(${GRAIN.r}% at ${GRAIN.x}% ${GRAIN.y}%)`;
    g.style.opacity = '0';
    return g;
  });
  // 쏟아지는 좁쌀 덩이: 아가리 위 알 더미의 서로 다른 곳을 잘라 보인 사본들
  const CLUMPS = [[40, 15], [55, 17], [47, 23], [62, 20], [34, 20], [50, 12], [58, 25], [43, 18], [66, 15], [38, 25], [52, 21], [46, 13], [60, 12], [36, 16], [44, 26], [57, 14], [49, 18], [64, 23], [41, 21], [53, 25], [37, 13], [61, 17]];
  const clumps = [...CLUMPS, ...[...CLUMPS].reverse()].map(([x, y], i) => { // 두 바퀴 — 줄기가 끊기지 않게
    const c = sackImg('mp-clump');
    const r = 5.5 + (i % 3) * 1.2;
    c.style.transformOrigin = `${x}% ${y}%`;
    c.style.setProperty('--m', `radial-gradient(ellipse ${r}% ${r}% at ${x}% ${y}%, #000 55%, transparent 100%)`);
    c.dataset.x = String(x);
    c.dataset.y = String(y);
    c.style.opacity = '0';
    return c;
  });
  // 소리 물결: 한 알 때는 그 알 밑, 쏟을 때는 더미 밑(계산대에 눕힌 판). 메아리 둘은 더 넓게 번지며 사라진다.
  const ripple = rippleImg('main');
  const echoes = [rippleImg('echo'), rippleImg('echo')];
  const placeRipple = (img, at) => {
    Object.assign(img.style, {
      left: `${at.x - (RIPPLE.cx / 100) * RIPPLE.w}%`,
      top: `${at.y - (RIPPLE.cy / 100) * RIPPLE.w * 1.5}%`,
      width: `${RIPPLE.w}%`,
      transformOrigin: `${RIPPLE.cx}% ${RIPPLE.cy}%`,
    });
  };
  for (const r of [ripple, ...echoes]) { placeRipple(r, PILE); r.style.scale = '0'; r.style.opacity = '0'; }
  const tick = el('p', { class: 'mp-tick', 'aria-hidden': 'true', text: T.tick });
  const meter = el('p', { class: 'ev-hint mp-meter', 'aria-hidden': 'true', text: T.quiet });
  const loud = el('p', { class: 'mp-loud', 'aria-hidden': 'true', text: T.loud });
  const node = el('div', { class: 'ev-layer ev-millet' }, ripple, ...echoes, sack, heap, ...grains, ...clumps, tick, meter, loud);
  const sq = (s) => `${s} ${(s * RIPPLE.squash).toFixed(3)}`;

  let dropped = 0;
  let poured = false;

  function drop(i) {
    const g = grains[i];
    const { from, to } = DROPS[i];
    const land = () => {
      g.classList.add('rest');
      // 이미 쏟았거나 건너뛰었으면(빨리 누름 — 떨어지던 알의 끝이 늦게 옴) 알만 놓고, 소리 물결·톡·'소리: 없음'·알림은 건드리지 않는다
      if (poured) return;
      sfx('grain');
      // 한 알의 소리: 물결은 거의 보이지 않는다
      placeRipple(ripple, to);
      Object.assign(tick.style, { left: `${to.x + 1.2}%`, top: `${to.y - 7}%` });
      meter.textContent = T.quiet;
      meter.classList.add('on');
      tick.classList.add('on');
      say(i ? `${T.again} — ${T.tick}, ${T.quiet}` : `${T.tick} — ${T.quiet}`); // 둘째 알은 다른 글이라야 다시 읽힌다
      if (reduced) { ripple.style.scale = sq(0.05); ripple.style.opacity = '0.1'; return; }
      ripple.style.scale = '0';
      ripple.style.opacity = '0';
      anims.add(ripple.animate([{ scale: sq(0), opacity: 0.1 }, { scale: sq(0.05), opacity: 0.1, offset: 0.4 }, { scale: sq(0.06), opacity: 0 }], { duration: 700, easing: 'ease-out' }));
      anims.add(tick.animate([{ opacity: 0, translate: '-50% 4px' }, { opacity: 1, translate: '-50% -4px', offset: 0.25 }, { opacity: 0, translate: '-50% -18px' }], { duration: 1300, easing: 'ease-out', fill: 'forwards' }));
      anims.add(g.animate([{ translate: shift(GRAIN, to) }, { translate: shift(GRAIN, { x: to.x - 0.4, y: to.y - 1.1 }), offset: 0.45 }, { translate: shift(GRAIN, to) }], { duration: 200, easing: 'ease-out' }));
    };
    g.style.translate = shift(GRAIN, to);
    g.style.scale = String(GRAIN_SCALE);
    g.style.opacity = '1';
    g.style.rotate = `${(i + 1) * -110}deg`;
    if (reduced) { land(); return; }
    // 포물선: 꼭대기는 22% 때. 가로는 고르게, 세로는 중력처럼(눌러 둔 점들을 linear로 잇는다)
    const t0 = 0.22;
    const dy = to.y - from.y;
    const b = dy / (1 - 2 * t0);
    const a = 2 * b * t0;
    const frames = [];
    for (let n = 0; n <= 12; n++) {
      const t = n / 12;
      frames.push({ translate: shift(GRAIN, { x: from.x + (to.x - from.x) * t, y: from.y - a * t + b * t * t }), rotate: `${(i + 1) * -110 * t}deg`, opacity: n === 0 ? 0 : 1, offset: t });
    }
    const a1 = anims.add(g.animate(frames, { duration: DROP_MS, easing: 'linear' }));
    a1.finished.then(() => { if (node.isConnected) land(); }, () => {});
  }

  function pour() {
    poured = true;
    const end = () => {
      node.classList.add('poured');
      meter.classList.remove('on');
      loud.classList.add('on');
      say(T.loud);
    };
    sack.style.rotate = `${TILT}deg`;
    heap.style.scale = HEAP_FULL;
    placeRipple(ripple, PILE);
    ripple.style.scale = sq(1.2);
    ripple.style.opacity = '1';
    tick.classList.remove('on');
    meter.classList.remove('on');
    sfx('pour');
    if (reduced) { end(); return; }
    anims.add(sack.animate([{ rotate: '0deg' }, { rotate: `${TILT * 0.08}deg`, offset: 0.12 }, { rotate: `${TILT * 1.06}deg`, offset: 0.78 }, { rotate: `${TILT}deg` }], { duration: TIP_MS, easing: 'cubic-bezier(.35,.05,.35,1)' }));
    // 좁쌀 폭포: 기운 아가리(입술)에서 더미로. 기우는 도중(55%)부터 쏟아진다
    const lip = onPic(turn({ x: 12, y: 30 }, TILT));
    const spout = { x: (lip.x + SPOUT.x) / 2, y: (lip.y + SPOUT.y) / 2 };
    const start = TIP_MS * 0.55;
    clumps.forEach((c, i) => {
      const p = { x: Number(c.dataset.x), y: Number(c.dataset.y) };
      const jx = ((i * 37) % 11) / 11 - 0.5;
      const from = { x: spout.x + jx * 2, y: spout.y + Math.abs(jx) };
      const to = { x: PILE.x + jx * 5, y: PILE.y + 0.5 + (i % 3) * 0.6 };
      const mid = { x: from.x + (to.x - from.x) * 0.35 - 0.6, y: from.y + (to.y - from.y) * 0.3 };
      anims.add(c.animate([
        { translate: shift(p, from), opacity: 0, scale: '.9 1' },
        { translate: shift(p, mid), opacity: 1, scale: '1 1.25', offset: 0.25 },
        { translate: shift(p, to), opacity: 1, scale: '1.2 1.5', offset: 0.85 },
        { translate: shift(p, to), opacity: 0, scale: '1.5 1' },
      ], { duration: 520 + (i % 4) * 40, delay: start + i * 24, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'backwards' }));
    });
    const heapAt = start + 160;
    anims.add(heap.animate([{ scale: '0 0' }, { scale: '.9 .6', offset: 0.35 }, { scale: HEAP_FULL }], { duration: 1150, delay: heapAt, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'backwards' }));
    // 소리 물결: 쏟아지는 순간 퍼진다(0 → 1.2), 메아리 둘은 1.7배까지 번지며 사라진다
    anims.add(ripple.animate([{ scale: sq(0), opacity: 1 }, { scale: sq(1.2), opacity: 1 }], { duration: 1500, delay: heapAt, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'backwards' }));
    echoes.forEach((e, i) => {
      placeRipple(e, PILE);
      anims.add(e.animate([{ scale: sq(0.2), opacity: 0.9 }, { scale: sq(1.75), opacity: 0 }], { duration: 1500, delay: heapAt + 260 + i * 380, easing: 'ease-out', fill: 'backwards' }));
    });
    const a = anims.add(loud.animate([{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1.12', offset: 0.55 }, { opacity: 1, scale: '1' }], { duration: 650, delay: heapAt + 150, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'backwards' }));
    loud.classList.add('on');
    a.finished.then(() => { if (node.isConnected) end(); }, () => {});
  }

  // 지난 움직임이 아직 남았으면(빨리 누름) 끝 모습으로 보낸 뒤 다음으로
  const settle = () => { for (const x of node.getAnimations({ subtree: true })) { try { x.finish(); } catch { /* 끝남 */ } } };

  return {
    node,
    label: (k, last) => (last ? T.last : T.act),
    act(k, last) {
      settle();
      if (last || k >= total - 1) { if (!poured) pour(); return; }
      if (dropped < grains.length) drop(dropped++);
    },
    finish() {
      settle();
      anims.cancel();
      for (let i = dropped; i < grains.length; i++) {
        const g = grains[i];
        Object.assign(g.style, { translate: shift(GRAIN, DROPS[i].to), scale: String(GRAIN_SCALE), opacity: '1' });
        g.classList.add('rest');
      }
      dropped = grains.length;
      if (!poured) {
        poured = true;
        sack.style.rotate = `${TILT}deg`;
        heap.style.scale = HEAP_FULL;
        placeRipple(ripple, PILE);
        ripple.style.scale = sq(1.2);
        ripple.style.opacity = '1';
      }
      tick.classList.remove('on');
      meter.classList.remove('on');
      loud.classList.add('on');
      node.classList.add('poured');
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancel(); node.remove(); },
  };
}
