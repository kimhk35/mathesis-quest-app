// 「더 넓게」(대본 02-시라쿠사 sandkid-1): '더 넓게'를 누를 때마다 화면이 한 단계 물러난다 —
// 모래 한 줌(ev-sand-handful, 장면의 〔그림〕) → 바닷가(ev-beach) → 시칠리아(ev-sicily) → 온 우주(ev-cosmos).
// 1장 「더 넓은 자리로」(zoom-out.js)와 같은 틀: 지금 그림은 다음 그림 속 제자리(at)로 작아지며 사라지고, 다음 그림이 겹쳐 떠오른다.
// 수의 이름표(UI.events['sand-zoom'].tags)가 걸음마다 바뀐다: 수만 알 → 수억의 수억 알 → 셀 수 없을 만큼? → 10⁶³ 알보다 적다.
import { zoomMaker } from './zoom-out.js';

export const SAND_STEPS = [
  { art: 'ev-sand-handful', cx: 0.5 },
  { art: 'ev-beach', at: [50, 66], cx: 0.55 }, // 물결 너머 마른 모래밭(그림 x 45~55%, y 62~70%)
  { art: 'ev-sicily', at: [80, 56], cx: 0.62 }, // 섬 동남쪽 바닷가의 시라쿠사(그림 x 75~85%, y 50~58%)
  { art: 'ev-cosmos', at: [47, 71], cx: 0.5 }, // 하늘 아래 수평선의 바다(그림 x 40~55%, y 69~74%)
];

export const make = zoomMaker(SAND_STEPS, (T) => T.tags);
