// 증명 퍼즐 화면(설계서 10.5·10.13): 대화 무대 위에 뜨는 section.puzzle.
//  - 자리 줄(ol, n칸) · 카드 더미(button.card) · 단추 줄(다시 놓기 · 맞춰 보기 · 건너뛰기).
//  - 누르기: 더미의 카드 → 첫 빈자리, 자리의 카드 → 더미로. 키보드도 같다(Enter 놓기·돌려놓기), 자리의 카드는 화살표로 옮긴다.
//  - 끌기: Pointer Events + 2D translate, 놓을 곳은 elementFromPoint. 터치는 손잡이(⠿)에서만 끈다(카드 위로 밀면 목록이 스크롤).
//  - 그림 카드(중학 전부·성인 그림 쪽): 유화풍 밀랍 서판 card-tablet 위에 금박 fx-gold-leaf를 clip-path로 정확한 넓이만큼 얹는다
//    (rules/proof.js leafPieces — 조각마다 금박 결과 밝기를 조금씩 달리해 '한 장씩 붙인' 이음매가 보인다).
//    figKind 'parabola'(2장)는 같은 서판 위 2:1 상자에 엷은 금박 활꼴 + 단계마다 빛깔이 다른 금박 삼각형(rules/shapes.js parabolaTriangles).
//  - 움직임 줄임이면 바로 놓인다(옮김 움직임 없음).
import { el, reducedMotion } from './dom.js';
import { artUrl, waxTablet } from './art.js';
import { UI, fill } from '../data/ui-text.js';
import { PROOFS } from '../data/proofs.js';
import { shuffleOrder, checkOrder, leafPieces, leafClip, leafBox, parabolaLevels, TABLET_CROP, TABLET_INNER, TABLET_PX } from '../rules/proof.js';
import { parabolaTriangles, parabolaSegment, polygonClip } from '../rules/shapes.js';
import { TRIFILL } from './events/triangle-fill.js';
import { audio } from '../audio.js';

const T = UI.puzzle;

// ── 식 글자: 대본의 유니코드 첨자(ₙ, ⁿ)·f_N·Σₖ₌₁^∞를 <sub>/<sup>·위아래 첨자로, 변수(라틴 글자·ε)는 기울여 쓴다 ──
const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', 'ₙ': 'n', 'ₖ': 'k', '₌': '=', '₊': '+', '₋': '−' };
const SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', 'ⁿ': 'n', 'ᵏ': 'k', 'ᴺ': 'N', '⁺': '+', '⁻': '−' };
const VAR = /[A-Za-zεδ]/;

/** 평범한 글(첨자 없는 조각) → 변수만 <i> */
function vars(text) {
  const out = [];
  let buf = '';
  for (const ch of text) {
    if (VAR.test(ch)) { if (buf) out.push(buf); buf = ''; out.push(el('i', { class: 'mx-v', text: ch })); } else buf += ch;
  }
  if (buf) out.push(buf);
  return out;
}

/**
 * 카드 글 → 노드 목록(글자 그대로의 뜻, 모양만 수식답게).
 * 줄바꿈은 TeX처럼: 한글이 아닌 식 덩어리는 관계·연산 기호(=, ≤, <, →, +, − …)나 쉼표 뒤의 빈칸에서만 끊긴다(그 사이는 nowrap).
 * keepBars면 절댓값 ∣ … ∣ 안에서도 끊기지 않는다(PROOFS[id].keepBars — 9장부터).
 */
export function mathText(text, keepBars = false) {
  const out = [];
  for (const part of text.split(/([가-힣]+)/)) {
    if (!part) continue;
    if (/[가-힣]/.test(part)) { out.push(part); continue; }
    const segs = part.split(/(?<=[=≤≥<>→+−,]) /);
    (keepBars ? joinBars(segs) : segs).forEach((seg, k, all) => {
      const lead = seg.match(/^\s*/)[0]; const tail = seg.match(/\s*$/)[0];
      const core = seg.trim();
      if (lead) out.push(lead);
      if (core) out.push(core.length > 1 ? el('span', { class: 'mx-nb' }, ...mathRun(core)) : mathRun(core)[0]);
      if (tail && core) out.push(tail);
      if (k < all.length - 1) out.push(' ');
    });
  }
  return out;
}

