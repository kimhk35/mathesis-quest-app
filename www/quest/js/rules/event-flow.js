// 사건 넘김 규칙(설계서 10.13, 대본 '사건' 표): 단계형 사건의 공통 대사 줄은 '하기'를 누를 때마다 한 줄씩 열린다.
// 난이도 줄(tiers)은 바로 앞 공통 줄과 함께 나오고 세지 않는다.

/** at({event:id} 줄) 뒤부터 {event:null} 앞까지, tiers 없는 대사 줄의 위치(장면 배열 번호) */
export function stepLines(lines, at) {
  const out = [];
  for (let i = at + 1; i < lines.length; i++) {
    const l = lines[i];
    if (l && 'event' in l && l.event == null) break;
    if (l?.text != null && !l.tiers) out.push(i);
  }
  return out;
}

/** 줄 i가 아직 '하기'를 기다리면 true. gate = {lines:number[], done:number} */
export function gated(gate, i) {
  if (!gate) return false;
  return gate.lines.indexOf(i) >= gate.done;
}

/**
 * '하기'로 막 열린 공통 줄까지 넘긴다. 그 앞에 아직 안 보인 난이도 줄이 있으면 함께 지나간다(누름 한 번 = 열린 줄 하나).
 * at() = 지금 보이는 줄 위치, step() = 한 줄 넘기기(talk.js의 step — 막힌 줄이면 제자리). 넘긴 횟수를 돌려준다.
 */
export function stepToOpened(gate, at, step, max = 50) {
  const target = gate?.lines[gate.done - 1];
  let n = 0;
  if (target == null) return n;
  while (n < max && at() < target) {
    const was = at();
    step();
    n += 1;
    if (at() === was) break; // 막혔거나 화면을 떠남
  }
  return n;
}
