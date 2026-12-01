// 「물결 겹치기」(대본 07-파리 heat-1): 푸리에의 칠판(ev-wave-stack)에 옅게 그린 목표 톱니 위로 그린 금빛 물결 조각
// (fx-wave-1 · fx-wave-5 · fx-wave-20)을 바꿔 얹는다. 단계형 세 번(대사 한 줄에 누름 하나):
//   1번: 물결 1개 — 이름표 '물결 1개'
//   2번: 물결 5개 — '물결 5개'
//   3번: 물결 20개 — '물결 20개', 그리고 끊긴 곳 왼쪽 위 최고점 곁에 '작은 혹'
// 물결 조각은 1536×1024 좌표틀(0~2π → 가로 192~1344px)을 따르는데, 칠판의 톱니는 그보다 작고 왼쪽이다 — 재서 맞춘 WAVE_FIT,
// 조각마다의 1~2% 어긋남은 WAVE_NUDGE(rules/shapes.js). '끊긴 곳' 이름표는 그린 세로선 오른쪽.
// 보기 칸(regionView): 그림의 톱니 칸(WAVE_STACK.region)을 같은 그림째 잘라 담은 칸 — 그 안에 물결 조각을 얹는다(코드로 그린 톱니·선 없음).
//   넓은 화면 + 움직임: 칸은 제자리 그대로(1배) — 그림 위 톱니에 물결이 꼭 겹친다.
//   좁은 화면(그림 가로 약 40%만 보임): 톱니가 그림 폭의 56%라 다 들지 않는다 — 칸을 끊긴 곳 둘레로 0.55배 줄여 화면 가운데에 두고,
//     그림 속 큰 톱니 분필은 바로 왼쪽 위 칠판 결로 덮는다(같은 그림을 분필 선 모양 띠로 잘라 옮긴 조각 — thread-join의 덮개와 같은 방법).
//   움직임 줄임(정지 그림): 세 줄 쌓기 — 줄마다 같은 톱니 칸(잘라 낸 같은 그림) 위에 그 물결을 얹고, 줄 머리에 이름표. 누를 때마다 한 줄씩.
// 움직임은 clip-path 쓸기·opacity(2D)뿐. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { band } from './thread-snap.js';
import { WAVE_IDS, WAVE_FIT, WAVE_STACK, wavePlace, framePt, sawPeak, sawPeakX } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const SWEEP_MS = 1100; // 새 물결이 왼쪽에서 오른쪽으로 그려져 나타나는 시간
const FADE_MS = 350;
const TAG_MS = 380;
const pc = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

/**
 * 보기 칸: 그림 art의 사각형 region([x0, y0, x1, y1] 그림 px)을 잘라 담은 칸. 화면 너비마다(modes: { wide, narrow }) 점 o를 c로 옮기며 s배.
 * 칸 안 .wv-in은 그림 크기 판(그림 px 좌표 그대로) — 물결 조각·금박 점을 여기에 넣는다. 칸 자체의 상자 = 잘라 낸 사각형(보임 시험이 이 상자를 잰다).
 */
