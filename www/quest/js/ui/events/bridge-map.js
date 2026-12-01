// 「다리 지도」(대본 05-상트페테르부르크 bridge-1): 그린 쾨니히스베르크 지도(ev-bridge-map — 섬 하나, 강가 둘, 동쪽 땅, 다리 일곱) 위에
// 그린 발자국(footprint)을 걸음마다 놓는다. 단계형 세 번(대본 사건 표 — 줄 하나에 누름 하나):
//   1번: 섬 → 북쪽 강가 → 섬 → 남쪽 강가 → 섬(다리 넷을 한 번씩) — "발자국이 섬에서 출발해 북쪽 강가, 다시 섬, 남쪽 강가, 다시 섬으로 건넌다."
//   2번: 섬 → 동쪽 땅 → 북쪽 강가에서 멈춘다(남은 다리 하나: 동–남) — "동쪽 땅을 지나 북쪽 강가에 닿자 발자국이 멈춘다."
//   3번: 땅마다 닿는 다리 수 5 · 3 · 3 · 3이 금박 수로 뜬다(금박 그림 fx-gold-leaf를 글자 모양으로 자름) — "섬은 다섯, 나머지 셋은 셋씩."
// 길과 다리 자리는 그림에서 잰 rules/shapes.js KONIGSBERG·BRIDGE_WALK, 금박 수는 degrees(KONIGSBERG.edges).
// 발자국은 길을 따라 고른 간격으로, 걷는 쪽을 향해(2D rotate) 왼발·오른발이 번갈아(좌우 뒤집기) 놓인다. 코드로 그린 선·도형 없음.
// 좁은 화면: 걸음마다 '카메라'(--cx)가 걷는 곳으로 옮겨 간다. 움직임은 짙기·scale·--cx(2D)뿐. 움직임 줄임이면 결과만 바로 보인다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { KONIGSBERG, BRIDGE_WALK, degrees } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const GAP = 27; // 발자국 사이(그림 px)
const SIDE = 4.5; // 왼발·오른발이 길에서 비켜 서는 거리(그림 px)
export const FOOT_W = 1.6; // 발자국 판 폭(그림 폭 %) — 판 안 그린 발자국은 가로 22~78%, 세로 4~95%
const STEP_MS = 70; // 발자국이 하나씩 찍히는 사이
const CAM_MS = 900;
// 좁은 화면 카메라(--cx): 처음 · 1번(섬 둘레 x 29~45%) · 2번(동쪽 땅 x 44~74%) · 3번(땅 넷의 금박 수 x 49~66%)
export const BRIDGE_CAM = [0.45, 0.38, 0.6, 0.575];

/** 길 하나(BRIDGE_WALK[i]) → 꺾은선(그림 px). 다리 번호는 지금 자리에서 가까운 끝 → 먼 끝으로 건넌다. */
export function walkLine(walk) {
  const pts = [];
  for (const p of walk) {
    if (Array.isArray(p)) { pts.push([(p[0] / 100) * W, (p[1] / 100) * H]); continue; }
    const { a, b } = KONIGSBERG.bridges[p];
    const last = pts.at(-1);
    const A = [(a[0] / 100) * W, (a[1] / 100) * H];
    const B = [(b[0] / 100) * W, (b[1] / 100) * H];
    const near = Math.hypot(A[0] - last[0], A[1] - last[1]) <= Math.hypot(B[0] - last[0], B[1] - last[1]);
    pts.push(...(near ? [A, B] : [B, A]));
  }
  return pts;
}
/** 꺾은선을 따라 GAP마다 발자국 자리(그림 %)와 걷는 방향(도), 왼발 여부 */
export function footsteps(pts, start = 0) {
  const out = [];
  let d = GAP / 2;
  let n = start;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const l = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / (l || 1);
    const uy = (by - ay) / (l || 1);
    for (; d <= l; d += GAP, n++) {
      const left = n % 2 === 0;
      const s = left ? -SIDE : SIDE; // 걷는 쪽의 왼쪽(-) · 오른쪽(+)
      const x = ax + ux * d - uy * s;
      const y = ay + uy * d + ux * s;
      out.push({ x: (x / W) * 100, y: (y / H) * 100, deg: (Math.atan2(uy, ux) * 180) / Math.PI + 90, left });
    }
    d -= l;
  }
  return out;
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  let count = 0;
  const walks = BRIDGE_WALK.map((w, i) => footsteps(walkLine(w), i ? count : 0).map((f) => {
    const img = el('img', { class: 'bm-foot', src: artUrl('footprint'), alt: '', decoding: 'async', draggable: 'false', 'data-walk': String(i + 1) });
    Object.assign(img.style, { left: `${f.x.toFixed(3)}%`, top: `${f.y.toFixed(3)}%`, width: `${FOOT_W}%`, rotate: `${f.deg.toFixed(1)}deg` });
    if (f.left) img.style.scale = '-1 1';
    count += 1;
    return img;
  }));
  const deg = degrees(KONIGSBERG.edges);
  const nums = KONIGSBERG.lands.map((land) => {
    const [x, y] = KONIGSBERG.label[land];
    const m = el('span', { class: 'bm-deg', 'data-land': land, text: String(deg[land]) });
    m.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
    Object.assign(m.style, { left: `${x}%`, top: `${y}%` });
    return m;
  });
  const tag = el('p', { class: 'ev-tag on bm-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-bridge-map' }, ...walks.flat(), ...nums, tag);
  const cx0 = stage?.style.getPropertyValue('--cx') ?? '';
  let k = 0;
  if (stage) stage.style.setProperty('--cx', String(BRIDGE_CAM[0]));
  say(T.start);

  function cam(n, animate) {
    if (!stage) return;
    const from = Number(stage.style.getPropertyValue('--cx')) || BRIDGE_CAM[0];
    const to = BRIDGE_CAM[n];
    stage.style.setProperty('--cx', String(to));
    if (animate && !reduced && from !== to) anims.add(stage.animate([{ '--cx': from }, { '--cx': to }], { duration: CAM_MS, easing: 'ease-in-out' }));
  }

  function show(n, animate) {
    anims.finishAll();
    const fresh = walks.slice(0, n).flat().filter((f) => !f.classList.contains('on'));
    walks.forEach((w, i) => w.forEach((f) => f.classList.toggle('on', i < n)));
    const lit = n >= 3;
    const newNums = lit && !nums[0].classList.contains('on');
    nums.forEach((m) => m.classList.toggle('on', lit));
    node.dataset.n = String(n);
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    cam(n, animate);
    if (!animate || reduced) return;
    fresh.forEach((f, i) => anims.add(f.animate([{ opacity: 0, scale: f.style.scale === '-1 1' ? '-1.4 1.4' : '1.4' }, { opacity: 1, scale: f.style.scale || '1' }],
      { duration: 260, delay: i * STEP_MS, easing: 'ease-out', fill: 'backwards' })));
    if (newNums) nums.forEach((m, i) => anims.add(m.animate([{ opacity: 0, scale: '0.6' }, { opacity: 1, scale: '1' }], { duration: 600, delay: i * 260, easing: 'ease-out', fill: 'backwards' })));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'road');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      anims.cancelAll();
      node.remove();
      // 카메라를 사건 전 자리로 — 그림이 닫히며 옅어지는 중(.off)이면 그대로 둔다
      if (stage && !stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
    },
  };
}
