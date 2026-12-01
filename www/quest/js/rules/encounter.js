// 전투 만남 고르기 — 순수 함수(무작위는 rnd로 받아 시험에서 고정할 수 있다).
// 도시 자료의 encounters(전투 종류 → 괴물 세트들)와 encounterRules(세트가 열리는 조건)를 읽는다.
import { questDone, hasSeen } from './story.js';
import { hasItem } from './bag.js';

/** 지금 열린 세트 번호들(조건이 없는 세트는 늘 열림). */
export function openSets(state, city, kind) {
  const sets = city.encounters?.[kind] ?? [];
  const rules = city.encounterRules?.[kind] ?? {};
  return sets.map((_, i) => i).filter((i) => (rules[i]?.quests ?? []).every((q) => questDone(state, q)));
}

/**
 * 이번 전투의 괴물 세트.
 * - boss: 도시의 보스 한 마리.
 * - rules.first(장면 id)가 있고 그 장면을 아직 안 봤으면 늘 0번 세트(9장 티어가르텐 숲의 첫 전투 = 톱니 조각 하나).
 * - 열린 세트 가운데, firstWin 물건을 아직 안 가진 세트가 있으면 그 세트를 꼭 내고 gift로 그 물건을 알린다
 *   (이기면 받는다 — 다섯째 성문 만남의 시 조각). 없으면 열린 세트 중 무작위.
 * @returns {{enemies: string[], set: number, gift: string|null}}
 */
export function pickEncounter(state, city, kind, rnd = Math.random) {
  if (kind === 'boss') return { enemies: [city.boss], set: 0, gift: null };
  const sets = city.encounters?.[kind] ?? [];
  if (!sets.length) return { enemies: [], set: 0, gift: null };
  const rules = city.encounterRules?.[kind] ?? {};
  if (rules.first && !hasSeen(state, rules.first)) return { enemies: sets[0], set: 0, gift: null };
  const open = openSets(state, city, kind);
  const first = open.find((i) => rules[i]?.firstWin && !hasItem(state, rules[i].firstWin));
  if (first != null) return { enemies: sets[first], set: first, gift: rules[first].firstWin };
  const pool = open.length ? open : [0];
  const i = pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))];
  return { enemies: sets[i], set: i, gift: null };
}
