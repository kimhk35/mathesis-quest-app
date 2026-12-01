// 「그림자 걷기」(설계서 10.13 표 2, 장면 school-end): ev-shadow-atlas 그림 속 펼친 지도책 위에 그림자(fx-shadow)가 얼룩져 있다.
// 문지르면(누른 채 그림자 폭의 60%만큼 움직이면) 또는 '문질러 걷어 내기'를 누르면 한 번 걷히고(350ms, 옅게·작게, rub),
// 1100ms 뒤 900ms 동안 다시 번진다(seep). 셋째 걷기 뒤 다시 번지기가 끝나면 사건이 끝난다(done).
// 그림자는 곱하기(multiply)로 섞어 책장의 금빛 위에 먹물처럼 스민다. 움직임은 2D scale·opacity만.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { onDrag, animSet } from './drag.js';

// 그림(1536×1024) 위 자리(%): 펼친 책장의 가운데(책 x 35~65%, 책장 y 57~71%), 폭 23%. 납작하게(squash) 눕혀 책장 위에 얹는다.
export const SHADOW = { x: 49.5, y: 63.5, w: 23, squash: 0.45 };
const LIFT = { opacity: 0.12, scale: 0.85 };
const BACK = { opacity: 0.9, scale: 1.04 };
const LIFT_MS = 350;
const WAIT_MS = 1100;
const SEEP_MS = 900;

export function make({ stage, T, clock, sfx, def, done, say = () => {} }) {
  const total = def?.presses ?? 3;
  const reduced = reducedMotion();
  const img = el('img', { class: 'sr-shadow', src: artUrl('fx-shadow'), alt: '', decoding: 'async', draggable: 'false' });
  const spot = el('div', { class: 'sr-spot' }, img);
  Object.assign(spot.style, { left: `${SHADOW.x}%`, top: `${SHADOW.y}%`, width: `${SHADOW.w}%` });
  spot.style.setProperty('--squash', String(SHADOW.squash));
  const hint = el('p', { class: 'ev-hint sr-hint', 'aria-hidden': 'true', text: T.hint });
  const node = el('div', { class: 'ev-layer ev-touch ev-shadow-rub' }, spot, hint);
  const anims = animSet();
  let look = { ...BACK };
  let count = 0;
  let pending = null; // 다시 번지기 예약
  let rubbing = 0; // 이번 문지르기에서 움직인 거리(px)
  let last = null;

  function setLook(to, ms, easing = 'ease-out') {
    const from = look;
    look = { ...to };
    img.style.opacity = String(to.opacity);
    img.style.scale = String(to.scale);
    if (reduced || !ms) return null;
    return anims.add(img.animate([
      { opacity: from.opacity, scale: String(from.scale) },
      { opacity: to.opacity, scale: String(to.scale) },
    ], { duration: ms, easing }));
  }

  // 걷힘 → 기다림 → 다시 번짐이 끝날 때까지는 busy. 그동안 누른 '하기'(단추·Enter)는 줄 세워 두었다가 번짐이 끝나면 차례로 걷는다
  // (무대의 누른 수 k와 걷힌 수가 늘 같다 — 빨리 세 번 눌러도 세 번 걷히고 세 번 번진다).
  let busy = false;
  let queued = 0;
  function lift() {
    busy = true;
    count += 1;
    hint.classList.add('gone');
    sfx('rub');
    setLook(LIFT, LIFT_MS, 'cubic-bezier(.2,.7,.3,1)');
    const n = count;
    pending = clock.after(WAIT_MS, () => {
      pending = null;
      sfx('seep');
      const a = setLook(BACK, SEEP_MS, 'cubic-bezier(.45,0,.3,1)');
      const settled = () => {
        busy = false;
        if (n >= total) { done(); return; }
        if (queued > 0) { queued -= 1; lift(); }
      };
      if (!a) settled();
      else a.finished.then(() => { if (node.isConnected) settled(); }, () => {});
    });
  }

  setLook(BACK, 0);
  say(T.hint);

  return {
    node,
    label: () => T.act,
    act() { if (busy) queued += 1; else lift(); },
    // 문지르기: 누른 채 움직인 거리가 그림자 폭의 60%가 되면 한 번 걷힌다. 문지르는 동안 그림자가 조금씩 옅어진다.
    // 걷힌 뒤 다시 번질 때까지는 문질러도 세지 않는다(한 번 걷기 = 한 번 번짐).
    drag(onUnit) {
      onDrag(node, stage, {
        start(p) { rubbing = 0; last = p; },
        move(p) {
          if (!last) return;
          const d = Math.hypot(p.cx - last.cx, p.cy - last.cy);
          last = p;
          if (busy || count >= total) { rubbing = 0; return; } // 걷힌 동안에는 다시 번질 때까지 기다린다
          rubbing += d;
          const need = (SHADOW.w / 100) * p.w * 0.6;
          if (rubbing >= need) { rubbing = 0; onUnit(); return; }
          img.style.opacity = String(BACK.opacity - 0.35 * (rubbing / need));
        },
        end() { last = null; rubbing = 0; if (!busy) img.style.opacity = String(look.opacity); },
      });
    },
    finish() { pending?.(); pending = null; busy = false; queued = 0; anims.cancel(); hint.classList.add('gone'); setLook(BACK, 0); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { pending?.(); anims.cancel(); node.remove(); },
  };
}
