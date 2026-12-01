// 2장 모래판 사건(polygon-squeeze·triangle-fill)의 공통 도우미.
//  - fitOnSand: 모래판 그림(ev-sand-circle, 1024² 그림을 3:2 그림판에 늘려 씀) 속 '보이는' 모래 위에 모양 상자를 맞춘다.
//    그림판은 화면보다 크거나(폰: 가로가 잘림) 대화 상자에 아래가 가리므로, 그림판이 아니라 화면에 보이는 모래를 잰다.
//  - leafSheet: 금박 그림(fx-gold-leaf) 한 장을 clip-path 모양으로 자른 요소(코드로 선·테두리를 그리지 않는다).
import { el } from '../dom.js';
import { artUrl } from '../art.js';

// 그림 속 모래(나무틀 안쪽)의 자리(그림 %): 1024² 그림에서 잰 x 80~952, y 136~764 — 틀에 닿지 않게 조금 들임
export const SAND = { x0: 8.6, x1: 92.2, y0: 13.9, y1: 74.2 };
const BAR_SPACE = 66; // 대화 상자 위 사건 단추 묶음(48px + 틈)
const PAD = 6; // 보이는 모래 가장자리에서 띄울 거리(px)

/** 지금 화면에 보이는 모래(화면 px) — 그림판·그림 상자·화면·대화 상자(와 단추 묶음)로 자른다 */
export function visibleSand(stage) {
  const s = stage.getBoundingClientRect();
  const c = (stage.parentElement ?? stage).getBoundingClientRect();
  const box = document.querySelector('.talk-box')?.getBoundingClientRect();
  const vw = globalThis.innerWidth || s.right;
  const vh = globalThis.innerHeight || s.bottom;
  const l = Math.max(s.left + (s.width * SAND.x0) / 100, c.left, 0) + PAD;
  const r = Math.min(s.left + (s.width * SAND.x1) / 100, c.right, vw) - PAD;
  const t = Math.max(s.top + (s.height * SAND.y0) / 100, c.top, 0) + PAD;
  let b = Math.min(s.top + (s.height * SAND.y1) / 100, c.bottom, vh) - PAD;
  if (box?.height) {
    b = Math.min(b, box.top - PAD);
    // 사건 단추 묶음: 모양이 놓일 가운데 띠와 겹치면 그 위까지만(넓은 화면에서는 오른쪽에 있어 안 겹친다). 아직 없으면 자리를 비워 둔다.
    const bar = document.querySelector('.ev-bar')?.getBoundingClientRect();
    const mid = (l + r) / 2;
    const half = Math.min(r - l, b - t) * 0.5;
    if (bar?.height) { if (bar.left < mid + half && bar.right > mid - half) b = Math.min(b, bar.top - PAD); }
    else b = Math.min(b, box.top - BAR_SPACE);
  }
  return { s, l, r, t, b, w: Math.max(0, r - l), h: Math.max(0, b - t) };
}

/**
 * 모양 상자(fit)를 보이는 모래 위에 둔다. size(w, h) → [상자 폭, 상자 높이](px), place(V, bw, bh) → [왼쪽, 위](px).
 * 상자의 자리·크기는 그림판의 %로 단다(그림판이 움직여도 함께 간다). 그림판이 아직 크기가 없으면 그림 가운데에 둔다.
 */
export function fitOnSand(stage, fit, size, place = (V, bw, bh) => [V.l + (V.w - bw) / 2, V.t + (V.h - bh) / 2]) {
  const V = visibleSand(stage);
  if (!V.s.width || !V.s.height || !V.w || !V.h) return false;
  const [bw, bh] = size(V.w, V.h);
  const [x, y] = place(V, bw, bh);
  Object.assign(fit.style, {
    left: `${(((x - V.s.left) / V.s.width) * 100).toFixed(3)}%`,
    top: `${(((y - V.s.top) / V.s.height) * 100).toFixed(3)}%`,
    width: `${((bw / V.s.width) * 100).toFixed(3)}%`,
    height: `${((bh / V.s.height) * 100).toFixed(3)}%`,
  });
  return true;
}

/** 그림판·화면 크기가 바뀌면 다시 맞춘다. 돌려준 함수로 그만둔다. */
export function watchFit(stage, refit) {
  let raf = 0;
  const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(refit); };
  const ro = globalThis.ResizeObserver ? new ResizeObserver(again) : null;
  ro?.observe(stage);
  if (stage.parentElement) ro?.observe(stage.parentElement);
  globalThis.addEventListener('resize', again);
  again(); // 단추 묶음·대화 상자가 자리 잡은 다음 그림 틀에 한 번 더
  return () => { cancelAnimationFrame(raf); ro?.disconnect(); globalThis.removeEventListener('resize', again); };
}

// 금박 조각마다 결의 자리·밝기(같은 그림이 한 장씩 따로 붙인 것처럼 — puzzle.js leafFigure와 같은 방식)
export const SHEETS = [
  ['30% 20%', 1], ['70% 60%', 0.9], ['15% 85%', 1.08], ['85% 10%', 0.94], ['45% 45%', 1.04], ['60% 90%', 0.92], ['10% 40%', 1.06], ['90% 75%', 0.97],
];

/** 금박 한 장을 clip(CSS polygon 글) 모양으로. light = 밝기, pos = 결의 자리 */
export function leafSheet(cls, clip, { pos = '50% 50%', light = 1 } = {}) {
  const sheet = el('div', { class: `sb-leaf ${cls}` });
  sheet.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  sheet.style.backgroundPosition = pos;
  sheet.style.clipPath = clip;
  sheet.style.setProperty('--light', String(light));
  return sheet;
}

/** 움직임 묶음: 멈춤·이어 감·모두 끝내기(사건 모듈 공통) */
export function animSet() {
  const anims = new Set();
  let held = [];
  return {
    add(a) { anims.add(a); a.finished.then(() => anims.delete(a), () => anims.delete(a)); return a; },
    finishAll() { [...anims].forEach((a) => { try { a.finish(); } catch { a.cancel(); } }); },
    cancelAll() { [...anims].forEach((a) => a.cancel()); anims.clear(); },
    pause() { held = [...anims].filter((a) => a.playState === 'running'); held.forEach((a) => a.pause()); },
    resume() { held.forEach((a) => { try { a.play(); } catch { /* 끝남 */ } }); held = []; },
  };
}