export function regionView(cls, art, region, o, modes) {
  const [x0, y0, x1, y1] = region;
  const rw = x1 - x0;
  const rh = y1 - y0;
  const inner = el('div', { class: 'wv-in' }, el('img', { class: 'wv-pic', src: artUrl(art), alt: '', decoding: 'async', draggable: 'false' }));
  Object.assign(inner.style, { left: pc(-x0, rw), top: pc(-y0, rh), width: pc(W, rw), height: pc(H, rh) });
  const view = el('div', { class: `wv-view ${cls}` }, inner);
  Object.assign(view.style, { left: pc(x0, W), top: pc(y0, H), width: pc(rw, W), height: pc(rh, H), transformOrigin: `${pc(o[0] - x0, rw)} ${pc(o[1] - y0, rh)}` });
  for (const [m, { c, s }] of Object.entries(modes)) view.style.setProperty(`--t-${m}`, `translate(${pc(c[0] - o[0], rw)}, ${pc(c[1] - o[1], rh)}) scale(${s})`);
  return { view, inner };
}
/** 보기 칸 안의 점 p(그림 px)가 화면 너비마다 놓이는 그림 % 자리를 이름표에 단다(--x-wide 등) */
export function placeTag(tag, p, o, modes) {
  for (const [m, { c, s }] of Object.entries(modes)) {
    const q = Array.isArray(p) ? p : p[m]; // 점 하나, 또는 화면 너비마다 다른 점({ wide, narrow })
    tag.style.setProperty(`--x-${m}`, pc(c[0] + (q[0] - o[0]) * s, W));
    tag.style.setProperty(`--y-${m}`, pc(c[1] + (q[1] - o[1]) * s, H));
  }
  return tag;
}
/** 물결 조각 하나(그림 크기 판 안, WAVE_NUDGE로 좌표틀에 맞추고 fit으로 칠판에 맞춤) */
export function wavePiece(id, fit) {
  const p = wavePlace(id, fit);
  const img = el('img', { class: 'wv-wave', 'data-wave': id, src: artUrl(id), alt: '', decoding: 'async', draggable: 'false' });
  img.style.transform = `translate(${p.left.toFixed(3)}%, ${p.top.toFixed(3)}%) scale(${p.sx}, ${p.sy})`;
  return img;
}
/** 그림 속 분필 선(꺾은선, 그림 px)을 바로 옆 칠판 결로 덮는 조각 — 선 모양 띠 안에 같은 그림을 (dx, dy)만큼 옮겨 보인다 */
export function chalkPatch(art, line, half, [dx, dy], cls = 'wv-patch') {
  // 그림판 크기 칸의 바탕 그림을 (dx, dy)만큼 옮겨 깐다(--w·--h = 그림판의 폭·높이) — 칸 밖으로 넘치는 그림이 없다.
  // cls 'wv-patch' = 그림판 위 큰 분필을 덮는 조각(좁은 화면·정지 그림에서만), 'wv-tail' = 보기 칸 안 분필 꼬리 덮개(늘)
  const p = el('div', { class: cls });
  p.style.backgroundImage = `url("${artUrl(art)}")`;
  p.style.backgroundPosition = `calc(var(--w) * ${(dx / W).toFixed(5)}) calc(var(--h) * ${(dy / H).toFixed(5)})`;
  p.style.clipPath = `polygon(${band(line, half)})`; // 덮는 자리 = 분필 선 그대로, 그 안에 보이는 것 = (−dx, −dy) 떨어진 칠판 결
  return p;
}

