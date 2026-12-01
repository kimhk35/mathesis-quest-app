// 가방·장비·상점 (순수 함수, 입력 상태는 바꾸지 않는다)
import { ITEMS } from '../data/items.js';

const SLOT_OF = { tool: 'tool', book: 'book', charm: 'charm' };
const ZERO = () => ({ curiosity: 0, insight: 0, grit: 0, rigor: 0 });

function bagWith(bag, id, delta) {
  const b = { ...bag };
  const n = (b[id] ?? 0) + delta;
  if (n > 0) b[id] = n; else delete b[id];
  return b;
}

// 값은 0 이상의 유한한 수여야 한다(팔지 않는 물건은 price:null → 'price').
export function buy(state, itemId, price) {
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return { ok: false, state, reason: 'price' };
  if (state.money < price) return { ok: false, state, reason: 'money' };
  return { ok: true, state: { ...state, money: state.money - price, bag: bagWith(state.bag, itemId, 1) } };
}

export function equip(state, who, itemId, items = ITEMS) {
  const slot = SLOT_OF[items[itemId]?.kind];
  const cur = state.equip?.[who];
  if (!slot || !cur) return { ok: false, state, reason: 'slot' };
  if ((state.bag[itemId] ?? 0) < 1) return { ok: false, state, reason: 'missing' };
  let bag = bagWith(state.bag, itemId, -1);
  if (cur[slot]) bag = bagWith(bag, cur[slot], 1);
  return { ok: true, state: { ...state, bag, equip: { ...state.equip, [who]: { ...cur, [slot]: itemId } } } };
}

/** 장비 칸을 비우고 그 물건을 가방으로 되돌린다. */
export function unequip(state, who, slot) {
  const cur = state.equip?.[who];
  if (!cur || !(slot in cur) || !cur[slot]) return { ok: false, state, reason: 'slot' };
  return { ok: true, state: { ...state, bag: bagWith(state.bag, cur[slot], 1), equip: { ...state.equip, [who]: { ...cur, [slot]: null } } } };
}

// 효과만 돌려주고 가방에서 하나 뺀다. 실제 적용은 호출 쪽(전투·메뉴)이 한다.
export function useItem(state, itemId, items = ITEMS) {
  const it = items[itemId];
  if (!it || it.kind !== 'use' || (state.bag[itemId] ?? 0) < 1) return { ok: false, state, reason: 'missing' };
  return { ok: true, state: { ...state, bag: bagWith(state.bag, itemId, -1) }, effect: { ...it.heal } };
}

/** 이 물건을 가졌는지: 가방에 있거나, 한 번이라도 얻어 도감에 적혔으면(다 써도) 가진 것으로 본다. */
export const hasItem = (state, id) => (state.bag?.[id] ?? 0) > 0 || (Array.isArray(state.codex?.items) && state.codex.items.includes(id));

export function equipBonus(state, who, items = ITEMS) {
  const total = ZERO();
  for (const id of Object.values(state.equip?.[who] ?? {})) {
    for (const [k, v] of Object.entries(items[id]?.bonus ?? {})) total[k] += v;
  }
  return total;
}
