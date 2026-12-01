// 「1부터 100까지」(대본 06-괴팅겐 pair-1): 장터 그림(ev-pair-rope)의 밧줄에 그려진 빈 빨래집게 25개에 숫자 카드(fx-number-card)를 건다 —
// 1~12 · '…' · 89~100(카드 글은 게임이 얹는다). 집게 자리는 그림에서 잰 값(rules/shapes.js PEGS). 카드 위 끝은 집게에 물린다:
// 같은 그림을 집게 모양 칸으로 잘라(clip-path inset) 카드 위에 다시 얹어, 그린 집게가 카드 앞에서 카드를 무는 모습이 된다.
// 단계형 세 번(대사 한 줄에 누름 하나 — 대본 사건 표):
//   1번: 1과 100이 금실로 이어지고 그 실 위에 '101'
//   2번: 2와 99, 3과 98이 이어지고 '101', '101'
//   3번: 보이는 열두 쌍(4–97 … 12–89)이 모두 이어지고 밧줄 위에 금박 '50 × 101 = 5050'
// 실로 잇는 것은 그림에 보이는 열두 쌍(1–100 … 12–89)뿐이다. 나머지 서른여덟 쌍(13–88 … 50–51)은 가운데 '…' 카드와
// 금박 '50 × 101 = 5050'이 대신 말한다(대사 '짝은 모두 쉰 쌍이고').
// 좁은 화면(폰): 1·100, 2·99·3·98은 밧줄 양 끝이라 한 화면에 들지 않는다 —
//   움직임: 1번·2번 누름마다 카메라가 왼쪽 카드 쪽 → 실을 따라 오른쪽 카드 쪽 → 가운데로 돌아온다.
//   끝 모습(움직임 줄임이면 바로): 대사가 부르는 카드의 작은 사본(같은 카드 그림 + 게임 글)을 화면 위쪽 칸(.pr-inset)에 놓고
//   짧은 금실 토막(같은 금실 그림)으로 잇는다 — 1번 1–100, 2번 2–99 · 3–98. 넓은 화면은 카드가 다 보여 이 칸이 없다(quest.css).
// 쌍 k의 금실은 두 카드의 아래 끝을 잇고 아래로 처진다(바깥 쌍일수록 아래 — rules/shapes.js pairArc). 실 = 금실 그림(fx-gold-thread)을
// 짧은 마디로 잘라 꺾은선을 따라 얹은 것(금실 잇기와 같은 방법), 처음 이을 때는 왼쪽 카드에서 오른쪽 카드로 실이 뻗어 간다(--g, 가림막).
// '101'은 실마다 그 실 위에 — 가운데 양옆으로 번갈아(홀수 쌍 왼쪽, 짝수 쌍 오른쪽) 놓여 글자끼리 겹치지 않는다. '5050'은 금박(fx-gold-leaf)을 글자 모양으로 자른 것(코드로 그린 선·도형 없음).
// 움직임은 가림막(--g)·opacity·scale(2D)뿐. 움직임 줄임이면 결과만 바로 보인다(실·101 모두 보임). 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { PEGS, ROPE_CARDS, PAIR_ROPE, PAIR_STEPS, ropeCard, pairArc, NUMBER_CARD } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const PLATE = { x0: 120, x1: 1468, y: 471 }; // 금실 그림 판: 실은 가로 34~1468px, 가운데 선 높이 471px(thread-join.js와 같음)
const GROW_MS = 900; // 실 한 가닥이 왼쪽 카드에서 오른쪽 카드로 뻗어 가는 시간
const GAP_MS = [0, 420, 130]; // 한 누름에 여러 가닥이면 그 사이
const SUM_MS = 450;
const CAM_LEAD = 650; // 1·2번: 카메라가 왼쪽 카드 쪽으로 가는 동안 실은 기다린다
// 좁은 화면 카메라: 왼쪽 카드 쪽 → 오른쪽 카드 쪽 → 다시 가운데(PAIR_ROPE.cam). 1번 = 1(x 15%) · 100(x 86%), 2번 = 2·3(x 18~22%) · 98·99(x 80~83%)
const CAM_PATH = { 1: [0.27, 0.76], 2: [0.3, 0.72] };
const INSET_MS = 450;
const TOTAL_MS = 800;
const [PL, PT, PR, PB] = NUMBER_CARD.paint;
const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

