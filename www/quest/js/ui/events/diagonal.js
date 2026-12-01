// 「대각선」(대본 10-할레 can-3): 펼친 큰 장부(ev-ledger, 가로줄과 칸만 그린 빈 장부 — 여섯 칸 너비)의 칸에 게임이 숫자를 얹는다(대본 머리 '대각선의 수').
// 단계형 네 번(칸토어의 대사 한 줄에 누름 하나):
//   1번: 여섯 줄이 채워진다(줄 번호는 칸 왼쪽 위에 작게) — '목록: 1번 0.314159… ~ 6번 0.618033…'
//   2번: 대각선 여섯 칸에 금박(fx-gold-leaf를 칸 모양으로 clip-path)이 얹힌다 — '대각선: 3 · 5 · 1 · 2 · 5 · 3'
//   3번: 펜 조각(fx-pen)이 맨 아랫줄(새 수 줄)에 바꾼 숫자를 하나씩 적고 줄 아래에 눕는다 — '바꾸기: 5가 아니면 5, 5면 4 → 0.545545…'
//   4번: 새 수의 자리와 각 줄의 대각선 칸이 차례로 함께 깜박인다 — '1번과 첫째 자리, 2번과 둘째 자리… 목록 어디에도 없다'
// 움직임 줄임(정지 그림): 같은 장부 하나에 누를 때마다 결과가 바로, 마지막 이름표는 대본 '정지 그림' 칸.
// 자리는 모두 rules/shapes.js(LEDGER · ledgerCell · ledgerQuad — 그림에서 잰 네 모서리의 쌍선형 보간, 그림 가운데 34% 안). 숫자는 DIAG_ROWS · diagNumber 그대로.
// 넓은 화면은 장부~이름표가 대화 상자 위에 다 들게 그림판을 맞춘다(fitWide). 폰은 장부가 화면 폭 안이라 그대로.
// 움직임은 translate·opacity·filter(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { artUrl } from '../art.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { DIAGONAL as D, DIAG_ROWS, diagNumber, ledgerCell, ledgerPoint, ledgerQuad, penBox, polygonClip } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const ROW_MS = 260; // 한 줄이 채워지는 사이
const FILL_MS = 420;
const LEAF_MS = 420; // 금박 한 칸
const LEAF_GAP = 220;
const PEN_IN = 500; // 펜이 첫 칸으로
const PEN_STEP = 380; // 한 자리를 적는 시간
const PEN_OUT = 520; // 줄 아래로 눕기
const BLINK_MS = 560;
const BLINK_GAP = 420;
const TAG_MS = 380;
const SIX = [0, 1, 2, 3, 4, 5];

