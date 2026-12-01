// 「따지기」(대본 06-괴팅겐 got-boss): 깊은 밤 탑 꼭대기(ev-weigh-sums) — 그린 천칭 위로 「믿어 버린 합」(boss-trusted-sum)이 금빛 값표를 쳐들고 있다.
// 값표 = 숫자 카드(fx-number-card)를 눕힌 것, 글('1 + 1/2 + 1/3 + … 값 있음' 등)은 게임이 얹는다. 자리는 rules/shapes.js WEIGH(그림에서 잰 왼쪽 접시).
// 단계형 세 번(대사 한 줄에 누름 하나):
//   1번: 첫 값표가 보스의 손에서 내려와 접시에 오르고, 금이 가며 두 조각으로 갈라져 접시 위에 V자로 주저앉는다(WEIGH.rest).
//   2번: 첫 값표 조각은 치워지고, 둘째 값표가 오르고, 흔들리다 두 조각으로 갈라져 주저앉는다.
//   누름의 끝 모습(움직임 줄임이면 바로 이것) = 갈라진 두 조각이 접시에 놓인 정지 그림(.broken.still) — 대사가 말하는 '부서짐'이 보인다.
//   3번: 셋째 값표만 무게를 견디고, 둥근 금박 인장(fx-gold-leaf를 원으로 자름)이 찍힌다.
// 두 조각 = 같은 카드(그림 + 글)를 서로 맞물리는 두 clip-path로 자른 것 — 금(틈)은 두 조각이 벌어져 생기는 빈 곳이다(코드로 그린 선 없음).
// 보스 그림은 짙기만 바뀐다(WEIGH.look: 1 → .85 → .7 → .5).
// 움직임은 top·translate·rotate·scale·opacity(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { WEIGH, NUMBER_CARD } from '../../rules/shapes.js';

