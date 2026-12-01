// 차례 전투 엔진 (순수 함수, 입력 battle은 바꾸지 않는다)
import { COMPANIONS, SKILLS } from '../data/companions.js';
import { ENEMIES } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';
import { BATTLE_TEXT, FINALE_NAMES } from '../data/battle-text.js';
import { applyGrowth, derived } from './growth.js';
import { equipBonus, useItem, hasItem } from './bag.js';
import { fillTemplate } from './josa.js';
import { hasJoined, MAX_ACTIVE, giveExp } from './story.js';
import { foeScale, tierOf } from './tier.js';

const WEAK_MULT = 1.8;
const fmt = (key, v = {}) => fillTemplate(BATTLE_TEXT[key], v);
const alive = (u) => u.focus > 0;

// weak: true면 약점 ×1.8, 수(8장 뒤섞기 표의 ×1.5·×1·×0.5)면 그 배율, 없으면 ×1
export const damage = (skillPower, attackerPower, targetGuard, weak = false, guarding = false) => {
  let d = Math.max(1, Math.round(skillPower * (1 + attackerPower / 10) - targetGuard * 0.5));
  const m = weak === true ? WEAK_MULT : typeof weak === 'number' ? weak : 1;
  if (m !== 1) d = Math.max(1, Math.round(d * m));
  if (guarding) d = Math.max(1, Math.round(d / 2));
  return d;
};

// ── 8장 뒤섞기(뒤바뀌는 합) — 기술 설명(desc)·대본 근거 메모의 수와 같다(단위 시험이 지킨다)
export const SHUFFLE_TAGS = ['order', 'series', 'limit'];
export const SHUFFLE_MULTS = [1.5, 1, 0.5];
export const ORDER_LOCK_TURNS = 3;
// 뒤섞기 표가 있는 적에게 표 밖 꼬리표·꼬리표 없는 기술의 배율 — 대본 '괴물 설명' 근거 메모(순서를 모르는 셈은 반쯤 빗나간다, 시뮬레이션으로 정함)
export const OFF_TABLE_MULT = 0.75;
/**
 * 뒤섞기 표 k번째: [[꼭대기 꼬리표, 1.5], [나머지 앞 것, ×], [나머지 뒤 것, ×]].
 * 꼭대기는 tags[k % 3], 나머지 둘(tags 차례)은 k가 짝수면 ×1·×0.5, 홀수면 ×0.5·×1 — 여섯 차례마다 되풀이.
 * tags: 적 자료 shuffle.table — true(8장 뒤바뀌는 합)면 SHUFFLE_TAGS, 꼬리표 셋의 배열(10장 그림자 조각의 작은 판)이면 그것.
 */
export function shuffleTable(k, tags = SHUFFLE_TAGS) {
  const T = Array.isArray(tags) ? tags : SHUFFLE_TAGS;
  const n = ((k % 6) + 6) % 6;
  const top = T[n % 3];
  const [r0, r1] = T.filter((x) => x !== top);
  const [m0, m1] = n % 2 === 0 ? [SHUFFLE_MULTS[1], SHUFFLE_MULTS[2]] : [SHUFFLE_MULTS[2], SHUFFLE_MULTS[1]];
  return [[top, SHUFFLE_MULTS[0]], [r0, m0], [r1, m1]];
}
/**
 * 피해 배율 판정 하나(공격·합동 경로·화면 약점 표시가 모두 이것을 쓴다).
 * 뒤섞기 표가 있는 적: 약점 ×1.8 대신 표의 배율 — 표에 있는 꼬리표면 그 배율, 없거나 꼬리표가 없으면 ×OFF_TABLE_MULT(0.75), forced(최소제곱·지렛대 약점)는 ×1.5(표의 맨 위).
 * 표 없는 적: 약점이거나 forced면 ×1.8, 아니면 ×1(지금까지의 규칙 그대로).
 */
export function tagMultOf(t, tag, forced = false) {
  if (t?.shuffle?.table) {
    if (forced) return SHUFFLE_MULTS[0];
    return shuffleTable(t.status?.shufK ?? 0, t.shuffle.table).find(([x]) => x === tag)?.[1] ?? OFF_TABLE_MULT;
  }
  return forced || (!!tag && (t?.weak ?? []).includes(tag)) ? WEAK_MULT : 1;
}
/**
 * 그 적의 다음 행동 끝 뒤의 뒤섞기 상태(엔진 shuffleTick과 화면 미리 보기 nextShuffle이 함께 쓰는 단계 함수).
 * {k: 표 번호, lock: 남는 순서 고정 차례(0 = 없음), fixed: 제타의 문으로 멈춤, acts: 센 행동 수, swap: 이 행동에 뒤섞임을 거는가}
 * 고정·멈춤 중에는 표를 돌리지 않고 행동 수도 세지 않으며 고정 차례만 하나 준다.
 */
function shuffleStep(foe) {
  const s = foe.status;
  const k = s.shufK ?? 0;
  const lock = s.orderLock ?? 0;
  const acts = s.shufActs ?? 0;
  if (s.orderFixed || lock > 0) return { k, lock: Math.max(0, lock - 1), fixed: !!s.orderFixed, acts, swap: false };
  const every = foe.shuffle?.swapEvery ?? 0;
  return { k: foe.shuffle?.table ? (k + 1) % 6 : k, lock: 0, fixed: false, acts: acts + 1, swap: every > 0 && (acts + 1) % every === 0 };
}
/** 생각 조각 미리 보기: 표가 있는 적이 다음 행동 끝에 만들 표. {k, table, lock, fixed} — 표 없는 적이나 쓰러진 적은 null. */
export function nextShuffle(foe) {
  if (!foe?.shuffle?.table || !(foe.focus > 0)) return null;
  const st = shuffleStep(foe);
  return { k: st.k, table: shuffleTable(st.k, foe.shuffle.table), lock: st.lock, fixed: st.fixed };
}
/**
 * 뒤섞인 사람이 자기 기술 skillId를 쓰면 실제로 나갈 기술: 그 사람 기술 목록에서 다음 차례(돌아감)의, 영감이 되고 원래와 다른 기술.
 * 바꿀 것이 없거나 · 뒤섞임이 없거나 · 자기 기술이 아니거나(합동 기술) · 「순서 고정」이면 skillId 그대로. 화면의 '→ 바뀔 기술'도 이 함수를 쓴다.
 */
export function shuffleSwap(b, u, skillId) {
  const own = COMPANIONS[u?.id]?.skills ?? [];
  const i = own.indexOf(skillId);
  if (!u?.status?.shuffle || i < 0 || SKILLS[skillId]?.orderLock) return skillId;
  for (let j = 1; j < own.length; j++) {
    const id = own[(i + j) % own.length];
    if (id !== skillId && SKILLS[id] && u.insp >= SKILLS[id].cost) return id;
  }
  return skillId;
}

// ── 9장 톱니(되튐) — 기술 설명(desc)·대본 표·근거 메모의 수와 같다(단위 시험이 지킨다)
export const SAW_BACK = 0.08; // 톱니 한 겹마다 준 피해의 이 비율을 되받는다
export const SAW_BIND = [1, 1.4, 1.8, 2.2]; // 고르게 묶기: 때리기 전 겹 수에 따른 배율
export const NO_BACK_TURNS = 2; // 엡실론–델타: 되튐을 막는 적의 행동 차례 수
export const STRICT_MULT = 1.5; // 그동안 엄밀(strict) 기술의 배율
export const SHARE_HEAL = 0.1; // 강의실의 문: 되찾는 집중력(최대의 비율)·영감
export const SHARE_INSP = 2;
// 아래 셋은 엔진과 화면(ui/battle-view.js)·시험이 함께 쓰는 판정 — 따로 셈하지 않는다
/** 고르게 묶기(sk.bind)의 겹 배율 */
export const bindMult = (t, sk) => (sk?.bind ? SAW_BIND[t.status.saw ?? 0] : 1);
/** 되튐 막음(noBack)이 걸린 적에게 쓰는 엄밀 기술의 배율 */
export const strictMult = (t, sk) => (sk?.tag === 'strict' && t.status.noBack > 0 ? STRICT_MULT : 1);
// ── 10장 크기(size) — 기술 설명(desc)·대본 표 대학 칸의 수와 같다(단위 시험이 지킨다)
export const PAIR_MULT = 1.5; // 짝짓기: 싸우는 자리의 살아 있는 아군 수 ≥ 살아 있는 적 수이면
export const REVIVE_AT = 0.3; // 끝없는 줄의 다음 번호: 처음 쓰러질 때 최대 집중력의 이 비율로 일어선다(자료 revive.at)
export const GATE_INSP = 2; // 낙원의 문: 싸우는 자리의 살아 있는 동료 모두가 받는 영감(자료 share.insp)
/** 짝짓기(sk.pair)의 배율 — 엔진과 화면(기술 단추의 '짝' 표)이 함께 쓴다. 대기 자리·쓰러진 사람·쓰러진 적은 세지 않는다. */
export const pairMult = (b, sk) => {
  if (!sk?.pair) return 1;
  const n = (side) => b.units.filter((u) => u.side === side && alive(u)).length;
  return n('party') >= n('foe') ? PAIR_MULT : 1;
};
// ── 10장 마지막 싸움(finale) — 대본 '마지막 싸움 설명' · 계획서 판단 1~5(수는 Task 3 Step 0 시뮬레이션으로 맞춤, 장부 ch10-ledger.md)
/**
 * 이름 열하나(대본 표의 차례 — 1~10은 아무 순서, 11은 맨 끝). by: 그 이름을 붙이는 동료 · via: 주인공이 쓰는 생각 조각 ·
 * skill: 그 기술이 이름이 됨(칸토어의 대각선 논법) · art: 이름이 붙을 때 잠깐 비치는 그림(그 장 보스 그림을 다시 씀 — 2장은 1장과 같은 그림이라
 * 쓰러진 모습의 boss-fall 그림, 데데킨트는 9장 ded-stone의 자). 글(이름·기록 줄·대사)은 data/battle-text.js FINALE_NAMES.
 */
