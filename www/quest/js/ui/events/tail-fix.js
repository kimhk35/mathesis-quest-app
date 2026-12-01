// 「꼬리 보정」(대본 03-케랄라 ker-boss): 같은 눈금판에서 추가 크게 흔들린다(S₂ 와 S₁ 사이를 오간다).
// '꼬리 보정'을 누르면 남은 꼬리의 몫(S₅에 −5/101)이 더해져 추가 가운데 금 눈금(π/4)에 거의 붙는다(0.7854). 한 번형 — 앉으면 done.
// 움직임 없음 설정이면 처음부터 흔들지 않고 S₅ 자리에 걸려 있다가, 누르면 곧바로 가운데에 앉는다.
import { reducedMotion } from '../dom.js';
import { altSum, tailFix, scaleX } from '../../rules/shapes.js';
import { animSet } from './drag.js';
import { makeScale, camFor } from './alt-scale.js';

const SWAY_MS = 1100;
const SETTLE_MS = 1500;
const N = 5;

export function make({ stage, T, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const { node, bob, put, nowX, say: tagText, camera } = makeScale(stage);
  const anims = animSet();
  const landing = altSum(N) + tailFix(N); // 0.7854 — π/4 와 눈금 한 칸의 1/500쯤 차이
  let fixed = false;
  put(altSum(N));
  camera(camFor((scaleX(altSum(1)) + scaleX(altSum(2))) / 2)); // 흔들리는 폭(S₂~S₁) 한가운데를 비춘다
  tagText(T.start);
  say(T.start);

  const sway = () => {
    // 크게 흔들림: S₂ ↔ S₁ 눈금 사이를 왕복(넘고 모자라는 폭 그대로)
    const px = (v) => `${scaleX(v)}%`;
    anims.add(bob.animate([
      { left: px(altSum(2)), rotate: '-4deg' },
      { left: px(altSum(1)), rotate: '4deg' },
    ], { duration: SWAY_MS, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }));
  };
  if (!reduced) sway();

  function settle(animate) {
    const from = nowX();
    anims.cancel();
    put(landing);
    tagText(T.fixed);
    say(T.fixed);
    if (!animate || reduced) return null;
    const to = nowX();
    const d = from - to;
    const px = (x) => `${x}%`;
    // 남은 폭이 절반씩 줄며 가운데에 감긴다(꼬리를 잃은 흔들림)
    const a = anims.add(bob.animate([
      { left: px(from), rotate: '0deg' },
      { left: px(to - d * 0.45), rotate: '3deg', offset: 0.28 },
      { left: px(to + d * 0.2), rotate: '-2deg', offset: 0.52 },
      { left: px(to - d * 0.08), rotate: '1deg', offset: 0.76 },
      { left: px(to), rotate: '0deg' },
    ], { duration: SETTLE_MS, easing: 'ease-in-out' }));
    return a;
  }

  return {
    node,
    label: () => T.act,
    act() {
      if (fixed) return;
      fixed = true;
      sfx('join');
      const a = settle(true);
      if (!a) { done(); return; }
      a.finished.then(() => { if (node.isConnected) done(); }, () => {});
    },
    finish() { if (!fixed) { fixed = true; settle(false); } else { anims.cancel(); put(landing); } },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancel(); node.remove(); },
  };
}