/** 절댓값이 열린 채(∣가 홀수 개) 끝난 덩어리를 다음 덩어리와 잇는다 */
function joinBars(segs) {
  const out = [];
  for (const seg of segs) {
    if (out.length && out.at(-1).split('∣').length % 2 === 0) out[out.length - 1] += ` ${seg}`;
    else out.push(seg);
  }
  return out;
}

function mathRun(text) {
  const chars = [...text];
  const out = [];
  let buf = '';
  const flush = () => { if (buf) out.push(...vars(buf)); buf = ''; };
  const run = (i, map) => { let s = ''; while (i < chars.length && map[chars[i]] != null) s += map[chars[i++]]; return [s, i]; };
  for (let i = 0; i < chars.length;) {
    const ch = chars[i];
    if (ch === 'Σ') {
      flush();
      let lo; let hi = '';
      [lo, i] = run(i + 1, SUB);
      if (chars[i] === '^') { hi = chars[i + 1] ?? ''; i += 2; } else [hi, i] = run(i, SUP);
      out.push(el('span', { class: 'mx-sum' }, el('span', { class: 'mx-sig', text: 'Σ' }),
        el('span', { class: 'mx-lims' }, el('span', { class: 'mx-hi' }, ...vars(hi)), el('span', { class: 'mx-lo' }, ...vars(lo)))));
      continue;
    }
    if (ch === '_' && chars[i + 1] === 'N') { flush(); out.push(el('sub', {}, ...vars('N'))); i += 2; continue; } // f_N(4장의 m_h·M_h는 그대로)
    if (SUB[ch] != null) { flush(); let s; [s, i] = run(i, SUB); out.push(el('sub', {}, ...vars(s))); continue; }
    if (SUP[ch] != null) { flush(); let s; [s, i] = run(i, SUP); out.push(el('sup', {}, ...vars(s))); continue; }
    buf += ch;
    i += 1;
  }
  flush();
  return out;
}

// ── 금박 그림 ──
const SHEETS = [ // 조각마다 금박 결의 자리·밝기(한 장씩 붙인 이음매)
  ['30% 20%', 1], ['70% 60%', 0.9], ['15% 85%', 1.08], ['85% 10%', 0.94], ['45% 45%', 1.04], ['60% 90%', 0.92], ['10% 40%', 1.06], ['90% 75%', 0.97],
];
function tabletImg() {
  const crop = TABLET_CROP;
  const tablet = el('img', { class: 'pz-tablet', src: artUrl('card-tablet'), alt: '', decoding: 'async', draggable: 'false' });
  tablet.style.width = `${(TABLET_PX / crop.size) * 100}%`;
  tablet.style.left = `${(-crop.x0 / crop.size) * 100}%`;
  tablet.style.top = `${(-crop.y0 / crop.size) * 100}%`;
  return tablet;
}
function leafLayer() {
  const b = leafBox();
  const leaf = el('div', { class: 'pz-leaf' });
  Object.assign(leaf.style, { left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, height: `${b.height}%` });
  return leaf;
}
export function leafFigure(halvings) {
  const tablet = tabletImg();
  const leaf = leafLayer();
  const gold = `url("${artUrl('fx-gold-leaf')}")`;
  leafPieces(halvings).forEach((poly, k) => {
    const [pos, light] = SHEETS[k % SHEETS.length];
    const sheet = el('div', { class: 'pz-sheet' });
    sheet.style.backgroundImage = gold;
    sheet.style.backgroundPosition = pos;
    sheet.style.clipPath = leafClip(poly);
    sheet.style.setProperty('--light', String(light));
    leaf.append(sheet);
  });
  return el('div', { class: 'pz-fig', 'aria-hidden': 'true', 'data-halvings': String(halvings) }, tablet, leaf);
}

