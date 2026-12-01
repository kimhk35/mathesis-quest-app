// 「시라쿠사로 가는 길」(설계서 10.13 표 9, 장면 ending): ev-road 그림을 어둡게 두고(brightness .55 · saturate .7),
// 같은 그림의 밝은 사본을 왼쪽부터 --r만큼 드러낸다. 그림 속 금빛 길 위에는 금빛 붓질(fx-gold-road)을 두 조각으로 얹어
// 같은 --r로 함께 드러낸다 — 엘레아 → 에우독소스 → 시라쿠사(마디 --r = .36, .66, 1).
// '길 잇기' 한 번 = 한 마디(road). 끌기는 가로로 앞으로만. 마지막 마디가 이어지면 join, 500ms 뒤 done.
// 좁은 화면은 '카메라'(--cx)가 .3 → .5 → .72로 길을 따라간다. 움직임은 2D 이동·잘라 보이기·밝기만.
// 그림마다 배치가 다르다(ROAD_LAYOUT[바로 앞 〔그림〕 id]): 1장 ev-road(엘레아 → 시라쿠사) · 2장 ev-road-kerala(시라쿠사 탑 → 케랄라 마을).
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { onDrag, animSet } from './drag.js';

// 그림마다의 배치:
//   stops: 마디(--r, 왼쪽부터 드러난 폭). camera: 좁은 화면의 카메라(--cx) — 이어진 마디 수 0·1·2·3일 때.
//   tags: 이름표 자리(그림 %) — 마디마다.
//   brush: 붓질 조각 — 좌우를 뒤집은 붓질 그림(1536×1024)을 2D 행렬로 그림 속 길에 맞춘다(그림 px: x' = a·x + c·y + e, y' = b·x + d·y + f).
//          keep = 쓰는 붓질 범위(원래 그림의 가로 %, 뒤집기 전).
export const ROAD_LAYOUT = {
  // 1장 ending: 엘레아 .3 → 에우독소스 .5 → 시라쿠사 .72. 이름표: 엘레아 칸 위, 길 가운데(에우독소스) 아래, 시라쿠사 탑 위(긴 글이라 조금 왼쪽 — 폰 화면 안에 들게).
  // 길 중심선을 그림에서 재어 두 조각(엘레아 → 에우독소스, 에우독소스 → 시라쿠사)으로 맞춤(최대 어긋남 약 8·14px).
  'ev-road': {
    stops: [0.36, 0.66, 1],
    camera: [0.3, 0.3, 0.5, 0.72],
    tags: [{ x: 22, y: 25 }, { x: 49, y: 61 }, { x: 72, y: 31 }],
    brush: [
      { a: 0.2144, b: 0.04897, c: 0.09, d: 0.2, e: 334.74, f: 323.03, keep: [5.6, 63.5] },
      { a: 0.17396, b: -0.07585, c: 0.09, d: 0.12, e: 664.48, f: 546.81, keep: [4.3, 89.6] },
    ],
  },
  // 2장 syr-ending: 시라쿠사 탑(왼쪽 아래) → 바다·사막 → 케랄라 마을(오른쪽 위). 길이 굽이가 많아 붓질 여섯 조각으로 맞춤.
  'ev-road-kerala': {
    stops: [0.36, 0.66, 1],
    camera: [0.27, 0.27, 0.55, 0.8],
    tags: [{ x: 22, y: 22 }, { x: 55, y: 64 }, { x: 80, y: 20 }],
    brush: [
      { a: -0.0115, b: -0.06558, c: 0.08, d: 0.0, e: 404.89, f: 585.5, keep: [3, 69] },
      { a: 0.03881, b: 0.04126, c: -0.09, d: 0.02, e: 447.87, f: 514.44, keep: [6, 70] },
      { a: -0.05396, b: -0.09555, c: -0.1, d: 0.05, e: 557.85, f: 643.82, keep: [25, 71] },
      { a: 0.18583, b: -0.03659, c: 0.07, d: 0.1, e: 361.77, f: 591.9, keep: [7, 71] },
      { a: -0.21667, b: 0.14673, c: -0.29, d: 0.01, e: 1038.41, f: 488.78, keep: [41, 77] },
      { a: 0.16367, b: -0.03077, c: 0.0, d: -0.11, e: 786.47, f: 603.36, keep: [4, 70] },
      { a: -0.37321, b: 0.05416, c: -0.05, d: 0.12, e: 1534.67, f: 318.95, keep: [10, 48] },
      { a: 0.07409, b: -0.02866, c: -0.04, d: -0.05, e: 1180.91, f: 459.63, keep: [6, 94] },
      { a: -0.10782, b: 0.05184, c: -0.12, d: -0.1, e: 1439.82, f: 405.91, keep: [29, 95] },
    ],
  },
};
// 1장 값(예전 이름 그대로)
export const { stops: STOPS, camera: CAMERA, tags: TAGS, brush: BRUSH } = ROAD_LAYOUT['ev-road'];
const STEP_MS = 800;
const CAM_MS = 1000;

