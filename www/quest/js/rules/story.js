// 대화 장면이 게임 상태에 남기는 변화 — 순수 함수(입력 상태는 바꾸지 않는다).
import { addBond } from './bond.js';
import { gainExp, heroLevelPoints } from './growth.js';
import { ITEMS } from '../data/items.js';

/** 싸우는 자리 수 = 주인공 포함 4명(설계서 10.4: 주인공 + 3명). 전투(rules/battle.js)도 이 값을 쓴다. */
export const MAX_ACTIVE = 4;
const seenOf = (state) => (Array.isArray(state.flags?.seen) ? state.flags.seen : []);

export const hasSeen = (state, sceneId) => seenOf(state).includes(sceneId);

export function markSeen(state, sceneId) {
  if (hasSeen(state, sceneId)) return state;
  return { ...state, flags: { ...state.flags, seen: [...seenOf(state), sceneId] } };
}

/** 선택지 효과: bond → addBond, flag → flags[flag]=true. bonded는 하트 연출용. */
export function applyChoice(state, option) {
  let s = state;
  let bonded = false;
  for (const [who, n] of Object.entries(option.bond ?? {})) {
    s = addBond(s, who, n);
    bonded = true;
  }
  if (option.flag) s = { ...s, flags: { ...s.flags, [option.flag]: true } };
  return { state: s, bonded };
}

/** 동료가 실제로 합류했는지. 합류 기록(flags.joined)이 없던 옛 저장은 지금 파티에 있으면 합류한 것으로 본다. */
export const hasJoined = (state, who) => (Array.isArray(state.flags?.joined) && state.flags.joined.includes(who)) || (state.party ?? []).includes(who);

/** 대기 자리 동료: 합류했지만 싸우는 자리(state.party)에 없는 동료(명단 순서). */
export const benchOf = (state) => Object.keys(state.roster ?? {}).filter((id) => id !== 'hero' && !(state.party ?? []).includes(id) && hasJoined(state, id));

/**
 * 싸우는 자리 ↔ 대기 자리. 주인공은 늘 싸우는 자리, 합류한 동료만 옮길 수 있다.
 * 싸우는 자리가 꽉 찼으면 넣을 수 없다(바뀌지 않음). 넣은 동료는 맨 뒤에.
 */
export function setFighting(state, who, fight) {
  if (who === 'hero' || !hasJoined(state, who)) return state;
  const inParty = state.party.includes(who);
  if (fight) {
    if (inParty || state.party.length >= MAX_ACTIVE) return state;
    return { ...state, party: [...state.party, who] };
  }
  if (!inParty) return state;
  // 옛 저장(flags.joined 이전): 대기로 보내기 전에 지금 파티 동료를 모두 합류 기록에 적는다 — 안 그러면 대기 자리에서 사라진다
  const joined = Array.isArray(state.flags?.joined) ? state.flags.joined : [];
  const add = state.party.filter((id) => id !== 'hero' && !joined.includes(id));
  const flags = add.length ? { ...state.flags, joined: [...joined, ...add] } : state.flags;
  return { ...state, party: state.party.filter((id) => id !== who), flags };
}

/** 새로 대기 자리로 들어온 동료(flags.newBench) — 메뉴 '동료' 단추에 표시하고, 동료 화면을 열면 지운다. */
export const newBenchOf = (state) => (Array.isArray(state.flags?.newBench) ? state.flags.newBench : []);

export function clearNewBench(state) {
  if (!newBenchOf(state).length) return state;
  return { ...state, flags: { ...state.flags, newBench: [] } };
}

/** 동료 합류. guest:true면 잠시 함께(flags.<who>Guest=true), 아니면 정식 합류(손님 표시 지움). */
export function joinParty(state, who, { guest = false, level = 1 } = {}) {
  // 싸우는 자리는 주인공 포함 4명(MAX_ACTIVE). 꽉 찼으면 새 동료는 대기 자리로(합류 기록 flags.joined로 대기 자리에 보인다) — 4장에서 동료가 다섯이 된다
  const party = state.party.includes(who) || state.party.length >= MAX_ACTIVE ? state.party : [...state.party, who];
  const cur = state.roster?.[who];
  const fresh = !hasJoined(state, who);
  // level: 처음 들어올 때의 레벨(4장 뉴턴·라이프니츠 = 주인공 − 2). 합류 전에 친밀도 선택지로 명단에 먼저 생긴 동료(addBond가 1레벨로 만듦)도
  // 처음 합류할 때 max(지금 레벨, 합류 레벨)로 올린다(친밀도·승수·경험치는 그대로). 이미 합류한 동료(다시 본 장면·손님이던 동료)는 그대로.
  const lv = Math.max(1, level);
  const roster = { ...state.roster, [who]: cur ? { ...cur, ...(fresh ? { level: Math.max(cur.level ?? 1, lv) } : {}) } : { level: lv, exp: 0, bond: 0 } };
  roster[who].bond ??= 0;
  const equip = state.equip?.[who] ? state.equip : { ...state.equip, [who]: { tool: null, book: null, charm: null } };
  const joined = Array.isArray(state.flags?.joined) ? state.flags.joined : [];
  const nb = newBenchOf(state);
  const toBench = fresh && !party.includes(who) && !nb.includes(who); // 처음 합류했는데 자리가 꽉 차 대기로
  const flags = { ...state.flags, [`${who}Guest`]: guest, joined: joined.includes(who) ? joined : [...joined, who], ...(toBench ? { newBench: [...nb, who] } : {}) };
  return { ...state, party, roster, equip, flags };
}

