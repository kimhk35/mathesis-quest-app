// 끝 화면(10장 할레 dawn-library 끝의 {ending:true})의 순수한 부분 — 화면은 ui/ending.js.
// 끝을 본 표시는 따로 두지 않는다: 결말 장면 dawn-library를 본 것(flags.seen)이 곧 '끝을 봄'이다(옛 저장 1~9장은 그대로 아님).

export const ENDING_SCENE = 'dawn-library';
/** 네 칸(대본 '끝 화면' 1~4): 모두 빛나는 지도 · 만든 이·출처 · MATHESIS로 가는 문 · 지도로 돌아가기 */
export const ENDING_PANELS = ['map', 'credits', 'door', 'back'];

export function endingSeen(state) {
  const seen = state?.flags?.seen;
  return Array.isArray(seen) && seen.includes(ENDING_SCENE);
}

/** 다음 칸 번호(0부터). 마지막 칸에서는 그대로 */
export const nextPanel = (k) => Math.min(k + 1, ENDING_PANELS.length - 1);
