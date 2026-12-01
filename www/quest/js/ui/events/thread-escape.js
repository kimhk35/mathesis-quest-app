// 「검은 실」(대본 02-시라쿠사 boss-fall): 보고만 넘기는 사건. 쓰러진 그림자에서 검은 실 한 올이 빠져나와 바다 너머로 사라진다.
// ev-black-thread 그림의 왼쪽 아래 금빛 활꼴(모래판 위 둥근 금박) 오른쪽 끝에서 검은 실(fx-black-thread, 오려 낸 가로 띠)이
// 수평선(달빛 길 옆) 쪽으로 기울어 뽑혀 나오고(왼쪽 끝을 축으로 scale-x 0.04 → 1), 그대로 수평선으로 날아가며 작아지고 옅어진다.
// 실이 뽑힐 때 활꼴이 한 번 밝아진다(그림 사본 + 밝기). 끝나면 done → 다음 줄. 움직임 줄임이면 끝 모습(실 없음)으로 바로 끝낸다.
// 좁은 화면 '카메라'(--cx): 활꼴(.3)에서 출발해 실을 따라 수평선(.72)으로 간다(끝난 뒤 이어지는 대사도 수평선을 본다).
// 움직임은 2D translate·rotate·scale·opacity·filter만.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './drag.js';

// 실 판(3:2 — 그림과 같은 비율, 폭 w = 그림 폭 %). 판 안의 실: 왼쪽 끝 판 (4%, 47%), 오른쪽 끝 96.5%.
// 뽑혀 나오는 곳(활꼴 오른쪽 끝, 그림 22% 64%) → 사라지는 곳(수평선 달빛 옆, 그림 84% 44.5%)
export const ESCAPE = { from: { x: 22, y: 64 }, to: { x: 84, y: 44.5 }, w: 36, end: { x: 4, y: 47 }, ms: 4200, last: 0.1 };
const FADE_IN_MS = 700;
const CAM = { from: 0.3, to: 0.72 };
const PULL = 0.25; // 뽑혀 나오는 데 쓰는 몫
const DOME = 'radial-gradient(ellipse 11% 10% at 17% 66%, #000 60%, transparent 100%)';

// 그림의 가로·세로 %는 길이가 다르다(3:2) — 기울기는 화면 길이로 잰다
const angle = (a, b) => (Math.atan2((b.y - a.y) / 1.5, b.x - a.x) * 180) / Math.PI;

export function make({ stage, T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const { from, to, w, end } = ESCAPE;
  const thread = el('img', { class: 'te-thread', src: artUrl('fx-black-thread'), alt: '', decoding: 'async', draggable: 'false' });
  const box = { left: from.x - (end.x / 100) * w, top: from.y - (end.y / 100) * w };
  Object.assign(thread.style, { left: `${box.left}%`, top: `${box.top}%`, width: `${w}%`, transformOrigin: `${end.x}% ${end.y}%`, rotate: `${angle(from, to)}deg`, opacity: '0' });
  const dome = el('img', { class: 'te-dome', src: artUrl('ev-black-thread'), alt: '', decoding: 'async', draggable: 'false' });
  dome.style.setProperty('--m', DOME);
  const node = el('div', { class: 'ev-layer ev-thread-escape' }, dome, thread);
  const cx0 = stage?.style.getPropertyValue('--cx') ?? ''; // 사건 전의 카메라(그림이 남으면 destroy가 되돌린다)
  let ended = false;

  // 판 왼쪽 끝을 그림의 점 p로 옮기는 translate(판 크기 %, 판은 그림과 같은 비율이라 가로·세로 같은 w)
  const go = (p) => `${(((p.x - from.x) / w) * 100).toFixed(2)}% ${(((p.y - from.y) / w) * 100).toFixed(2)}%`;
  function endLook() { thread.style.opacity = '0'; dome.style.opacity = '0'; stage?.style.setProperty('--cx', String(CAM.to)); }
  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancel();
    endLook();
    done();
  }

  say(T.label);
  if (reduced) {
    endLook();
    queueMicrotask(() => { if (node.isConnected) finishNow(); });
  } else {
    clock.after(FADE_IN_MS, () => {
      if (ended) return;
      sfx('whoosh');
      const ms = ESCAPE.ms;
      const tilt = angle(from, to);
      // 바다 위로 살짝 떠오르는 활 모양 길: 30% → 75% → 수평선. 멀어질수록 작아지고, 마지막에 옅어진다
      const along = (t, lift) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - lift });
      const a = anims.add(thread.animate([
        { translate: go(from), rotate: `${tilt + 6}deg`, scale: '0.04 0.6', opacity: 0, easing: 'cubic-bezier(.3,.6,.4,1)' },
        { translate: go(from), rotate: `${tilt - 3}deg`, scale: '1 1', opacity: 1, offset: PULL, easing: 'cubic-bezier(.5,0,.6,1)' },
        { translate: go(along(0.3, 2)), rotate: `${tilt + 2}deg`, scale: '0.82 0.9', opacity: 1, offset: 0.5 },
        { translate: go(along(0.75, 2.5)), rotate: `${tilt - 1}deg`, scale: '0.38 0.55', opacity: 0.9, offset: 0.8, easing: 'cubic-bezier(.3,.4,.5,1)' },
        { translate: go(to), rotate: `${tilt}deg`, scale: `${ESCAPE.last} ${ESCAPE.last * 2}`, opacity: 0 },
      ], { duration: ms }));
      if (stage) anims.add(stage.animate([{ '--cx': CAM.from }, { '--cx': CAM.from, offset: PULL * 0.8 }, { '--cx': CAM.to }], { duration: ms, easing: 'cubic-bezier(.45,0,.35,1)' }));
      anims.add(dome.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.12 }, { opacity: 0.35, offset: PULL }, { opacity: 0 }], { duration: ms * 0.6, easing: 'ease-out' }));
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
    destroy() {
      ended = true;
      anims.cancel();
      node.remove();
      // 카메라를 사건 전 자리로 — 단, 그림이 닫히며 옅어지는 중(.off)이면 그대로 둔다(road-trace.js와 같음)
      if (stage && !stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
    },
  };
}
