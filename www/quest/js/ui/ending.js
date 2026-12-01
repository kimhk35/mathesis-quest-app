// 끝 화면(대본 10-할레 '끝 화면', 계획 판단 6): dawn-library 끝의 {ending:true} → 이 화면. 지도 메뉴 '끝 화면 다시 보기'로도 연다.
// 네 칸: ① 모두 빛나는 지도(ev-map-all 위에 금실 열 가닥 · 동료 열하나의 초상 MAP_ALL_FRAMES · 빈 쪽 위 작은 반걸음 빛 fx-small-step)
//        ② 만든 이·출처 ③ MATHESIS로 가는 문(새 창, rel=noopener) ④ 지도로 돌아가 계속하기(할레 도시 화면 — 결말 뒤 장면이 열린다).
// 그림은 모두 그려 둔 2D 그림(금실·빈 쪽은 그림을 오린 사본, 반걸음은 오린 그림) — 코드로 그린 도형 없음.
// 해설 목소리 없음(배경 음악만 — main.js themeFor). Enter·Space(단추에 초점이 있으면 단추가)와 건너뛰기(곧장 ④).
// 움직임 줄임이면 정지 그림(.still — 빛나는 결과만). 탭이 가려지면 움직임이 멈춘다(.paused + Web Animations 멈춤).
// params: { back?: 'map' } — 지도에서 다시 본 끝 화면은 돌아가면 지도로.
import { el, reducedMotion } from './dom.js';
import { backdrop, artUrl } from './art.js';
import { UI, fill } from '../data/ui-text.js';
import { portrait } from '../data/people.js';
import { animSet } from './events/sand-board.js';
import { putBox } from './events/saw-grow.js';
import { threadPiece } from './events/chair-pair.js';
import { cutPiece } from './events/line-square.js';
import { ATLAS_WHO, MAP_ALL_FRAMES, MAP_ALL_PAGE, ALL_THREADS, frameLink, threadBetween } from '../rules/shapes.js';
import { ENDING_PANELS, nextPanel } from '../rules/ending.js';

const FADE_MS = 420;
// 작은 반걸음 빛: 빈 쪽(MAP_ALL_PAGE) 가운데에 손바닥만 하게(그림 px)
const STEP = (() => {
  const xs = MAP_ALL_PAGE.map((p) => p[0]); const ys = MAP_ALL_PAGE.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2; const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const s = 118;
  return { left: cx - s / 2, top: cy - s / 2, w: s, h: s };
})();