// 포물선 그림: 가로로 긴 그림 상자(PARA.aspect : 1)에 서판의 새긴 홈 안쪽 밀랍만 보이게 키워 얹고, 그 가운데 가로 2 : 세로 1 상자에
// 엷은 금박 활꼴 + 단계마다 빛깔이 다른 금박 삼각형(사건 「삼각형 채우기」와 같은 빛깔). 단계마다 한 겹(겹의 그늘이 조각 가장자리를 구별).
export const PARA = { aspect: 1.7, inner: 0.9, w: 0.86, segOp: 0.34, segTint: 'brightness(1.45) saturate(.5)' };
export function parabolaFigure(k) {
  const I = TABLET_INNER;
  const sc = PARA.inner / (I.x1 - I.x0); // 그림 상자 너비 1당 서판 px
  const h = 1 / PARA.aspect; // 그림 상자 높이(너비 1 기준)
  const tablet = el('img', { class: 'pz-tablet', src: artUrl('card-tablet'), alt: '', decoding: 'async', draggable: 'false' });
  tablet.style.width = `${TABLET_PX * sc * 100}%`;
  tablet.style.left = `${((1 - PARA.inner) / 2 - I.x0 * sc) * 100}%`;
  tablet.style.top = `${((h / 2 - ((I.y0 + I.y1) / 2) * sc) / h) * 100}%`;
  const hPct = ((PARA.w / 2) / h) * 100;
  const box = el('div', { class: 'pz-para' });
  Object.assign(box.style, { left: `${((1 - PARA.w) / 2) * 100}%`, width: `${PARA.w * 100}%`, top: `${(100 - hPct) / 2}%`, height: `${hPct}%` });
  const gold = `url("${artUrl('fx-gold-leaf')}")`;
  const sheet = (cls, clip, [pos, light], filter) => {
    const d = el('div', { class: `pz-sheet ${cls}` });
    d.style.backgroundImage = gold;
    d.style.backgroundPosition = pos;
    d.style.clipPath = clip;
    d.style.setProperty('--light', String(light));
    if (filter) d.style.filter = filter;
    return d;
  };
  const seg = sheet('pz-seg', polygonClip(parabolaSegment(72)), ['50% 40%', 1.05], PARA.segTint);
  seg.style.opacity = String(PARA.segOp);
  box.append(seg);
  for (const lv of parabolaLevels(k)) {
    const layer = el('div', { class: `pz-tris lv${lv}` });
    parabolaTriangles(lv).forEach((t, i) => {
      layer.append(sheet('pz-tri', polygonClip(t), SHEETS[(lv * 3 + i) % SHEETS.length], TRIFILL.tints[lv % TRIFILL.tints.length]));
    });
    box.append(layer);
  }
  return el('div', { class: 'pz-fig pz-fig-para', 'aria-hidden': 'true', 'data-levels': String(k) }, tablet, box);
}

/**
 * @param id     증명 id(PROOFS)
 * @param tier   난이도(middle|high|univ|adult)
 * @param onDone 'solved' | 'skipped' — 한 번만
 * @param onCheck  (ok) — 「맞춰 보기」를 누를 때마다(전시관 「퍼즐 다시」가 틀린 횟수를 센다)
 * @param skipText 건너뛰기 단추 글(전시관은 '그만두기') · okLine 맞았을 때 경험치 줄 대신 보일 글(또는 그 글을 돌려주는 함수 — 전시관은 경험치 없이 기록)
 */
