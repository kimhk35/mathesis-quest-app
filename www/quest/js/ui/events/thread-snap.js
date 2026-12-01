// 「끊긴 금실」(대본 03-케랄라 ker-ending): 보고만 넘기는 사건. 그린 시간 지도(ev-thread-sea)에서 케랄라 메달(오른쪽)의 금실이
// 서쪽 바다 쪽으로 환히 빛나며 뻗어 나가다가(그림 속 금실을 따라 빛 띠가 자란다) 바다 한가운데서 툭 끊어진다 —
// 끊긴 자리에서 그린 금빛 보푸라기(fx-snap-thread)가 두 쪽으로 흩날려 옅어지고, 금실은 끊긴 채 은은히 남는다.
// 빛 띠 = 같은 그림을 밝게 해 그림 속 금실의 굽이를 따라 잘라 보인 것(clip-path) + 케랄라 쪽에서부터 드러나는 마스크(--sp). 코드로 그린 선은 없다.
// 좁은 화면 '카메라'(--cx): 케랄라 메달(.72)에서 출발해 실을 따라 끊기는 곳(.5)으로 간다. 끝나면 done → 다음 줄. 움직임 줄임이면 끝 모습으로 바로 끝낸다.
// 움직임은 2D 이동·회전·밝기·투명도·잘라 보이기만.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';

const W = 1536;
const H = 1024;
// 그림 속 금실 오른쪽 조각의 가운데 선(케랄라 메달 가장자리 → 서쪽 끊긴 끝, 그림 px)
export const RIGHT = [[1195, 538], [1183, 535], [1143, 518], [1110, 500], [1077, 485], [1050, 475], [1023, 468], [983, 469], [933, 474], [900, 477], [867, 472], [833, 465], [790, 457], [757, 450]];
export const BREAK = { x: 744, y: 452 }; // 끊긴 자리(그림 px) — 두 조각 끝 사이
const HALF = 7; // 빛 띠의 반 굵기(그림 px)
// 끊기는 곳의 보푸라기 판(fx-snap-thread, 그림과 같은 3:2 — 높이도 그림 높이의 16%): 폭 16%. 판 안 두 조각 사이 가운데 (47.2%, 46.9%)가 끊긴 자리에 온다
const FRAY = { w: 16, cx: 47.2, cy: 46.9, tilt: 8 };
const CAM = { from: 0.72, to: 0.5 };
const START_MS = 500;
const RUN_MS = 1700;
const FLARE_MS = 350;
const SCATTER_MS = 1300;
const REST = 0.55; // 끊긴 뒤 빛 띠가 남는 밝기
const FRAY_END = 0.22; // 끊긴 뒤 보푸라기가 남는 밝기

const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;
// 꺾은선을 ±HALF 두께로 부풀린 띠(clip-path polygon)
export function band(pts, half) {
  const side = (sign) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + (sign * -(b[1] - a[1]) / len) * half, p[1] + (sign * (b[0] - a[0]) / len) * half];
  });
  return [...side(1), ...side(-1).reverse()].map((p) => `${pct(p[0], W)} ${pct(p[1], H)}`).join(', ');
}

