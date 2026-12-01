// 「빈자리 채우기」(대본 08-괴팅겐-리만 eight-1): 텅 빈 작은 강의실(ev-seats)의 의자 여덟(SEATS — 앞줄 넷 · 뒷줄 넷)에
// 그린 학생 조각(서로 다른 셋 fx-student-a·b·c — 이웃은 다른 얼굴, 좌우 뒤집기·밝기)이 앉는다. 단계형 세 번(데데킨트의 대사 한 줄에 누름 하나):
//   1번: 장터에서 셋(왼쪽) — 수 '3', 무리 이름표 '장터 3'
//   2번: 여관에서 셋(가운데) — '6', '여관 3'
//   3번: 복도에서 둘(오른쪽) — '8', '복도 2'(빈 의자 없음)
// 뒷줄 학생은 앞줄 학생 뒤(쌓임 차례가 아래)에 앉는다 — 무리 차례(SEAT_GROUPS)는 앞줄이 바로 뒤 뒷줄보다 늦지 않게 짰다(shapes8 시험).
// 움직임 줄임(정지 그림): 누를 때마다 그 무리가 바로 앉고, 다 누르면 여덟과 이름표 넷('장터 3' · '여관 3' · '복도 2' · '모두 8').
// 폰: 의자 여덟(그림 x 19.5~76%, 앉은 학생 조각 상자는 16.8~79.6%)이 가운데 40%에 들지 않아 그림판을 need만큼 줄인다(fitStage, 2D). 움직임은 translate·opacity뿐. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { put } from './line-order.js';
import { fitStage } from './fine-strips.js';
import { SEATS, SEAT_GROUPS, STUDENTS, studentBox, studentBody, FILL_SEATS as F } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const SIT_MS = 520;
const STEP_MS = 180;
const TAG_MS = 380;

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const undoFit = fitStage(stage, F.need);
  // 학생 여덟(뒷줄을 먼저 넣어 앞줄 뒤에 깔리게)
  const kids = SEATS.map((S, i) => {
    const b = studentBox(i);
    const img = el('img', { src: artUrl(STUDENTS[S.who].id), alt: '', decoding: 'async', draggable: 'false' });
    if (S.flip) img.style.scale = '-1 1';
    // 머리~무릎 상자(보임 시험용 빈 상자 — 넓은 화면에서 정강이는 의자 다리와 함께 대화 상자 뒤로 들어간다)
    const m = studentBody(i);
    const body = el('span', { class: 'st-body' });
    put(body, ((m.l - b.left) / b.w) * 100, ((m.t - b.top) / b.h) * 100, ((m.r - m.l) / b.w) * 100, ((m.knee - m.t) / b.h) * 100);
    const kid = el('div', { class: 'st-kid', 'data-seat': String(i), 'data-row': String(S.row), 'data-who': S.who }, img, body);
    put(kid, (b.left / W) * 100, (b.top / H) * 100, (b.w / W) * 100, (b.h / H) * 100);
    kid.style.setProperty('--light', String(S.light));
    return kid;
  });
  const order = [4, 5, 6, 7, 0, 1, 2, 3].map((i) => kids[i]);
  const groups = T.groups.map((t, g) => el('span', { class: 'st-label st-group', 'data-g': String(g + 1), text: t }));
  groups.forEach((l, g) => put(l, ...F.groups[g]));
  const count = el('span', { class: 'st-label st-count' });
  put(count, ...F.count);
  const tag = el('p', { class: 'ev-tag on st-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-fill-seats ${reduced ? 'still' : 'live'}` }, ...order, ...groups, count, tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    const fresh = [];
    SEAT_GROUPS.slice(0, n).flat().forEach((i) => { if (!kids[i].classList.contains('on')) { kids[i].classList.add('on'); fresh.push(kids[i]); } });
    const newTags = [];
    groups.forEach((l, g) => { if (g < n && !l.classList.contains('on')) { l.classList.add('on'); newTags.push(l); } });
    count.textContent = n >= 3 && reduced ? T.total : T.counts[n - 1];
    count.classList.add('on');
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    // 학생이 문 쪽(아래)에서 걸어 들어와 앉는다 — 짧게 올라왔다가 앉는 2D 이동
    fresh.forEach((kid, i) => anims.add(kid.animate([{ translate: '0 12%', opacity: 0 }, { translate: '0 -3%', opacity: 1, offset: 0.7 }, { translate: '0 0', opacity: 1 }], { duration: SIT_MS, delay: i * STEP_MS, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' })));
    const after = (fresh.length - 1) * STEP_MS + SIT_MS * 0.8;
    [...newTags, count].forEach((e) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: after, fill: 'backwards' })));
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
    destroy() { anims.cancelAll(); undoFit(); node.remove(); },
  };
}
