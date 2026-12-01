// 「더했다 뺐다」(대본 03-케랄라 illam-1): 놋쇠 눈금판(ev-alt-scale)의 가운데 금 눈금이 π/4. 추(gold-bob)가 처음엔 가운데에 걸려 있다.
// '더하기·빼기'를 누를 때마다 다음 조각(+1, −1/3, +1/5, −1/7, +1/9)이 붙어 추가 실제 부분합 S₁…S₅(1, 2/3, 13/15, 76/105, 263/315)의 눈금으로 옮겨 간다 —
// 넘고 모자라기를 번갈아 하며 눈금 둘레로 모인다. 이름표에 지금까지의 합. 움직임 없음 설정이면 옮겨 앉은 모습만 보인다.
import { reducedMotion } from '../dom.js';
import { altSum, scaleX } from '../../rules/shapes.js';
import { animSet } from './sand-board.js';
import { makeScale, camFor } from './alt-scale.js';

const MOVE_MS = 900;

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 5;
  const reduced = reducedMotion();
  const { node, bob, put, nowX, say: tagText, camera } = makeScale(stage);
  const anims = animSet();
  let count = 0;
  put(Math.PI / 4);
  tagText(T.start);

  function show(k, animate) {
    const from = nowX();
    anims.finishAll(); // 빨리 누르면 앞 걸음을 끝내고 다음으로
    put(altSum(k));
    const text = T.tags[k - 1];
    tagText(text);
    say(text);
    camera(camFor(scaleX(altSum(k))), animate && !reduced ? anims : null, MOVE_MS, 'cubic-bezier(.3,.6,.3,1)');
    if (!animate || reduced) return;
    const to = nowX();
    const d = to - from;
    const px = (x) => `${x}%`;
    // 목적지를 조금 넘었다가 돌아와 앉는다(추의 관성) — 끝이 눈금에 닿은 채 left만 옮긴다
    anims.add(bob.animate([
      { left: px(from), rotate: '0deg' },
      { left: px(to + d * 0.1), rotate: `${Math.sign(d) * 5}deg`, offset: 0.62 },
      { left: px(to - d * 0.03), rotate: `${-Math.sign(d) * 2}deg`, offset: 0.85 },
      { left: px(to), rotate: '0deg' },
    ], { duration: MOVE_MS, easing: 'cubic-bezier(.3,.6,.3,1)' }));
  }

  return {
    node,
    label: () => T.act,
    act() {
      if (count >= total) return;
      count += 1;
      sfx('stop');
      show(count, true);
    },
    finish() {
      anims.finishAll();
      if (count < total) { count = total; show(count, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
