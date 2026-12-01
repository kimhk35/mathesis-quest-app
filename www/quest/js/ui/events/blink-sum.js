// 「깜빡이는 합」(대본 07-파리 par-boss): 밤 강의실 칠판의 짧은 금빛 막대(ev-blink-sum — 양 끝 눈금 0 · 1, 자리는 rules/shapes.js BLINK_BAR)
// 위에 부분합 카드(fx-number-card, 글 '1'·'0'은 게임이 얹음)가 1과 0 자리를 번갈아 깜빡인다(1, 0, 1, 0, …).
// 단계형 세 번(대사 한 줄에 누름 하나) — 오려 낸 금박 원(fx-gold-ring, 반지름 = 막대 길이 × 0.1 = 거리 0.1 그대로):
//   1번: 원이 1/2 둘레에 내려앉는다 — 카드가 한 번도 들어오지 않음('1/2: 한 번도 안 들어옴')
//   2번: 원이 1 둘레로 — 카드 '1'이 들어왔다가 다음 차례에 나감('1: 들어왔다 나감')
//   3번: 원이 0 둘레로 — 마찬가지('0: 들어왔다 나감')
// 움직임이 있으면 원 하나가 옮겨 가고 카드는 끝없이 번갈아 깜빡인다(opacity — 탭이 가려지면 멈춤).
// 움직임 줄임(정지 그림)이면 지금까지의 원이 모두 제자리에 남고, 카드 둘은 함께 옅게 보인다. 원 이름표 줄은 두 경우 모두 쌓인다.
// 폰: 막대 0~1 전체(가로 41.8~56.2%)와 원·카드가 카메라(EVENT_FOCUS, 1/2 자리) 둘레 40% 창 안이다(단위 시험) — 옮기지 않는다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { RING, BLINK, BLINK_BAR, blinkX, NUMBER_CARD } from '../../rules/shapes.js';

const AT = [0.5, 1, 0]; // 누름마다 원이 놓이는 값
const BLINK_MS = 1400; // 1 → 0 한 바퀴
const MOVE_MS = 700;
const [PL, PT, PR, PB] = NUMBER_CARD.paint;
const R = BLINK.r * (BLINK_BAR.x1 - BLINK_BAR.x0); // 원 반지름(그림 폭 %)

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const blinks = []; // 끝없는 깜빡임 — 누름이 와도 끝내지 않는다(멈춤·다시 가기만)
  const ticks = [0, 0.5, 1].map((v, i) => {
    const t = el('span', { class: 'bs-tick', text: T.ticks[i] });
    Object.assign(t.style, { left: `${blinkX(v)}%`, top: `${BLINK.ticks}%` });
    return t;
  });
  const cardH = BLINK.card * 1.5 * ((PB - PT) / (PR - PL));
  const cards = T.cards.map((v) => {
    const img = el('img', { class: 'bs-card-art', src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
    const c = el('div', { class: 'bs-card', 'data-v': v }, img, el('span', { class: 'bs-num', text: v }));
    Object.assign(c.style, { left: `${blinkX(Number(v)) - BLINK.card / 2}%`, top: `${BLINK_BAR.y - BLINK.lift - cardH}%`, width: `${BLINK.card}%`, height: `${cardH}%` });
    return c;
  });
  const size = R / RING.r;
  const ringAt = (v) => ({ left: `${blinkX(v) - RING.c[0] * size}%`, top: `${BLINK_BAR.y - RING.c[1] * size * 1.5}%` });
  const rings = AT.map((v) => {
    const r = el('img', { class: 'bs-ring', 'data-at': String(v), src: artUrl('fx-gold-ring'), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(r.style, { width: `${size}%`, ...ringAt(v) });
    return r;
  });
  const rows = T.rows.map((t, i) => {
    const r = el('span', { class: 'bs-row', 'data-at': String(AT[i]), text: t });
    Object.assign(r.style, { left: `${blinkX(AT[i])}%`, top: `${BLINK.rows[i]}%` });
    return r;
  });
  const tag = el('p', { class: 'ev-tag on bs-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-blink-sum' }, ...rings, ...cards, ...ticks, ...rows, tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);
  if (reduced) node.classList.add('still');
  else {
    // 카드 '1'과 '0'이 번갈아(반 바퀴 어긋나게) 켜졌다 꺼진다
    const keys = [{ opacity: 1 }, { opacity: 1, offset: 0.44 }, { opacity: 0, offset: 0.5 }, { opacity: 0, offset: 0.94 }, { opacity: 1 }];
    cards.forEach((c, i) => blinks.push(c.animate(keys, { duration: BLINK_MS, delay: -i * (BLINK_MS / 2), iterations: Infinity })));
  }

  function show(n, animate) {
    anims.finishAll();
    const prev = rings.findIndex((r) => r.classList.contains('cur'));
    // 정지 그림은 지금까지의 원을 모두 남기고, 움직임이 있으면 지금 원 하나만
    rings.forEach((r, i) => { r.classList.toggle('on', reduced ? i < n : i === n - 1); r.classList.toggle('cur', i === n - 1); });
    rows.forEach((r, i) => r.classList.toggle('on', i < n));
    node.dataset.n = String(n);
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const ring = rings[n - 1];
    if (prev < 0) anims.add(ring.animate([{ opacity: 0, scale: '1.6' }, { opacity: 1, scale: '1' }], { duration: MOVE_MS, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'backwards' }));
    else {
      // 원이 앞 자리에서 막대를 따라 옮겨 간다
      const from = ringAt(AT[prev]);
      anims.add(ring.animate([{ left: from.left, top: from.top }, { left: ring.style.left, top: ring.style.top }], { duration: MOVE_MS, easing: 'cubic-bezier(.45,.05,.4,1)' }));
    }
    anims.add(rows[n - 1].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: MOVE_MS * 0.8, fill: 'backwards' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
    },
    end() {},
    pause() { anims.pause(); blinks.forEach((b) => b.pause()); },
    resume() { anims.resume(); blinks.forEach((b) => b.play()); },
    destroy() { anims.cancelAll(); blinks.forEach((b) => b.cancel()); node.remove(); },
  };
}
