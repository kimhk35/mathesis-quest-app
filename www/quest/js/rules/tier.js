// 난이도 4단계: 깊이의 차이일 뿐 벌이 아니다. 글은 data/ui-text.js 에 있다.
import { UI } from '../data/ui-text.js';

export const TIERS = UI.tier.list.map((t) => ({ ...t }));
const IDS = TIERS.map((t) => t.id);

export function tierOf(state) {
  const t = state?.settings?.tier;
  return IDS.includes(t) ? t : 'adult';
}

export function showsLine(line, tier) {
  return !line?.tiers || line.tiers.includes(tier);
}

export function tierText(value, tier) {
  if (typeof value === 'string') return value;
  return value?.[tier] ?? value?.adult ?? '';
}

export function foeScale(state) {
  const t = tierOf(state);
  if (state?.settings?.easy || t === 'middle') return { focus: 0.5, power: 1 };
  if (t === 'univ') return { focus: 1.3, power: 1.15 };
  return { focus: 1, power: 1 };
}