export function giveItem(state, itemId) {
  const bag = { ...state.bag, [itemId]: (state.bag?.[itemId] ?? 0) + 1 };
  const items = state.codex?.items ?? [];
  const codex = { ...state.codex, items: items.includes(itemId) ? items : [...items, itemId] };
  return { ...state, bag, codex };
}

/** 합동 기술을 익힌다(flags.combos에 한 번만). 옛 저장처럼 combos가 없으면 빈 것으로 본다. */
export function learnCombo(state, id) {
  const combos = Array.isArray(state.flags?.combos) ? state.flags.combos : [];
  if (combos.includes(id)) return state;
  return { ...state, flags: { ...state.flags, combos: [...combos, id] } };
}

/**
 * 합류 레벨: 도시 자료의 joinLevel[who](주인공 레벨에 더할 값, 4장 −2)가 있으면 주인공 레벨 + 그 값(최소 1), 없으면 1(1~3장 그대로).
 * 대본-자료 일치 시험 때문에 레벨은 장면 줄이 아니라 도시 자료에 둔다.
 */
export function joinLevelOf(state, who, city) {
  const d = city?.joinLevel?.[who];
  return d == null ? 1 : Math.max(1, (state.level ?? 1) + d);
}

/** 대사 줄 중 상태를 바꾸는 줄(join·give·combo)을 적용한다. 나머지는 그대로 돌려준다. city는 합류 레벨(joinLevel)용. */
export function applyLine(state, line, city = null) {
  if (line.join) return joinParty(state, line.join, { guest: !!line.guest, level: joinLevelOf(state, line.join, city) });
  // 하나뿐인 열쇠(모아 두는 물건)는 이미 있으면 다시 주지 않는다 — 장면을 다시 봐도 늘지 않게
  if (line.give) return ITEMS[line.give]?.kind === 'collectible' && (state.bag?.[line.give] ?? 0) > 0 ? state : giveItem(state, line.give);
  if (line.combo) return learnCombo(state, line.combo);
  return state;
}

const doneOf = (state) => (Array.isArray(state.flags?.quests) ? state.flags.quests : []);

export const questDone = (state, questId) => doneOf(state).includes(questId);

/**
 * 곁가지 임무를 마치고 보상(경험치·돈)을 준다. 한 번만 준다(두 번째 호출은 상태 그대로).
 * 경험치는 전투처럼 주인공과 합류한 동료(대기 자리 포함)가 함께 받는다. 물건 보상은 장면의 give 줄이 이미 준다.
 */
export function completeQuest(state, questId, quests) {
  const q = quests.find((x) => x.id === questId);
  if (!q || questDone(state, questId)) return state;
  const s = giveExp(state, q.reward?.exp ?? 0);
  return { ...s, money: state.money + (q.reward?.money ?? 0), flags: { ...state.flags, quests: [...doneOf(state), questId] } };
}

/** 경험치를 주인공과 합류한 동료 모두(싸우는 자리 + 대기 자리)가 같은 만큼 받는다(전투·임무·증명 퍼즐 보상).
 *  also: 전투에서 교대로 싸운 동료처럼 더 줄 동료. 주인공이 레벨을 올리면 능력치 포인트도 받는다. */
export function giveExp(state, exp, also = []) {
  const hero = gainExp(state, exp);
  const roster = { ...state.roster };
  for (const id of new Set([...(state.party ?? []), ...benchOf(state), ...also])) {
    if (id === 'hero' || !roster[id]) continue;
    const g = gainExp(roster[id], exp);
    roster[id] = { ...roster[id], level: g.level, exp: g.exp };
  }
  return { ...state, level: hero.level, exp: hero.exp, points: (state.points ?? 0) + heroLevelPoints(hero.levelsGained), roster };
}

/** 마지막 장면을 마친 임무(없으면 null). */
export const questEndingAt = (sceneId, quests) => quests.find((q) => q.steps.at(-1)?.scene === sceneId) ?? null;

/**
 * 져서 깨어날 쉼터의 도시: 지금 도시에 쉼터가 있으면 거기, 없으면 마지막으로 쉰 쉼터.
 * 쉼터 장소 id는 도시 자료의 rest(9장 베를린 하숙 식당 'diner'), 없으면 'inn'.
 */
export function wakeCity(city, place) {
  return city.places?.some((p) => p.id === (city.rest ?? 'inn')) ? city.id : (place?.inn ?? city.id);
}

/** 깨어나는 도시(wakeCity가 고른 도시 자료)의 쉼터 장소 이름 — 진 뒤 글이 실제 장소와 늘 같은 자료(rest)에서 오게 한다. 못 찾으면 '여관'. */
export function restPlaceName(city) {
  return city?.places?.find((p) => p.id === (city.rest ?? 'inn'))?.name ?? '여관';
}

/** 여관에서 쉬기: 진 표시를 지우고 이 여관을 '마지막 여관'으로 기억한다(집중력·영감은 전투마다 가득 차서 저장하지 않는다). */
export function restAtInn(state, cityId) {
  return { ...state, place: { ...state.place, inn: cityId }, flags: { ...state.flags, lastDefeat: false } };
}