// 칠판 톱니 분필(그림 px): 왼쪽 끝 → 위 끝 → 아래 끝 → 오른쪽 끝(재서 얻음 — 선 굵기 약 5px)
const CHALK = [[232, 491], [702, 210], [702, 715], [1092, 489]];
// 분필 톱니의 왼쪽 꼬리: 그린 물결들이 시작하는 곳(가장 늦은 fx-wave-20이 x 약 315)보다 왼쪽으로 삐져나온 분필 — 보기 칸 안에서 칠판 결로 덮는다
export const WS_TAIL = [[224, 496], [318, 440]];
const ROW_KEYS = ['wide', 'narrow'];

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const B = WAVE_STACK;
  const o = [B.brk, (B.top + B.bottom) / 2];
  // 움직임이 있을 때의 보기 칸 하나(넓은 화면 1배, 좁은 화면 0.55배)
  const LIVE = { wide: { c: o, s: 1 }, narrow: { c: o, s: B.narrow.s } };
  const live = regionView('wk-live', 'ev-wave-stack', B.region, o, LIVE);
  live.inner.append(chalkPatch('ev-wave-stack', WS_TAIL, 12, [-34, -34], 'wv-tail'));
  const waves = WAVE_IDS.map((id) => live.inner.appendChild(wavePiece(id, WAVE_FIT)));
  // 이름표: '물결 N개'(왼쪽 비탈 위), '끊긴 곳'(세로선 오른쪽), '작은 혹'(물결 20개의 최고점 왼쪽)
  const peak = framePt(WAVE_FIT, sawPeakX(20), sawPeak(20));
  const AT = { wave: [452, 292], brk: [716, 300], bump: [peak[0] - 14, peak[1] + 4] };
  const tag = (cls, text, p, modes) => placeTag(el('span', { class: `wk-label ${cls}`, text }), p, o, modes);
  const liveLabels = T.waves.map((t) => tag('wk-wave', t, AT.wave, LIVE));
  liveLabels.forEach((l, i) => { l.dataset.k = String(i + 1); });
  const brk = tag('wk-brk', T.brk, AT.brk, LIVE);
  const bump = tag('wk-bump', T.bump, AT.bump, LIVE);
  // 정지 그림의 세 줄: 같은 톱니 칸을 줄여 끊긴 곳 x에 세로로 쌓는다
  const rowModes = (i) => Object.fromEntries(ROW_KEYS.map((m) => [m, { c: [B.brk, (B.rows[m].y[i] / 100) * H], s: B.rows[m].s }]));
  const rows = WAVE_IDS.map((id, i) => {
    const r = regionView('wk-row', 'ev-wave-stack', B.region, o, rowModes(i));
    r.view.dataset.k = String(i + 1);
    r.inner.append(chalkPatch('ev-wave-stack', WS_TAIL, 12, [-34, -34], 'wv-tail'), wavePiece(id, WAVE_FIT));
    r.inner.lastChild.classList.add('on'); // 줄의 물결은 줄과 함께 보인다
    return r.view;
  });
  const rowLabels = T.waves.map((t, i) => {
    // 줄 머리 이름표: 줄의 왼쪽 아래(톱니 왼쪽 끝 아래 빈 칠판 — 위쪽은 셋째 줄의 '작은 혹' 자리)
    const l = placeTag(el('span', { class: 'wk-label wk-row-label', 'data-k': String(i + 1), text: t }), [B.region[0] + 16, B.region[3] - 14], o, rowModes(i));
    return l;
  });
  const rowBump = placeTag(el('span', { class: 'wk-label wk-bump wk-row-bump', text: T.bump }), AT.bump, o, rowModes(2));
  const patch = chalkPatch('ev-wave-stack', CHALK, 13, [-34, -34]);
  const label = el('p', { class: 'ev-tag on wk-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-wave-stack' }, patch, live.view, ...rows, ...liveLabels, brk, bump, ...rowLabels, rowBump, label);
  if (reduced) node.classList.add('still');
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const prev = waves.findIndex((w) => w.classList.contains('on'));
    waves.forEach((w, i) => w.classList.toggle('on', i === n - 1));
    liveLabels.forEach((l, i) => l.classList.toggle('on', i === n - 1));
    brk.classList.toggle('on', n >= 1);
    bump.classList.toggle('on', n >= 3);
    // 정지 그림: 지금까지의 줄을 모두(줄 머리 이름표와 함께), 셋째 줄에는 '작은 혹'
    rows.forEach((r, i) => r.classList.toggle('on', i < n));
    rowLabels.forEach((l, i) => l.classList.toggle('on', i < n));
    rowBump.classList.toggle('on', n >= 3);
    node.classList.toggle('rows', n >= 1);
    node.dataset.n = String(n);
    label.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const w = waves[n - 1];
    if (prev >= 0 && prev !== n - 1) anims.add(waves[prev].animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'ease-out' }));
    // 새 물결이 왼쪽 끝(좌표틀 12.5%)에서 오른쪽 끝으로 그려져 나간다(잘라 보이기만 — 2D)
    anims.add(w.animate([{ clipPath: 'inset(-10% 88% -10% -10%)' }, { clipPath: 'inset(-10% -10% -10% -10%)' }], { duration: SWEEP_MS, delay: FADE_MS * 0.5, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'backwards' }));
    const tags = [liveLabels[n - 1], ...(n === 1 ? [brk] : []), ...(n >= 3 ? [bump] : [])];
    tags.forEach((t) => anims.add(t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: SWEEP_MS * 0.8, fill: 'backwards' })));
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