const RISE_MS = 900; // 손에서 접시로
const CRACK_MS = 500; // 금이 가며 벌어짐
const FALL_MS = 700; // 두 조각이 접시에 주저앉음
const WOBBLE_MS = 700; // 2번: 흔들림
const SEAL_MS = 700;
const LOOK_MS = 700;
// 금 간 자리(카드 비율): 위에서 아래로 지그재그 — 왼 조각은 이 줄의 왼쪽, 오른 조각은 오른쪽
const CRACK = [[52, 0], [46, 22], [56, 41], [47, 63], [55, 82], [50, 100]];
const LEFT = `polygon(0% 0%, ${CRACK.map(([x, y]) => `${x}% ${y}%`).join(', ')}, 0% 100%)`;
const RIGHT = `polygon(100% 0%, ${CRACK.map(([x, y]) => `${x}% ${y}%`).join(', ')}, 100% 100%)`;
const [, PT, , PB] = NUMBER_CARD.paint;

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const B = WEIGH.boss;
  const bw = (B.base - B.top) / (B.paint[3] - B.paint[1]) / 1.5; // 판 폭(그림 폭 %) — 그린 높이(그림 높이 %)에서
  const boss = el('img', { class: 'wg-boss', src: artUrl('boss-trusted-sum'), alt: '', decoding: 'async', draggable: 'false' });
  Object.assign(boss.style, { left: `${B.x}%`, top: `${B.base}%`, width: `${bw}%`, translate: `-50% -${B.paint[3] * 100}%` });
  // 쳐든 손의 카드 자리(그림 %)
  const hand = { x: B.x + (B.hand[0] - 0.5) * bw, y: B.base - (B.paint[3] - B.hand[1]) * bw * 1.5 };
  const cw = WEIGH.card.w;
  const ch = (cw / WEIGH.card.aspect) * 1.5; // 그림 높이 %
  const plate = (1 / (PB - PT)) * 100; // 눕힌 카드: 판의 그린 세로 길이가 카드 폭이 된다(카드 폭 대비 판 크기 %)
  const half = (side, lines) => {
    const img = el('img', { class: 'wg-card-art', src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' });
    // 판 가운데를 카드 가운데에 두고 90° 돌린다(그린 카드 가운데는 판의 (0.4985, 0.4905) — 돌린 뒤 약간 옮겨 맞춤)
    Object.assign(img.style, { width: `${plate}%`, left: `${50 - 0.0095 * plate}%`, top: '50%', translate: '-50% -50%', rotate: '90deg' });
    const words = el('span', { class: 'wg-words' }, ...lines.map((t) => el('span', { class: 'wg-line', text: t })));
    const h = el('div', { class: `wg-half ${side}` }, img, words);
    h.style.clipPath = side === 'l' ? LEFT : RIGHT;
    return h;
  };
  const cards = T.cards.map((lines, i) => {
    const c = el('div', { class: 'wg-card', 'data-i': String(i) }, half('l', lines), half('r', lines));
    Object.assign(c.style, { left: `${WEIGH.pan.x - cw / 2}%`, top: `${WEIGH.pan.y - ch}%`, width: `${cw}%`, height: `${ch}%` });
    if (!WEIGH.sealed[i]) {
      // 부서진 뒤의 정지 그림: 두 조각이 카드 아래 끝 가운데를 축으로 바깥으로 기울어 V자로 벌어진다(.still일 때만 보임)
      c.querySelectorAll('.wg-half').forEach((h, j) => {
        const d = j ? 1 : -1;
        Object.assign(h.style, { translate: `${d * WEIGH.rest.x}% ${WEIGH.rest.y}%`, rotate: `${d * WEIGH.rest.turn}deg` });
      });
    }
    if (WEIGH.sealed[i]) {
      // 견디는 값표는 금이 가지 않는다: 왼 조각을 자르지 않고 온 카드로, 오른 조각은 숨김(두 조각의 맞댄 틈이 비쳐 보이지 않게)
      const [l, r] = c.querySelectorAll('.wg-half');
      l.style.clipPath = 'none';
      r.hidden = true;
      c.classList.add('sealed');
      const seal = el('span', { class: 'wg-seal' });
      seal.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
      Object.assign(seal.style, { left: `${WEIGH.seal.x * 100}%`, top: `${WEIGH.seal.y * 100}%`, height: `${WEIGH.seal.d * 100}%` });
      c.append(seal);
    }
    return c;
  });
  const tag = el('p', { class: 'ev-tag on wg-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-weigh-sums' }, boss, ...cards, tag);
  let k = 0;
  const look = (n) => { boss.style.opacity = String(WEIGH.look[n]); node.dataset.boss = String(WEIGH.look[n]); };
  look(0);
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    const prev = cards[was - 1];
    cards.forEach((c, i) => {
      c.classList.toggle('on', i < n);
      c.classList.toggle('broken', i < n && !WEIGH.sealed[i]);
      c.classList.toggle('still', i === n - 1 && !WEIGH.sealed[i]); // 이번 누름에 부서진 값표만 조각으로 남는다
    });
    node.querySelectorAll('.wg-seal').forEach((s) => s.classList.toggle('on', n >= 3));
    const fromLook = WEIGH.look[was];
    look(n);
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    // 이번에 새로 오른 값표들(빨리 여러 번 눌러도 마지막 것만 움직인다)
    const c = cards[n - 1];
    const x0 = parseFloat(c.style.left);
    const y0 = parseFloat(c.style.top);
    const fx = hand.x - cw / 2;
    const fy = hand.y - ch / 2;
    // 보스의 손에서 접시로 내려온다(작게 → 제 크기)
    anims.add(c.animate([{ left: `${fx}%`, top: `${fy}%`, scale: '0.35', opacity: 0 }, { left: `${fx}%`, top: `${fy}%`, scale: '0.35', opacity: 1, offset: 0.15 }, { left: `${x0}%`, top: `${y0}%`, scale: '1', opacity: 1 }],
      { duration: RISE_MS, easing: 'cubic-bezier(.4,0,.3,1)' }));
    let t = RISE_MS;
    // 앞 누름에 부서져 남아 있던 조각은 치워진다
    if (prev && prev !== c && prev.classList.contains('broken')) anims.add(prev.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease-in' }));
    if (WEIGH.sealed[n - 1]) {
      const seal = c.querySelector('.wg-seal');
      anims.add(seal.animate([{ opacity: 0, scale: '1.9' }, { opacity: 1, scale: '0.94', offset: 0.7 }, { opacity: 1, scale: '1' }], { duration: SEAL_MS, delay: t + 250, easing: 'ease-in', fill: 'backwards' }));
      t += 250 + SEAL_MS * 0.7;
    } else {
      // 깨지는 카드(.still이라 끝까지 보인다): 한 조각마다 움직임 하나 — 온 카드(0) → (2번: 흔들림) → 금이 가며 벌어짐 → 접시에 주저앉음(WEIGH.rest)
      const [l, r] = c.querySelectorAll('.wg-half');
      const wob = n === 2 ? WOBBLE_MS : 0;
      const life = wob + CRACK_MS + FALL_MS;
      const R = WEIGH.rest;
      [l, r].forEach((h, j) => {
        const d = j ? 1 : -1;
        const kf = [{ translate: '0% 0%', rotate: '0deg', offset: 0 }];
        if (wob) [-4, 3.5, -3, 2, 0].forEach((deg, q) => kf.push({ translate: '0% 0%', rotate: `${deg}deg`, offset: ((q + 1) / 5) * (wob / life) }));
        kf.push({ translate: `${d * 4}% 0%`, rotate: `${d * 3}deg`, offset: (wob + CRACK_MS) / life });
        kf.push({ translate: `${d * R.x}% ${R.y}%`, rotate: `${d * R.turn}deg`, offset: 1 });
        anims.add(h.animate(kf, { duration: life, delay: t, easing: 'ease-in-out', fill: 'backwards' }));
      });
      t += wob + CRACK_MS;
    }
    // 보스는 짙기만: 값표가 부서지거나 인장이 찍히는 때에 옅어진다
    anims.add(boss.animate([{ opacity: fromLook }, { opacity: WEIGH.look[n] }], { duration: LOOK_MS, delay: t, easing: 'ease-out', fill: 'backwards' }));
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
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
