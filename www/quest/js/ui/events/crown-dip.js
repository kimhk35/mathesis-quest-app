// 「금관 물에 넣기」(대본 02-시라쿠사 crown-1): ev-crown-water 그림의 물동이(가운데)에 금덩이·금관(오려 낸 그림)을 차례로 넣는다.
// '금덩이 넣기': 금덩이(gold-bar)가 물동이 위에서 내려와 물에 닿는 순간 물결(fx-sound-ripple, screen 섞기)이 물낯에 퍼지고,
//   그린 물낯이 잠깐 밝아지며(그림 사본 + 밝기), 넘친 물이 받침 쟁반에서 반짝인다(쟁반만 남긴 그림 사본 + 밝기).
//   금덩이는 몸의 약 3분의 1이 물 위로 나온 채 멈춘다(물에 잠긴 부분은 물빛으로 어둡게 — 아래 .cd-under).
// '금관 넣기'(마지막 누름): 금덩이가 물에서 빠져 위로 사라지고, 금관(gold-crown)이 같은 길로 내려와 같은 물결·같은 넘침.
// 물은 그리지 않는다 — 물결·밝아짐·넘침은 모두 그린 그림(물결 그림·사건 그림의 사본)을 mask·filter·2D 이동으로 보인 것.
// 한 물건은 같은 크기·같은 움직임의 두 판: 물 위 = .cd-air(물 높이 아래를 잘라 냄, 그대로),
// 물속 = .cd-under(물 높이 위를 잘라 내고 물동이 입구 타원 안만 — 물빛(어둡게·옅은 청록), 옅기 .8). 좌표는 모두 그림(1536×1024) %.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './drag.js';

// 물동이의 물낯(타원: 가운데·반지름, 그림 %)과 물 높이(이보다 아래로 들어간 것은 물속)
export const WATER = { x: 50, y: 45, rx: 17.5, ry: 5 };
const LINE = 45.5;
// 받침 쟁반(넘친 물이 고이는 곳)과 그 안의 물동이 몸통(빼낼 타원)
const TRAY = { x: 50, y: 60.5, rx: 27.5, ry: 12 };
const BOWL = { x: 50, y: 51.8, rx: 19.8, ry: 15.4 };
// 오려 낸 그림 판(정사각, 폭 w = 그림 폭 %): 보이는 몸의 위·아래(판 %)와 가로 가운데(판 %)
//   from = 처음 판의 위(그림 높이 %), 내려와 몸 아래가 물 높이에 닿고(contact), 몸의 ABOVE 몫만 물 위에 남기고 멈춘다(rest)
const OBJ = {
  bar: { art: 'gold-bar', w: 15, cx: 49.6, top: 20.2, bottom: 75.8, from: 0 },
  crown: { art: 'gold-crown', w: 17, cx: 50.1, top: 22.3, bottom: 94.1, from: 0 },
};
export const ABOVE = 0.36; // 멈춘 뒤 물 위로 나온 몸의 몫
// 물결 그림(1024²)의 보이는 물결 가운데(판 %)와 폭(판 폭의 93%, 높이는 48%)
const RIP = { cx: 48.5, cy: 49.3, vis: 0.93, visH: 0.48 };
const DROP_MS = 1500;
const CONTACT = 0.62; // 내려오는 시간 중 물에 닿는 때
const LIFT_MS = 900;
const UNDER_OP = 0.8;
const TRAY_OP = 0.42; // 넘친 물이 남아 반짝이는 쟁반
const RIPPLE_REST = 0.45; // 가라앉은 뒤에도 물낯에 남는 잔물결

const ellipse = (e, soft = 0.82) => `radial-gradient(ellipse ${e.rx}% ${e.ry}% at ${e.x}% ${e.y}%, #000 ${soft * 100}%, transparent 100%)`;
const H = (w) => w * 1.5; // 정사각 판의 높이(그림 높이 %)

/** 오려 낸 판의 자리: 판 위(그림 높이 %) — 내려오기 전·물에 닿을 때·멈춘 자리 */
function stops(o) {
  const h = H(o.w);
  const body = ((o.bottom - o.top) / 100) * h;
  return { from: o.from, contact: LINE - (o.bottom / 100) * h, rest: LINE - ABOVE * body - (o.top / 100) * h };
}

