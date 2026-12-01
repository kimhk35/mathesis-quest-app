// 증명 퍼즐 규칙(설계서 10.5·10.13) — 순수 함수. 화면은 ui/puzzle.js.
import { PROOFS } from '../data/proofs.js';
import { giveExp } from './story.js';

const proofsOf = (state) => (Array.isArray(state.flags?.proofs) ? state.flags.proofs : []);

export const proofSolved = (state, id) => proofsOf(state).includes(id);

/** 0..n-1을 섞는다. 맞는 순서(0,1,2,…)와는 절대 같지 않다(n ≥ 2). rnd = [0,1) 난수 함수. */
export function shuffleOrder(n, rnd = Math.random) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rnd() * (i + 1)));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (n >= 2 && a.every((v, i) => v === i)) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

/**
 * 자리마다 놓인 카드 번호(빈 자리는 null) → {ok, firstWrong}. firstWrong = 처음 틀린(또는 빈) 자리, 다 맞으면 -1.
 * swaps = 서로 바꿔 놓아도 맞는 카드 짝 [[a,b], …](PROOFS[id].swaps[tier]) — 두 자리가 함께 맞바뀐 때만 맞음.
 */
export function checkOrder(placed, n = placed.length, swaps = []) {
  const swapped = (i, c) => (swaps ?? []).some(([a, b]) => ((i === a && c === b) || (i === b && c === a)) && placed[c] === i);
  let firstWrong = -1;
  for (let i = 0; i < n; i++) {
    const c = placed[i];
    if (c === i || (c != null && swapped(i, c))) continue;
    firstWrong = i;
    break;
  }
  return { ok: firstWrong === -1, firstWrong };
}

/** 증명을 푼 것으로 기록하고 경험치를 주인공과 파티에 준다. 처음 한 번만(두 번째부터는 상태 그대로). */
export function solveProof(state, id, proofs = PROOFS) {
  const p = proofs[id];
  if (!p || proofSolved(state, id)) return state;
  const s = giveExp(state, p.exp ?? 0);
  return { ...s, flags: { ...s.flags, proofs: [...proofsOf(state), id] } };
}

/**
 * 금박 그림 카드(사용자 결정 2026-10-22 "그리기"): 유화풍 밀랍 서판 card-tablet 위에 금박 fx-gold-leaf를 잘라 얹는다.
 * TABLET_INNER = card-tablet(1024×1024) 안에 새긴 사각형 홈의 안쪽 가장자리(픽셀로 잼: 밝은 홈 선 x 200~203·822~824, y 191~193·834~836).
 * 정확한 정사각형은 아니다(617×639) — 넓이 1인 단위 정사각형을 이 직사각형에 늘려 붙이므로 넓이 비율은 그대로다.
 * TABLET_CROP = 카드에 보여 줄 서판 부분(새긴 사각형 둘레에 밀랍이 조금 남는 정사각형).
 */
export const TABLET_PX = 1024;
export const TABLET_INNER = { x0: 204, y0: 194, x1: 821, y1: 833 };
export const TABLET_CROP = { x0: 145, y0: 146, size: 735 };

/**
 * 반씩 h번 칠한 금박 조각들(단위 정사각형 좌표, 위·왼쪽이 0). 홀수 번째는 남은 칸의 왼쪽 반, 짝수 번째는 위쪽 반.
 * 남은 칸은 늘 오른쪽 아래 구석의 직사각형이고, 조각들은 겹치지 않는다 → 칠한 넓이 = 1 − 1/2ʰ.
 */
export function leafPieces(h) {
  const out = [];
  let x0 = 0; let y0 = 0;
  const x1 = 1; const y1 = 1;
  for (let s = 1; s <= h; s++) {
    if (s % 2) { const m = (x0 + x1) / 2; out.push([[x0, y0], [m, y0], [m, y1], [x0, y1]]); x0 = m; }
    else { const m = (y0 + y1) / 2; out.push([[x0, y0], [x1, y0], [x1, m], [x0, m]]); y0 = m; }
  }
  return out;
}

/** 다각형 넓이(신발끈 공식, 단위 정사각형 좌표) */
export function polygonArea(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

/** 조각 하나 → CSS clip-path(금박 겹 = 새긴 사각형 안쪽 직사각형 기준 %) */
export const leafClip = (poly) => `polygon(${poly.map(([x, y]) => `${x * 100}% ${y * 100}%`).join(', ')})`;

/** 금박 겹의 자리(그림 카드 상자 기준 %): 새긴 사각형 안쪽을 보여 주는 서판 부분 안에서 */
export function leafBox(inner = TABLET_INNER, crop = TABLET_CROP) {
  const pct = (v) => (v / crop.size) * 100;
  return { left: pct(inner.x0 - crop.x0), top: pct(inner.y0 - crop.y0), width: pct(inner.x1 - inner.x0), height: pct(inner.y1 - inner.y0) };
}

/**
 * 포물선 그림 카드(figKind 'parabola'): 그림 단계 k → 보일 삼각형 단계 0..k(rules/shapes.js parabolaTriangles).
 * 'all' = 0..PARABOLA_ALL — 넣은 넓이가 4/3에 거의 닿는다(남은 틈 < 0.002).
 */
export const PARABOLA_ALL = 5;
export const parabolaLevels = (k) => Array.from({ length: (k === 'all' ? PARABOLA_ALL : k) + 1 }, (_, i) => i);

/** 그 난이도의 카드 글(성인은 '그림 글 식' 한 줄). 없는 난이도는 성인. */
export function cardTexts(proof, tier) {
  const cards = proof.cards[tier] ?? proof.cards.adult;
  return cards.map((c) => (typeof c === 'string' ? c : `${c.pic} ${c.eq}`));
}
