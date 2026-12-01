// 「확대경」(대본 09-베를린 wei-2): 책상 위 종이(ev-lens-desk — 왼쪽에 연필로 그린 동그라미)로 그린 확대경(fx-lens, 유리 구멍은 투명)이 들어와
// 늘 그림 한가운데에 서고, 고리 안 원(창)의 그림만 바뀐다. 단계형 네 번(바이어슈트라스의 대사 한 줄에 누름 하나):
//   1번: 동그라미 10배 — 금박 원판(fx-gold-leaf를 셈한 모양 discPoly(10)으로 오림, 윗변이 원의 굽이) '10배: 굽은 폭 1/40'
//   2번: 100배 — discPoly(100) '100배: 굽은 폭 1/400 — 곧은 선'
//   3번: 쌓은 물결을 가로 13배·세로 2배로 — 셈해서 그린 조각 fx-saw-z13(x = 1/5 둘레)을 원으로 오림 '… 또 톱니'
//   4번: 가로 169배·세로 4배 — fx-saw-z169
// 창의 바닥은 같은 종이를 크게 잘라 어둡게 본 것(2D filter) — 금빛 조각이 또렷하다. 창(LENS_HOLE.r)은 유리 구멍을 다 덮고 고리 밑으로 들어간다.
// 움직임 줄임(정지 그림): 창 넷(저마다 고리만 남긴 확대경)을 넓은 화면 두 줄 두 칸, 폰 위아래 네 칸으로 — 창마다 이름표. 누를 때마다 한 칸씩.
// 폰(그림 가로 약 35~38%만 보임): 처음엔 카메라(--cx)가 종이 위 동그라미를 비추고, 첫 누름에 한가운데로 온다(LENS_ZOOM.cam).
// 움직임은 translate·scale·opacity·--cx(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { artUrl } from '../art.js';
import { NARROW, put } from './line-order.js';
import { putBox } from './saw-grow.js';
import { discPoly, polygonClip, SAW_ZOOM, LENS_HOLE, LENS_SPOT, LENS_ZOOM as Z, lensPlace } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const IN_MS = 1000; // 확대경이 동그라미에서 한가운데로 오는 시간(카메라도 함께)
const SWAP_MS = 500;
const TAG_MS = 380;
const lensImg = () => el('img', { src: artUrl('fx-lens'), alt: '', decoding: 'async', draggable: 'false' });
// 고리만 남긴 확대경(정지 그림): 손잡이 이음쇠 쪽(오른쪽 아래 약 30~84°)을 같은 그림의 왼쪽 아래 고리로 덮는다 —
// 배경으로 깐 사본을 구멍 가운데를 축으로 좌우로 뒤집고(2D scale), 양 끝은 가림막으로 녹인다(quest.css .lz-mend). 고리 밖(손잡이)은 .lz-ring이 자른다.
function ringParts() {
  const mend = el('div', { class: 'lz-mend' });
  mend.style.backgroundImage = `url("${artUrl('fx-lens')}")`;
  mend.style.setProperty('--hx', `${((LENS_HOLE.x / LENS_HOLE.size) * 100).toFixed(2)}%`);
  mend.style.setProperty('--hy', `${((LENS_HOLE.y / LENS_HOLE.size) * 100).toFixed(2)}%`);
  return [lensImg(), mend];
}
/** 확대경 창 안의 조각 k(1~4): 금박 원판 둘 · 톱니 조각 둘 */
function piece(k) {
  const inner = k <= 2
    ? leafSheet('lz-disc', polygonClip(discPoly(Z.mags[k - 1])), { pos: k === 1 ? '35% 40%' : '60% 55%', light: 1.04 })
    : el('img', { class: 'lz-saw', 'data-saw': Z.zoom[k - 3], src: artUrl(Z.zoom[k - 3]), alt: '', decoding: 'sync', draggable: 'false' });
  if (k > 2) { // 조각 판의 원(가운데 c, 반지름 r)이 창 원에 꼭 맞게
    const d = (SAW_ZOOM.size / (2 * SAW_ZOOM.r)) * 100;
    put(inner, 50 - (SAW_ZOOM.c / (2 * SAW_ZOOM.r)) * 100, 50 - (SAW_ZOOM.c / (2 * SAW_ZOOM.r)) * 100, d, d);
  }
  return el('div', { class: 'lz-piece', 'data-k': String(k) }, inner);
}
/** 창 하나: 원으로 오린 상자(바닥 = 같은 종이를 크게 잘라 어둡게) */
function glass(pieces, attrs = {}) {
  const paper = el('div', { class: 'lz-paper' });
  paper.style.backgroundImage = `url("${artUrl('ev-lens-desk')}")`;
  return el('div', { class: 'lz-win', ...attrs }, paper, ...pieces);
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 4;
  const last = 4;
  const reduced = reducedMotion();
  const anims = animSet();
  // 움직임: 창 하나(조각 넷, 한 번에 하나) 위에 확대경 그림. .lz-hoop = 고리 상자(보임 시험이 재는 빈 상자)
  const pieces = [1, 2, 3, 4].map(piece);
  const win = glass(pieces);
  const lens = el('div', { class: 'lz-lens' }, lensImg(), el('div', { class: 'lz-hoop' }));
  const live = el('div', { class: 'lz-live' }, win, lens);
  const label = el('span', { class: 'lz-label' });
  // 정지 그림: 창 넷 + 고리만 남긴 확대경 넷 + 이름표 넷
  const wins = [1, 2, 3, 4].map((k) => glass([piece(k)], { 'data-k': String(k) }));
  wins.forEach((w) => w.querySelector('.lz-piece').classList.add('on')); // 칸의 조각은 칸과 함께 보인다
  const rings = [1, 2, 3, 4].map((k) => el('div', { class: 'lz-ring', 'data-k': String(k) }, ...ringParts()));
  const stills = T.live.map((t, i) => el('span', { class: 'lz-still', 'data-k': String(i + 1), text: t }));
  const tag = el('p', { class: 'ev-tag on lz-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-lens-zoom ${reduced ? 'still' : 'live'}` }, ...(reduced ? [...wins, ...rings, ...stills] : [live, label]), tag);
  let k = 0;
  let n = 0; // 지금 보이는 단계
  node.dataset.n = '0';
  say(T.start);

  const cx0 = stage?.style.getPropertyValue('--cx') ?? '';
  const mq = globalThis.matchMedia?.(NARROW);
  function place() {
    const m = mq?.matches ? 'narrow' : 'wide';
    const V = Z.live[m];
    const at = (c, r) => ({ left: c[0] - r, top: c[1] - r, w: 2 * r, h: 2 * r });
    putBox(win, at(V.c, V.r));
    const P = lensPlace(V.c, V.r);
    putBox(lens, { left: P.left, top: P.top, w: P.size, h: P.size });
    const hp = (v) => (v / LENS_HOLE.size) * 100;
    put(lens.lastChild, hp(LENS_HOLE.x - LENS_HOLE.ring), hp(LENS_HOLE.y - LENS_HOLE.ring), hp(2 * LENS_HOLE.ring), hp(2 * LENS_HOLE.ring));
    put(label, (V.label[0] / W) * 100, (V.label[1] / H) * 100);
    // 정지 그림: 고리 상자 = 고리 바깥 원, 그 안의 확대경 그림은 고리 밖(손잡이)이 잘린다
    const S = Z.still[m];
    const ring = (LENS_HOLE.ring * S.r) / LENS_HOLE.r;
    const im = (v) => (v / (2 * LENS_HOLE.ring)) * 100;
    S.at.forEach((c, i) => {
      putBox(wins[i], at(c, S.r));
      putBox(rings[i], at(c, ring));
      for (const part of rings[i].children) put(part, im(LENS_HOLE.ring - LENS_HOLE.x), im(LENS_HOLE.ring - LENS_HOLE.y), im(LENS_HOLE.size), im(LENS_HOLE.size));
      put(stills[i], ((c[0] + S.label[0]) / W) * 100, ((c[1] + S.label[1]) / H) * 100);
      stills[i].classList.toggle('side', m === 'narrow');
    });
  }
  place();
  mq?.addEventListener?.('change', place);
  function cam(animate) {
    if (!stage) return;
    const to = Z.cam[Math.min(n, 1)];
    const from = Number(stage.style.getPropertyValue('--cx')) || to;
    stage.style.setProperty('--cx', String(to));
    if (animate && !reduced && from !== to) anims.add(stage.animate([{ '--cx': from }, { '--cx': to }], { duration: IN_MS, easing: 'cubic-bezier(.4,0,.2,1)' }));
  }
  cam(false);

  function show(to, animate) {
    anims.finishAll();
    const from = n;
    n = to;
    node.dataset.n = String(to);
    const prev = pieces.findIndex((p) => p.classList.contains('on'));
    pieces.forEach((p, i) => p.classList.toggle('on', i === to - 1));
    live.classList.add('on');
    label.textContent = T.live[to - 1];
    label.classList.add('on');
    [wins, rings, stills].forEach((g) => g.forEach((e, i) => e.classList.toggle('on', i < to)));
    tag.textContent = T.heads[to - 1];
    say(T.tags[to - 1]);
    cam(animate);
    if (!animate || reduced) return;
    const fade = (e, delay, ms = TAG_MS) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, fill: 'backwards' }));
    if (from === 0) {
      // 확대경이 종이 위 동그라미에서 들어와 한가운데로(창과 고리가 한 묶음으로 2D 이동·커짐), 이어 창 안이 열린다
      const c = Z.live[mq?.matches ? 'narrow' : 'wide'].c;
      anims.add(live.animate([
        { opacity: 0, translate: `${((LENS_SPOT.x - c[0]) / W) * 100}% ${((LENS_SPOT.y - c[1]) / H) * 100}%`, scale: '.7' },
        { opacity: 1, translate: `${((LENS_SPOT.x - c[0]) / W) * 100}% ${((LENS_SPOT.y - c[1]) / H) * 100}%`, scale: '.7', offset: 0.25 },
        { opacity: 1, translate: '0 0', scale: '1' }], { duration: IN_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' }));
      fade(pieces[to - 1], IN_MS * 0.85, SWAP_MS);
      fade(label, IN_MS + 150);
      return;
    }
    // 창 안의 그림만 바뀐다: 앞 조각은 옅어지며 커지고(더 키워 봄), 새 조각이 작은 데서 자란다
    if (prev >= 0 && prev !== to - 1) anims.add(pieces[prev].animate([{ opacity: 1, scale: '1' }, { opacity: 0, scale: '1.6' }], { duration: SWAP_MS, easing: 'ease-in' }));
    anims.add(pieces[to - 1].animate([{ opacity: 0, scale: '.55' }, { opacity: 1, scale: '1' }], { duration: SWAP_MS + 150, delay: SWAP_MS * 0.5, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'backwards' }));
    fade(label, SWAP_MS * 1.4);
  }

  return {
    node,
    label: (i) => T.acts[Math.min(i, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, last), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(last, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      anims.cancelAll();
      mq?.removeEventListener?.('change', place);
      node.remove();
      if (stage && !stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
    },
  };
}