/** 칸에 얹는 글자 하나(그림 % 자리 = 칸 가운데) */
function digit(r, c, text) {
  const e = el('span', { class: `dg-digit${r === 6 ? ' new' : ''}`, 'data-row': String(r), 'data-col': String(c), text });
  const [x, y] = ledgerCell(r, c);
  put(e, (x / W) * 100, (y / H) * 100);
  return e;
}
/** 대각선 칸 i의 금박: 상자 = 칸 네 모서리의 둘레 상자, 그 안을 칸 모양으로 오린다 */
function leaf(i) {
  const q = ledgerQuad(i, i, 0.07);
  const [l, t] = [Math.min(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1]))];
  const [r, b] = [Math.max(...q.map((p) => p[0])), Math.max(...q.map((p) => p[1]))];
  const box = el('div', { class: 'dg-leaf', 'data-i': String(i) }, leafSheet('', polygonClip(q.map(([x, y]) => [(x - l) / (r - l), (y - t) / (b - t)])), { pos: `${20 + i * 12}% 40%` }));
  putBox(box, { left: l, top: t, w: r - l, h: b - t });
  return box;
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 4;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, D.fit);
  const fresh = diagNumber();
  const rows = DIAG_ROWS.map((s, r) => [...s].map((d, c) => digit(r, c, d)));
  const news = [...fresh].map((d, c) => digit(6, c, d));
  // 줄 번호: 줄의 왼쪽 위(표 왼쪽 선 바로 밖)
  const nos = SIX.map((r) => {
    const e = el('span', { class: 'dg-no', 'data-row': String(r), text: String(r + 1) });
    const [x, y] = ledgerPoint(0, (r + 0.08) / 6);
    put(e, ((x - 5) / W) * 100, (y / H) * 100);
    return e;
  });
  const leaves = SIX.map(leaf);
  const rest = penBox(D.pen.rest, D.pen.k);
  const pen = el('img', { class: 'dg-pen', src: artUrl('fx-pen'), alt: '', decoding: 'sync', draggable: 'false' });
  putBox(pen, { left: rest.left, top: rest.top, w: rest.size, h: rest.size });
  const label = el('span', { class: 'dg-label' });
  put(label, (D.label[0] / W) * 100, (D.label[1] / H) * 100);
  const node = el('div', { class: `ev-layer ev-diagonal ${reduced ? 'still' : 'live'}` }, ...leaves, ...rows.flat(), ...news, ...nos, pen, label);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  /** 펜촉을 자리 p에 대는 펜의 translate(펜 상자의 %) */
  const tipAt = ([x, y]) => `${((x - D.pen.rest[0]) / rest.size) * 100}% ${((y - D.pen.rest[1]) / rest.size) * 100}%`;
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    rows.flat().forEach((e) => e.classList.toggle('on', n >= 1));
    nos.forEach((e) => e.classList.toggle('on', n >= 1));
    leaves.forEach((e) => e.classList.toggle('on', n >= 2));
    news.forEach((e) => e.classList.toggle('on', n >= 3));
    pen.classList.toggle('on', n >= 3);
    label.classList.toggle('on', n >= 1);
    label.textContent = reduced && n === total ? T.still : T.live[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const fade = (e, delay, ms = TAG_MS) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, delay, fill: 'backwards' }));
    let tagAt = 0;
    if (n === 1 && was === 0) {
      rows.forEach((row, r) => { [...row, nos[r]].forEach((e, c) => fade(e, r * ROW_MS + c * 40, FILL_MS)); });
      tagAt = 6 * ROW_MS;
    } else if (n === 2) {
      leaves.forEach((e, i) => anims.add(e.animate([{ opacity: 0, filter: 'brightness(1.8)' }, { opacity: 1, filter: 'brightness(1.8)', offset: 0.5 }, { opacity: 1, filter: 'brightness(1)' }], { duration: LEAF_MS * 2, delay: i * LEAF_GAP, easing: 'ease-out', fill: 'backwards' })));
      tagAt = 6 * LEAF_GAP + LEAF_MS;
    } else if (n === 3) {
      // 펜: 오른쪽 밖에서 첫 칸으로 → 칸마다 펜촉을 대고 적는다 → 줄 아래에 눕는다
      const cells = SIX.map((c) => { const [x, y] = ledgerCell(6, c); return [x - 8, y + 12]; });
      const dur = PEN_IN + 6 * PEN_STEP + PEN_OUT;
      const frames = [{ translate: tipAt([D.pen.rest[0] + 120, D.pen.rest[1] - 60]), opacity: 0, offset: 0 }, { translate: tipAt(cells[0]), opacity: 1, offset: PEN_IN / dur }];
      cells.forEach((p, c) => frames.push({ translate: tipAt(p), opacity: 1, offset: (PEN_IN + (c + 0.8) * PEN_STEP) / dur }));
      frames.push({ translate: '0% 0%', opacity: 1, offset: 1 });
      anims.add(pen.animate(frames, { duration: dur, easing: 'ease-in-out', fill: 'backwards' }));
      news.forEach((e, c) => fade(e, PEN_IN + (c + 0.35) * PEN_STEP, 260));
      tagAt = dur;
    } else if (n === 4) {
      SIX.forEach((i) => {
        const t = { duration: BLINK_MS, delay: i * BLINK_GAP, easing: 'ease-in-out' };
        anims.add(leaves[i].animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }], t));
        anims.add(news[i].animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], t));
        anims.add(rows[i][i].animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], t));
      });
      tagAt = 6 * BLINK_GAP;
    }
    fade(label, tagAt);
  }

  return {
    node,
    label: (i) => T.acts[Math.min(i, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 4), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(4, false); }
      wide.calm(true);
    },
    end() {},
    pause() { anims.pause(); wide.calm(true); },
    resume() { anims.resume(); wide.calm(false); },
    destroy() { anims.cancelAll(); node.remove(); wide.undo(); },
  };
}
