// 도시 장면 열림 조건(트리거) 판정 — 순수 함수.
// 트리거 형식은 data/cities/elea.js 의 triggers 설명 참고. 도시별 목록(city.triggers)을 반드시 넘긴다.
import { bondLevel } from './bond.js';
import { hasItem } from './bag.js';

const seenOf = (state) => (Array.isArray(state.flags?.seen) ? state.flags.seen : []);
const proofsOf = (state) => (Array.isArray(state.flags?.proofs) ? state.flags.proofs : []);
const lastFoughtOf = (state) => (Array.isArray(state.flags?.lastFought) ? state.flags.lastFought : []);

// where: 'enter' | 'win:gate' 같은 사건 | 장소 id('school')
const eventKey = (where) => (where === 'enter' || where.includes(':') ? where : `place:${where}`);

function ok(state, t, seen) {
  if (t.once && t.scene && seen.includes(t.scene)) return false;
  if (t.after && !t.after.every((id) => seen.includes(id))) return false;
  if (t.until && seen.includes(t.until)) return false;
  if (t.bond && !Object.entries(t.bond).every(([who, n]) => bondLevel(state, who) >= n)) return false;
  if (t.items && !t.items.every((id) => hasItem(state, id))) return false;
  if (t.unsolved && proofsOf(state).includes(t.unsolved)) return false;
  // party: 지금 싸우는 자리(state.party)에 모두 있을 때만(4장 rival-talk)
  if (t.party && !t.party.every((id) => (state.party ?? []).includes(id))) return false;
  // fought / notFought: 방금 끝난 전투(flags.lastFought)에서 그 동료가 싸웠을 때만 / 싸우지 않았을 때만(4장 보스 뒤 ghost-madhava·ghost-series)
  if (t.fought && !lastFoughtOf(state).includes(t.fought)) return false;
  if (t.notFought && lastFoughtOf(state).includes(t.notFought)) return false;
  return true;
}

/** 조건이 맞는 첫 트리거(없으면 null). scene이 null이고 then만 있는 트리거도 돌려준다. */
export function pickTrigger(state, where, triggers) {
  const on = eventKey(where);
  const seen = seenOf(state);
  return triggers.find((t) => t.on === on && ok(state, t, seen)) ?? null;
}

/** 조건이 맞는 트리거 모두(차례대로). 첫 것이 pickTrigger와 같다. */
export function matchTriggers(state, where, triggers) {
  const on = eventKey(where);
  const seen = seenOf(state);
  return triggers.filter((t) => t.on === on && ok(state, t, seen));
}

/**
 * 인장 표시: 'mark'(인장에 '!') | 'bonus'(이름표에 '덤') | null.
 * mark:true면 늘 '!', mark:{tiers}면 그 난이도에서만 '!'. 그 밖의 난이도에서 bonus:true면 '덤'.
 * (곁가지 임무 단계의 '!'는 도시 화면이 임무 자료로 따로 정한다.)
 */
export function markOf(trigger, tier) {
  if (!trigger) return null;
  const m = trigger.mark;
  if (m === true || (m && Array.isArray(m.tiers) && m.tiers.includes(tier))) return 'mark';
  return trigger.bonus ? 'bonus' : null;
}
