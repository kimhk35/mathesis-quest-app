// 「불어나는 저금통」(대본 05-상트페테르부르크 debt-1): 여관 탁자(ev-piggy-bank) 위 저금통 옆에 그린 은화(coin-side)를 쌓은 더미.
// 처음: 한 해 한 번 — 2루블. 단계형 세 번(대본 사건 표 — 줄 하나에 누름 하나), 이자를 n번 나눠 붙이면 (1 + 1/n)ⁿ루블:
//   1번 반년마다 — 2.25 · 2번 달마다 — 2.613… · 3번 날마다 — 2.7146…, 그리고 더미 바로 위에 '2.718…' 금줄.
// 더미 높이는 값에 꼭 비례한다(rules/shapes.js PIGGY·piggyCoins, 값은 compound(n)). 이름표의 수는 대본 그대로(ui-text values).
// 금줄 = 금박 그림(fx-gold-leaf)을 가는 띠로 잘라 e 높이에 얹은 것, '2.718…'은 금박을 글자 모양으로 자른 것(코드로 그린 선 없음).
// 움직임은 top·opacity(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { PIGGY, PIGGY_NS, piggyCoins, compound } from '../../rules/shapes.js';

const DROP_MS = 420;
const GAP_MS = 90;
/** 그린 은화의 높이(그림 높이 %) — 1024² 판에서 은화는 세로 31~69% */
export const COIN_H = ((PIGGY.bottom - PIGGY.top) / 100) * PIGGY.w * (1536 / 1024);
/** e(금줄)의 높이(그림 %) — 값 e인 더미의 맨 위 동전 윗면(금줄의 아래 가가 여기에 닿는다). 2.7146…의 더미는 이보다 0.03%쯤 아래에서 멈춘다. */
export const LINE_E = PIGGY.base - (Math.E / PIGGY.unit - 1) * PIGGY.step - COIN_H;

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const most = piggyCoins(compound(PIGGY_NS.at(-1))).length;
  const coins = Array.from({ length: most }, (_, i) => {
    const img = el('img', { class: 'pb-coin', src: artUrl('coin-side'), alt: '', decoding: 'async', draggable: 'false', 'data-i': String(i) });
    Object.assign(img.style, { left: `${PIGGY.x}%`, top: `${PIGGY.base}%`, width: `${PIGGY.w}%`, translate: `-50% -${PIGGY.bottom}%` });
    return img;
  });
  // 금줄: e 높이의 가는 금박 띠(더미 왼쪽 조금 밖 ~ 오른쪽 조금 밖)와 그 위 '2.718…' 금박 글자
  const line = el('div', { class: 'pb-line' });
  line.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  Object.assign(line.style, { left: `${PIGGY.x - PIGGY.w * 0.62}%`, width: `${PIGGY.w * 1.24}%`, top: `${LINE_E}%` });
  const eText = el('span', { class: 'pb-e', text: T.e });
  eText.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  Object.assign(eText.style, { left: `${PIGGY.x}%`, top: `${LINE_E - 0.8}%` }); // 금줄 바로 위 가운데(폰 화면에서도 더미와 함께 보인다)
  const tagText = (s) => T.tag.replace('{when}', T.whens[s]).replace('{n}', String(PIGGY_NS[s])).replace('{p}', T.powers[s]).replace('{v}', T.values[s]);
  const tag = el('p', { class: 'ev-tag on pb-tag', 'aria-hidden': 'true', text: tagText(0) });
  const node = el('div', { class: 'ev-layer ev-piggy-bank' }, ...coins, line, eText, tag);
  let k = 0;

  function stack(s) {
    const ys = piggyCoins(compound(PIGGY_NS[s]));
    coins.forEach((c, i) => {
      const on = i < ys.length;
      c.classList.toggle('on', on);
      if (on) c.style.top = `${ys[i]}%`;
    });
    node.dataset.s = String(s);
    node.dataset.coins = String(ys.length);
    return ys;
  }
  stack(0);
  say(tagText(0));

  function show(s, animate) {
    anims.finishAll();
    const before = coins.filter((c) => c.classList.contains('on')).length;
    const ys = stack(s);
    const lit = s >= PIGGY_NS.length - 1;
    const newLine = lit && !line.classList.contains('on');
    line.classList.toggle('on', lit);
    eText.classList.toggle('on', lit);
    const text = tagText(s);
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    // 새로 붙은 동전이 위에서 하나씩 떨어져 쌓인다(앞 더미의 맨 위 동전은 제자리로 살짝 내려앉는다)
    coins.slice(Math.max(0, before - 1), ys.length).forEach((c, j) => {
      const y = ys[before - 1 + j] ?? ys.at(-1);
      anims.add(c.animate([{ opacity: j ? 0 : 1, top: `${y - (j ? 6 : 0)}%` }, { opacity: 1, top: `${y}%` }], { duration: DROP_MS, delay: j * GAP_MS, easing: 'cubic-bezier(.5,0,.75,1)', fill: 'backwards' }));
    });
    if (newLine) {
      const delay = (ys.length - before) * GAP_MS + DROP_MS;
      anims.add(line.animate([{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 700, delay, easing: 'ease-out', fill: 'backwards' }));
      anims.add(eText.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: delay + 300, fill: 'backwards' }));
    }
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'coin');
      show(Math.min(k, PIGGY_NS.length - 1), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(PIGGY_NS.length - 1, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
