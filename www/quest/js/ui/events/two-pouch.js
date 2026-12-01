// 「두 주머니」(대본 08-괴팅겐-리만 rie-3): 저녁 하숙방 책상(ev-two-pouch)의 금빛 눈금 줄 0 양옆에 그린 주머니 둘(fx-pouch-neg 검푸른 · fx-pouch-pos 금빛)을 세우고,
// 그린 숫자 카드(fx-number-card)를 쏟아 눈금 줄 아래에 더미로 쌓는다. 단계형 세 번(리만의 대사 한 줄에 누름 하나):
//   1번: 금빛 주머니에서 카드가 쏟아져 오른쪽으로 — 더미 끝이 10장·100장·1000장 자리(1.63 · 2.21 · 2.78)까지 자라고 이름표 '10장 1.63 · 100장 2.21 · 1000장 2.78'
//   2번: 검푸른 주머니에서 왼쪽으로 '−0.85 · −1.42 · −2.00'
//   3번: 눈금 1.5 자리에 금박 표(금박 그림 fx-gold-leaf를 장대 + 깃발 모양으로 오린 것, '1.5'는 글)가 꽂히고,
//        카드 하나가 1에서 출발해 표를 넘나든다(1.53 → 1.20 → 1.50 → 1.36 → …, 넘으면 음수·모자라면 양수 — rules/shapes.js steerTurns) — 이름표 '1.53 → 1.20 → … 1.5로'
// 움직임 줄임(정지 그림): 누를 때마다 결과가 바로 — 다 누르면 주머니 둘·양쪽 더미·금박 표·1.5 곁의 카드와 이름표 셋
//   '양수 주머니: 바닥 없음(…)' · '음수 주머니: 바닥 없음(…)' · '넘으면 음수, 모자라면 양수 → 1.5'.
// 눈금은 그림에서 잰 0과 눈금 간격(RULER) — 카드 자리는 rulerX(v). 폰은 1 = 눈금 둘로 짧게 읽어 두 주머니·두 더미가 가운데 34% 창 안에 들고,
// 이름표는 그림 아래 글 줄 셋. 화면 너비가 바뀌면 다시 놓는다. 움직임은 translate·rotate·scale·opacity·left(2D)뿐. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { numberCard, put, NARROW } from './line-order.js';
import { RULER, rulerX, POUCH, pileCards, posPouch, negPouch, steer, steerTurns, POUCH_CARD, fmtTag, cardHeight } from '../../rules/shapes.js';

