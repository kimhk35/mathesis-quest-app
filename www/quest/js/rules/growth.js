// 경험치·레벨·능력치·파생 수치 (순수 함수)
export const MAX_LEVEL = 30; // 9장부터 30(8장까지는 20). 1~19레벨의 셈은 그대로다
export const HERO_POINTS_PER_LEVEL = 3;
const STATS = ['curiosity', 'insight', 'grit', 'rigor'];

export const expToNext = (level) => 20 + 15 * level;

// 제네릭: {level, exp}만 다룬다. 가장 높은 레벨(MAX_LEVEL)에서는 경험치를 쌓지 않는다.
export function gainExp(unit, amount) {
  let { level, exp } = unit;
  let levelsGained = 0;
  if (level >= MAX_LEVEL) return { level: MAX_LEVEL, exp: 0, levelsGained: 0 };
  exp += Math.max(0, amount);
  while (level < MAX_LEVEL && exp >= expToNext(level)) {
    exp -= expToNext(level);
    level += 1;
    levelsGained += 1;
  }
  if (level >= MAX_LEVEL) exp = 0;
  return { level, exp, levelsGained };
}

// 주인공이 올린 레벨 수 -> 받을 능력치 포인트 (호출 쪽이 state.points에 더한다)
export const heroLevelPoints = (levelsGained) => HERO_POINTS_PER_LEVEL * levelsGained;

// 동료: companions.js의 growth(레벨당 증가량, 소수 허용). 누적 내림 차이라 나눠 올려도 결과가 같다.
export function applyGrowth(stats, growth, oldLevel, newLevel) {
  const out = { ...stats };
  for (const k of STATS) out[k] = (stats[k] ?? 0) + Math.floor((growth?.[k] ?? 0) * newLevel) - Math.floor((growth?.[k] ?? 0) * oldLevel);
  return out;
}

export function derived(stats, level, equipBonus = {}) {
  const s = (k) => (stats[k] ?? 0) + (equipBonus[k] ?? 0);
  return {
    maxFocus: 30 + 5 * s('grit') + 4 * level,
    maxInsp: 10 + 2 * s('insight') + level,
    power: s('insight') * 2 + level,
    guard: s('rigor') + Math.floor(level / 2),
  };
}

export function spendPoint(state, stat) {
  if (!STATS.includes(stat) || state.points <= 0) return state;
  return { ...state, points: state.points - 1, stats: { ...state.stats, [stat]: state.stats[stat] + 1 } };
}
