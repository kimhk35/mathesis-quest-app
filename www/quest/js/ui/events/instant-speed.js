// 「한순간의 빠르기」(대본 04-케임브리지-하노버 wool-1): 사과밭의 비탈 홈(ev-speed-board) 위를 놋쇠 공(brass-ball)이 구른다. 거리 s = t².
// 공은 1초 지점(옅은 공 한 개가 그 자리에 남는다)에서 출발한다. 누를 때마다 잰 시간 h가 1초 → 0.1초 → 0.01초로 짧아지고,
// 공은 그 h초 동안 실제로 갈 만큼(s: 1 → (1 + h)²) 구른다. 잰 구간은 같은 그림을 밝게 해 홈 결을 따라 잘라 보인다(clip-path, 코드로 그린 선 없음).
// 이름표: '잰 시간 h초 · 평균 빠르기 avgSpeed(h)' = 3 → 2.1 → 2.01(rules/shapes.js). 좁은 화면 '카메라'(--cx)는 공을 따라간다.
// 움직임은 left·top·rotate·opacity(2D)뿐. 움직임 줄임이면 구른 뒤 모습만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { avgSpeed, slopePos, SLOPE } from '../../rules/shapes.js';

const HS = [1, 0.1, 0.01];
const W = 1536;
const H = 1024;
const BALL_R = 24; // 그린 공의 반지름(그림 px) — 구른 길이 / 반지름 = 돈 각도
const BAND = 13; // 잰 구간 빛 띠의 반 굵기(그림 px) — 홈의 밝은 결 폭
const BACK_MS = 450; // 공이 1초 지점으로 돌아가는 시간
const rollMs = (h) => Math.round(450 + 1150 * Math.sqrt(h));
const N = 14; // 구르는 길의 표본 수(시간을 고르게 나눠 s = t² 그대로)
const fmt = (v) => String(+v.toFixed(4));
// 좁은 화면 카메라: 공의 가로 자리를 따라가되 그림 밖이 보이지 않게
export const camFor = (x) => +Math.min(0.7, Math.max(0.3, x / 100)).toFixed(4);

const px = (p) => [(p.x / 100) * W, (p.y / 100) * H];
const dist = (a, b) => Math.hypot(...px(a).map((v, i) => v - px(b)[i]));
// 잰 구간(시각 1 ~ 1 + h)의 홈 결을 감싼 띠(clip-path polygon, 그림 %)
function band(h) {
  const a = px(slopePos(1));
  const b = px(slopePos(1 + h));
  const d = [SLOPE.to[0] - SLOPE.from[0], SLOPE.to[1] - SLOPE.from[1]].map((v, i) => v * (i ? H : W) / 100);
  const len = Math.hypot(...d);
  const [ux, uy] = [d[0] / len, d[1] / len];
  const [nx, ny] = [-uy * BAND, ux * BAND];
  const ext = BALL_R * 0.6; // 공 그림 밑까지 살짝 덮는다
  const ends = [[a[0] - ux * ext, a[1] - uy * ext], [b[0] + ux * ext, b[1] + uy * ext]];
  const pts = [[ends[0][0] + nx, ends[0][1] + ny], [ends[1][0] + nx, ends[1][1] + ny], [ends[1][0] - nx, ends[1][1] - ny], [ends[0][0] - nx, ends[0][1] - ny]];
  return `polygon(${pts.map(([x, y]) => `${((x / W) * 100).toFixed(3)}% ${((y / H) * 100).toFixed(3)}%`).join(', ')})`;
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? HS.length;
  const reduced = reducedMotion();
  const anims = animSet();
  const glow = el('img', { class: 'is-glow', src: artUrl('ev-speed-board'), alt: '', decoding: 'async', draggable: 'false' });
  const mark = el('img', { class: 'is-ball is-mark', src: artUrl('brass-ball'), alt: '', decoding: 'async', draggable: 'false' });
  const ball = el('img', { class: 'is-ball is-run', src: artUrl('brass-ball'), alt: '', decoding: 'async', draggable: 'false' });
  const tag = el('p', { class: 'ev-tag on is-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-instant-speed' }, glow, mark, ball, tag);
  const cx0 = stage?.style.getPropertyValue('--cx') ?? '';
  const start = slopePos(1);
  let k = 0;
  let spin = 0; // 지금까지 돈 각도(공이 돌아갈 때는 그대로)

  const put = (img, p, rot) => { img.style.left = `${p.x}%`; img.style.top = `${p.y}%`; if (rot != null) img.style.rotate = `${rot}deg`; };
  const camera = (x) => stage?.style.setProperty('--cx', String(camFor(x)));
  put(mark, start);
  put(ball, start, 0);
  glow.style.opacity = '0';
  camera(start.x);
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const h = HS[n - 1];
    const from = { x: parseFloat(ball.style.left), y: parseFloat(ball.style.top) };
    const spin0 = spin;
    const end = slopePos(1 + h);
    spin = spin0 + (dist(start, end) / BALL_R) * (180 / Math.PI);
    put(ball, end, spin);
    camera(end.x);
    glow.style.clipPath = band(h);
    glow.style.opacity = '1';
    const text = T.tag.replace('{h}', fmt(h)).replace('{v}', fmt(avgSpeed(h)));
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    // ① 1초 지점으로 돌아가기(앞 걸음에서 굴러간 자리였다면) ② h초 동안 구르기 — 시간을 고르게 나눈 표본으로 s = t² 그대로
    const back = Math.abs(from.x - start.x) > 0.01 ? BACK_MS : 0;
    const roll = rollMs(h);
    const all = back + roll;
    const frames = [];
    const cams = [];
    if (back) {
      frames.push({ left: `${from.x}%`, top: `${from.y}%`, rotate: `${spin0}deg`, opacity: 1, offset: 0 });
      frames.push({ left: `${from.x}%`, top: `${from.y}%`, rotate: `${spin0}deg`, opacity: 0, offset: (back * 0.45) / all });
      frames.push({ left: `${start.x}%`, top: `${start.y}%`, rotate: `${spin0}deg`, opacity: 0, offset: (back * 0.55) / all });
      cams.push({ '--cx': camFor(from.x), offset: 0 }, { '--cx': camFor(start.x), offset: back / all });
    }
    for (let i = 0; i <= N; i++) {
      const p = slopePos(1 + (h * i) / N);
      const off = (back + (roll * i) / N) / all;
      frames.push({ left: `${p.x}%`, top: `${p.y}%`, rotate: `${spin0 + (dist(start, p) / BALL_R) * (180 / Math.PI)}deg`, opacity: 1, offset: off });
      if (!back || i > 0) cams.push({ '--cx': camFor(p.x), offset: off });
    }
    anims.add(ball.animate(frames, { duration: all, easing: 'linear' }));
    if (stage) anims.add(stage.animate(cams, { duration: all, easing: 'linear' }));
    // 잰 구간은 공이 다 구른 뒤에 밝아진다
    anims.add(glow.animate([{ opacity: 0 }, { opacity: 0, offset: all / (all + 400) }, { opacity: 1 }], { duration: all + 400, easing: 'ease-out' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx('road');
      show(k, true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(k, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      anims.cancelAll();
      node.remove();
      if (stage && !stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
    },
  };
}