export const NAMES = [
  { id: 'zeno-q', by: ['zeno'], art: 'mon-half-step' },
  { id: 'arch-sum', by: ['archimedes'], art: 'ev-black-thread' },
  { id: 'madh-fix', by: ['madhava'], art: 'mon-swing-tail' },
  { id: 'calculus', by: ['newton', 'leibniz'], art: 'mon-infinitesimal-ghost' },
  { id: 'euler-name', by: ['euler'], art: 'mon-nameless-sum' },
  { id: 'gauss-test', by: ['gauss'], art: 'boss-trusted-sum' },
  { id: 'cauchy-limit', by: ['cauchy'], art: 'boss-near-ghost' },
  { id: 'riemann-order', by: ['riemann'], art: 'boss-swap-sum' },
  { id: 'weier-eps', by: ['weierstrass'], art: 'boss-monster-function' },
  { id: 'dedekind-line', via: 'piece-gapless', art: 'ev-cut-line' },
  { id: 'cantor-size', by: ['cantor'], skill: 'diagonal-arg', last: true, art: 'boss-boundless' },
];
export const NAME_COST = 2; // 이름 붙이기의 영감(대본 '영감 2') — 생각 조각은 0, 칸토어는 대각선 논법의 비용
export const FINALE_PULL = 40; // 금실 당기기: 싸우는 자리의 모두에게
export const FINALE_SWALLOW = 90; // 삼키기(셋째 행동마다): 한 사람에게
export const FINALE_EVERY = 3;
export const FINALE_SHRINK = 0.06; // 붙은 이름 하나마다 그림자의 피해와 크기가 이만큼 준다
export const FINALE_RISE = 0.5; // 모두 쓰러지면 최대 집중력의 이 비율로 일어선다(영감 그대로)
export const FINALE_TIER = { middle: 0.6, high: 0.8, univ: 1, adult: 1 };
/** 붙은 이름 n개일 때 그림자의 배율(피해 · 화면의 그림 크기 scale이 함께 쓴다) */
export const shadowScale = (n) => +(1 - FINALE_SHRINK * n).toFixed(10);
const nameCost = (def) => (def.via ? 0 : def.skill ? SKILLS[def.skill].cost : NAME_COST);
/** 그 사람이 이 싸움에서 붙일 수 있는 이름(이미 붙었으면 null). 주인공은 생각 조각이 가방에 있을 때 데데킨트의 선 */
function nameFor(b, u) {
  const def = u.id === 'hero'
    ? NAMES.find((n) => n.via && b.bag[n.via] > 0)
    : NAMES.find((n) => n.by?.includes(u.id));
  return def && !b.finale.named.includes(def.id) ? def : null;
}

/** 겹 k일 때 피해 d를 준 사람이 되받을 양. 되튀지 않는 기술·되튐 막음·쓰러진 적·0겹이면 0. */
export const sawBackOf = (t, sk, d, k) => (sk?.noScratch || t.status.noBack > 0 || !alive(t) || !(k > 0) ? 0 : Math.round(d * SAW_BACK * k));

function partyUnit(state, id) {
  const def = COMPANIONS[id];
  let stats, level, name;
  if (id === 'hero') {
    stats = state.stats; level = state.level; name = state.name || def.name;
  } else {
    level = state.roster?.[id]?.level ?? 1;
    stats = applyGrowth(def.base, def.growth, 1, level);
    name = def.name;
  }
  const d = derived(stats, level, equipBonus(state, id));
  return {
    id, side: 'party', name,
    focus: d.maxFocus, maxFocus: d.maxFocus, insp: d.maxInsp, maxInsp: d.maxInsp,
    power: d.power, guard: d.guard, tags: [], weak: [], status: {},
  };
}

function foeUnit(enemyId, uid, scale) {
  const e = ENEMIES[enemyId];
  const maxFocus = Math.ceil(e.focus * scale.focus);
  return {
    id: uid, enemyId, side: 'foe', name: e.name,
    focus: maxFocus, maxFocus, insp: 0, maxInsp: 0,
    power: Math.ceil(e.power * scale.power), guard: e.guard, tags: [...(e.tags ?? [])], weak: [...(e.weak ?? [])],
    // 6장: 처음부터 회복(mend)이 붙은 적은 상태 mend로 시작한다(판정이 지운다)
    status: { ...(e.mend ? { mend: e.mend } : {}), ...(e.shuffle?.table ? { shufK: 0 } : {}), ...(e.saw?.start > 0 ? { saw: e.saw.start } : {}) }, retreat: e.retreat ?? null,
    pairPower: e.pairPower ?? 0, ftc: e.ftc ?? null, // 4장: 반쪽 실 둘(power +) · 기본정리(뉴턴·라이프니츠 ×1.5)
    // 5장: 얼음 결정이 다시 일어설 수 있는 횟수 · 이름 없는 합의 '이름이 불리기 전' 방어(불리면 nameCalled)
    split: e.split ? 1 : 0, nameGuard: e.nameGuard ?? null, nameCalled: false,
    // 6장: 믿어 버린 합의 '믿음' 방어(trustGuard)는 이름 없는 합의 nameGuard와 같은 규칙으로 돈다 — 풀리면 nameCalled, 기록 글만 trustBroken.
    // swell: 행동 차례마다 쌓이는 강화 {power, heal, max}(쌓인 겹은 status.swell)
    ...(e.trustGuard ? { nameGuard: e.trustGuard, guardSay: 'trustBroken' } : {}), swell: e.swell ?? null,
    // 7장: 깜빡이는 적(blink) — 처음은 '있음'(status.blinkOff 없음). 행동 차례 끝마다 뒤집히고, status.blinkLock이면 늘 '있음'
    blink: !!e.blink,
    // 8장: 뒤섞기 {table?, swapEvery?} — 표가 있으면 status.shufK(0에서 시작), 센 행동 수는 status.shufActs
    shuffle: e.shuffle ?? null,
    // 9장: 톱니 {start, max, from?} — 지금 겹은 status.saw, 센 행동 수는 status.sawActs. roughGuard는 톱니가 있는 동안만 더하는 막기(매끈한 착각)
    saw: e.saw ?? null, roughGuard: e.roughGuard ?? 0,
    // 10장: 끝없는 줄의 다음 번호 {once, at} — 처음 쓰러지면 한 번 일어선다(status.revived). 크기(size) 기술로 쓰러지면 일어서지 않는다
    revive: e.revive ?? null,
    // 10장 마지막 싸움의 그림자(finale): 난이도 배율(startBattle이 채움) — 피해 기술이 닿지 않고 금실 당기기·삼키기로만 움직인다
    shadow: e.finale ? 1 : null,
  };
}

/**
 * 보스전에 꼭 필요한 동료 여럿(needs)을 대기 자리에서 싸우는 자리로 데려온다(party·bench를 그 자리에서 바꾼다).
 * 싸우는 자리에 빈 칸이 있으면 먼저 채우고, 모자라면 주인공과 다른 필요한 동료를 뺀 자리를 뒤쪽부터 바꾼다.
 * 바뀐 자리는 앞쪽부터 needs 순서대로 채워(['newton','leibniz'] → …, 뉴턴, 라이프니츠), 밀려난 동료는 대기 자리로 간다.
 */
function bringNeeded(party, bench, needs) {
  const missing = needs.filter((id) => !party.some((u) => u.id === id) && bench.some((u) => u.id === id));
  while (missing.length && party.length < MAX_ACTIVE) {
    const id = missing.shift();
    party.push(...bench.splice(bench.findIndex((u) => u.id === id), 1));
  }
  if (!missing.length) return;
  const slots = party.map((u, i) => i).filter((i) => party[i].id !== 'hero' && !needs.includes(party[i].id)).slice(-missing.length);
  missing.slice(0, slots.length).forEach((id, k) => {
    const bi = bench.findIndex((u) => u.id === id);
    [party[slots[k]], bench[bi]] = [bench[bi], party[slots[k]]];
  });
}