export function createPuzzle({ id, tier, onDone, onCheck = null, skipText = T.skip, okLine = null, proofs = PROOFS, rnd = Math.random, alsoFocus = () => [], modalOpen = () => false }) {
  const P = proofs[id];
  const cards = P.cards[tier] ?? P.cards.adult;
  const figs = P.figs?.[tier] ?? null;
  const figure = P.figKind === 'parabola' ? parabolaFigure : leafFigure;
  const n = cards.length;
  const order = shuffleOrder(n, rnd); // 더미 안의 자리(섞인 순서)
  const rank = new Map(order.map((c, i) => [c, i]));
  const slotOf = Array(n).fill(null); // 자리 → 카드
  const sfx = (name) => audio.sfx(name);
  let solved = false;
  let finished = false;
  const finish = (r) => { if (finished) return; finished = true; onDone?.(r); };

  const titleId = `pz-title-${id}`;
  const live = el('p', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const hint = el('p', { class: 'pz-hint', role: 'status' });
  const pool = el('div', { class: 'pz-pool', role: 'list', 'aria-label': T.pool });
  const slots = el('ol', { class: 'pz-slots', 'aria-label': T.slots });

  // 카드 만들기
  const cardEls = cards.map((c, i) => {
    const pic = typeof c === 'string' ? null : c;
    const txt = el('span', { class: 'pz-text' });
    if (pic) txt.append(el('span', { class: 'pz-pic' }, ...mathText(pic.pic)), el('span', { class: 'pz-eq' }, ...mathText(pic.eq)));
    else txt.append(...mathText(c, P.keepBars));
    const fig = figs ? figure(figs[i]) : null;
    // data-own-sfx: 카드는 놓을 때 제 소리('card')를 낸다 — 모든 단추의 '톡'(main.js)과 겹치지 않게
    const b = waxTablet(el('button', { class: `card pz-card${fig ? ' has-fig' : ''}`, type: 'button', 'data-card': String(i), 'data-own-sfx': '' },
      fig, txt, el('span', { class: 'pz-grip', 'aria-hidden': 'true', text: '⠿' })));
    return b;
  });
  const slotEls = Array.from({ length: n }, (_, i) => el('li', { class: 'pz-slot', 'data-slot': String(i) },
    el('span', { class: 'pz-no', 'aria-hidden': 'true', text: String(i + 1) }),
    el('span', { class: 'pz-empty', text: fill(T.slot, { n: i + 1 }) })));
  slots.append(...slotEls);
  const poolItems = order.map((c) => { const li = el('div', { class: 'pz-pool-item', role: 'listitem' }); li.append(cardEls[c]); return li; });
  pool.append(...poolItems);

  const btnReset = el('button', { class: 'pz-btn pz-reset', type: 'button', text: T.reset });
  const btnCheck = el('button', { class: 'pz-btn pz-check', type: 'button', text: T.check });
  const btnSkip = el('button', { class: 'pz-btn pz-skip', type: 'button', text: skipText });
  const bar = el('div', { class: 'pz-bar' }, btnReset, btnCheck, btnSkip);

  // 화면 전체를 덮는 창(모달): 아래 화면은 stage.js가 inert로 막고, Tab·Shift+Tab은 이 안(+ 위로 올린 소리 단추)에서만 돈다
  const node = el('section', { class: `puzzle tier-${tier}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, 'data-proof': id },
    el('div', { class: 'pz-inner' },
      el('header', { class: 'pz-head' },
        el('p', { class: 'pz-kicker', text: T.kicker }),
        el('h2', { class: 'pz-title', id: titleId, text: `「${P.name}」` }),
        el('p', { class: 'pz-how', text: T.how })),
      el('div', { class: 'pz-body' },
        el('div', { class: 'pz-col pz-col-slots' }, el('h3', { class: 'pz-sub', text: T.slots }), slots),
        el('div', { class: 'pz-col pz-col-pool' }, el('h3', { class: 'pz-sub', text: T.pool }), pool, el('p', { class: 'pz-pool-done', text: T.allPlaced }))),
      hint, bar, live));

  // ── 상태 → 화면 ──
  const cardAt = (c) => slotOf.indexOf(c); // 자리 번호(더미면 -1)
  const full = () => slotOf.every((c) => c != null);
  function label(c) {
    const at = cardAt(c);
    const b = cardEls[c];
    const t = (typeof cards[c] === 'string' ? cards[c] : `${cards[c].pic} ${cards[c].eq}`);
    b.setAttribute('aria-label', at >= 0 ? `${fill(T.slot, { n: at + 1 })}: ${t}` : t);
  }
  function layout() {
    for (let i = 0; i < n; i++) {
      const li = slotEls[i];
      const c = slotOf[i];
      const empty = li.querySelector('.pz-empty');
      const has = li.querySelector('.pz-card');
      if (c == null) { if (has) has.remove(); empty.hidden = false; li.classList.remove('filled'); }
      else { if (has !== cardEls[c]) li.append(cardEls[c]); empty.hidden = true; li.classList.add('filled'); }
    }
    for (let c = 0; c < n; c++) if (cardAt(c) < 0) { const item = poolItems[rank.get(c)]; if (cardEls[c].parentNode !== item) item.append(cardEls[c]); }
    poolItems.forEach((item) => { item.hidden = !item.querySelector('.pz-card'); });
    node.classList.toggle('pool-empty', poolItems.every((it) => it.hidden));
    btnCheck.disabled = !full() || solved;
    for (let c = 0; c < n; c++) label(c);
  }

  // 옮길 때 움직임(FLIP, 2D translate만). 움직임 줄임이면 바로.
  function move(fn, keep = null) {
    const before = reducedMotion() ? null : new Map(cardEls.map((b) => [b, b.getBoundingClientRect()]));
    const focusWas = keep ?? (node.contains(document.activeElement) ? document.activeElement : null);
    fn();
    layout();
    clearWrong();
    if (focusWas && focusWas.isConnected && !focusWas.disabled) focusWas.focus({ preventScroll: false });
    if (!before) return;
    for (const b of cardEls) {
      const a = before.get(b);
      const r = b.getBoundingClientRect();
      const dx = a.left - r.left; const dy = a.top - r.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      b.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0px, 0px)' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  }
  function clearWrong() {
    hint.textContent = '';
    node.classList.remove('wrong');
    slotEls.forEach((li) => li.classList.remove('pz-wrong'));
  }

  /** 카드 c를 자리 i에(차 있으면: c가 자리에서 왔으면 맞바꾸고, 더미에서 왔으면 원래 카드는 더미로) */
  function placeAt(c, i) {
    const from = cardAt(c);
    const other = slotOf[i];
    if (from === i) return;
    if (from >= 0) slotOf[from] = other ?? null;
    slotOf[i] = c;
    sfx('card');
    live.textContent = fill(T.placed, { n: i + 1 });
  }
  function toPool(c) {
    const at = cardAt(c);
    if (at < 0) return;
    slotOf[at] = null;
    sfx('card');
    live.textContent = T.returned;
  }
  const nextPoolCard = () => order.map((c) => cardEls[c]).find((b, k) => cardAt(order[k]) < 0) ?? null;

  function tap(c) {
    if (solved || finished) return;
    const at = cardAt(c);
    if (at >= 0) {
      move(() => toPool(c), cardEls[c]);
      return;
    }
    const i = slotOf.indexOf(null);
    if (i < 0) return;
    move(() => placeAt(c, i), null);
    // 다음 카드로(더미가 비면 '맞춰 보기')
    (nextPoolCard() ?? (btnCheck.disabled ? null : btnCheck))?.focus({ preventScroll: true });
  }

  // 누르기·Enter·Space(단추의 click)
  let dragged = false;
  cardEls.forEach((b, c) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dragged) { dragged = false; return; }
      tap(c);
    });
    b.addEventListener('keydown', (e) => {
      if (solved) return;
      const at = cardAt(c);
      if (at < 0) return;
      const d = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const to = at + d;
      if (to < 0 || to >= n) return;
      move(() => placeAt(c, to), b);
    });
  });

  // ── 끌기 ──
  let drag = null; // {c, id, x0, y0, x, y, on, over, home, st0, raf}
  const DRAG_PX = 6;
  const EDGE = 48; // 목록 위·아래 가장자리 근처에서 끌면 목록이 저절로 스크롤된다(폰: 더미 → 위쪽 자리)
  const scrollers = () => [...node.querySelectorAll('.pz-body, .pz-col')].filter((e) => e.scrollHeight > e.clientHeight + 1 && getComputedStyle(e).overflowY !== 'visible');
  /** 끄는 카드를 포인터 아래에 둔다(카드가 든 목록이 스크롤된 만큼 보정) */
  function follow() {
    const b = cardEls[drag.c];
    const ds = drag.home ? drag.home.scrollTop - drag.st0 : 0;
    b.style.transform = `translate(${drag.x - drag.x0}px, ${drag.y - drag.y0 + ds}px)`;
  }
  function autoScroll() {
    if (!drag?.on) return;
    let moved = false;
    for (const sc of scrollers()) {
      const r = sc.getBoundingClientRect();
      if (drag.x < r.left || drag.x > r.right) continue;
      const v = drag.y < r.top + EDGE ? -1 : drag.y > r.bottom - EDGE ? 1 : 0;
      if (!v) continue;
      const before = sc.scrollTop;
      sc.scrollTop += v * 9;
      moved ||= sc.scrollTop !== before;
    }
    if (moved) { follow(); setOver(dropTarget(drag.x, drag.y)); }
    drag.raf = requestAnimationFrame(autoScroll);
  }
  function dropTarget(x, y) {
    const b = cardEls[drag.c];
    b.style.visibility = 'hidden';
    const t = document.elementFromPoint(x, y);
    b.style.visibility = '';
    return t?.closest?.('.pz-slot, .pz-col-pool') ?? null;
  }
  function setOver(t) {
    if (drag.over === t) return;
    drag.over?.classList.remove('pz-over');
    drag.over = t;
    t?.classList.add('pz-over');
  }
  cardEls.forEach((b, c) => {
    b.addEventListener('pointerdown', (e) => {
      if (solved || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      // 터치는 손잡이에서만(카드 위를 밀면 목록이 스크롤된다)
      if (e.pointerType !== 'mouse' && !e.target.closest('.pz-grip')) return;
      const home = scrollers().find((sc) => sc.contains(b)) ?? null;
      drag = { c, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false, over: null, home, st0: home?.scrollTop ?? 0, raf: 0 };
      try { b.setPointerCapture(e.pointerId); } catch { /* 이미 놓음 */ }
    });
    b.addEventListener('pointermove', (e) => {
      if (!drag || drag.c !== c || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x0; const dy = e.clientY - drag.y0;
      if (!drag.on && Math.hypot(dx, dy) < DRAG_PX) return;
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.on) { drag.on = true; b.classList.add('pz-drag'); node.classList.add('dragging'); drag.raf = requestAnimationFrame(autoScroll); }
      e.preventDefault();
      follow();
      setOver(dropTarget(e.clientX, e.clientY));
    });
    const end = (e) => {
      if (!drag || drag.c !== c || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      cancelAnimationFrame(d.raf);
      d.over?.classList.remove('pz-over');
      node.classList.remove('dragging');
      if (!d.on) return; // 그냥 누름 → click이 처리
      dragged = true;
      setTimeout(() => { dragged = false; }, 0); // click이 안 오는 경우(다른 곳에서 놓음)도 풀어 준다
      const t = e.type === 'pointercancel' ? null : (() => { drag = d; const r = dropTarget(e.clientX, e.clientY); drag = null; return r; })();
      move(() => {
        b.classList.remove('pz-drag');
        b.style.transform = '';
        if (t?.classList.contains('pz-slot')) placeAt(c, Number(t.dataset.slot));
        else if (t?.classList.contains('pz-col-pool')) toPool(c);
      }, b);
    };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
  });

  // ── 단추 ──
  btnReset.addEventListener('click', (e) => {
    e.stopPropagation();
    if (solved) return;
    move(() => { slotOf.fill(null); }, null);
    live.textContent = T.cleared;
    nextPoolCard()?.focus({ preventScroll: true });
  });
  btnCheck.addEventListener('click', (e) => {
    e.stopPropagation();
    if (solved || !full()) return;
    const r = checkOrder(slotOf, n, P.swaps?.[tier]);
    onCheck?.(r.ok);
    if (!r.ok) {
      sfx('wrong');
      clearWrong();
      slotEls[r.firstWrong].scrollIntoView?.({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
      void node.offsetWidth;
      hint.textContent = P.wrong[tier] ?? P.wrong.adult;
      node.classList.add('wrong');
      slotEls[r.firstWrong].classList.add('pz-wrong');
      return;
    }
    solved = true;
    sfx('solve');
    clearWrong();
    node.classList.add('solved');
    node.querySelectorAll('.pz-body, .pz-col').forEach((e) => { e.scrollTop = 0; }); // 1번 자리부터 빛난다
    cardEls.forEach((b) => b.setAttribute('aria-disabled', 'true'));
    slotEls.forEach((li, i) => li.style.setProperty('--k', String(i)));
    const next = el('button', { class: 'pz-btn pz-next', type: 'button', text: T.next });
    next.addEventListener('click', (ev) => { ev.stopPropagation(); finish('solved'); });
    const ok = el('div', { class: 'pz-ok', role: 'status' },
      el('b', { class: 'pz-ok-title', text: T.ok }), el('span', { class: 'pz-ok-exp', text: (typeof okLine === 'function' ? okLine() : okLine) ?? fill(T.exp, { n: P.exp }) }));
    bar.replaceChildren(ok, next);
    next.focus({ preventScroll: true });
  });
  btnSkip.addEventListener('click', (e) => { e.stopPropagation(); finish('skipped'); });
  // 초점 가두기: 마지막에서 Tab → 처음, 처음에서 Shift+Tab → 마지막. 초점이 창 밖(body 등)이면 창 안으로.
  const focusables = () => [...alsoFocus().filter((b) => b?.isConnected && !b.hidden && !b.disabled),
    ...node.querySelectorAll('button:not(:disabled)')].filter((b) => b.offsetParent !== null || getComputedStyle(b).position === 'fixed');
  const onTab = (e) => {
    // Esc = '건너뛰기'(보상 없음). 다 풀었으면 '계속'과 같다. 설정 창이 떠 있으면 Esc는 설정 창 몫.
    if (e.key === 'Escape' && !finished && node.isConnected && !modalOpen()) {
      e.preventDefault();
      finish(solved ? 'solved' : 'skipped');
      return;
    }
    if (e.key !== 'Tab' || finished || !node.isConnected) return;
    const items = focusables();
    if (!items.length) return;
    const at = document.activeElement;
    const inside = items.includes(at);
    if (e.shiftKey && (!inside || at === items[0])) { e.preventDefault(); items.at(-1).focus(); }
    else if (!e.shiftKey && (!inside || at === items.at(-1))) { e.preventDefault(); items[0].focus(); }
  };
  document.addEventListener('keydown', onTab, true);
  // 퍼즐 위의 누르기가 무대(대사 넘기기)로 새지 않게
  node.addEventListener('click', (e) => e.stopPropagation());
  node.addEventListener('pointerdown', (e) => e.stopPropagation());

  layout();

  return {
    node,
    /** 처음 초점: 더미의 첫 카드(다 놓았으면 '맞춰 보기', 풀었으면 '계속') */
    focus() {
      const next = bar.querySelector('.pz-next');
      (solved ? next : (nextPoolCard() ?? (btnCheck.disabled ? slotEls.find((li) => li.querySelector('.pz-card'))?.querySelector('.pz-card') : btnCheck)))?.focus({ preventScroll: true });
    },
    destroy() {
      document.removeEventListener('keydown', onTab, true);
      if (drag) cancelAnimationFrame(drag.raf);
      drag = null;
      node.getAnimations?.({ subtree: true }).forEach((a) => a.cancel());
      node.remove();
    },
  };
}
