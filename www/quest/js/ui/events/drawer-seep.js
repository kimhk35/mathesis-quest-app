// 「서랍」(대본 06-괴팅겐 drawer-seep): 보고만 넘기는 사건. 닫힌 서랍 그림(ev-drawer) 위에 틈으로 어둠이 새는 그림(ev-drawer-seep)을 겹쳐 바꿔 보인다.
// 두 그림은 꼭 겹치지 않으므로 한 번에 바꾸지 않는다: 그림자가 기어 온 왼쪽 아래에서 서랍 쪽(오른쪽 위)으로, 가장자리가 부드러운 가림막(mask)을
// 밀어 올리며 새 그림이 번져 든다(--ds 0 → 1, rules/shapes.js DRAWER). 다 번지면 done → 다음 줄('조각들이 … 서랍 틈으로 스며든다').
// 코드로 그린 그림자·도형 없음 — 그린 두 그림만. 움직임 줄임이면 끝 모습(어둠이 스민 서랍)으로 바로 끝낸다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { DRAWER } from '../../rules/shapes.js';

const START_MS = 500;
const SEEP_MS = 3400;

export function make({ T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const seep = el('img', { class: 'ds-seep', src: artUrl(DRAWER.seep), alt: '', decoding: 'async', draggable: 'false' });
  // 가림막: --ds = 0이면 모두 가림, 1이면 모두 보임(가장자리 폭 feather %)
  const F = DRAWER.feather;
  const m = `linear-gradient(${DRAWER.angle}deg, #000 calc(var(--ds) * ${100 + F}% - ${F}%), transparent calc(var(--ds) * ${100 + F}%))`;
  seep.style.webkitMaskImage = m;
  seep.style.maskImage = m;
  const tag = el('p', { class: 'ev-tag on ds-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-drawer-seep' }, seep, tag);
  let ended = false;
  const set = (v) => { node.style.setProperty('--ds', String(v)); node.dataset.seep = v >= 1 ? 'in' : v > 0 ? 'seeping' : 'closed'; };
  set(0);
  say(T.start);

  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancelAll();
    set(1);
    tag.textContent = T.gone;
    say(T.gone);
    done();
  }

  function start() {
    if (ended || !node.isConnected) return;
    sfx('seep');
    node.dataset.seep = 'seeping';
    const a = anims.add(node.animate([{ '--ds': 0 }, { '--ds': 1 }], { duration: SEEP_MS, easing: 'cubic-bezier(.45,.05,.4,1)' }));
    a.finished.then(() => { if (node.isConnected) finishNow(); }, () => {});
  }

  if (reduced) queueMicrotask(() => { if (node.isConnected) finishNow(); });
  else clock.after(START_MS, start);

  return {
    node,
    label: () => T.label ?? '',
    act() {},
    finish() { finishNow(); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { ended = true; anims.cancelAll(); node.remove(); },
  };
}
