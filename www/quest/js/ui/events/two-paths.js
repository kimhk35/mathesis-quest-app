// 「같은 산의 두 길」(대본 04-케임브리지-하노버 han-1): 산 그림(ev-two-paths)의 두 길 위로 빈 카드(card-blank) 둘이 오른다.
// 왼쪽 길 카드 글자 'o'(뉴턴 — 점 표기가 아니라 o, 대본 결정), 오른쪽 길 카드 'dx'(라이프니츠). 글자는 게임이 카드 위에 얹는다.
// 첫 누름: 두 카드가 그린 길을 따라 중턱까지. 둘째 누름: 꼭대기 빈 금박 판 양옆까지 — 둘이 함께 닿으면 판이 빛나고 '2x'가 새겨진다.
// 판의 빛 = 같은 그림을 밝게 해 판 모양대로 잘라 보인 것(clip-path). 자리는 rules/shapes.js PATHS·pathStep(그림 %).
// 움직임은 left·top·opacity(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { PATHS, pathStep } from '../../rules/shapes.js';

const SIDES = ['left', 'right'];
const MS_PER = 110; // 길 1%(그림 대각 거리)당 걸리는 시간
const GLOW_MS = 700;
const len = (way) => way.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - way[i].x, (p.y - way[i].y) / 1.5), 0);

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 2;
  const reduced = reducedMotion();
  const anims = animSet();
  const cards = SIDES.map((side) => {
    const c = el('div', { class: `tp-card ${side}`, 'data-side': side },
      el('img', { src: artUrl('card-blank'), alt: '', decoding: 'async', draggable: 'false' }),
      el('span', { class: 'tp-glyph', text: side === 'left' ? T.newton : T.leibniz }));
    c.style.width = `${PATHS.card}%`;
    return c;
  });
  const { plate } = PATHS;
  const glow = el('img', { class: 'tp-glow', src: artUrl('ev-two-paths'), alt: '', decoding: 'async', draggable: 'false' });
  glow.style.clipPath = `polygon(${plate.l}% ${plate.t}%, ${plate.r}% ${plate.t}%, ${plate.r}% ${plate.b}%, ${plate.l}% ${plate.b}%)`;
  const top = el('p', { class: 'tp-top', 'aria-hidden': 'true', text: T.top });
  top.style.left = `${plate.x}%`;
  top.style.top = `${plate.y}%`;
  const tag = el('p', { class: 'ev-tag on tp-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-two-paths' }, glow, top, ...cards, tag);
  let k = 0;

  const put = (c, p) => { c.style.left = `${p.x}%`; c.style.top = `${p.y}%`; };
  SIDES.forEach((s, i) => put(cards[i], pathStep(s, 0)));
  glow.style.opacity = '0';
  top.style.opacity = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const ways = SIDES.map((s, i) => { const st = pathStep(s, n); put(cards[i], st); return st.way; });
    const atTop = n >= 2;
    cards.forEach((c) => c.classList.toggle('lit', atTop));
    glow.style.opacity = atTop ? '1' : '0';
    top.style.opacity = atTop ? '1' : '0';
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    // 두 카드는 같은 때 출발해 같은 때 닿는다(길이가 달라도 '함께')
    const dur = Math.round(Math.max(...ways.map(len)) * MS_PER);
    ways.forEach((way, i) => {
      const L = len(way);
      let acc = 0;
      const frames = way.map((p, j) => {
        if (j) acc += Math.hypot(p.x - way[j - 1].x, (p.y - way[j - 1].y) / 1.5);
        return { left: `${p.x}%`, top: `${p.y}%`, offset: L ? acc / L : j / (way.length - 1 || 1) };
      });
      anims.add(cards[i].animate(frames, { duration: dur, easing: 'ease-in-out' }));
    });
    if (atTop) {
      for (const e of [glow, top]) anims.add(e.animate([{ opacity: 0 }, { opacity: 0, offset: dur / (dur + GLOW_MS) }, { opacity: 1 }], { duration: dur + GLOW_MS, easing: 'ease-out' }));
    }
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'rise');
      show(k, true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(k, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