const FLY_MS = 520;
const STEP_MS = 120;
const TAG_MS = 380;
const FLAG_MS = 600;
const HOP_MS = 620;
const TARGET = 1.5;
// 넘나드는 카드가 지나는 값: 1(첫 카드) → 꺾임점 여섯 → 끝(2만 장째, 1.5 곁)
const HOPS = [1, ...steerTurns(TARGET, 6), steer(TARGET, POUCH_CARD.pos, POUCH_CARD.neg, 20000).at(-1)];
const FLAG_CLIP = 'polygon(0 0, 100% 0, 84% 21%, 100% 42%, 10% 42%, 10% 100%, 0 100%)'; // 장대(왼쪽 10%) + 제비꼬리 깃발(위 42%)
const SIDES = ['pos', 'neg'];
const SUMS = { pos: [10, 100, 1000].map(posPouch), neg: [10, 100, 1000].map(negPouch) };

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  let raf = 0;
  const pouches = Object.fromEntries(SIDES.map((p) => [p, el('div', { class: 'pw-pouch', 'data-p': p },
    el('img', { src: artUrl(`fx-pouch-${p}`), alt: '', decoding: 'async', draggable: 'false' }))]));
  const zero = el('span', { class: 'pw-zero', text: T.zero });
  // 물결 끝 카드(10·100·1000장 자리)에는 data-reach = 0·1·2 — 넓은 화면은 그 카드 위에 수를 쓴다
  const ENDS = POUCH.waves.map((_, w) => POUCH.waves.slice(0, w + 1).reduce((a, b) => a + b, 0) - 1);
  const piles = Object.fromEntries(SIDES.map((p) => [p, pileCards(p).map((c, i) => numberCard('pw-card', 'pw-blank', '', { 'data-p': p, 'data-i': String(i), 'data-wave': String(c.wave), 'data-reach': ENDS.includes(i) ? String(ENDS.indexOf(i)) : null }))]));
  const ticks = Object.fromEntries(SIDES.map((p) => [p, T.ticks[p].map((t, k) => el('span', { class: 'pw-tick', 'data-p': p, 'data-k': String(k), text: t }))]));
  const texts = reduced ? T.still : T.live;
  const labels = ['pos', 'neg', 'steer'].map((p, i) => el('span', { class: 'pw-label', 'data-p': p, text: texts[i] }));
  const leaf = el('div', { class: 'pw-flag-leaf' });
  leaf.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  leaf.style.clipPath = FLAG_CLIP;
  const flagNum = el('span', { class: 'pw-flag-num', text: T.flag });
  const flag = el('div', { class: 'pw-flag' }, el('div', { class: 'pw-flag-shine' }, leaf), flagNum);
  const steerCard = numberCard('pw-steer', 'pw-steer-num', fmtTag(HOPS.at(-1), 2));
  const steerNum = steerCard.querySelector('.pw-steer-num');
  const tag = el('p', { class: 'ev-tag on pw-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-two-pouch ${reduced ? 'still' : 'live'}` },
    pouches.neg, pouches.pos, zero, ...piles.neg, ...piles.pos, ...ticks.neg, ...ticks.pos, flag, steerCard, ...labels, tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  let narrow = false;
  let P = POUCH.wide;
  const steerLeft = (v) => rulerX(v, narrow) - P.steer / 2;
  function place() {
    narrow = !!mq?.matches;
    P = POUCH[narrow ? 'narrow' : 'wide'];
    node.classList.toggle('narrow', narrow);
    for (const p of SIDES) {
      const b = P[p];
      put(pouches[p], b.x, b.y, b.w, b.w * 1.5);
      pileCards(p, narrow).forEach((c, i) => {
        put(piles[p][i], c.x, POUCH.pileY, P.card, cardHeight(P.card));
        piles[p][i].style.rotate = `${c.rot}deg`;
      });
      // 수 글: 폰은 더미 아래 두 줄 번갈아, 넓은 화면은 물결마다 끝 카드(10·100·1000장 자리) 위에
      const ch = cardHeight(P.card);
      ticks[p].forEach((t, kk) => {
        const x = rulerX(SUMS[p][kk], narrow);
        if (P.tickY) put(t, x, P.tickY[kk % 2]);
        else put(t, x - (p === 'pos' ? 1 : -1) * (P.card / 2), POUCH.pileY + ch * 0.55);
      });
      node.classList.toggle('ticks-on-cards', !P.tickY);
    }
    put(zero, RULER.zero, RULER.top - 1.6);
    node.style.setProperty('--card', String(P.steer / 100));
    node.style.setProperty('--pile', String(P.card / 100)); // 카드 위 수 글은 더미 카드 폭에 맞춘다(quest.css .ticks-on-cards)
    const X = rulerX(TARGET, narrow);
    put(flag, X - P.flag.w * 0.05, RULER.top - P.flag.h, P.flag.w, P.flag.h);
    const sh = cardHeight(P.steer);
    put(steerCard, steerLeft(HOPS.at(-1)), RULER.top - 0.3 - sh, P.steer, sh);
    // 이름표: 넓은 화면은 책상 위 벽(양수·음수는 각 더미 가운데 위, '1.5로'는 금박 표 위), 폰은 그림 아래 글 줄 셋(카메라 가운데)
    labels.forEach((l, i) => {
      const x = narrow ? 50 : i === 2 ? X : (RULER.zero + rulerX(SUMS[SIDES[i]][2], false)) / 2;
      put(l, x, P.labelY[i]);
    });
  }
  place();
  mq?.addEventListener?.('change', place);

  // 누름 n: 1 = 양수 더미, 2 = 음수 더미, 3 = 금박 표와 넘나드는 카드
  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    const newSides = SIDES.slice(0, Math.min(n, 2)).filter((p) => !labels[SIDES.indexOf(p)].classList.contains('on'));
    for (const p of newSides) {
      piles[p].forEach((c) => c.classList.add('on'));
      ticks[p].forEach((t) => t.classList.add('on'));
      labels[SIDES.indexOf(p)].classList.add('on');
    }
    const newFlag = n >= 3 && !flag.classList.contains('on');
    if (newFlag) { flag.classList.add('on'); steerCard.classList.add('on'); labels[2].classList.add('on'); }
    if (!animate || reduced) return;
    for (const p of newSides) {
      // 주머니 입(칠한 상자 위쪽 가운데)에서 카드가 한 장씩 날아 나와 눈금 줄 아래에 놓인다 — 물결(10·100·1000장)마다 그 자리의 수가 뜬다
      const b = P[p];
      const mouth = [b.x + b.w * 0.5, b.y + b.w * 1.5 * 0.25];
      const ch = cardHeight(P.card);
      piles[p].forEach((c, i) => {
        const dx = ((mouth[0] - parseFloat(c.style.left) - P.card / 2) / P.card) * 100;
        const dy = ((mouth[1] - POUCH.pileY - ch / 2) / ch) * 100;
        const delay = i * STEP_MS;
        anims.add(c.animate([{ translate: `${dx}% ${dy}%`, rotate: '0deg', opacity: 0, scale: '0.6' }, { translate: `${dx}% ${dy - 60}%`, opacity: 1, offset: 0.3 },
          { translate: '0 0', rotate: c.style.rotate, opacity: 1, scale: '1' }], { duration: FLY_MS, delay, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' }));
      });
      // 물결 w의 마지막 카드가 놓일 때 그 수가 뜬다
      let last = -1;
      ticks[p].forEach((t, w) => {
        last += POUCH.waves[w];
        anims.add(t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: last * STEP_MS + FLY_MS, fill: 'backwards' }));
      });
      anims.add(labels[SIDES.indexOf(p)].animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: last * STEP_MS + FLY_MS + 200, fill: 'backwards' }));
    }
    if (newFlag) {
      // 금박 표가 꽂히고(아래 끝 기준으로 커짐), 카드가 1에서 출발해 표를 넘나들며 폭이 줄어든다
      anims.add(flag.animate([{ opacity: 0, scale: '1 0.2', translate: '0 -40%' }, { opacity: 1, scale: '1 1', translate: '0 0' }], { duration: FLAG_MS, easing: 'cubic-bezier(.3,.1,.3,1.3)', fill: 'backwards' }));
      const lefts = HOPS.map((v) => `${steerLeft(v)}%`);
      const hop = anims.add(steerCard.animate(lefts.map((left) => ({ left, easing: 'ease-in-out' })), { duration: HOP_MS * (HOPS.length - 1), delay: FLAG_MS, fill: 'backwards' }));
      anims.add(steerCard.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: FLAG_MS - 300, fill: 'backwards' }));
      // 카드 글 = 지금 막 떠난 자리의 합(움직임 시계를 따라가므로 멈추면 함께 멈춘다)
      const tick = () => {
        const t = hop.currentTime;
        if (hop.playState === 'finished' || hop.playState === 'idle' || t == null) { steerNum.textContent = fmtTag(HOPS.at(-1), 2); return; }
        const i = Math.max(0, Math.min(HOPS.length - 1, Math.floor((t - FLAG_MS) / HOP_MS)));
        steerNum.textContent = fmtTag(HOPS[i], 2);
        raf = requestAnimationFrame(tick);
      };
      cancelAnimationFrame(raf);
      tick();
      anims.add(labels[2].animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: FLAG_MS + HOP_MS * 2, fill: 'backwards' }));
    }
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'card');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      while (k < total) { k += 1; show(Math.min(k, 3), false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { cancelAnimationFrame(raf); anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); },
  };
}