// 꺾은선(그림 %)을 따라 금실 그림 마디들을 얹는다 — 마디 i는 금실 그림의 [u, u + 길이/sx] 조각(이웃 마디와 조금 겹쳐 이음매를 녹임)
function threadSegs(ptsPct) {
  const { sx, sy } = PAIR_ROPE.thread;
  const pts = ptsPct.map(([x, y]) => [(x / 100) * W, (y / 100) * H]);
  let u = PLATE.x0;
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u0 = u;
    const u1 = u + l / sx;
    u = u1;
    const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const img = el('img', { class: 'pr-seg', src: artUrl('fx-gold-thread'), alt: '', decoding: 'async', draggable: 'false' });
    img.style.transform = `translate(${pct(a[0], W)}, ${pct(a[1], H)}) rotate(${ang.toFixed(2)}deg) scale(${sx}, ${sy}) translate(${pct(-u0, W)}, ${pct(-PLATE.y, H)})`;
    const ov = 6;
    const p0 = (((u0 - (i ? ov : 0)) / W) * 100).toFixed(2);
    const p1 = (((u1 + (i < pts.length - 2 ? ov : 0)) / W) * 100).toFixed(2);
    const m = `linear-gradient(90deg, transparent ${p0}%, #000 calc(${p0}% + .3%), #000 calc(${p1}% - .3%), transparent ${p1}%)`;
    img.style.webkitMaskImage = m;
    img.style.maskImage = m;
    segs.push(img);
  }
  return segs;
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  // 카드 25장(그린 카드가 칸에 꼭 찬다)과 그 위에 다시 얹는 집게 조각
  const cards = ROPE_CARDS.map((v, i) => {
    const c = ropeCard(i);
    const img = el('img', { class: 'pr-card-art', src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
    const card = el('div', { class: 'pr-card', 'data-i': String(i), 'data-v': String(v) }, img, el('span', { class: 'pr-num', text: String(v) }));
    Object.assign(card.style, { left: `${c.x}%`, top: `${c.y}%`, width: `${c.w}%`, height: `${c.h}%` });
    return card;
  });
  const pegs = PEGS.map(([x, y]) => {
    const { w, h } = PAIR_ROPE.peg;
    const img = el('img', { class: 'pr-peg', src: artUrl('ev-pair-rope'), alt: '', decoding: 'async', draggable: 'false' });
    img.style.clipPath = `inset(${(y - h).toFixed(3)}% ${(100 - x - w / 2).toFixed(3)}% ${(100 - y - 0.2).toFixed(3)}% ${(x - w / 2).toFixed(3)}%)`;
    return img;
  });
  // 쌍 k = 1~12의 금실과 '101'
  const arcs = Array.from({ length: 12 }, (_, j) => {
    const k = j + 1;
    const a = pairArc(k);
    const x0 = a.pts[0][0];
    const x1 = a.pts.at(-1)[0];
    const sum = el('span', { class: 'pr-sum', text: T.sum });
    Object.assign(sum.style, { left: `${a.sum[0]}%`, top: `${a.sum[1]}%` });
    const arc = el('div', { class: 'pr-arc', 'data-k': String(k), 'data-pair': `${k}-${101 - k}` }, ...threadSegs(a.pts), sum);
    // 처음 이을 때 실이 왼쪽 카드에서 오른쪽 카드로 뻗어 간다: 가림막의 끝 = x0 + (x1 − x0) × --g
    const m = `linear-gradient(90deg, #000 calc(${x0.toFixed(3)}% + ${(x1 - x0 + 1).toFixed(3)}% * var(--g)), transparent calc(${(x0 + 0.6).toFixed(3)}% + ${(x1 - x0 + 1).toFixed(3)}% * var(--g)))`;
    arc.style.webkitMaskImage = m;
    arc.style.maskImage = m;
    arc.style.setProperty('--g', '1');
    return arc;
  });
  const gold = el('span', { class: 'pr-total', text: T.total });
  gold.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  Object.assign(gold.style, { left: `${PAIR_ROPE.total.x}%`, top: `${PAIR_ROPE.total.y}%` });
  // 좁은 화면 전용 칸: 누름 1·2의 대사가 부르는 쌍의 카드 사본과 짧은 금실 토막(카메라를 따라 옮겨 늘 화면 위쪽 가운데)
  const IN = PAIR_ROPE.inset;
  const miniCard = (v, cx, top) => {
    const img = el('img', { class: 'pr-card-art', src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' });
    Object.assign(img.style, { width: `${100 / (PR - PL)}%`, height: `${100 / (PB - PT)}%`, left: `${(-PL / (PR - PL)) * 100}%`, top: `${(-PT / (PB - PT)) * 100}%` });
    const c = el('div', { class: 'pr-mini', 'data-v': String(v) }, img, el('span', { class: 'pr-num', text: String(v) }));
    const h = IN.card * (0.877 / 0.603) * 1.5;
    Object.assign(c.style, { left: `${cx - IN.card / 2}%`, top: `${top}%`, width: `${IN.card}%`, height: `${h}%` });
    return { c, h };
  };
  const insetRows = PAIR_STEPS.slice(0, 2).map((ks) => ks.map((kk, r) => {
    const top = IN.rows[r];
    const L = miniCard(kk, IN.x[0], top);
    const R = miniCard(101 - kk, IN.x[1], top);
    const y = top + L.h / 2;
    const sum = el('span', { class: 'pr-sum', text: T.sum });
    Object.assign(sum.style, { left: `${(IN.x[0] + IN.x[1]) / 2}%`, top: `${y - 1.6}%` });
    return el('div', { class: 'pr-pair', 'data-pair': `${kk}-${101 - kk}` }, ...threadSegs([[IN.x[0] + IN.card / 2, y], [IN.x[1] - IN.card / 2, y]]), L.c, R.c, sum);
  }));
  const inset = el('div', { class: 'pr-inset' }, ...insetRows.flat());
  const tag = el('p', { class: 'ev-tag on pr-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-pair-rope' }, ...arcs, ...cards, ...pegs, gold, inset, tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const upto = PAIR_STEPS.slice(0, n).flat().length;
    const fresh = arcs.slice(0, upto).filter((a) => !a.classList.contains('on'));
    arcs.forEach((a, i) => { a.classList.toggle('on', i < upto); a.style.setProperty('--g', '1'); });
    const lit = n >= PAIR_STEPS.length;
    const newGold = lit && !gold.classList.contains('on');
    gold.classList.toggle('on', lit);
    node.dataset.n = String(n);
    // 좁은 화면 칸: 이 누름이 부르는 쌍만(3번엔 없음)
    insetRows.forEach((row, r) => row.forEach((e) => e.classList.toggle('on', r === n - 1)));
    inset.classList.toggle('on', n <= 2);
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    if (!animate || reduced) return;
    const gap = GAP_MS[Math.min(n, GAP_MS.length) - 1] ?? 130;
    // 1·2번: 좁은 화면에선 부르는 카드가 한 화면에 들지 않는다 — 카메라가 왼쪽 카드 쪽에서 실을 따라 오른쪽 카드 쪽으로 갔다가 가운데로 돌아온다(넓은 화면은 --cx가 쓰이지 않아 그대로)
    const path = CAM_PATH[n];
    const lead = path && fresh.length && stage ? CAM_LEAD : 0;
    let back = 0; // 카메라가 가운데로 돌아오는 때 — 그 뒤 좁은 화면 칸이 나타난다
    if (lead) {
      const c = PAIR_ROPE.cam;
      const sweep = GROW_MS + (fresh.length - 1) * gap;
      const life = lead + sweep + 400 + 800; // 왼쪽으로 · 실을 따라 오른쪽으로 · 잠깐 · 가운데로
      back = life;
      const e = 'ease-in-out';
      anims.add(stage.animate([{ '--cx': c, easing: e }, { '--cx': path[0], offset: lead / life, easing: 'cubic-bezier(.4,.1,.3,1)' },
        { '--cx': path[1], offset: (lead + sweep) / life }, { '--cx': path[1], offset: (lead + sweep + 400) / life, easing: e }, { '--cx': c }], { duration: life }));
    }
    if (n <= 2) anims.add(inset.animate([{ opacity: 0 }, { opacity: 1 }], { duration: INSET_MS, delay: back || GROW_MS, easing: 'ease-out', fill: 'backwards' }));
    fresh.forEach((a, i) => {
      const delay = lead + i * gap;
      anims.add(a.animate([{ '--g': 0 }, { '--g': 1 }], { duration: GROW_MS, delay, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'backwards' }));
      anims.add(a.querySelector('.pr-sum').animate([{ opacity: 0, scale: '0.6' }, { opacity: 1, scale: '1' }], { duration: SUM_MS, delay: delay + GROW_MS * 0.8, easing: 'ease-out', fill: 'backwards' }));
    });
    if (newGold) {
      const after = lead + (fresh.length - 1) * gap + GROW_MS + SUM_MS;
      anims.add(gold.animate([{ opacity: 0, scale: '0.7' }, { opacity: 1, scale: '1' }], { duration: TOTAL_MS, delay: after, easing: 'ease-out', fill: 'backwards' }));
    }
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'card');
      show(Math.min(k, PAIR_STEPS.length), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(PAIR_STEPS.length, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