export function startBattle(state, enemyIds, opts = {}) {
  const scale = opts.easy != null ? (opts.easy ? { focus: 0.5, power: 1 } : { focus: 1, power: 1 }) : foeScale(state);
  const easy = scale.focus === 0.5;
  // 같은 battle에 같은 행동을 하면 같은 결과가 나오려면 rng가 순수/시드 기반이어야 한다.
  // opts.rng를 주면 그 함수를 그대로 쓰고(시험용), 없으면 battle.seed(숫자)를 불변으로 굴린다.
  const rng = opts.rng ?? null;
  const seed = (opts.seed ?? Math.floor(Math.random() * 2 ** 32)) >>> 0;
  const seen = {};
  const foes = enemyIds.map((eid) => {
    seen[eid] = (seen[eid] ?? 0) + 1;
    return foeUnit(eid, seen[eid] > 1 ? `${eid}#${seen[eid]}` : eid, scale);
  });
  const party = state.party.map((id) => partyUnit(state, id));
  const bench = Object.keys(state.roster ?? {})
    .filter((id) => !state.party.includes(id) && COMPANIONS[id]?.base && hasJoined(state, id))
    .map((id) => partyUnit(state, id));
  // 보스전에 꼭 필요한 동료(도시 자료 bossNeeds)가 대기 자리에 있으면 싸우는 자리 마지막 칸(주인공 제외)과 바꾼다. 저장된 파티 순서는 그대로.
  // 배열(4장 ['newton','leibniz'])이면 대기 자리의 필요한 동료를 모두 데려온다(bringNeeded). 문자열(2·3장)은 아래 옛 규칙 그대로.
  if (Array.isArray(opts.need)) bringNeeded(party, bench, opts.need);
  else if (opts.need && !party.some((u) => u.id === opts.need)) {
    const bi = bench.findIndex((u) => u.id === opts.need);
    const slot = party.map((u) => u.id).lastIndexOf(party.filter((u) => u.id !== 'hero').at(-1)?.id);
    if (bi >= 0 && slot >= 0) [party[slot], bench[bi]] = [bench[bi], party[slot]];
    else if (bi >= 0 && party.length < MAX_ACTIVE) party.push(...bench.splice(bi, 1)); // 주인공뿐이면 빈 자리에 더한다
  }
  // 10장 마지막 싸움: 그림자의 피해 배율은 난이도(중학 .6 · 고교 .8 · 대학·성인 1 — 판단 5)
  for (const f of foes) if (f.shadow) f.shadow = FINALE_TIER[tierOf(state)];
  const units = [...party, ...foes];
  const combos = Array.isArray(state.flags?.combos) ? [...state.flags.combos] : []; // 옛 저장엔 없다
  return {
    units, fought: party.map((u) => u.id), order: units.map((u) => u.id), cur: 0, turn: 1, combos, lastHits: null,
    log: foes.length ? [fmt('start', { t: foes[0].name })] : [],
    outcome: null, revealed: [], bag: { ...(state.bag ?? {}) }, easy, rng, seed, bench,
    boost: null, ftcSaid: false, // 4장: dx의 기호(다음 기술 하나 ×값) · 기본정리 첫 줄을 이미 적었는지
    sure: false, // 6장: 최소제곱(파티의 다음 피해 기술 하나는 반드시 약점)
    boostKeep: false, sureKeep: false, // 7장: 수렴 판정 — 이미 걸린 dx의 기호·최소제곱이 한 번 더 남는다
    boostKept: false, sureKept: false, // 7장: 이 강화는 이미 한 번 늘었다(수렴 판정을 다시 써도 또 늘지 않음 — desc '겹치지 않음')
    peek: hasItem(state, 'piece-steady'), // 8장: 생각 조각이 있으면 보스의 다음 뒤섞기가 보인다(화면은 nextShuffle)
    // 10장 마지막 싸움(opts.finale): 붙은 이름 · 모두 쓰러져 일어난 횟수 · 화면이 name-rise 대사를 보여야 함. lastName = 방금 붙은 이름(화면이 그림을 비춤)
    finale: opts.finale ? { named: [], rises: 0, risePending: false } : null, lastName: null,
  };
}

