// 시간 지도 칸이 열렸는지 — 순수 함수.
// node.open === true면 늘 열림, node.openWhen(장면 id 목록)이면 그 장면을 모두 봤을 때 열림, 둘 다 없으면 닫힘.
export function nodeOpen(state, node) {
  if (node.open === true) return true;
  if (!Array.isArray(node.openWhen)) return false;
  const seen = Array.isArray(state?.flags?.seen) ? state.flags.seen : [];
  return node.openWhen.every((id) => seen.includes(id));
}

// 아직 열리지 않았지만 빛나는 칸 — node.glowWhen(장면 id 목록)을 모두 봤을 때(예: 3장을 마치면 유럽의 첫 점). 들어갈 수는 없다.
export function nodeGlow(state, node) {
  if (nodeOpen(state, node) || !Array.isArray(node.glowWhen)) return false;
  const seen = Array.isArray(state?.flags?.seen) ? state.flags.seen : [];
  return node.glowWhen.every((id) => seen.includes(id));
}
