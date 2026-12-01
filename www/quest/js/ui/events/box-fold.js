// 「상자 접기」(대본 04-케임브리지-하노버 box-1): 양철장이 작업대(ev-tin-box) 위의 네모 양철판(tin-sheet, 한 변 12치).
// 누를 때마다 귀퉁이를 1치·2치·3치 잘라 접은 상자 그림(tin-box-1/-2/-3)으로 바뀐다(그린 조각을 갈아 끼움 — 코드로 그린 도형 없음).
// 이름표: 'x치씩 접으면 담기는 양 V' — V = boxVolume(x) = x(12 − 2x)² → 100 · 128 · 108(대본과 같음).
// 대사에 맞춤: 1번 누름(1치 100), 2번 누름(양철장이 "2치씩 자르면 128. 3치씩 자르면… 108이네?") = 2치 상자·128을 보이고 AUTO_MS 뒤 저절로
// 3치 상자·108로 바뀐다(멈출 수 있는 사건 시계 clock — 탭이 가려지면 함께 멈춤). 3번 누름(라이프니츠)은 3치·108 그대로(아직이면 바로 바꿈).
// 움직임 줄임이면 같은 때(AUTO_MS 뒤)에 움직임 없이 바뀐다 — 대사와 맞추려고.
// 조각은 그린 것의 아래 끝이 작업대 위 같은 자리(BOX.base)에 오게 선다(rules/shapes.js BOX).
// 움직임은 opacity·scale·top(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { BOX, boxVolume } from '../../rules/shapes.js';

const FOLD_MS = 900;
const AUTO_MS = 1200; // 2치 상자를 보인 뒤 3치 상자로 저절로 바뀌기까지

export function make({ T, clock, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const pieces = BOX.art.map((id, i) => {
    const img = el('img', { class: 'bf-piece', src: artUrl(id), alt: '', decoding: 'async', draggable: 'false', 'data-x': String(i) });
    img.style.width = `${BOX.w}%`;
    img.style.left = `${BOX.x}%`;
    img.style.top = `${BOX.base}%`;
    img.style.translate = `-50% -${BOX.bottom[i]}%`;
    img.style.transformOrigin = `50% ${BOX.bottom[i]}%`;
    return img;
  });
  const tag = el('p', { class: 'ev-tag on bf-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-box-fold' }, ...pieces, tag);
  let k = 0;
  let shownX = 0;
  let pending = null; // 2치 → 3치 저절로 바뀌기를 기다리는 시계 일(취소 함수)
  const cancel = () => { pending?.(); pending = null; };

  const showOnly = (x) => pieces.forEach((p, i) => p.classList.toggle('on', i === x));
  showOnly(0);
  say(T.start);

  function show(x, animate) {
    anims.finishAll();
    const prev = pieces.findIndex((p) => p.classList.contains('on'));
    showOnly(x);
    shownX = x;
    const text = T.tag.replace('{x}', String(x)).replace('{v}', String(boxVolume(x)));
    tag.textContent = text;
    say(text);
    if (!animate || reduced || prev === x) return;
    // 앞 조각은 접히듯 납작해지며 옅어지고, 새 상자는 아래에서 세워지듯 나타난다(아래 끝은 작업대에 붙은 채)
    anims.add(pieces[prev].animate([{ opacity: 1, scale: '1 1' }, { opacity: 0, scale: '0.94 0.7' }], { duration: FOLD_MS * 0.55, easing: 'ease-in' }));
    anims.add(pieces[x].animate([{ opacity: 0, scale: '0.94 0.7' }, { opacity: 0, scale: '0.94 0.7', offset: 0.35 }, { opacity: 1, scale: '1.03 1.04', offset: 0.8 }, { opacity: 1, scale: '1 1' }],
      { duration: FOLD_MS, easing: 'ease-out' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      cancel();
      sfx(k === total ? 'join' : 'stop');
      // 마지막 누름은 3치(이미 저절로 바뀌었으면 그대로)
      const x = k >= total ? BOX.art.length - 1 : k;
      if (shownX !== x) show(x, true);
      if (k === 2 && total > 2 && clock) pending = clock.after(AUTO_MS, () => { pending = null; sfx('stop'); show(3, true); });
    },
    finish() {
      cancel();
      anims.finishAll();
      if (k < total || shownX !== BOX.art.length - 1) { k = total; show(BOX.art.length - 1, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { cancel(); anims.cancelAll(); node.remove(); },
  };
}