export function make({ T, clock, sfx, def, say = () => {} }) {
  const reduced = reducedMotion();
  const total = def?.lines ?? 2;
  const anims = animSet();
  const img = (art, cls) => el('img', { class: cls, src: artUrl(art), alt: '', decoding: 'async', draggable: 'false' });

  // 그림 사본: 물낯 반짝임 · 넘친 물이 고인 쟁반
  const glint = img('ev-crown-water', 'cd-copy cd-glint');
  glint.style.setProperty('--m', ellipse(WATER, 0.7));
  const tray = img('ev-crown-water', 'cd-copy cd-tray');
  const trayMask = `${ellipse(TRAY, 0.9)}, ${ellipse(BOWL, 0.97)}`; // 쟁반 타원에서 물동이 몸통을 뺀다(quest.css mask-composite: subtract)
  tray.style.setProperty('--m', trayMask);
  // 물결: 물낯 위(가운데 하나 + 뒤따르는 하나), 쟁반 위(퍼져 나가는 하나)
  const ripple = (cls, at, w, squash) => {
    const r = img('fx-sound-ripple', `cd-ripple ${cls}`);
    const h = H(w) * squash;
    Object.assign(r.style, {
      left: `${at.x - (RIP.cx / 100) * w}%`, top: `${at.y - (RIP.cy / 100) * h}%`, width: `${w}%`, height: `${h}%`,
      transformOrigin: `${RIP.cx}% ${RIP.cy}%`, opacity: '0', scale: '0',
    });
    return r;
  };
  const wW = (WATER.rx * 2) / RIP.vis;
  const main = ripple('main', WATER, wW, (WATER.ry * 2) / (H(wW) * RIP.visH));
  const second = ripple('second', WATER, wW, (WATER.ry * 2) / (H(wW) * RIP.visH));
  const tW = (TRAY.rx * 2) / RIP.vis;
  const spill = ripple('spill', TRAY, tW, (TRAY.ry * 2) / (H(tW) * RIP.visH));
  const waterRipples = el('div', { class: 'cd-ripples water' }, main, second);
  waterRipples.style.setProperty('--m', ellipse(WATER, 0.75));
  const trayRipples = el('div', { class: 'cd-ripples tray' }, spill);
  trayRipples.style.setProperty('--m', trayMask);

  // 금덩이·금관: 같은 크기·같은 자리의 두 판 — 물 위(air)와 물속(under)
  const objs = {};
  for (const [id, o] of Object.entries(OBJ)) {
    const s = stops(o);
    const [air, under] = ['air', 'under'].map((k) => {
      const im = img(o.art, `cd-obj cd-${id} ${k}`);
      Object.assign(im.style, { left: `${50 - (o.cx / 100) * o.w}%`, top: `${s.rest}%`, width: `${o.w}%`, opacity: '0' });
      return im;
    });
    objs[id] = { o, s, air, under };
  }
  const airLayer = el('div', { class: 'cd-air' }, objs.bar.air, objs.crown.air);
  airLayer.style.clipPath = `inset(0 0 ${100 - LINE}% 0)`;
  const underLayer = el('div', { class: 'cd-under' }, objs.bar.under, objs.crown.under);
  underLayer.style.clipPath = `inset(${LINE}% 0 0 0)`;
  underLayer.style.setProperty('--m', ellipse(WATER, 0.85));
  const node = el('div', { class: 'ev-layer ev-crown' }, tray, trayRipples, glint, underLayer, waterRipples, airLayer);

  let inWater = null; // 지금 물속에 있는 것
  const cancels = [];
  const later = (ms, fn) => cancels.push(clock.after(ms, fn));

  // 판의 위(그림 높이 %) → 멈춘 자리(rest)에서 옮길 translate(판 높이에 대한 %)
  const ty = (id, top) => { const { o, s } = objs[id]; return `0 ${(((top - s.rest) / H(o.w)) * 100).toFixed(2)}%`; };
  // 두 판을 같은 움직임으로(물속 판은 옅기만 UNDER_OP 배, 물빛 filter는 CSS 그대로)
  const move = (id, frames, timing) => {
    const { air, under } = objs[id];
    anims.add(air.animate(frames, timing));
    anims.add(under.animate(frames.map(({ filter, ...f }) => ({ ...f, opacity: (f.opacity ?? 1) * UNDER_OP })), timing));
  };
  const place = (id, on) => { objs[id].air.style.opacity = on ? '1' : '0'; objs[id].under.style.opacity = on ? String(UNDER_OP) : '0'; };

  /** 물에 닿는 순간: 물결·물낯 반짝임·넘친 물(쟁반). at = 지금부터 몇 ms 뒤 */
  function splash(at) {
    main.style.scale = '1';
    main.style.opacity = String(RIPPLE_REST);
    spill.style.opacity = '0';
    tray.style.opacity = String(TRAY_OP);
    if (reduced) { sfx('splash'); return; }
    later(at, () => sfx('splash'));
    const ease = 'cubic-bezier(.15,.7,.3,1)';
    anims.add(main.animate([{ scale: 0.12, opacity: 0 }, { scale: 0.14, opacity: 1, offset: 0.02 }, { scale: 0.7, opacity: 0.9, offset: 0.45 }, { scale: 1, opacity: RIPPLE_REST }], { duration: 1500, delay: at, easing: ease, fill: 'backwards' }));
    anims.add(second.animate([{ scale: 0.1, opacity: 0 }, { scale: 0.12, opacity: 0.85, offset: 0.02 }, { scale: 1.08, opacity: 0 }], { duration: 1500, delay: at + 320, easing: 'ease-out', fill: 'backwards' }));
    anims.add(glint.animate([{ opacity: 0 }, { opacity: 0.6, offset: 0.18 }, { opacity: 0 }], { duration: 1100, delay: at, easing: 'ease-out', fill: 'backwards' }));
    anims.add(spill.animate([{ scale: 0.62, opacity: 0 }, { scale: 0.64, opacity: 0.9, offset: 0.03 }, { scale: 1.06, opacity: 0 }], { duration: 1600, delay: at + 220, easing: 'ease-out', fill: 'backwards' }));
    anims.add(tray.animate([{ opacity: inWater ? TRAY_OP : 0 }, { opacity: 0.9, offset: 0.3 }, { opacity: TRAY_OP }], { duration: 1500, delay: at + 160, easing: 'ease-out', fill: 'backwards' }));
  }

  /** id를 물동이에 넣는다(at ms 뒤 시작) */
  function drop(id, at = 0) {
    const { s } = objs[id];
    place(id, true); // 끝 모습: 몸의 약 3분의 1이 물 위, 나머지는 물빛으로
    splash(at + DROP_MS * CONTACT);
    inWater = id;
    if (reduced) return;
    move(id, [
      { translate: ty(id, s.from - 2), opacity: 0, easing: 'ease-out' },
      { translate: ty(id, s.from), opacity: 1, offset: 0.12, easing: 'cubic-bezier(.55,0,.85,.45)' },
      { translate: ty(id, s.contact), opacity: 1, offset: CONTACT, easing: 'cubic-bezier(.2,.6,.35,1)' },
      { translate: ty(id, s.rest + 1.2), opacity: 1, offset: 0.86, easing: 'ease-in-out' },
      { translate: ty(id, s.rest), opacity: 1 },
    ], { duration: DROP_MS, delay: at, fill: 'backwards' });
  }

  /** 물속의 id를 건져 위로 보낸다 */
  function lift(id) {
    const { s } = objs[id];
    place(id, false);
    if (reduced) return;
    move(id, [
      { translate: ty(id, s.rest), opacity: 1, filter: 'brightness(1.25) saturate(1.1)' },
      { translate: ty(id, s.contact), opacity: 1, offset: 0.4, filter: 'brightness(1.35) saturate(1.1)' },
      { translate: ty(id, s.from - 3), opacity: 0, filter: 'brightness(1.1)' },
    ], { duration: LIFT_MS, easing: 'cubic-bezier(.3,0,.4,1)' });
  }

  // 지난 움직임이 아직 남았으면(빨리 누름) 끝 모습으로 보낸 뒤 다음으로
  const settle = () => { for (const a of node.getAnimations({ subtree: true })) { try { a.finish(); } catch { /* 끝남 */ } } };

  say(T.label);
  return {
    node,
    label: (k, last) => (last ? T.last : T.act),
    act(k, last) {
      settle();
      if (last || k >= total - 1) {
        if (inWater === 'crown') return;
        if (inWater === 'bar') lift('bar');
        drop('crown', inWater === null || reduced ? 0 : 520);
      } else if (!inWater) {
        drop('bar');
      }
    },
    finish() {
      settle();
      anims.cancel();
      for (const c of cancels.splice(0)) c();
      place('bar', false);
      place('crown', true);
      inWater = 'crown';
      main.style.scale = '1';
      main.style.opacity = String(RIPPLE_REST);
      tray.style.opacity = String(TRAY_OP);
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancel(); for (const c of cancels.splice(0)) c(); node.remove(); },
  };
}
