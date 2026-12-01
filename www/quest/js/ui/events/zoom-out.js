// 「더 넓은 자리로」(설계서 10.13 표 6, 장면 harbour-1): '더 넓은 자리로'를 누를 때마다 화면이 한 단계 물러난다 —
// 배(ev-boat-close) → 포구(ev-harbour) → 엘레아(elea-city) → 시간 지도(ev-road).
// 같은 그림판(.art-stage) 안에 3:2 그림 겹 넷. 누를 때마다 1.1초: 지금 겹은 다음 겹의 at(지금 그림이 다음 그림 안에 놓인 자리)을
// 축으로 scale 1 → .38·옅어지고, 다음 겹은 같은 축으로 scale 2.6 → 1(= 1/.38)·나타난다 — 두 겹의 배율 비가 늘 2.6이라
// 지금 그림은 처음부터 끝까지 다음 그림 속 제자리에 겹쳐 작아진다(튀지 않음). 움직임은 2D scale·opacity만.
// 그림판의 원래 그림(배)은 사건 동안 숨기고, 사건이 닫힐 때 지금 겹의 그림으로 바꿔 둔다(닫히며 옅어질 때 배가 비치지 않게).
// 좁은 화면 '카메라'(--cx): 그림마다 볼 곳 — 배·포구는 가운데(.5), 엘레아·지도는 왼쪽으로(포구 자리 27%, 지도 위 엘레아 칸 14~31%가 화면 안에).
// 같은 틀을 2장 「더 넓게」(sand-zoom.js)도 쓴다: zoomMaker(걸음 목록, 이름표 글 고르기).
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './drag.js';

export const ZOOM_STEPS = [
  { art: 'ev-boat-close', cx: 0.5 },
  { art: 'ev-harbour', at: [50, 64], cx: 0.5 }, // 포구 한가운데 물 위의 작은 배(그림 x 48~52%, y 59~67%)
  { art: 'elea-city', at: [27, 44], cx: 0.42 }, // 엘레아 그림 왼쪽, 바다와 마을이 만나는 작은 포구(그림 x 25~29%, y 42~46%)
  { art: 'ev-road', at: [22, 40], cx: 0.3 }, // 시간 지도 왼쪽의 엘레아 둥근 칸(그림 x 14~31%, y 33~52%)
];
const STEP_MS = 1100;
const SHRINK = 0.38;
const GROW = 2.6;

/** 물러나기 사건 만들기: steps = [{art, at?, cx}](첫 걸음 = 사건 그림), names(T) = 걸음마다 이름표 글 */
export const zoomMaker = (steps, names) => (args) => zoom(steps, names(args.T) ?? [], args);
export const make = zoomMaker(ZOOM_STEPS, (T) => T.places);

function zoom(STEPS, places, { stage, T, sfx, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const pics = STEPS.map((s, i) => el('img', {
    class: `zo-pic${i === 0 ? ' on' : ''}`, src: artUrl(s.art), alt: '', decoding: 'async', draggable: 'false', 'data-art': s.art,
  }));
  const tag = el('p', { class: 'ev-hint zo-tag', 'aria-hidden': 'true', text: places[0] ?? '' });
  const node = el('div', { class: 'ev-layer ev-zoom' }, ...pics, tag);
  // 그림판의 원래 그림(배)과 흐린 채움은 겹 밑에 숨는다
  const base = stage.querySelector(':scope > .art');
  const fill = stage.parentElement?.querySelector(':scope > .art-fill');
  if (base) base.style.visibility = 'hidden';
  stage.style.setProperty('--cx', String(STEPS[0].cx));
  let at = 0; // 지금 보이는 겹
  let moving = []; // 지금 걸음의 움직임

  function show(n) {
    const from = pics[at];
    const to = pics[n];
    const step = STEPS[n];
    const origin = `${step.at[0]}% ${step.at[1]}%`;
    const oldCx = Number(stage.style.getPropertyValue('--cx')) || STEPS[at].cx;
    at = n;
    for (const p of pics) p.classList.remove('on', 'out');
    to.classList.add('on');
    to.style.transformOrigin = origin;
    from.style.transformOrigin = origin;
    stage.style.setProperty('--cx', String(step.cx));
    tag.textContent = places[n] ?? '';
    say(tag.textContent);
    if (reduced) return;
    from.classList.add('out');
    const ease = 'cubic-bezier(.45,.05,.25,1)';
    moving = [];
    const add = (a) => { moving.push(a); return anims.add(a); };
    add(to.animate([{ scale: GROW, opacity: 0 }, { scale: GROW - (GROW - 1) * 0.22, opacity: 1, offset: 0.22 }, { scale: 1, opacity: 1 }], { duration: STEP_MS, easing: ease }));
    const out = add(from.animate([{ scale: 1, opacity: 1 }, { scale: 1 - (1 - SHRINK) * 0.22, opacity: 1, offset: 0.22 }, { scale: SHRINK, opacity: 0 }], { duration: STEP_MS, easing: ease }));
    out.finished.then(() => from.classList.remove('out'), () => {});
    add(stage.animate([{ '--cx': oldCx }, { '--cx': step.cx }], { duration: STEP_MS, easing: ease }));
    add(tag.animate([{ opacity: 0, translate: '-50% calc(-50% + 8px)' }, { opacity: 0, offset: 0.35 }, { opacity: 1, translate: '-50% -50%' }], { duration: STEP_MS, easing: 'ease-out' }));
  }

  // 지난 걸음이 아직 움직이면(빨리 누름) 끝 모습으로 보낸 뒤 다음 걸음
  const settle = () => { for (const a of moving) { try { a.finish(); } catch { /* 끝남 */ } } moving = []; };

  return {
    node,
    label: () => T.act,
    act() {
      settle();
      if (at >= pics.length - 1) return;
      sfx('zoom');
      show(at + 1);
    },
    finish() {
      settle();
      anims.cancel();
      if (at < pics.length - 1) {
        for (const p of pics) p.classList.remove('on', 'out');
        at = pics.length - 1;
        pics[at].classList.add('on');
        stage.style.setProperty('--cx', String(STEPS[at].cx));
        tag.textContent = places[at] ?? '';
      }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      anims.cancel();
      // 닫히며 옅어지는 동안 보일 그림 = 마지막으로 보던 겹
      const url = artUrl(STEPS[at].art);
      if (base) { base.src = url; base.style.visibility = ''; }
      if (fill) fill.style.backgroundImage = `url("${url}")`;
      node.remove();
    },
  };
}