export function make({ stage, artId = 'ev-road', T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const pic = ROAD_LAYOUT[artId] ? artId : 'ev-road';
  const { stops: STOPS, camera: CAMERA, tags: TAGS, brush: BRUSH } = ROAD_LAYOUT[pic];
  const art = stage.querySelector(':scope > .art');
  const cx0 = stage.style.getPropertyValue('--cx'); // 사건 전의 카메라(그림이 남으면 destroy가 되돌린다)
  const copy = el('img', { class: 'rt-copy', src: artUrl(pic), alt: '', decoding: 'async', draggable: 'false' });
  const pieces = BRUSH.map((p) => {
    const img = el('img', { class: 'rt-brush', src: artUrl('fx-gold-road'), alt: '', decoding: 'async', draggable: 'false' });
    img.style.transform = `translate(${((p.e / 1536) * 100).toFixed(3)}%, ${((p.f / 1024) * 100).toFixed(3)}%) matrix(${p.a}, ${p.b}, ${p.c}, ${p.d}, 0, 0) translate(100%, 0) scale(-1, 1)`;
    img.style.setProperty('--k0', `${p.keep[0]}%`);
    img.style.setProperty('--k1', `${p.keep[1]}%`);
    return img;
  });
  const lit = el('div', { class: 'rt-lit' }, copy, ...pieces);
  const tag = el('p', { class: 'ev-hint rt-tag', 'aria-hidden': 'true', text: T.hint });
  const node = el('div', { class: 'ev-layer ev-touch ev-road' }, lit, tag);
  node.style.setProperty('--r', '0');
  const anims = animSet();
  let r = 0;
  let cx = CAMERA[0];
  let reached = 0; // 이어진 마디 수
  let pending = null;

  function setR(v, ms = 0) {
    const old = r;
    r = v;
    node.style.setProperty('--r', v.toFixed(4));
    if (reduced || !ms || old === v) return null;
    return anims.add(node.animate([{ '--r': old }, { '--r': v }], { duration: ms, easing: 'cubic-bezier(.35,.1,.25,1)' }));
  }
  function camera(v) {
    const old = cx;
    cx = v;
    stage.style.setProperty('--cx', String(v));
    if (!reduced && old !== v) anims.add(stage.animate([{ '--cx': old }, { '--cx': v }], { duration: CAM_MS, easing: 'cubic-bezier(.4,0,.2,1)' }));
  }
  function showTag(n) {
    const route = T.stops.slice(0, n).join(' → ');
    tag.textContent = route;
    tag.classList.add('route');
    Object.assign(tag.style, { left: `${TAGS[n - 1].x}%`, top: `${TAGS[n - 1].y}%` });
    say(route);
    if (!reduced) anims.add(tag.animate([{ opacity: 0.2, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: 'ease-out' }));
  }
  function reach(n, ms) {
    reached = n;
    const a = setR(STOPS[n - 1], ms);
    camera(CAMERA[n]);
    showTag(n);
    return a;
  }

  if (art) art.style.filter = 'brightness(.55) saturate(.7)';
  stage.style.setProperty('--cx', String(cx));
  say(T.hint);

  return {
    node,
    label: () => T.act,
    act() {
      if (reached >= STOPS.length) return;
      sfx('road');
      const n = reached + 1;
      const a = reach(n, STEP_MS * Math.max(0.35, (STOPS[n - 1] - r) / (STOPS[n - 1] - (STOPS[n - 2] ?? 0))));
      if (n < STOPS.length) return;
      const end = () => { sfx('join'); pending = clock.after(500, () => { pending = null; done(); }); };
      if (!a) end();
      else a.finished.then(() => { if (node.isConnected) end(); }, () => {});
    },
    // 긋기: 누른 채 오른쪽으로 끌면 다음 마디까지 길이 따라 드러난다(앞으로만). 마디에 닿으면 한 번 누른 것과 같다.
    drag(onUnit) {
      let start = null;
      let base = 0;
      onDrag(node, stage, {
        start(p) { if (reached < STOPS.length) { start = p; base = r; } },
        move(p) {
          if (!start || reached >= STOPS.length) return;
          const view = stage.closest('.backdrop')?.getBoundingClientRect().width || p.w;
          const next = STOPS[reached];
          const t = Math.max(0, Math.min(1, (p.cx - start.cx) / (view * 0.4)));
          setR(Math.max(r, base + (next - base) * t)); // 한 마디 안에서도 앞으로만(왼쪽으로 되돌려도 줄지 않음)
          if (t >= 1) { start = p; onUnit(); base = r; }
        },
        end() {
          if (!start) return;
          start = null;
          const back = STOPS[reached - 1] ?? 0;
          if (r > back && r < (STOPS[reached] ?? 1)) setR(back, 320); // 다 긋지 못하면 제자리로
        },
      });
    },
    finish() {
      pending?.();
      pending = null;
      anims.cancel();
      if (reached < STOPS.length) reach(STOPS.length, 0);
      setR(1);
    },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      pending?.();
      anims.cancel();
      if (art) art.style.filter = '';
      // 카메라를 사건 전 자리로 — 단, 그림이 닫히며 옅어지는 중(.off)이면 그대로 둔다(옅어지는 동안 그림이 튀지 않게)
      if (!stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
      node.remove();
    },
  };
}