export function make({ stage, T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const glow = el('img', { class: 'ts-glow', src: artUrl('ev-thread-sea'), alt: '', decoding: 'async', draggable: 'false' });
  glow.style.clipPath = `polygon(${band(RIGHT, HALF)})`;
  const frayImg = (side) => el('img', { class: `ts-fray ${side}`, src: artUrl('fx-snap-thread'), alt: '', decoding: 'async', draggable: 'false' });
  const left = frayImg('l');
  const right = frayImg('r');
  // 두 조각 사이(판의 47.2%)에서 갈라 보인다
  left.style.clipPath = 'inset(0 52% 0 0)';
  right.style.clipPath = 'inset(0 0 0 48%)';
  const gap = el('div', { class: 'ts-gap' }, left, right);
  Object.assign(gap.style, {
    left: `${((BREAK.x / W) * 100 - (FRAY.cx / 100) * FRAY.w).toFixed(3)}%`,
    top: `${((BREAK.y / H) * 100 - (FRAY.cy / 100) * FRAY.w).toFixed(3)}%`,
    width: `${FRAY.w}%`, transformOrigin: `${FRAY.cx}% ${FRAY.cy}%`, rotate: `${FRAY.tilt}deg`,
  });
  const node = el('div', { class: 'ev-layer ev-thread-snap' }, glow, gap);
  const cx0 = stage?.style.getPropertyValue('--cx') ?? ''; // 사건 전의 카메라(그림이 남으면 destroy가 되돌린다)
  let ended = false;

  const fray = { l: { translate: '0 0', rotate: '0deg' }, r: { translate: '0 0', rotate: '0deg' } };
  const away = { l: { translate: '-45% -14%', rotate: '-14deg' }, r: { translate: '28% 10%', rotate: '9deg' } };
  function look(stage1) { // 0 = 처음(빛 없음) · 1 = 끊긴 끝 모습
    node.style.setProperty('--sp', String(stage1));
    glow.style.opacity = stage1 ? String(REST) : '0';
    for (const [img, k] of [[left, 'l'], [right, 'r']]) {
      const s = stage1 ? away[k] : fray[k];
      Object.assign(img.style, { translate: s.translate, rotate: s.rotate, opacity: stage1 ? String(FRAY_END) : '0' });
    }
  }
  function endLook() { look(1); stage?.style.setProperty('--cx', String(CAM.to)); }
  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancelAll();
    endLook();
    done();
  }

  look(0);
  say(T.start);
  if (reduced) {
    endLook();
    queueMicrotask(() => { if (node.isConnected) finishNow(); });
  } else {
    clock.after(START_MS, () => {
      if (ended) return;
      sfx('whoosh');
      // ① 케랄라 메달에서 서쪽으로 빛 띠가 자란다(마스크 --sp 0 → 1)
      glow.style.opacity = '1';
      const run = anims.add(node.animate([{ '--sp': 0 }, { '--sp': 1 }], { duration: RUN_MS, easing: 'cubic-bezier(.4,.1,.4,1)' }));
      node.style.setProperty('--sp', '1');
      if (stage) anims.add(stage.animate([{ '--cx': CAM.from }, { '--cx': CAM.to }], { duration: RUN_MS, easing: 'cubic-bezier(.45,0,.35,1)' }));
      run.finished.then(() => {
        if (ended || !node.isConnected) return;
        // ② 툭 — 끊긴 자리에 보푸라기가 번쩍
        sfx('seep');
        for (const img of [left, right]) img.style.opacity = '1';
        const flare = anims.add(gap.animate([{ opacity: 0, scale: '0.7' }, { opacity: 1, scale: '1' }], { duration: FLARE_MS, easing: 'ease-out' }));
        flare.finished.then(() => {
          if (ended || !node.isConnected) return;
          // ③ 두 쪽이 물결 위로 흩날리며 옅어지고, 빛 띠는 은은히 가라앉는다
          const drift = (img, k) => anims.add(img.animate([
            { translate: fray[k].translate, rotate: fray[k].rotate, opacity: 1 },
            { translate: away[k].translate, rotate: away[k].rotate, opacity: FRAY_END },
          ], { duration: SCATTER_MS, easing: 'cubic-bezier(.3,.6,.3,1)' }));
          for (const img of [left, right]) Object.assign(img.style, { translate: away[img === left ? 'l' : 'r'].translate, rotate: away[img === left ? 'l' : 'r'].rotate, opacity: String(FRAY_END) });
          drift(left, 'l');
          const last = drift(right, 'r');
          anims.add(glow.animate([{ opacity: 1 }, { opacity: REST }], { duration: SCATTER_MS, easing: 'ease-out' }));
          glow.style.opacity = String(REST);
          last.finished.then(() => { if (node.isConnected) finishNow(); }, () => {});
        }, () => {});
      }, () => {});
    });
  }

  return {
    node,
    label: () => T.label ?? '',
    act() {},
    finish() { ended = true; anims.cancelAll(); endLook(); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      ended = true;
      anims.cancelAll();
      node.remove();
      // 카메라를 사건 전 자리로 — 단, 그림이 닫히며 옅어지는 중(.off)이면 그대로 둔다(thread-escape.js와 같음)
      if (stage && !stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
    },
  };
}
