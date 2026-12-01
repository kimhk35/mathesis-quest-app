// 「아주 가까이?」(대본 07-파리 cau-1): 강의실 과녁 그림(ev-near-target — 가운데 금박 점 = 1, 오른쪽 은박 점 = 2)에
// 그린 화살(fx-arrow)이 하나씩 왼쪽에서 날아와 1 바로 앞에 꽂힌다. 단계형 세 번(대사 한 줄에 누름 하나):
//   1번: 0.9 화살 — 이름표 '0.9 · 1까지 0.1'
//   2번: 0.99 화살 — '0.99 · 1까지 0.01'
//   3번: 0.999 화살 — '0.999 · 1까지 0.001'
//   〔사건〕 끝(end): 은박 점(2) 아래 이름표 '2까지: 1.1 → 1.01 → 1.001' — 이어지는 해설 줄("2에도 점점 가까워지는데?")이 말하는 것. 그림은 〔그림〕 끝까지 남는다.
// 실제 비율로 그리면 0.99와 0.999의 촉이 한 점에 겹친다 — 보이는 거리는 한 걸음씩 가까워지는 로그 눈금(rules/shapes.js nearArrowX),
// 화살은 줄 높이를 달리해 겹치지 않고, 정확한 수는 이름표가 말한다(그림은 글자 없이, 수는 이름표).
// 폰(그림 가로 약 40%): 카메라는 1과 2의 가운데(EVENT_FOCUS) — 두 점과 세 화살(꼬리까지)·이름표가 모두 그 창 안이라 옮기지 않는다(단위 시험).
// 움직임은 translate·opacity(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { ARROW, TARGET, NEAR, nearArrowX } from '../../rules/shapes.js';

const FLY_MS = 620;
const TAG_MS = 380;

/** 그린 화살 하나를 '화살 상자'로 — 상자(살대 축 방향 길이 len %, 높이는 그린 깃 폭)의 오른쪽 가운데가 촉, 왼쪽 끝이 꼬리 */
export function arrowPiece(cls, len) {
  const [bw, bh] = ARROW.box;
  const img = el('img', { class: 'ar-art', src: artUrl('fx-arrow'), alt: '', decoding: 'async', draggable: 'false' });
  Object.assign(img.style, { width: `${(1024 / bw) * 100}%`, height: `${(1024 / bh) * 100}%`,
    left: `${((ARROW.at[0] - 512) / bw) * 100}%`, top: `${((ARROW.at[1] - 512) / bh) * 100}%`, rotate: `${ARROW.turn}deg` });
  const box = el('div', { class: `ar-box ${cls}` }, img);
  // 높이(그림 높이 %) = 길이(그림 폭 %) × 1536/1024 × 깃 폭/길이
  box.style.width = `${len}%`;
  box.style.height = `${len * 1.5 * (bh / bw)}%`;
  return box;
}

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const h = NEAR.len * 1.5 * (ARROW.box[1] / ARROW.box[0]);
  const arrows = [1, 2, 3].map((k) => {
    const a = arrowPiece('nt-arrow', NEAR.len);
    a.dataset.k = String(k);
    Object.assign(a.style, { left: `${nearArrowX(k) - NEAR.len}%`, top: `${NEAR.rows[k - 1] - h / 2}%` });
    return a;
  });
  const labels = T.arrows.map((t, i) => {
    const l = el('span', { class: 'nt-label', 'data-k': String(i + 1), text: t });
    Object.assign(l.style, { left: `${nearArrowX(i + 1) - NEAR.len / 2}%`, top: `${NEAR.rows[i] - h / 2 - 0.4}%` });
    return l;
  });
  const dot = (d, text, cls) => {
    const s = el('span', { class: `nt-dot ${cls}`, text });
    Object.assign(s.style, { left: `${d.x}%`, top: `${d.y - d.d * 0.75 - 0.6}%` });
    return s;
  };
  const one = dot(TARGET.one, T.one, 'one');
  const twoDot = dot(TARGET.two, T.twoDot, 'two');
  const two = el('span', { class: 'nt-two', text: T.two });
  Object.assign(two.style, { left: `${TARGET.two.x}%`, top: `${TARGET.two.y + TARGET.two.d * 0.75 + 1.2}%` });
  const tag = el('p', { class: 'ev-tag on nt-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-near-target' }, ...arrows, ...labels, one, twoDot, two, tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const fresh = arrows.slice(0, n).filter((a) => !a.classList.contains('on'));
    arrows.forEach((a, i) => a.classList.toggle('on', i < n));
    labels.forEach((l, i) => l.classList.toggle('on', i < n));
    node.dataset.n = String(n);
    tag.textContent = T.tags[n - 1];
    say(T.arrows[n - 1]);
    if (!animate || reduced) return;
    // 새 화살: 그림 왼쪽 밖에서 날아와 꽂히고(촉이 제자리), 이름표가 뒤따라 나타난다
    fresh.forEach((a) => {
      const i = arrows.indexOf(a);
      anims.add(a.animate([{ translate: '-420% 0', opacity: 0 }, { translate: '-300% 0', opacity: 1, offset: 0.15 }, { translate: '0 0', opacity: 1 }],
        { duration: FLY_MS, easing: 'cubic-bezier(.3,.1,.2,1)', fill: 'backwards' }));
      anims.add(labels[i].animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: FLY_MS * 0.85, fill: 'backwards' }));
    });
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
    // 〔사건〕 끝: 이어지는 해설 줄이 말하는 '2까지' 이름표
    end() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
      two.classList.add('on');
      say(T.two);
      if (!reduced) anims.add(two.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, fill: 'backwards' }));
    },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
