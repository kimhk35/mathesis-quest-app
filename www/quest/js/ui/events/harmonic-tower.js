// 「끝없이 자라는 탑」(대본 06-괴팅겐 gau-1): 셈방 책상의 빈 나무 받침판(ev-harmonic-tower) 위에 그린 벽돌(fx-brick)을 눕혀 쌓는다.
// 벽돌 1/k의 두께 = 한 칸(unit)의 1/k, 폭은 모두 같다(rules/shapes.js TOWER·towerBrick — 코드로 그린 도형 없음, 그린 벽돌을 그 크기로 놓음).
// 시작: 1 · 1/2 두 장(이름표 1.5). 단계형 세 번(대사 한 줄에 누름 하나):
//   1번: 1/3·1/4 두 장 묶음 + 그 옆 금박 띠 '1/2보다 큼' — 이름표 1 + 1/2 + … + 1/4 = 2.0833…
//   2번: 1/5~1/8 네 장 묶음 + 금박 띠 — 2.7178…
//   3번: 1/9~1/16 여덟 장 묶음 + 금박 띠 — 3.3807…, 탑 꼭대기가 그림 틀 위로 삐져나간다(그림 y < 0).
// 넘친 부분은 그림판 크기의 .ht-tower(overflow hidden)가 자른다 — 사건 칸 밖, 폰 화면 밖으로는 나가지 않는다.
// 금박 띠 = 금박 그림(fx-gold-leaf)을 묶음 높이의 가는 띠로 자른 것, '1/2보다 큼' 글자는 게임이 얹는다.
// 움직임은 top·opacity·clip-path(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { fmtSum } from './wall-stack.js';
import { TOWER, TOWER_STEPS, towerBrick, towerGroup, harmonic } from '../../rules/shapes.js';

const DROP_MS = 520;
const GAP_MS = 110; // 한 묶음 안에서 벽돌 사이
const BAND_MS = 650;
const TEXT_MIN = 5; // 띠 글자의 가장 위 자리(그림 %) — 넘친 셋째 띠도 글자는 보이는 곳에
const [PL, PT, PR, PB] = TOWER.paint;

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const bricks = TOWER_STEPS.flat().map((k) => {
    const s = towerBrick(k);
    const img = el('img', { class: 'ht-brick-art', src: artUrl(TOWER.art), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
    const b = el('div', { class: 'ht-brick', 'data-k': String(k) }, img);
    if (T.bricks?.[k - 1]) b.append(el('span', { class: 'ht-num', text: T.bricks[k - 1] }));
    Object.assign(b.style, { left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` });
    return b;
  });
  const bands = [2, 3, 4].map((m) => {
    const g = towerGroup(m);
    const leaf = el('span', { class: 'ht-band-leaf' });
    leaf.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
    const x = TOWER.x + TOWER.w / 2 + TOWER.band.gap;
    Object.assign(leaf.style, { left: `${x}%`, top: `${g.top}%`, width: `${TOWER.band.w}%`, height: `${g.bottom - g.top}%` });
    const word = el('span', { class: 'ht-band-text', text: T.band });
    // 넓은 화면: 띠 오른쪽(--tx) / 좁은 화면: 묶음 벽돌 위 가운데(--gx) — 폰에서는 띠 오른쪽이 화면 끝·위 단추와 겹친다
    word.style.setProperty('--tx', `${x + TOWER.band.w + 0.6}%`);
    word.style.setProperty('--gx', `${TOWER.x}%`);
    word.style.top = `${Math.max(TEXT_MIN, (Math.max(g.top, 0) + g.bottom) / 2)}%`;
    return el('div', { class: 'ht-band', 'data-m': String(m) }, leaf, word);
  });
  const tower = el('div', { class: 'ht-tower' }, ...bricks, ...bands);
  const tag = el('p', { class: 'ev-tag on ht-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-harmonic-tower' }, tower, tag);
  let k = 0;
  node.dataset.n = '0';
  bricks.slice(0, TOWER_STEPS[0].length).forEach((b) => b.classList.add('on'));
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const upto = TOWER_STEPS.slice(0, n + 1).flat().length;
    const fresh = bricks.slice(0, upto).filter((b) => !b.classList.contains('on'));
    bricks.forEach((b, i) => b.classList.toggle('on', i < upto));
    const newBands = bands.slice(0, n).filter((b) => !b.classList.contains('on'));
    bands.forEach((b, i) => b.classList.toggle('on', i < n));
    node.dataset.n = String(n);
    const last = TOWER_STEPS[n].at(-1);
    const text = T.tag.replace('{n}', last).replace('{v}', fmtSum(harmonic(last)));
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    // 묶음의 벽돌이 아래부터 차례로 내려앉고, 다 앉으면 금박 띠가 아래에서 위로 펼쳐진다
    fresh.forEach((b, i) => {
      const y = parseFloat(b.style.top);
      anims.add(b.animate([{ opacity: 0, top: `${y - 6}%` }, { opacity: 1, top: `${y - 6}%`, offset: 0.2 }, { opacity: 1, top: `${y}%` }],
        { duration: DROP_MS, delay: i * GAP_MS, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'backwards' }));
    });
    const after = (fresh.length - 1) * GAP_MS + DROP_MS;
    for (const b of newBands) {
      anims.add(b.querySelector('.ht-band-leaf').animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)' }], { duration: BAND_MS, delay: after, easing: 'ease-out', fill: 'backwards' }));
      anims.add(b.querySelector('.ht-band-text').animate([{ opacity: 0 }, { opacity: 1 }], { duration: BAND_MS, delay: after + BAND_MS * 0.5, fill: 'backwards' }));
    }
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, TOWER_STEPS.length - 1), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(TOWER_STEPS.length - 1, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
