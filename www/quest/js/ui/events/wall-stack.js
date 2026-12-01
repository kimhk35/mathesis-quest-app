// 「넘지 않는 벽」(대본 05-상트페테르부르크 eul-1): 금테 두른 '2'의 틀(ev-square-wall의 위쪽 금테 가로줄) 아래, 넓이 1인 그린 네모(square-tile)가 벽에 붙어 있다.
// 누를 때마다 넓이 1/4 · 1/9 · 1/16인 네모가 얹힌다(한 변 = 넓이의 제곱근 비율 1/2 · 1/3 · 1/4 — 그린 조각을 그 크기로 놓음, 코드로 그린 도형 없음).
// 쌓는 자리(rules/shapes.js wallSquare): 폭 1칸 기둥 안에 줄마다 나란히 — 줄 높이의 합이 2를 넘지 않아 아무리 쌓아도 금테를 넘지 않는다.
// 이름표: '1 + 1/4 + … = baselPartial(n)' → 1.25 · 1.3611… · 1.4236…(대본과 같음). 네모마다 넓이(1, 1/4, …)는 글자로 얹는다.
// 대사와 맞춤: 1번 누름 = 1/4 네모·1.25, 2번 = 1/9·1.3611…, 3번 = 1/16·1.4236…(셋째 줄, 금테까지 아직 남음).
// 움직임은 top·opacity(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { WALL, wallSquare, baselPartial } from '../../rules/shapes.js';

const DROP_MS = 650;
const [PL, PT, PR, PB] = WALL.paint;
/** 부분합 글: 넷째 자리에서 끝나면 그대로, 아니면 넷째 자리까지 + '…' */
export const fmtSum = (v) => (Math.abs(v * 1e4 - Math.round(v * 1e4)) < 1e-9 ? String(+v.toFixed(4)) : `${Math.trunc(v * 1e4) / 1e4}…`);

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const tiles = T.areas.map((area, i) => {
    const s = wallSquare(i + 1);
    const img = el('img', { src: artUrl(WALL.art), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
    const t = el('div', { class: 'ws-tile', 'data-k': String(i + 1) }, img, el('span', { class: 'ws-area', text: area }));
    Object.assign(t.style, { left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, height: `${s.h}%` });
    t.style.setProperty('--side', String(s.w / 100));
    return t;
  });
  const frame = el('span', { class: 'ws-frame', text: T.frame });
  Object.assign(frame.style, { left: `${WALL.x + WALL.unitW / 2 + 2.2}%`, top: `${WALL.top + 2.6}%` });
  const tag = el('p', { class: 'ev-tag on ws-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-wall-stack' }, ...tiles, frame, tag);
  let k = 0;
  tiles[0].classList.add('on');
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    tiles.forEach((t, i) => t.classList.toggle('on', i <= n));
    const text = T.tag.replace('{sum}', T.areas.slice(0, n + 1).join(' + ')).replace('{v}', fmtSum(baselPartial(n + 1)));
    tag.textContent = text;
    node.dataset.n = String(n);
    say(text);
    if (!animate || reduced) return;
    const t = tiles[n];
    const y = parseFloat(t.style.top);
    anims.add(t.animate([{ opacity: 0, top: `${y - 9}%` }, { opacity: 1, top: `${y - 9}%`, offset: 0.25 }, { opacity: 1, top: `${y}%` }], { duration: DROP_MS, easing: 'cubic-bezier(.45,.05,.55,1)' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, tiles.length - 1), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(Math.min(k, tiles.length - 1), false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
