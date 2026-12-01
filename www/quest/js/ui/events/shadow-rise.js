// 「그림자가 일어선다」(설계서 10.13 표 7, 장면 boss): 보고만 넘기는 사건. 단추 없이 '건너뛰기'만(Space = 빨리 감기).
// ev-shadow-rise 그림이 어둠(밝기 .35)에서 깨어나는 동안, 그림 속 그림자 발치(아래 가운데)에서 그림자(fx-shadow)가
// 2.6초 동안 커지며(scale .3 → 2.8) 짙어져(opacity 0 → .85) 화면을 덮는다(rise). 끝나면 done → 해설 두 줄 → 보스 전투.
// 움직임 줄임이면 끝 모습을 바로 보이고 끝낸다. 움직임은 2D scale·opacity·밝기(filter)만.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './drag.js';

// 그림 속 그림자의 발치(그림 x 50%, y 79%)에서 일어선다. 판 폭 = 그림 폭 40%(정사각 판, 아래 가운데 기준).
export const RISE = { x: 50, y: 80, w: 40, from: 0.3, to: 2.8, opacity: 0.85, ms: 2600 };
const DIM = 'brightness(.35) saturate(.8)';
const LIT = 'brightness(1) saturate(1)';
const FADE_IN_MS = 700;

export function make({ stage, T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const art = stage.querySelector(':scope > .art');
  const img = el('img', { class: 'rs-shadow', src: artUrl('fx-shadow'), alt: '', decoding: 'async', draggable: 'false' });
  const node = el('div', { class: 'ev-layer ev-shadow-rise' }, img);
  Object.assign(img.style, { left: `${RISE.x - RISE.w / 2}%`, width: `${RISE.w}%`, bottom: `${100 - RISE.y}%` });
  const anims = animSet();
  let ended = false;

  function endLook() {
    img.style.opacity = String(RISE.opacity);
    img.style.scale = String(RISE.to);
    if (art) art.style.filter = LIT;
  }
  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancel();
    endLook();
    done();
  }

  say(T.label);
  if (reduced) {
    sfx('rise');
    endLook();
    // 끝 모습 뒤 바로 다음 줄로(사건 손잡이가 talk.js에 넘어간 다음에)
    queueMicrotask(() => { if (node.isConnected) finishNow(); });
  } else {
    if (art) art.style.filter = DIM;
    img.style.opacity = '0';
    img.style.scale = String(RISE.from);
    // 사건 그림이 다 떠오른 뒤(.7초) 일어서기 시작한다
    clock.after(FADE_IN_MS, () => {
      if (ended) return;
      sfx('rise');
      const easing = 'cubic-bezier(.5,0,.25,1)';
      const a = anims.add(img.animate([
        { opacity: 0, scale: String(RISE.from) },
        { opacity: RISE.opacity * 0.7, scale: String(RISE.from + (RISE.to - RISE.from) * 0.45), offset: 0.55 },
        { opacity: RISE.opacity, scale: String(RISE.to) },
      ], { duration: RISE.ms, easing }));
      if (art) anims.add(art.animate([{ filter: DIM }, { filter: LIT }], { duration: RISE.ms * 0.7, easing: 'ease-out' }));
      endLook();
      a.finished.then(() => { if (node.isConnected) finishNow(); }, () => {});
    });
  }

  return {
    node,
    label: () => T.label ?? '',
    act() {},
    finish() { ended = true; anims.cancel(); endLook(); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { ended = true; anims.cancel(); if (art) art.style.filter = ''; node.remove(); },
  };
}
