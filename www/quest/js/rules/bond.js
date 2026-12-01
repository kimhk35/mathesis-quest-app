// 친밀도 0~6(설계서 10.13: 친밀도 이야기 2·4·6). 값은 state.roster[who].bond에 둔다.
// 하트 5칸 시절의 옛 저장(0~5)도 그대로 읽힌다.
export const BOND_MAX = 6;
const clamp = (n) => Math.max(0, Math.min(BOND_MAX, n));

export const bondLevel = (state, who) => clamp(state.roster?.[who]?.bond ?? 0);

export function addBond(state, who, n) {
  const cur = state.roster?.[who] ?? { level: 1, exp: 0, bond: 0 };
  return { ...state, roster: { ...state.roster, [who]: { ...cur, bond: clamp((cur.bond ?? 0) + n) } } };
}

// 함께 이긴 전투(설계서 10.13, 사용자 결정 2026-10-27 「조금 쉽게」): 쓰러지지 않고 함께 이긴 동료는
// roster[id].wins가 1 오르고, 그 수가 SHARED_WIN_BONDS에 닿을 때 친밀도 +1. bonded = 친밀도가 실제로 오른 동료.
export const SHARED_WIN_BONDS = [3, 6];

export function addSharedWin(state, ids) {
  let s = state;
  const bonded = [];
  for (const id of ids) {
    if (id === 'hero' || !s.roster?.[id]) continue;
    const wins = (s.roster[id].wins ?? 0) + 1;
    s = { ...s, roster: { ...s.roster, [id]: { ...s.roster[id], wins } } };
    if (!SHARED_WIN_BONDS.includes(wins)) continue;
    const before = bondLevel(s, id);
    s = addBond(s, id, 1);
    if (bondLevel(s, id) > before) bonded.push(id);
  }
  return { state: s, bonded };
}
