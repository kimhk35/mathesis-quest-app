// 「비율 저울」(대본 06-괴팅겐 gau-3): 밤의 셈방 책상 위 그린 천칭(ev-ratio-scale — 눈금 없음).
// 앞의 수와 다음 수를 숫자 카드(fx-number-card)에 적어 두 접시에 세우고, 받침점(rules/shapes.js SCALE_PIVOT — 그림에서 잰 가로대 가운데 마디)을
// 축으로 금박 바늘이 돈다. 바늘 = 금박 그림(fx-gold-leaf)을 가는 바늘 모양으로 자른 것(clip-path), '1' 표시는 게임 글자.
// 바늘 각도 = (1 − r) × 60°(needleAngle): 똑바로 서면 '1'. 처음엔 빈 저울(60°).
// 단계형 세 번(대사 한 줄에 누름 하나 — 줄이 말하는 쌍이 그 누름에 보인다):
//   1번: 1/4 · 1/8 → 0.5(30°)
//   2번: 1/9 · 1/10 → 0.9(6°), 이어서 1/99 · 1/100 → 0.99(0.6°) — 한 누름 안에서 차례로(대사 "1/9 다음 1/10은 0.9배, 1/99 다음 1/100은 0.99배").
//        움직임 줄임이면 카드는 끝 모습(1/99 · 1/100)만, 이름표에 두 쌍이 다 남는다('1/9 다음 1/10 = 0.9배 → 1/99 다음 1/100 = 0.99배').
//   3번: 1/99² · 1/100² → 0.9801(1.194°) — 이것도 1 쪽.
// 움직임은 top·opacity·rotate(2D)뿐. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { SCALE_PIVOT, RATIO, NUMBER_CARD, needleAngle } from '../../rules/shapes.js';

