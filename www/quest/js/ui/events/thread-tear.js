// 「찢어진 실」(대본 04-케임브리지-하노버 wool-2): 보고만 넘기는 사건. 그린 지도(ev-thread-torn)의 아래(배로 점 쪽)에서 올라온 금실이
// 아래에서부터 환히 빛나며 바다 가운데까지 차오르다가(그림 속 금실을 따라 빛 띠가 자란다), 해어진 끝에서 3장의 금빛 보푸라기(fx-snap-thread)가
// 번쩍 갈라져 한 쪽은 왼쪽 케임브리지 메달로, 한 쪽은 오른쪽 하노버 메달로 당겨지며 옅어진다. 금실은 찢어진 채 은은히 남는다.
// 빛 띠 = 같은 그림을 밝게 해 그림 속 금실의 굽이를 따라 잘라 보인 것(clip-path) + 아래에서부터 드러나는 마스크(--sp). 코드로 그린 선은 없다.
// 끝나면 done → 다음 줄. 움직임 줄임이면 끝 모습으로 바로 끝낸다. 움직임은 2D 이동·회전·밝기·투명도·잘라 보이기만(thread-snap.js와 같은 틀).
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { band } from './thread-snap.js'; // 그림 속 금실을 따라 부풀린 띠(같은 1536×1024 그림 크기)

const W = 1536;
const H = 1024;
// 그림 속 금실의 가운데 선(아래 끝 → 해어진 매듭, 그림 px) — 그림에서 잰 자리
export const THREAD = [[754, 1024], [755, 1005], [756, 975], [761, 945], [770, 915], [778, 885], [777, 855], [772, 840], [764, 825], [756, 810], [749, 795], [747, 780],
  [750, 760], [757, 740], [762, 720], [765, 700], [764, 680], [760, 660], [757, 640], [756, 620], [757, 600], [758, 585], [760, 560], [763, 525], [765, 510], [767, 495], [768, 482]];
export const TEAR = { x: 768, y: 470 }; // 해어진 매듭(그림 px) — 보푸라기가 갈라지는 자리
const HALF = 8; // 빛 띠의 반 굵기(그림 px)
// 보푸라기 판(fx-snap-thread, 그림과 같은 3:2): 폭 22%. 판 안 두 조각 사이 가운데 (47.2%, 46.9%)가 매듭에 온다
const FRAY = { w: 22, cx: 47.2, cy: 46.9 };
const START_MS = 500;
const RUN_MS = 1600;
const FLARE_MS = 350;
const PULL_MS = 1500;
const REST = 0.55; // 찢어진 뒤 빛 띠가 남는 밝기
const FRAY_END = 0.75; // 당겨진 뒤 보푸라기가 남는 밝기

export function make({ T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const glow = el('img', { class: 'tt-glow', src: artUrl('ev-thread-torn'), alt: '', decoding: 'async', draggable: 'false' });
  glow.style.clipPath = `polygon(${band(THREAD, HALF)})`;
  const frayImg = (side) => el('img', { class: `tt-fray ${side}`, src: artUrl('fx-snap-thread'), alt: '', decoding: 'async', draggable: 'false' });
  const left = frayImg('l');
  const right = frayImg('r');
  left.style.clipPath = 'inset(0 52% 0 0)';
  right.style.clipPath = 'inset(0 0 0 48%)';
  const gap = el('div', { class: 'tt-gap' }, left, right);
  Object.assign(gap.style, {
    left: `${((TEAR.x / W) * 100 - (FRAY.cx / 100) * FRAY.w).toFixed(3)}%`,
    top: `${((TEAR.y / H) * 100 - (FRAY.cy / 100) * FRAY.w).toFixed(3)}%`,
    width: `${FRAY.w}%`, transformOrigin: `${FRAY.cx}% ${FRAY.cy}%`,
  });
  const node = el('div', { class: 'ev-layer ev-thread-tear' }, glow, gap);
  let ended = false;

  // 왼쪽 조각은 케임브리지(서쪽 메달, 그림 x 20%)로, 오른쪽 조각은 하노버(동쪽 메달, x 80%)로 당겨진다 — 판 폭의 70%(바다를 건너 두 땅 위로)
  const near = { l: { translate: '0 0', rotate: '0deg' }, r: { translate: '0 0', rotate: '0deg' } };
  // 좁은 화면(폰·세로)은 두 메달이 화면 밖이라 바다 양쪽 가까이(판 폭의 26%)까지만 — 조각이 화면 안에 남는다
  const narrow = globalThis.matchMedia?.('(max-width:1023px),(orientation:portrait)').matches;
  const pull = narrow ? 26 : 70;
  const away = { l: { translate: `-${pull}% 3%`, rotate: '-5deg' }, r: { translate: `${pull}% 3%`, rotate: '5deg' } };
  function look(s) { // 0 = 처음(빛 없음) · 1 = 찢어진 끝 모습
    node.style.setProperty('--sp', String(s));
    glow.style.opacity = s ? String(REST) : '0';
    for (const [img, k] of [[left, 'l'], [right, 'r']]) {
      const p = s ? away[k] : near[k];
      Object.assign(img.style, { translate: p.translate, rotate: p.rotate, opacity: s ? String(FRAY_END) : '0' });
    }
  }
  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancelAll();
    look(1);
    say(T.torn);
    done();
  }

  look(0);
  say(T.start);
  if (reduced) {
    look(1);
    queueMicrotask(() => { if (node.isConnected) finishNow(); });
  } else {
    clock.after(START_MS, () => {
      if (ended) return;
      sfx('whoosh');
      // ① 아래(배로 점 쪽)에서 매듭까지 빛 띠가 차오른다(마스크 --sp 0 → 1)
      glow.style.opacity = '1';
      const run = anims.add(node.animate([{ '--sp': 0 }, { '--sp': 1 }], { duration: RUN_MS, easing: 'cubic-bezier(.4,.1,.4,1)' }));
      node.style.setProperty('--sp', '1');
      run.finished.then(() => {
        if (ended || !node.isConnected) return;
        // ② 찢 — 매듭에서 보푸라기가 번쩍
        sfx('seep');
        for (const img of [left, right]) img.style.opacity = '1';
        const flare = anims.add(gap.animate([{ opacity: 0, scale: '0.7' }, { opacity: 1, scale: '1' }], { duration: FLARE_MS, easing: 'ease-out' }));
        flare.finished.then(() => {
          if (ended || !node.isConnected) return;
          // ③ 두 쪽이 케임브리지·하노버로 당겨지며 옅어지고, 빛 띠는 은은히 가라앉는다
          const pull = (img, k) => anims.add(img.animate([
            { translate: near[k].translate, rotate: near[k].rotate, opacity: 1 },
            { translate: away[k].translate, rotate: away[k].rotate, opacity: FRAY_END },
          ], { duration: PULL_MS, easing: 'cubic-bezier(.5,0,.3,1)' }));
          for (const [img, k] of [[left, 'l'], [right, 'r']]) Object.assign(img.style, { translate: away[k].translate, rotate: away[k].rotate, opacity: String(FRAY_END) });
          pull(left, 'l');
          const last = pull(right, 'r');
          anims.add(glow.animate([{ opacity: 1 }, { opacity: REST }], { duration: PULL_MS, easing: 'ease-out' }));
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
    finish() { ended = true; anims.cancelAll(); look(1); say(T.torn); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { ended = true; anims.cancelAll(); node.remove(); },
  };
}