// mulberry32 한 걸음. 주입 rng가 있으면 그것을 쓴다. r은 {rng, seed}를 가진 객체(복제본에서만 바뀜).
function roll(r) {
  if (r.rng) return r.rng();
  r.seed = (r.seed + 0x6D2B79F5) >>> 0;
  let t = r.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const unitOf = (b, id) => b.units.find((u) => u.id === id);
const curUnit = (b) => unitOf(b, b.order[b.cur]);

export function legalActions(battle) {
  if (battle.outcome) return [];
  const u = curUnit(battle);
  if (!u || u.side !== 'party') return [];
  const out = [];
  const fin = battle.finale;
  // 10장 마지막 싸움: 이름 붙이기(동료마다 한 번 · 주인공은 생각 조각) — 명령 칸 맨 앞. 칸토어의 이름은 아래 대각선 논법 자리에서
  const nm = fin ? nameFor(battle, u) : null;
  if (nm && !nm.skill) {
    const a = { type: 'name', nameId: nm.id, ...(nm.via ? { via: nm.via } : {}), disabled: u.insp < nameCost(nm) };
    if (a.disabled) a.reason = 'insp';
    out.push(a);
  }
  for (const skillId of COMPANIONS[u.id]?.skills ?? []) {
    const sk = SKILLS[skillId];
    // 칸토어의 대각선 논법 = 열한 번째 이름: 다른 이름 열 개가 붙기 전엔 흐림(names), 붙은 뒤엔 이름 붙이기로 바뀐다
    if (fin && nm?.skill === skillId) {
      const ready = fin.named.length >= NAMES.length - 1;
      const a = ready ? { type: 'name', nameId: nm.id, disabled: u.insp < nameCost(nm) } : { type: 'skill', skillId, disabled: true, reason: 'names' };
      if (ready && a.disabled) a.reason = 'insp';
      out.push(a);
      continue;
    }
    const a = { type: 'skill', skillId, disabled: u.insp < sk.cost };
    if (a.disabled) a.reason = 'insp';
    out.push(a);
  }
  // 합동 기술: 배운 것 중 내 이름이 짝에 든 것. 짝이 쓰러졌거나 뒤로 물러나 있으면 흐리게 보인다.
  for (const comboId of battle.combos ?? []) {
    const sk = SKILLS[comboId];
    if (!sk?.combo?.includes(u.id)) continue;
    const partnerId = sk.combo.find((id) => id !== u.id);
    const partner = battle.units.find((x) => x.id === partnerId);
    if (!partner && !battle.bench.some((x) => x.id === partnerId)) continue;
    const a = { type: 'skill', skillId: comboId, combo: true, disabled: false };
    if (!partner || !alive(partner)) { a.disabled = true; a.reason = 'partner'; }
    else if (u.insp < sk.cost) { a.disabled = true; a.reason = 'insp'; }
    out.push(a);
  }
  for (const [itemId, n] of Object.entries(battle.bag)) {
    if (n > 0 && ITEMS[itemId]?.kind === 'use') out.push({ type: 'item', itemId });
  }
  out.push({ type: 'guard' });
  const noBench = battle.bench.length === 0;
  // 10장 마지막 싸움의 무료 교대는 한 차례에 한 번(들어온 사람은 바로 행동하고, 다시 바꾸지는 못한다)
  if (!noBench && fin && u.status.swapped) out.push({ type: 'swap', disabled: true, reason: 'swapped' });
  else out.push(noBench ? { type: 'swap', disabled: true, reason: 'bench' } : { type: 'swap', disabled: false });
  return out;
}

const clone = (b) => ({
  ...b,
  units: b.units.map((u) => ({ ...u, status: { ...u.status } })),
  bench: b.bench.map((u) => ({ ...u, status: { ...u.status } })),
  fought: [...(b.fought ?? [])], order: [...b.order], log: [...b.log], revealed: [...b.revealed], bag: { ...b.bag },
  finale: b.finale ? { ...b.finale, named: [...b.finale.named] } : null,
});

function say(b, key, v) { b.log.push(fmt(key, v)); }
/** 기록 한 줄은 40자 이내(BATTLE_TEXT 머리말). 긴 이름이면 keys 순서대로 짧은 틀을 쓴다. */
export const LOG_MAX = 40;
function sayFit(b, keys, v) {
  const lines = keys.map((k) => fmt(k, v));
  b.log.push(lines.find((l) => [...l].length <= LOG_MAX) ?? lines.at(-1));
}

// 지렛대를 받은 공격자의 첫 공격: 힘 x1.5, 꼬리표 lever도 붙는다(쓰면 사라짐).
// 7장 수렴 판정이 붙인 leverKeep이 있으면 이번에는 남기고 표시만 지운다(한 번 더).
function takeLever(attacker) {
  if (!attacker.status.lever) return { power: attacker.power, lever: false };
  if (attacker.status.leverKeep) delete attacker.status.leverKeep;
  else { delete attacker.status.lever; delete attacker.status.leverKept; } // 다 쓰면 '이미 늘었음'도 함께 지운다(새로 받은 지렛대는 다시 늘 수 있다)
  return { power: attacker.power * 1.5, lever: true };
}

// 7장 깜빡임: '없음'일 때 받는 기술 피해 배율 — 대본 '괴물 설명' 근거 메모의 ×0.25(단위 시험이 대본과 맞춘다)
export const BLINK_MULT = 0.25;
// 7장 수렴 판정: 남는 차례 수 · 자기 행동 끝마다 되찾는 최대 집중력 비율 — desc '3차례'·'5%'(단위 시험이 지킨다)
export const CONV_TURNS = 3;
export const CONV_HEAL = 0.05;
// 깜빡임 '없음'(붙잡히지 않은 채)인 적인가 — 화면(ui/battle-view.js)도 이 판정 하나를 그대로 쓴다
export const blinkAway = (t) => t.side === 'foe' && t.blink && !!t.status.blinkOff && !t.status.blinkLock;

// 물러날 뿐인 적(retreat — unless 동료가 파티에 없을 때): 쓰러지지 않고 절반 아래에서 물러난다.
const mustRetreat = (b, f) => !!f.retreat && !b.units.some((p) => p.side === 'party' && p.id === f.retreat.unless);

/**
 * 집중력을 깎는다. 물러날 뿐인 적은 1 아래로 내려가지 않는다(한 방에 쓰러져 '물러남' 장면을 건너뛰지 않게).
 * 파티가 적에게 준 피해는 ∫ 모으기(status.summa)가 걸린 적마다 모은다. 실제로 깎인 양을 돌려준다.
 * tag: 친 기술의 꼬리표 — 다음 번호(revive)가 있는 적이 이 한 방에 쓰러지면 status.downTag로 남긴다(rise가 본다).
 */
function hurt(b, attacker, target, d, tag = null) {
  const before = target.focus;
  const floor = target.side === 'foe' && mustRetreat(b, target) ? Math.min(1, before) : 0;
  target.focus = Math.max(floor, before - d);
  if (target.revive && before > 0 && target.focus === 0) target.status.downTag = tag;
  const lost = before - target.focus;
  if (attacker?.side === 'party' && target.side === 'foe') {
    for (const f of b.units) if (f.side === 'foe' && f.status.summa > 0) f.status.summaSum = (f.status.summaSum ?? 0) + lost;
  }
  return lost;
}

// 피해 배율(1이 아니면)을 곱한다. 최소 1.
const scaled = (d, mult) => (mult === 1 ? d : Math.max(1, Math.round(d * mult)));

// 5장 바젤의 합: 1 + 1/4 + 1/9 + … = π²/6. 한 사람의 회복량 = 그 사람 최대 집중력 × base × π²/6 (반올림, dx의 기호면 그 배)
const BASEL = Math.PI ** 2 / 6;
export const baselHeal = (sk, p, boost = 1) => scaled(Math.max(1, Math.round(p.maxFocus * sk.base * BASEL)), boost);

// 5장 이름 없는 합: 이름이 불리기 전에는 방어 ×nameGuard.mult
// 9장 매끈한 착각: 톱니가 있는 동안은 + roughGuard(이름 배수 밖)
const guardOf = (t) => (t.nameGuard && !t.nameCalled ? t.guard * t.nameGuard.mult : t.guard) + (t.status.saw > 0 ? t.roughGuard ?? 0 : 0);
// 5장 이름 붙이기: 상태 named가 걸린 적은 약점 피해만 ×1.3(겹치지 않는다)
const NAMED_MULT = 1.3;
const namedMult = (t, weak) => (weak && t.status.named > 0 ? NAMED_MULT : 1);

// 막기: 7장 pierce(ε 약속)면 0(굳은 방어 배수도 0), halfGuard(3장 꼬리 붙잡기·8장 잘게 자르기)면 절반
const guardFor = (t, sk) => (sk?.pierce ? 0 : sk?.halfGuard ? Math.floor(guardOf(t) / 2) : guardOf(t));

function dealDamage(b, attacker, target, skillPower, tag, sk = null, mult = 1, sure = false) {
  const { power, lever } = takeLever(attacker);
  // sure(6장 최소제곱): 약점이 아니어도 약점으로 친다 — 이미 약점이면 더 붙지 않는다(×1.8 한 번, 뒤섞기 표가 있는 적은 ×1.5)
  const m = tagMultOf(target, tag, (lever && target.weak.includes('lever')) || sure);
  const weak = m > 1; // '약점' 표시·소리·이름 붙이기(×1.3)는 배율이 1보다 클 때(표가 있는 적은 ×1.5일 때)만
  // 7장 pierce(ε 약속): 깜빡임 '없음'의 감소도 받지 않는다
  const pierce = !!sk?.pierce;
  const away = !pierce && blinkAway(target) ? BLINK_MULT : 1;
  let d = scaled(damage(skillPower, power, guardFor(target, sk), m, !!target.status.guard), mult * namedMult(target, weak) * away * bindMult(target, sk) * strictMult(target, sk));
  // finishBelow: 남은 집중력이 최대의 이 비율 이하이면(보스 포함) 그 적을 바로 쓰러뜨린다. 아니면 보통 공격.
  if (sk?.finishBelow != null && target.focus <= target.maxFocus * sk.finishBelow) d = target.focus;
  hurt(b, attacker, target, d, tag);
  return { d, weak };
}

/**
 * 기본정리(4장 보스 ftc:['newton','leibniz']): 그 적을 치는 사람이 둘 중 하나이고 둘 다 살아서 싸우는 자리에 있으면 ×1.5.
 * 처음 터질 때 전투 기록에 한 줄.
 */
function ftcMult(b, u, t) {
  if (!t.ftc?.includes(u.id) || !t.ftc.every((id) => { const x = unitOf(b, id); return !!x && alive(x); })) return 1;
  if (!b.ftcSaid) { b.ftcSaid = true; say(b, 'ftc'); }
  return 1.5;
}

// dx의 기호: 파티의 다음 기술 하나(피해·회복)에 배율을 싣고 사라진다.
// 7장 수렴 판정의 표시(boostKeep)가 있으면 이번에는 남기고 표시만 지운다(한 번 더).
function takeBoost(b) {
  const m = b.boost ?? 1;
  if (b.boost && b.boostKeep) b.boostKeep = false;
  else { b.boost = null; b.boostKept = false; }
  return m;
}

// 최소제곱: 파티의 다음 피해 기술 하나에 '반드시 약점'을 싣고 사라진다(dx의 기호와는 따로). 수렴 판정의 sureKeep이면 한 번 더 남는다.
function takeSure(b) {
  const s = !!b.sure;
  if (s && b.sureKeep) b.sureKeep = false;
  else { b.sure = false; b.sureKept = false; }
  return s;
}

// 7장 수렴 판정: 걸린 사람이 자기 행동을 마칠 때마다 최대 집중력 × CONV_HEAL(반올림, 최소 1)을 되찾고 남은 차례를 하나 줄인다.
function convTick(u) {
  if (!(u.status.conv > 0) || !alive(u)) return;
  u.focus = Math.min(u.maxFocus, u.focus + Math.max(1, Math.round(u.maxFocus * CONV_HEAL)));
  u.status.conv -= 1;
  if (u.status.conv === 0) delete u.status.conv;
}

// 서랍 열기(scale:'insp')의 배율 상한 — 기술 설명(desc)의 '최대 2배'와 같다(단위 시험이 지킨다).
export const INSP_MAX_MULT = 2;

// 미리 보기: 그 적이 다음에 노릴 사람을 지금 정해 둔다(살아 있는 파티 중에서 굴림).
function planNext(b, foe) {
  const targets = b.units.filter((u) => u.side === 'party' && alive(u));
  foe.status.planned = targets[Math.min(targets.length - 1, Math.floor(roll(b) * targets.length))]?.id ?? null;
}
const planOk = (b, foe) => { const t = unitOf(b, foe.status.planned); return !!t && t.side === 'party' && alive(t); };

function foresee(b, t, n) {
  t.status.foreseen = n;
  if (!planOk(b, t)) planNext(b, t);
  say(b, 'foresee', { t: t.name });
}

// ∫ 모으기를 터뜨린다: 모은 피해의 절반을 그 적(쓰러졌으면 살아 있는 첫 적)에게 주고 상태를 지운다.
function releaseSumma(b, f) {
  const d = Math.round((f.status.summaSum ?? 0) / 2);
  delete f.status.summa;
  delete f.status.summaSum;
  const t = alive(f) ? f : b.units.find((x) => x.side === 'foe' && alive(x));
  if (!t || d <= 0) return;
  hurt(b, null, t, d);
  say(b, 'summa', { t: t.name, d });
  if (!alive(t)) say(b, 'fall', { t: t.name });
}

// 얼음 결정(split): 처음 쓰러지면 한 번 반으로 갈라져 집중력 1/2로 다시 선다. 쓰러진 기록 뒤, 승패를 보기 전에 부른다.
// 10장 끝없는 줄(revive): 처음 쓰러지면 한 번 최대 × revive.at(반올림)으로 '다음 번호'가 일어선다 — 크기(size) 기술로 쓰러졌으면 그대로 쓰러진다.
function rise(b) {
  for (const f of b.units) {
    if (f.side === 'foe' && !alive(f) && f.revive && !f.status.revived && f.status.downTag !== 'size') {
      f.status.revived = true;
      f.focus = Math.round(f.maxFocus * f.revive.at);
      say(b, 'nextNumber', { t: f.name });
      continue;
    }
    if (f.side !== 'foe' || alive(f) || !(f.split > 0)) continue;
    f.split -= 1;
    f.focus = Math.ceil(f.maxFocus / 2);
    say(b, 'split', { t: f.name });
  }
}

// 이름 없는 합: nameGuard.by의 기술을 한 번 맞으면 이름이 불려 방어가 풀린다(그 한 방까지는 굳은 방어).
// 6장 믿어 버린 합(trustGuard)도 같은 길 — 판정을 맞으면 풀리고, 기록 글만 guardSay(trustBroken).
function callName(b, skillId, t) {
  if (!t.nameGuard || t.nameCalled || !t.nameGuard.by.includes(skillId)) return;
  t.nameCalled = true;
  say(b, t.guardSay ?? 'nameCalled', { t: t.name });
}

// 6장 판정(dispel): 쌓인 강화 겹을 0으로, 회복을 지운다. 걷어 낸 것이 있을 때만 기록 한 줄.
// 9장: 톱니도 0으로(배율은 없다). 톱니만 있었으면 '묶였다', 다른 것도 있었으면 지금 줄
function dispel(b, t) {
  const saw = t.status.saw > 0;
  const other = t.status.swell > 0 || !!t.status.mend;
  if (!saw && !other) return;
  if (saw) t.status.saw = 0;
  if (t.status.swell > 0) t.status.swell = 0;
  delete t.status.mend;
  say(b, other ? 'dispel' : 'sawBind', { t: t.name });
}

/**
 * 9장 되튐: 때리기 전 k겹이던 적 t에게 u가 d(기록에 보이는 피해 합)를 준 뒤 한 번. 행동한 사람만, 집중력 1에서 멈춘다(실제로 줄었을 때만 기록).
 * 이어서 「고르게 묶기」(bind)가 톱니를 모두 걷는다. 판정(dispel)은 이 뒤의 afterHit에서 걷는다.
 */
function scratch(b, u, t, sk, d, k) {
  const before = u.focus;
  u.focus = Math.min(before, Math.max(1, before - sawBackOf(t, sk, d, k)));
  if (u.focus < before) say(b, 'sawBack', { a: u.name, d: before - u.focus });
  if (!sk.bind) return;
  if (t.status.saw > 0) t.status.saw = 0;
  if (k > 0 && alive(t)) say(b, 'sawBind', { t: t.name });
}

// 9장 강의실의 문(share): 싸우는 자리의 살아 있는 동료 모두 최대 집중력의 SHARE_HEAL(반올림, 최소 1)과 영감 SHARE_INSP(최대까지). 대기 자리·쓰러진 사람은 빼고.
// 10장 낙원의 문(share.heal 0): 집중력은 그대로, 영감 GATE_INSP만 — 기록 글도 따로(gateShare). 수는 상수 한 곳(자료의 share는 시험이 같은 값인지 지킴)
function shareOut(b, sk) {
  const gate = !(sk.share.heal > 0);
  for (const p of b.units) {
    if (p.side !== 'party' || !alive(p)) continue;
    if (!gate) p.focus = Math.min(p.maxFocus, p.focus + Math.max(1, Math.round(p.maxFocus * SHARE_HEAL)));
    p.insp = Math.min(p.maxInsp, p.insp + (gate ? GATE_INSP : SHARE_INSP));
  }
  say(b, gate ? 'gateShare' : 'share');
}

// 10장 낙원의 문(cleanse n): 6장 판정(dispel)의 아군 판 — 싸우는 자리의 살아 있는 동료마다 나쁜 상태를 n개까지 걷는다.
// 파티에 걸리는 나쁜 상태는 지금 8장 뒤섞임(shuffle) 하나뿐이다(기록 줄 없음 — 동료 칸의 배지가 사라진다).
const BAD_STATES = ['shuffle'];
function cleanse(b, n) {
  for (const p of b.units) {
    if (p.side !== 'party' || !alive(p)) continue;
    for (const k of BAD_STATES.filter((x) => p.status[x]).slice(0, n)) delete p.status[k];
  }
}

// 6장: 그 적의 행동 차례가 오면 회복한다 — 최대 집중력 × (mend + swell.heal × 겹). 회복한 만큼 기록 한 줄.
function foeMend(b, foe) {
  const r = (foe.status.mend ?? 0) + (foe.swell?.heal ?? 0) * (foe.status.swell ?? 0);
  if (!(r > 0)) return;
  const before = foe.focus;
  foe.focus = Math.min(foe.maxFocus, foe.focus + Math.max(1, Math.round(foe.maxFocus * r)));
  if (foe.focus > before) say(b, 'mend', { t: foe.name, d: foe.focus - before });
}

// ∫ 모으기: 한 바퀴가 끝날 때마다 하나씩 줄고, 0이 되면 터진다.
function tickRound(b) {
  for (const f of b.units) {
    if (f.side !== 'foe' || !(f.status.summa > 0)) continue;
    f.status.summa -= 1;
    if (f.status.summa === 0) releaseSumma(b, f);
  }
}

function checkOutcome(b) {
  if (b.outcome) return;
  const foes = b.units.filter((u) => u.side === 'foe');
  const party = b.units.filter((u) => u.side === 'party');
  // 10장 마지막 싸움: 이름 열하나가 붙으면 이긴다 · 모두 쓰러져도 지지 않는다(판단 2 — 같은 싸움을 잇는다, 졌다는 기록 없음)
  if (b.finale && b.finale.named.length >= NAMES.length) { b.outcome = 'win'; say(b, 'win'); return; }
  if (!party.some(alive) && b.finale) {
    for (const p of party) p.focus = Math.max(1, Math.round(p.maxFocus * FINALE_RISE));
    b.finale = { ...b.finale, rises: b.finale.rises + 1, risePending: true };
    say(b, 'finaleRise');
    return;
  }
  if (!party.some(alive)) { b.outcome = 'defeat'; say(b, 'defeat'); return; }
  if (!foes.some(alive)) { b.outcome = 'win'; say(b, 'win'); return; }
  for (const f of foes) {
    const r = f.retreat;
    if (r && alive(f) && f.focus <= f.maxFocus * r.at && mustRetreat(b, f)) {
      b.outcome = 'retreat'; say(b, 'retreat', { t: f.name }); return;
    }
  }
}

// 다음 행동자로 넘긴다. 쓰러진 유닛과 '건너뜀' 상태의 적은 지나간다.
function advance(b) {
  for (let guard = 0; guard < b.order.length * 2 + 2; guard++) {
    const next = (b.cur + 1) % b.order.length;
    if (next <= b.cur) { b.turn += 1; tickRound(b); }
    b.cur = next;
    const u = curUnit(b);
    if (!alive(u)) continue;
    delete u.status.guard;
    if (u.status.skip > 0) {
      delete u.status.skip;
      say(b, 'skipped', { a: u.name });
      continue;
    }
    return;
  }
}

/**
 * 10장 그림자 「끝없음」의 행동(판단 5): 행동 수 status.acts를 세어 FINALE_EVERY번째마다 삼키기(한 사람), 나머지는 금실 당기기(싸우는 자리의 모두).
 * 피해 = round(기본 × (1 − 0.06 × 붙은 이름 수) × 난이도), 막는 사람은 절반(최소 1).
 */
function shadowTurn(b, foe) {
  const s = foe.status;
  s.acts = (s.acts ?? 0) + 1;
  const f = shadowScale(b.finale?.named.length ?? 0) * foe.shadow;
  const targets = b.units.filter((u) => u.side === 'party' && alive(u));
  const hit = (t, d) => hurt(b, foe, t, t.status.guard ? Math.max(1, Math.round(d / 2)) : d);
  if (s.acts % FINALE_EVERY === 0) {
    const t = targets[Math.min(targets.length - 1, Math.floor(roll(b) * targets.length))];
    const d = Math.round(FINALE_SWALLOW * f);
    say(b, 'swallow', { a: foe.name, t: t.name, d: hit(t, d) });
    if (!alive(t)) say(b, 'fall', { t: t.name });
    return;
  }
  // 기록은 실제로 들어간 피해: 모두 같으면 그 수, 막은 사람(절반)이 섞이면 막은 이의 수를 덧붙인다
  const d = Math.round(FINALE_PULL * f);
  const half = Math.max(1, Math.round(d / 2));
  const guarded = targets.filter((t) => t.status.guard);
  for (const t of targets) hit(t, d);
  if (guarded.length && guarded.length < targets.length) say(b, 'pullGuard', { a: foe.name, d, h: half });
  else say(b, 'pull', { a: foe.name, d: guarded.length ? half : d });
  for (const t of targets) if (!alive(t)) say(b, 'fall', { t: t.name });
}

function foeTurn(b, foe) {
  if (foe.shadow) { shadowTurn(b, foe); return; }
  const targets = b.units.filter((u) => u.side === 'party' && alive(u));
  // 미리 본 적(foreseen)은 정해 둔 사람을 노리고 피해가 절반. 그 사람이 없으면 다시 굴린다.
  const seen = foe.status.foreseen > 0;
  const t = (seen && planOk(b, foe) ? unitOf(b, foe.status.planned) : null)
    ?? targets[Math.min(targets.length - 1, Math.floor(roll(b) * targets.length))];
  // pairPower(반쪽 실): 같은 괴물이 둘 이상 살아 있으면 power +
  const pair = foe.pairPower && b.units.filter((u) => u.side === 'foe' && alive(u) && u.enemyId === foe.enemyId).length >= 2 ? foe.pairPower : 0;
  // 6장 강화(swell): 쌓인 겹마다 power +swell.power
  const grown = foe.swell ? foe.swell.power * (foe.status.swell ?? 0) : 0;
  foeMend(b, foe);
  const atk = pair || grown ? { ...foe, power: foe.power + pair + grown } : foe;
  const { d } = dealDamage(b, atk, t, atk.power, null, null, seen ? 0.5 : 1);
  say(b, 'hit', { a: foe.name, s: ENEMIES[foe.enemyId].attack, t: t.name, d });
  if (!alive(t)) say(b, 'fall', { t: t.name });
  if (seen) {
    foe.status.foreseen -= 1;
    if (foe.status.foreseen > 0) planNext(b, foe);
    else { delete foe.status.foreseen; delete foe.status.planned; }
  }
  // 이름 붙이기(named)도 그 적의 행동 차례로 센다(쉬는 차례는 세지 않는다)
  if (foe.status.named > 0 && --foe.status.named === 0) delete foe.status.named;
  // 6장 강화: 행동 차례가 끝날 때마다 한 겹(최대 max). 쉬는 차례에는 쌓이지 않는다
  if (foe.swell && (foe.status.swell ?? 0) < foe.swell.max) {
    foe.status.swell = (foe.status.swell ?? 0) + 1;
    say(b, 'swell', { t: foe.name });
  }
  // 7장 깜빡임: 행동 차례가 끝날 때마다 있음 ↔ 없음(쉬는 차례는 이 함수가 불리지 않아 그대로). 붙잡히면(blinkLock) 늘 있음
  if (foe.blink && !foe.status.blinkLock) {
    foe.status.blinkOff = !foe.status.blinkOff;
    say(b, foe.status.blinkOff ? 'blinkOff' : 'blinkOn', { t: foe.name });
  }
  shuffleTick(b, foe, t);
  sawTick(b, foe);
}

// 9장 톱니: 행동 차례 끝의 맨 마지막에 한 겹(from번째 행동부터, max까지) 돋고, 그다음 되튐 막음이 하나 준다. 쉬는 차례는 foeTurn이 불리지 않아 그대로.
function sawTick(b, foe) {
  const s = foe.status;
  if (foe.saw) {
    s.sawActs = (s.sawActs ?? 0) + 1;
    if (s.sawActs >= (foe.saw.from ?? 1) && (s.saw ?? 0) < foe.saw.max) {
      s.saw = (s.saw ?? 0) + 1;
      say(b, 'sawGrow', { t: foe.name, k: BATTLE_TEXT.sawCount[s.saw] });
    }
  }
  if (s.noBack > 0 && --s.noBack === 0) delete s.noBack;
}

// 8장 뒤섞기: 행동 차례가 끝날 때마다(쉬는 차례는 이 함수까지 오지 않아 세지 않음) — shuffleStep 그대로.
// 순서 고정·제타의 문이 걸렸으면 표를 돌리지 않고 뒤섞임도 걸지 않으며 고정 차례만 하나 준다.
function shuffleTick(b, foe, t) {
  if (!foe.shuffle && !(foe.status.orderLock > 0)) return;
  const st = shuffleStep(foe);
  if (st.lock > 0) foe.status.orderLock = st.lock; else delete foe.status.orderLock;
  if (!foe.shuffle) return;
  foe.status.shufActs = st.acts;
  if (foe.shuffle.table && st.k !== foe.status.shufK) {
    foe.status.shufK = st.k;
    say(b, 'shuffleTable', { t: foe.name, k: BATTLE_TEXT.shuffleTag[shuffleTable(st.k, foe.shuffle.table)[0][0]] });
  }
  // 그 차례에 방금 친 사람에게(쓰러졌으면 걸지 않음, 이미 걸렸으면 그대로 — 겹치지 않는다)
  if (st.swap && t && alive(t) && !t.status.shuffle) {
    t.status.shuffle = 1;
    say(b, 'shuffleOn', { t: t.name });
  }
}

// 파티(대기 자리 포함)의 뒤섞임을 모두 푼다 — 순서 고정·제타의 문
function clearShuffle(b) {
  for (const p of [...b.units, ...b.bench]) if (p.side === 'party') delete p.status.shuffle;
}

// 맞힌 뒤 효과: foresee(미리 보기 + 그 적 피해 절반), stun(다음 차례 하나를 막음), expose(이름 붙이기 — named를 새로 그 수만큼)
function afterHit(b, sk, t) {
  if (!alive(t)) return;
  if (sk.foresee) foresee(b, t, sk.foresee);
  // 6장 다듬기: 합동 기술의 멈춤(stun)은 같은 적에게 한 판에 한 번만 — 두 번째부터는 미리 보기만 남는다.
  if (sk.stun) {
    if (t.stunTaken) say(b, 'skipResist', { t: t.name });
    else { t.stunTaken = true; t.status.skip = 1; say(b, 'skip', { t: t.name }); }
  }
  if (sk.expose) { t.status.named = sk.expose; say(b, 'named', { t: t.name }); }
  if (sk.dispel) dispel(b, t);
}

function applyAction(b, u, action, target) {
  if (action.type === 'guard') { u.status.guard = 1; say(b, 'guard', { a: u.name }); return true; }
  if (action.type === 'swap') {
    // 행동자와 대기 첫 동료를 맞바꾼다(같은 자리에 들어가고, 이번 차례는 소모).
    const inc = b.bench.shift();
    delete inc.status.guard;
    b.units = b.units.map((x) => (x.id === u.id ? inc : x));
    if (!b.fought.includes(inc.id)) b.fought = [...b.fought, inc.id];
    b.order = b.order.map((id) => (id === u.id ? inc.id : id));
    b.bench.push(u);
    say(b, 'swap', { a: u.name });
    // 10장 마지막 싸움: 교대는 차례를 쓰지 않는다(판단 4) — 들어온 사람이 이 차례를 바로 쓰고, 이 차례엔 다시 바꾸지 못한다
    delete u.status.swapped;
    if (b.finale) { inc.status.swapped = 1; return 'free'; }
    return true;
  }
  if (action.type === 'name') {
    // 10장 이름 붙이기(판단 3): 기록 두 줄(이름 줄 · '(이름 n / 11)') — 바이어슈트라스의 긴 줄도 40자 안
    const def = NAMES.find((n) => n.id === action.nameId);
    u.insp -= nameCost(def);
    b.finale.named.push(def.id);
    b.log.push(FINALE_NAMES[def.id].log);
    say(b, 'nameCount', { n: b.finale.named.length });
    b.lastName = def.id;
    return true;
  }
  if (action.type === 'item') {
    const t = unitOf(b, target ?? u.id);
    if (!t || t.side !== 'party' || !alive(t)) return false;
    const r = useItem({ bag: b.bag }, action.itemId);
    if (!r.ok) return false;
    b.bag = r.state.bag;
    if (r.effect.focus) t.focus = Math.min(t.maxFocus, t.focus + r.effect.focus);
    if (r.effect.insp) t.insp = Math.min(t.maxInsp, t.insp + r.effect.insp);
    say(b, 'item', { a: u.name, s: ITEMS[action.itemId].name, t: t.name });
    return true;
  }
  // skill
  // 8장 뒤섞임: 걸린 사람이 자기 기술을 쓰면 shuffleSwap이 정한 기술로 바뀐다(대상은 바뀐 기술의 꼴을 따른다 — 적 기술이면 고른 적, 아니면 살아 있는 첫 적 /
  // 아군 하나·파티면 쓰는 사람. 비용은 바뀐 기술 것). 바뀌든 안 바뀌든 뒤섞임은 이때 풀린다.
  // 합동 기술·「순서 고정」은 바뀌지 않고 뒤섞임도 남는다(막기·물건·교대는 위에서 이미 끝남).
  let skillId = action.skillId;
  if (u.status.shuffle && (COMPANIONS[u.id]?.skills ?? []).includes(skillId) && !SKILLS[skillId].orderLock) {
    const to = shuffleSwap(b, u, skillId);
    if (to !== skillId) {
      const given = unitOf(b, target);
      target = SKILLS[to].target === 'foe'
        ? (given?.side === 'foe' && alive(given) ? given.id : b.units.find((x) => x.side === 'foe' && alive(x))?.id)
        : u.id;
      sayFit(b, ['shuffled', 'shuffledShort'], { a: u.name, s: SKILLS[skillId].name, s2: SKILLS[to].name });
      skillId = to;
    }
    delete u.status.shuffle;
  }
  const sk = SKILLS[skillId];
  // target 'party'(dx의 기호): 대상 고르기 없이 파티 전체 — 쓰는 사람 자신을 대상으로 본다
  const onParty = sk.target === 'ally' || sk.target === 'party';
  const t = unitOf(b, sk.target === 'party' ? u.id : target ?? (onParty ? u.id : b.units.find((x) => x.side === 'foe' && alive(x))?.id));
  if (!t || !alive(t) || t.side !== (onParty ? 'party' : 'foe')) return false;
  u.insp -= sk.cost;
  // 10장 마지막 싸움: 그림자에게는 이름이 아니면 닿지 않는다(판단 1) — 피해·멈춤 없이 기록 한 줄. 합동의 아군 쪽 효과(나눔·걷음)는 그대로
  if (t.shadow && ['attack', 'combo', 'skip'].includes(sk.kind)) {
    say(b, 'onlyNames');
    if (sk.share) shareOut(b, sk);
    if (sk.cleanse) cleanse(b, sk.cleanse);
    return true;
  }
  // dx의 기호가 걸려 있으면 다음 '동료' 기술(피해·회복)에 싣고 사라진다 — 주인공 혼자 쓰는 기술은 쓰지 않는다(합동 기술은 동료 기술로 친다)
  const boost = ['attack', 'combo', 'cheer', 'heal'].includes(sk.kind) && (u.id !== 'hero' || sk.kind === 'combo') ? takeBoost(b) : 1;
  // 최소제곱이 걸려 있으면 다음 피해 기술(주인공 혼자 쓰는 기술 포함) 하나에 싣고 사라진다
  const sure = sk.kind === 'attack' || sk.kind === 'combo' ? takeSure(b) : false;
  const sawK = t.status.saw ?? 0; // 9장 되튐: 때리기 전 톱니 겹
  if (sk.kind === 'combo') {
    // 7장 붙잡기(blinkLock): 피해를 셈하기 전에 깜빡이는 적을 '있음'으로 묶는다(전투 끝까지) — 그래서 이 한 방은 ×0.25를 받지 않는다
    if (sk.blinkLock && t.blink && !t.status.blinkLock) {
      t.status.blinkLock = true;
      t.status.blinkOff = false;
      say(b, 'blinkLock', { t: t.name });
    }
    // 세 번: d, d/2, d/4. 약점 판정은 세 번 모두 같다. 대상이 쓰러지면 거기서 멈춘다.
    const { power, lever } = takeLever(u);
    const m = tagMultOf(t, sk.tag, (lever && t.weak.includes('lever')) || sure); // 단일 공격과 같은 판정 하나
    const weak = m > 1;
    // halfGuard — 적의 방어를 절반으로 보고 친다
    let d1 = damage(sk.power, power, guardFor(t, sk), m, !!t.status.guard);
    // scale:'missing' — 적의 남은 집중력이 적을수록 세다: x(1 + 잃은 비율)
    if (sk.scale === 'missing') d1 = Math.max(1, Math.round(d1 * (1 + (1 - t.focus / t.maxFocus))));
    // scale:'insp'(6장 서랍 열기) — 비용을 낸 뒤 둘의 남은 영감이 많을수록 세다: x(1 + 남은 영감 합 / 최대 영감 합), 최대 INSP_MAX_MULT
    if (sk.scale === 'insp') {
      const pair = sk.combo.map((id) => unitOf(b, id)).filter(Boolean);
      const most = pair.reduce((s, p) => s + p.maxInsp, 0);
      const left = pair.reduce((s, p) => s + Math.max(0, p.insp), 0);
      d1 = Math.max(1, Math.round(d1 * Math.min(INSP_MAX_MULT, 1 + (most > 0 ? left / most : 0))));
    }
    d1 = scaled(d1, boost * ftcMult(b, u, t) * namedMult(t, weak) * (blinkAway(t) ? BLINK_MULT : 1) * bindMult(t, sk) * strictMult(t, sk) * pairMult(b, sk));
    const planned = (sk.hits ?? [1, 0.5, 0.25]).map((r, i) => (i === 0 ? d1 : Math.max(1, Math.round(d1 * r))));
    const hits = [];
    for (const d of planned) {
      hurt(b, u, t, d, sk.tag);
      hits.push(d);
      if (!alive(t)) break;
    }
    const partnerId = sk.combo.find((id) => id !== u.id);
    const partner = b.units.find((x) => x.id === partnerId);
    b.lastHits = { target: t.id, hits, weak };
    sayFit(b, ['combo', 'comboNoTarget', 'comboShort'], { a: u.name, p: partner?.name ?? '', s: sk.name, t: t.name, d: hits.join(' + ') });
    if (!alive(t)) say(b, 'fall', { t: t.name });
    callName(b, skillId, t);
    scratch(b, u, t, sk, hits.reduce((x, y) => x + y, 0), sawK);
    afterHit(b, sk, t);
    if (sk.share) shareOut(b, sk);
    if (sk.cleanse) cleanse(b, sk.cleanse);
    // 8장 제타의 문(orderFix): 맞은 적은 그 전투 끝까지 표가 k = 0에 멈추고 뒤섞임을 걸지 않는다(순서 고정과 겹쳐도 그대로). 파티의 뒤섞임도 모두 푼다.
    if (sk.orderFix) {
      clearShuffle(b);
      if (!t.status.orderFixed) {
        t.status.orderFixed = true;
        if (t.shuffle?.table) t.status.shufK = 0;
        if (t.shuffle && alive(t)) say(b, 'orderFixed', { t: t.name });
      }
    }
  } else if (sk.kind === 'attack') {
    // 10장 짝짓기: 짝이 남으면(아군 ≥ 적) ×PAIR_MULT — 피해 줄 앞에 한 줄
    const pm = pairMult(b, sk);
    if (pm > 1) say(b, 'pairOn', { a: u.name, s: sk.name });
    const first = dealDamage(b, u, t, sk.power, sk.tag, sk, boost * ftcMult(b, u, t) * pm, sure);
    let d = first.d;
    // hits — 이어 치는 비율(첫 번째 이후). 대상이 쓰러지면 멈춘다.
    for (const r of (sk.hits ?? []).slice(1)) {
      if (!alive(t)) break;
      const extra = Math.max(1, Math.round(first.d * r));
      hurt(b, u, t, extra, sk.tag);
      d += extra;
    }
    // 화면이 약점 표시·소리를 엔진 판정(최소제곱 포함)대로 내도록 단일 공격도 남긴다
    b.lastHits = { target: t.id, hits: [d], weak: first.weak };
    sayFit(b, first.weak ? ['weak', 'weakShort'] : ['hit', 'hitShort'], { a: u.name, s: sk.name, t: t.name, d });
    if (!alive(t)) say(b, 'fall', { t: t.name });
    callName(b, skillId, t);
    scratch(b, u, t, sk, d, sawK);
    afterHit(b, sk, t);
    // gather(∫ 모으기): 친 뒤부터 그 적에 상태 summa — 이 한 방은 모으지 않는다.
    // 이미 모으는 중에 다시 쓰면 지금까지 모은 것을 먼저 터뜨리고(버리지 않는다) 새로 모은다.
    if (sk.gather) {
      if (t.status.summa > 0) releaseSumma(b, t);
      t.status.summa = sk.gather;
      t.status.summaSum = 0;
    }
  } else if (sk.kind === 'ask') {
    if (!b.revealed.includes(t.enemyId)) b.revealed.push(t.enemyId);
    say(b, 'ask', { t: t.name });
  } else if (sk.kind === 'heal') {
    // 바젤의 합: 싸우는 자리의 살아 있는 동료 모두(쓰는 사람 포함) — 저마다 기준값(최대 집중력 × base) × π²/6 반올림(≈ 최대의 25%)
    for (const p of b.units) {
      if (p.side !== 'party' || !alive(p)) continue;
      p.focus = Math.min(p.maxFocus, p.focus + baselHeal(sk, p, boost));
    }
    say(b, 'healAll', { a: u.name, s: sk.name, d: Math.round(sk.base * BASEL * boost * 100) });
  } else if (sk.kind === 'cheer') {
    const amount = scaled(sk.amount, boost);
    t.insp = Math.min(t.maxInsp, t.insp + amount);
    say(b, 'cheer', { t: t.name, d: amount });
  } else if (sk.kind === 'support' && sk.conv) {
    // 수렴 판정: 싸우는 자리의 살아 있는 동료 모두에 남은 차례 CONV_TURNS(다시 쓰면 되돌림, 겹치지 않음).
    // 지금 걸려 있는 '다음 한 번' 강화에만 keep 표시 — 걸린 것이 없으면 아무것도 붙지 않는다(이미 쓴 것을 되살리지 않음).
    // 한 강화는 한 번만 는다: 이미 늘린 것(…Kept)에는 다시 붙이지 않는다(다시 써서 끝없이 늘리는 일을 막음).
    for (const p of b.units) {
      if (p.side !== 'party' || !alive(p)) continue;
      p.status.conv = CONV_TURNS;
      if (p.status.lever && !p.status.leverKept) { p.status.leverKeep = true; p.status.leverKept = true; }
    }
    if (b.boost && !b.boostKept) { b.boostKeep = true; b.boostKept = true; }
    if (b.sure && !b.sureKept) { b.sureKeep = true; b.sureKept = true; }
    say(b, 'conv', { a: u.name, s: sk.name });
  } else if (sk.kind === 'support' && sk.orderLock) {
    // 8장 순서 고정: 파티의 뒤섞임을 풀고, 살아 있는 적 모두에 ORDER_LOCK_TURNS(다시 쓰면 3으로 되돌림, 더하지 않음).
    // 표가 있는 적은 k = 0(순서 ×1.5 · 급수 ×1 · 극한 ×0.5)으로 맞춘다.
    clearShuffle(b);
    for (const f of b.units) {
      if (f.side !== 'foe' || !alive(f)) continue;
      f.status.orderLock = ORDER_LOCK_TURNS;
      if (f.shuffle?.table) f.status.shufK = 0;
    }
    say(b, 'orderLock', { a: u.name, s: sk.name });
  } else if (sk.kind === 'support' && sk.noBack) {
    // 9장 엡실론–델타: 살아 있는 적 모두 되튐 막음(다시 쓰면 그 수로 되돌림, 더하지 않음)
    for (const f of b.units) if (f.side === 'foe' && alive(f)) f.status.noBack = NO_BACK_TURNS; // 자료의 noBack은 표식(값은 시험이 NO_BACK_TURNS와 맞춤)
    say(b, 'noBack', { a: u.name, s: sk.name });
  } else if (sk.kind === 'support' && sk.sure) {
    b.sure = true; // 최소제곱 — 겹치지 않는다(다시 써도 한 번)
    say(b, 'sure', { a: u.name, s: sk.name });
  } else if (sk.kind === 'support') {
    b.boost = sk.boostNext; // 겹치지 않는다(다시 써도 같은 값)
    say(b, 'boost', { a: u.name, s: sk.name });
  } else if (sk.kind === 'buff') {
    t.status.lever = 1;
    say(b, 'buff', { a: u.name, s: sk.name, t: t.name });
  } else if (sk.kind === 'skip') {
    t.status.skip = 1;
    say(b, 'skip', { t: t.name });
  }
  return true;
}

export function act(battle, action, target) {
  if (battle.outcome) return battle;
  const legal = legalActions(battle).find((a) => a.type === action.type && a.skillId === action.skillId && a.itemId === action.itemId && a.nameId === action.nameId);
  if (!legal || legal.disabled) return battle;
  const b = clone(battle);
  b.lastHits = null;
  b.lastName = null;
  const u = curUnit(b);
  const res = applyAction(b, u, action, target);
  if (!res) return battle;
  // 10장 마지막 싸움의 무료 교대: 차례를 넘기지 않는다(들어온 사람이 지금 행동한다)
  if (res === 'free') return b;
  delete u.status.swapped;
  // 7장 수렴 판정: 행동한 사람(기술·막기·물건·바꾸기 — 바꿔 물러난 사람도)의 차례 끝 회복. 쉬는 차례는 act까지 오지 않아 세지 않는다
  convTick(u);
  rise(b);
  checkOutcome(b);
  // 차례를 넘길 때 ∫ 모으기가 터질 수 있어(tickRound) 넘긴 뒤에도 끝났는지 본다(얼음 결정은 거기서도 다시 선다)
  const step = () => { advance(b); rise(b); checkOutcome(b); };
  if (!b.outcome) {
    step();
    while (!b.outcome && curUnit(b).side === 'foe') {
      foeTurn(b, curUnit(b));
      checkOutcome(b);
      if (!b.outcome) step();
    }
  }
  // 미리 본 적이 노리던 사람이 쓰러졌거나 교대로 빠졌으면 다시 정한다
  if (!b.outcome) for (const f of b.units) if (f.side === 'foe' && alive(f) && f.status.foreseen > 0 && !planOk(b, f)) planNext(b, f);
  if (b.log.length > 40) b.log = b.log.slice(-40);
  return b;
}

// 쓰러뜨린 적의 보상. 떨굼은 주입된 rng로 굴린다.
export function rewards(battle) {
  const out = { exp: 0, money: 0, drops: [] };
  const r = { rng: battle.rng, seed: battle.seed };
  for (const u of battle.units) {
    const retreated = battle.outcome === 'retreat' && u.retreat;
    const named = battle.outcome === 'win' && u.shadow; // 10장 그림자는 쓰러지지 않고 이름을 받아 이긴다
    if (u.side !== 'foe' || (alive(u) && !retreated && !named)) continue;
    const e = ENEMIES[u.enemyId];
    out.exp += e.exp;
    out.money += e.money;
    for (const d of e.drops ?? []) if (roll(r) < d.p) out.drops.push(d.id);
  }
  return out;
}

// 전투 결과를 상태에 반영한다. 집중력·영감은 저장하지 않는다(전투는 늘 가득 찬 채 시작).
export function applyBattleResult(state, battle) {
  // 전투 중 쓴 물건은 졌어도 돌아오지 않는다.
  if (battle.outcome === 'defeat') return { ...state, bag: { ...battle.bag }, flags: { ...state.flags, lastDefeat: true } };
  if (battle.outcome === 'fled') return { ...state, bag: { ...battle.bag } };
  if (battle.outcome !== 'win' && battle.outcome !== 'retreat') return state;
  const r = rewards(battle);
  // 경험치는 주인공·싸우는 자리·대기 자리 동료 모두 같은 만큼(rules/story.js giveExp) — 교대로 싸운 동료(손님 포함)도 빠짐없이
  const fought = new Set([...(battle.fought ?? []), ...battle.units.filter((u) => u.side === 'party').map((u) => u.id)]);
  const g = giveExp(state, r.exp, [...fought]);
  const bag = { ...battle.bag };
  for (const id of r.drops) bag[id] = (bag[id] ?? 0) + 1;
  return {
    ...g,
    money: state.money + r.money,
    bag,
    // 이 전투에서 싸운 동료(주인공 포함, 교대로 들어온 동료까지) — 트리거 fought·notFought가 읽는다(4장 보스 뒤 장면)
    flags: { ...state.flags, lastFought: [...fought] },
  };
}

// 도망: 보상 없이 전투를 끝낸다(보스전에서 막는 것은 화면 몫). 쓴 물건은 돌아오지 않는다.
export function flee(battle) {
  if (battle.outcome || battle.finale) return battle; // 10장 마지막 싸움은 도망을 막는다(이야기의 마지막)
  const b = clone(battle);
  b.outcome = 'fled';
  say(b, 'fled');
  return b;
}

// '호기심의 눈'으로 드러난 적을 도감(state.codex.enemies)에 한 번씩 적는다.
export function recordRevealed(state, battle) {
  const have = state.codex?.enemies ?? [];
  const add = (battle.revealed ?? []).filter((id, i, a) => !have.includes(id) && a.indexOf(id) === i);
  if (!add.length) return state;
  const codex = { enemies: [], items: [], people: [], ...state.codex };
  return { ...state, codex: { ...codex, enemies: [...have, ...add] } };
}

/** 미리 본 적의 다음 행동: [{id, a: 적 이름, s: 공격 이름, t: 노리는 사람}] — 전투 화면의 미리 보기 줄. */
export function foresight(battle) {
  if (battle.outcome) return [];
  return battle.units
    .filter((f) => f.side === 'foe' && alive(f) && f.status.foreseen > 0 && planOk(battle, f))
    .map((f) => ({ id: f.id, a: f.name, s: ENEMIES[f.enemyId].attack, t: unitOf(battle, f.status.planned).name }));
}

// 지금 차례부터 n개의 행동 순서(쓰러진 유닛은 건너뜀). 차례 줄 그리기용.
export function upcoming(battle, n) {
  const out = [];
  const len = battle.order.length;
  if (!battle.units.some(alive)) return out;
  for (let k = 0; out.length < n && k < len * (n + 1); k++) {
    const id = battle.order[(battle.cur + k) % len];
    if (alive(unitOf(battle, id))) out.push(id);
  }
  return out;
}