export function mount(root, ctx) {
  const { go } = ctx;
  if (!ctx.state) { go('title'); return null; }
  const E = UI.ending;
  const back = ctx.params?.back === 'map';
  const reduced = reducedMotion();
  const anims = animSet();

  // ① 그림판: 지도 그림 위 금실 · 초상 · 빈 쪽 · 반걸음
  const art = backdrop('ev-map-all', 'end-art');
  const board = art.querySelector('.art-stage');
  const threads = MAP_ALL_FRAMES.slice(1).map((_, i) => threadPiece('end-thread', threadBetween(...frameLink(i)), ALL_THREADS.thick));
  const faces = MAP_ALL_FRAMES.map((F, i) => {
    const c = el('div', { class: 'end-face on', 'data-who': ATLAS_WHO[i] },
      el('div', { class: 'end-oval' }, el('img', { src: portrait(ATLAS_WHO[i], 320), alt: '', decoding: 'async', draggable: 'false' })));
    putBox(c, { left: F.x - F.rx, top: F.y - F.ry, w: 2 * F.rx, h: 2 * F.ry });
    c.style.setProperty('--i', String(i));
    return c;
  });
  const { e: pageCut, box } = cutPiece('end-page', 'ev-map-all', MAP_ALL_PAGE);
  putBox(pageCut, box);
  const step = el('img', { class: 'end-step', src: artUrl('fx-small-step'), alt: '', decoding: 'async', draggable: 'false' });
  putBox(step, STEP);
  board.append(...threads, ...faces, pageCut, step);

  const live = el('p', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const card = el('div', { class: 'end-card' });
  const stage = el('section', { class: `stage ending ${reduced ? 'still' : 'live'}`, 'aria-label': E.label, tabindex: '-1' },
    el('div', { class: 'end-area' }, art), card, live);
  root.append(stage);

  let k = 0;
  const btn = (cls, text, on, primary = false) => {
    const b = el('button', { class: `btn ${primary ? 'primary' : 'ghost'} ${cls}`, type: 'button', text });
    b.addEventListener('click', (e) => { e.stopPropagation(); on(); });
    return b;
  };

  function body(id) {
    const P = E.panels[ENDING_PANELS.indexOf(id)];
    if (id === 'map') return [el('h2', { text: E.title }), el('p', { class: 'end-sub', text: E.friends })];
    if (id === 'credits') {
      return [el('h2', { text: P.title }),
        el('dl', { class: 'end-credits' },
          el('div', {}, el('dt', { text: E.makerLabel }), el('dd', { text: E.maker })),
          ...E.credits.map((c) => el('div', {}, el('dt', { text: c.k }), el('dd', { text: c.v }))))];
    }
    if (id === 'door') {
      const door = el('a', { class: 'btn primary end-door', href: E.doorUrl, target: '_blank', rel: 'noopener noreferrer', text: E.door });
      return [el('h2', { text: P.title }), el('p', { class: 'end-line', text: P.body }), door, el('p', { class: 'end-note', text: E.doorNote })];
    }
    return [el('h2', { text: P.title }), el('p', { class: 'end-line', text: back && P.bodyMap ? P.bodyMap : P.body })];
  }

  function draw(animate) {
    const id = ENDING_PANELS[k];
    const last = k === ENDING_PANELS.length - 1;
    stage.dataset.panel = String(k + 1);
    stage.dataset.id = id;
    const acts = last
      ? [btn('end-back', E.back, leave, true)]
      : [btn('end-skip', E.skip, () => show(ENDING_PANELS.length - 1)), btn('end-next', E.next, () => show(nextPanel(k)), id !== 'door')];
    const content = el('div', { class: 'end-body' }, ...body(id));
    card.replaceChildren(content,
      el('div', { class: 'end-foot' }, el('span', { class: 'end-count', 'aria-hidden': 'true', text: fill(E.step, { n: k + 1, t: ENDING_PANELS.length }) }), el('div', { class: 'end-actions' }, ...acts)));
    live.textContent = content.querySelector('h2').textContent;
    if (animate && !reduced) anims.add(content.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-out', fill: 'backwards' }));
    if (!ctx.modalOpen?.()) (card.querySelector('.end-next, .end-back') ?? stage).focus({ preventScroll: true });
  }

  function show(n) {
    if (n === k) return;
    anims.finishAll();
    k = n;
    draw(true);
  }

  function leave() {
    if (back) go('map', { focus: 'halle' });
    else go('city', { city: 'halle' });
  }

  const onKey = (e) => {
    if (ctx.modalOpen?.()) return;
    if (e.target.closest?.('button, a, input, [role="dialog"]')) return; // 단추·링크는 제 키로
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) show(nextPanel(k));
  };
  document.addEventListener('keydown', onKey);
  const onVis = () => {
    stage.classList.toggle('paused', document.hidden);
    if (document.hidden) anims.pause(); else anims.resume();
  };
  document.addEventListener('visibilitychange', onVis);

  // 첫 칸: 그림이 천천히 밝아진다(움직임 줄임이면 바로 결과)
  if (!reduced) {
    anims.add(board.animate([{ opacity: 0, filter: 'brightness(.5)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 1400, easing: 'ease-out', fill: 'backwards' }));
  }
  draw(false);
  onVis();

  return () => {
    anims.cancelAll();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    stage.remove();
  };
}