const DROP_MS = 600;
const SWING_MS = 1100;
const SWAP_MS = 900; // 1·3번: 앞 쌍이 지고 새 쌍이 뜬다
const DOUBLE_MS = 3000; // 2번: 1/9 · 1/10을 보이고 머문 뒤 1/99 · 1/100으로
const [PL, PT, PR, PB] = NUMBER_CARD.paint;
const CARD_H = RATIO.card * ((PB - PT) / (PR - PL)) * 1.5; // 카드 높이(그림 높이 %)
// 누름마다 보일 쌍(UI.events['ratio-scale'].pairs의 번호)과 비율 — 2번은 둘
const STEPS = [[0], [1, 2], [3]];

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const values = T.values.map(Number);
  const cards = RATIO.pans.map((p, side) => {
    const img = el('img', { class: 'rs-card-art', src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
    const c = el('div', { class: 'rs-card', 'data-side': side ? 'right' : 'left' }, img, el('span', { class: 'rs-num' }));
    Object.assign(c.style, { left: `${p.x - RATIO.card / 2}%`, top: `${p.y - CARD_H}%`, width: `${RATIO.card}%`, height: `${CARD_H}%` });
    return c;
  });
  const needle = el('span', { class: 'rs-needle' });
  needle.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  Object.assign(needle.style, { left: `${SCALE_PIVOT.x}%`, top: `${SCALE_PIVOT.y}%`, width: `${RATIO.needle.w}%`, height: `${RATIO.needle.len}%` });
  const one = el('span', { class: 'rs-one', text: T.one });
  one.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  Object.assign(one.style, { left: `${SCALE_PIVOT.x}%`, top: `${RATIO.one}%` });
  const tag = el('p', { class: 'ev-tag on rs-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-ratio-scale' }, ...cards, needle, one, tag);
  let k = 0;
  const deg = (r) => `${-needleAngle(r)}deg`; // 왼쪽(무거운 앞 수 쪽)으로 기운다
  needle.style.rotate = `${-RATIO.rest}deg`;
  node.dataset.n = '0';
  say(T.start);

  const nums = () => cards.map((c) => c.querySelector('.rs-num:not(.old)'));
  // 카드 글을 바꾸며, 지나가는 글(old)을 잠깐 남겨 옅게 바꿔 보인다 — 끝나면(또는 건너뛰면) 지운다
  function ghost(c, text) {
    const s = el('span', { class: 'rs-num old', text });
    s.style.opacity = '0'; // 움직임 밖에서는 보이지 않는다(움직임이 짙기를 맡음)
    c.append(s);
    return s;
  }
  const drop = (s) => s.remove();

  function show(n, animate) {
    anims.finishAll();
    node.querySelectorAll('.rs-num.old').forEach(drop);
    const was = Number(node.dataset.n);
    const prevPair = was ? STEPS[was - 1].at(-1) : null;
    const [first, last] = [STEPS[n - 1][0], STEPS[n - 1].at(-1)];
    cards.forEach((c) => c.classList.add('on'));
    nums().forEach((s, i) => { s.textContent = T.pairs[last][i]; });
    const fromDeg = needle.style.rotate || `${-RATIO.rest}deg`;
    needle.style.rotate = deg(values[last]);
    node.dataset.n = String(n);
    node.dataset.r = T.values[last];
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    const ease = 'cubic-bezier(.3,.7,.4,1)';
    if (prevPair === null) {
      // 1번: 빈 접시에 카드가 내려앉고, 바늘이 돈다
      cards.forEach((c, i) => {
        const y = parseFloat(c.style.top);
        anims.add(c.animate([{ opacity: 0, top: `${y - 5}%` }, { opacity: 1, top: `${y - 5}%`, offset: 0.25 }, { opacity: 1, top: `${y}%` }], { duration: DROP_MS, delay: i * 120, easing: 'ease-out', fill: 'backwards' }));
      });
      anims.add(needle.animate([{ rotate: fromDeg }, { rotate: needle.style.rotate }], { duration: SWING_MS, delay: DROP_MS, easing: ease, fill: 'backwards' }));
      return;
    }
    const fade = (s, kf, dur) => anims.add(s.animate(kf, { duration: dur, fill: 'backwards' })).finished.then(() => s.classList.contains('old') && drop(s), () => s.classList.contains('old') && drop(s));
    if (first === last) {
      // 3번: 앞 쌍이 옅어지고 새 쌍이 뜬다, 바늘이 조금 움직인다
      cards.forEach((c, i) => {
        fade(ghost(c, T.pairs[prevPair][i]), [{ opacity: 1 }, { opacity: 0 }], SWAP_MS / 2);
        fade(nums()[i], [{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], SWAP_MS);
      });
      anims.add(needle.animate([{ rotate: fromDeg }, { rotate: needle.style.rotate }], { duration: SWING_MS, delay: SWAP_MS * 0.5, easing: ease, fill: 'backwards' }));
      return;
    }
    // 2번: 1/9 · 1/10(0.9)을 보이고 머문 뒤 1/99 · 1/100(0.99)으로
    cards.forEach((c, i) => {
      fade(ghost(c, T.pairs[prevPair][i]), [{ opacity: 1 }, { opacity: 0, offset: 0.08 }, { opacity: 0 }], DOUBLE_MS);
      fade(ghost(c, T.pairs[first][i]), [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.55 }, { opacity: 0, offset: 0.62 }, { opacity: 0 }], DOUBLE_MS);
      fade(nums()[i], [{ opacity: 0 }, { opacity: 0, offset: 0.58 }, { opacity: 1, offset: 0.68 }, { opacity: 1 }], DOUBLE_MS);
    });
    anims.add(needle.animate([{ rotate: fromDeg }, { rotate: deg(values[first]), offset: 0.3 }, { rotate: deg(values[first]), offset: 0.58 }, { rotate: needle.style.rotate, offset: 0.8 }, { rotate: needle.style.rotate }],
      { duration: DOUBLE_MS, easing: 'ease-in-out' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, STEPS.length), true);
    },
    finish() {
      anims.finishAll();
      node.querySelectorAll('.rs-num.old').forEach(drop);
      if (k < total) { k = total; show(STEPS.length, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
