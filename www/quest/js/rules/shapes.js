// 2장 사건 「원 조이기」(polygon-squeeze)·「삼각형 채우기」(triangle-fill)의 꼭짓점 계산 — 순수 함수(화면 없음).
// 화면은 이 점들로 그린 금박 그림(fx-gold-leaf)을 CSS clip-path로 잘라 얹는다(코드로 선·도형을 그리지 않는다).
// 좌표는 화면 쪽(y가 아래로 커짐)이다.

/**
 * 정n각형의 꼭짓점. inscribed면 꼭짓점이 원(중심 cx,cy, 반지름 r) 위에 있고,
 * 아니면 변이 원에 접한다(꼭짓점 반지름 r / cos(π/n)). 첫 꼭짓점은 위쪽(각 −π/2).
 * @returns {[number, number][]}
 */
export function regularPolygon(n, cx, cy, r, inscribed) {
  const R = inscribed ? r : r / Math.cos(Math.PI / n);
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  });
}

// 포물선 y = 1 − x²(x ∈ [−1, 1])의 점을 0~1 상자로: u = (x + 1)/2, v = 1 − y(화면 아래쪽이 1)
const norm = (x) => [(x + 1) / 2, x * x];

/**
 * 『포물선의 구적』 방식으로 활꼴에 넣는 삼각형. level 0 = (−1,0),(0,1),(1,0) 하나,
 * level k = 2ᵏ개 — 폭 2^(1−k)인 틈마다 양 끝과 그 현의 x 중점에서의 포물선 위 점. 넓이 합은 level마다 1/4배.
 * 좌표는 0~1 상자로 정규화(가로 2 : 세로 1을 늘인 것이므로 화면에서는 2:1 상자에 얹는다).
 * @returns {[number, number][][]}
 */
export function parabolaTriangles(level) {
  const n = 2 ** level;
  const w = 2 / n;
  return Array.from({ length: n }, (_, i) => {
    const a = -1 + i * w;
    return [norm(a), norm(a + w / 2), norm(a + w)];
  });
}

/** 활꼴(포물선 호 + 밑현)의 테두리 점(0~1 상자): 호를 segments 마디로 */
export function parabolaSegment(segments = 96) {
  return Array.from({ length: segments + 1 }, (_, i) => norm(-1 + (2 * i) / segments));
}

/**
 * 볼록 다각형을 안쪽으로 d만큼 들인 다각형(변마다 평행하게 d). sx·sy = 실제 가로·세로 배율
 * (0~1 상자가 화면에서 2:1이면 sx = 2, sy = 1 — 들이는 너비가 화면에서 고르게).
 */
export function insetPolygon(points, d, sx = 1, sy = 1) {
  const P = points.map(([x, y]) => [x * sx, y * sy]);
  const n = P.length;
  let s = 0; // 도는 방향(넓이 부호)
  for (let i = 0; i < n; i++) { const p = P[i]; const q = P[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; }
  const sign = s > 0 ? 1 : -1;
  const inward = (p, q) => { const dx = q[0] - p[0]; const dy = q[1] - p[1]; const L = Math.hypot(dx, dy) || 1; return [(-dy / L) * sign, (dx / L) * sign]; };
  return P.map((v, i) => {
    const n1 = inward(P[(i - 1 + n) % n], v);
    const n2 = inward(v, P[(i + 1) % n]);
    const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [(v[0] + (n1[0] + n2[0]) * k) / sx, (v[1] + (n1[1] + n2[1]) * k) / sy];
  });
}

const pct = (v) => `${+(v * 100).toFixed(3)}%`;
const pts = (points) => points.map(([x, y]) => `${pct(x)} ${pct(y)}`).join(', ');

/** CSS clip-path `polygon(…)` 글(0~1 좌표 → 백분율) */
export const polygonClip = (points) => `polygon(${pts(points)})`;

/** 두 겹 테두리를 한 장으로: 바깥 고리 − 안 고리(evenodd). 각 고리는 처음 점으로 닫는다. */
export const bandClip = (outer, inner) => `polygon(evenodd, ${pts([...outer, outer[0], ...inner, inner[0]])})`;

/** 얇은 금박 원(고리): 중심 (cx,cy), 바깥 반지름 rOut, 안 반지름 rIn, 점 n개씩 */
export const ringClip = (cx, cy, rOut, rIn, n = 192) => bandClip(regularPolygon(n, cx, cy, rOut, true), regularPolygon(n, cx, cy, rIn, true));

// ── 3장 사건 「더했다 뺐다」(alt-sum)·「꼬리 보정」(tail-fix): 마다바–라이프니츠 급수의 부분합을 놋쇠 눈금판 그림(ev-alt-scale, 1536×1024)에 옮긴다.
// 그림의 가운데 금 눈금(x ≈ 775px = 50.46%)이 π/4, 그린 잔눈금 하나(≈17.3px = 1.126%)를 값 0.01로 읽는다(눈금은 가운데에서 양쪽 ±480px쯤 이어진다).
export const SCALE = { cx: 50.46, tick: 1.126, left: 19.5, right: 81.5 }; // %, 잔눈금 하나의 폭(%), 눈금이 이어지는 왼·오른 끝(%)

/** S_n = 1 − 1/3 + 1/5 − … (n항까지의 부분합) */
export function altSum(n) {
  let s = 0;
  for (let i = 1; i <= n; i++) s += (i % 2 ? 1 : -1) / (2 * i - 1);
  return s;
}

/** 나머지(꼬리) 보정: S_n에 더하면 π/4에 거의 붙는다 — (−1)ⁿ·n/(4n²+1) (n = 5 → −5/101) */
export function tailFix(n) {
  return (n % 2 ? -1 : 1) * n / (4 * n * n + 1);
}

/** 값 v가 눈금판 그림에서 놓이는 가로 자리(그림 폭의 %) */
export function scaleX(v) {
  return SCALE.cx + (v - Math.PI / 4) * 100 * SCALE.tick;
}

// ── 4장 사건 「한순간의 빠르기」(instant-speed): 비탈 홈 그림(ev-speed-board, 1536×1024) 위를 구르는 공(brass-ball).
// 거리 s = t²(대본 근거 메모). t = 1부터 h초 동안 잰 평균 빠르기 = ((1 + h)² − 1)/h = 2 + h → h = 1, 0.1, 0.01 이면 3, 2.1, 2.01.
// 그린 홈의 가운데 결(밝은 띠): 위 끝 (330, 206)px ~ 아래 끝 (1400, 634)px — 거의 곧은 줄(잰 점 x 350·600·900·1200·1380에서 ±3px).
// 홈 전체 길이를 거리 sMax(= 4.6)로 읽는다: t = 1 → 홈의 21.7%, t = 2 → 87%(아래 끝 받침 앞에서 멈춤).
export const SLOPE = { from: [21.484, 20.117], to: [91.146, 61.914], sMax: 4.6 }; // 그림 %(가로, 세로)

/** t = 1부터 h초 동안의 평균 빠르기((1 + h)² − 1)/h(= 2 + h) */
export function avgSpeed(h) {
  return ((1 + h) ** 2 - 1) / h;
}

/** 시각 t(초, 0 ≤ t ≤ 2.14)에 공이 닿는 홈 위의 자리(그림 %): 거리 t²를 홈 길이 sMax에 비례해 옮긴다 */
export function slopePos(t) {
  const f = Math.min(1, Math.max(0, (t * t) / SLOPE.sMax));
  return { x: SLOPE.from[0] + (SLOPE.to[0] - SLOPE.from[0]) * f, y: SLOPE.from[1] + (SLOPE.to[1] - SLOPE.from[1]) * f };
}

// ── 4장 사건 「동전 더미 밀기」(coin-slide): 탁자 그림(ev-coin-table, 1536×1024) 위에 은화 조각(coin-side, 1024² 정사각 판)을 쌓는다.
// 탁자 윗면은 그림 y 57~88%, 비어 있는 곳은 x 15~87%(왼쪽 책·잉크병, 오른쪽 촛대 사이). PC 대화 상자가 그림 y 74% 아래를 덮고
// 오른쪽 아래에 사건 단추가 뜨므로, 두 더미는 탁자 뒤쪽(아래 끝 y 68.5%)의 x 34%·54%에 선다.
// 동전 판 안에서 그린 은화는 y 31~69%(아래 끝 69%), 옆면(두께)은 판 높이의 6.3% — 한 닢 위로 올라갈 때마다 판 높이의 5.8%(그림 높이 0.875%)씩 쌓는다.
export const COINS = { n: 10, w: 10, xs: [34, 54], base: 68.5, step: 0.875, bottom: 69, top: 31, shear: [0, 0.38, 0.6], lit: 6 };

/** 더미 stack(0 왼쪽 곧은 더미, 1 오른쪽 미는 더미)의 i번째(0 = 맨 아래) 동전 — 그린 은화 아래 끝 가운데의 자리(그림 %).
 *  pushes = 오른쪽 더미를 민 횟수(0·1·2): 한 닢 올라갈 때마다 COINS.shear[pushes]%씩 오른쪽으로 비켜 선다. */
export function coinPos(stack, i, pushes = 0) {
  const lean = stack === 1 ? COINS.shear[Math.min(pushes, COINS.shear.length - 1)] : 0;
  return { x: COINS.xs[stack] + i * lean, y: COINS.base - i * COINS.step };
}

// ── 4장 사건 「같은 산의 두 길」(two-paths): 산 그림(ev-two-paths, 1536×1024) 위 두 길을 빈 카드(card-blank)가 오른다. 자리는 카드의 아래 끝 가운데(그림 %).
// 왼쪽 길(뉴턴의 o): 그린 길을 따라 (39.3, 59.5) → (44.1, 41.2)에서 숲으로 사라진다 — 거기서 꼭대기 왼쪽으로 곧장 오른다.
// 오른쪽 길(라이프니츠의 dx): 그린 지그재그 길 (62.3, 61.4) → 꼭대기 바위 밑 (51.9, 19.8). 시작은 길 아래쪽이되 PC 대화 상자·사건 단추(그림 y 66% 아래)와
// 폰 화면(그림 폭의 약 38%, 가운데 50%) 안에 오게 고른 자리.
// 꼭대기 빈 금박 판: 그림 x 49.5~53%, y 12.9~16.2%. 두 카드는 판 양옆(바위 위 y 19%)에 선다. 첫 누름은 중턱(stop)까지, 둘째 누름은 꼭대기까지.
export const PATHS = {
  left: { pts: [[39.3, 59.5], [40.2, 55.6], [43.2, 51.7], [43.2, 46.5], [44.1, 41.2], [45.4, 31], [46.4, 23.5], [47.2, 19]], stop: 3 },
  right: { pts: [[62.3, 61.4], [59.3, 56.9], [57.1, 50.4], [55.4, 45.2], [51.9, 42.5], [53.6, 38.6], [55.4, 34.7], [51.9, 29.5], [50.2, 25.6], [51, 21.7], [55.6, 19]], stop: 2 },
  plate: { x: 51.3, y: 14.55, l: 49.5, r: 53, t: 12.9, b: 16.2 },
  card: 6, // 카드 판의 폭(그림 폭의 %) — 판 안 그린 카드는 가로 18.9~81%, 세로 5.6~92.9%
};

/** 두 길 카드가 단계 n(0 = 시작, 1 = 중턱, 2 = 꼭대기)에 설 자리와, 그 앞 단계에서 거기까지 지나는 길 위의 점들(그림 %) */
export function pathStep(side, n) {
  const p = PATHS[side];
  const at = [0, p.stop, p.pts.length - 1][Math.min(Math.max(n, 0), 2)];
  const from = [0, 0, p.stop][Math.min(Math.max(n, 0), 2)];
  const way = p.pts.slice(from, at + 1).map(([x, y]) => ({ x, y }));
  return { x: p.pts[at][0], y: p.pts[at][1], way };
}

// ── 4장 사건 「글자 세기」(letter-count): 역참 탁자 그림(ev-letter-cards, 1536×1024). 뉴턴의 글자 수수께끼 — 대본 그대로(라틴어 문장과 대조하지 않는다).
// 열여섯 묶음(æ는 한 글자, 봉인 줄에는 ae로 적힘). 글자 수 합 79.
export const LETTER_GROUPS = ['6a', 'cc', 'd', 'æ', '13e', 'ff', '7i', '3l', '9n', '4o', '4q', 'rr', '4s', '8t', '12u', 'x'];
// 탁자의 빈 곳: 그림 x 37~80%(왼쪽 편지 ~36%, 오른쪽 깃펜 82%~), y 44~75%. PC 대화 상자가 y 74% 아래를 덮는다.
// 묶인 카드는 여덟 장씩 두 줄(가운데 x 56%, 칸 4.6%) — 편지(오른쪽 끝 x 36%)를 비키고, 폰 화면(그림 폭의 약 43%, 카메라 .56)에도 다 들어온다.
// 흩어진 더미는 그 아래(y 65~68.6%, 기운 카드도 PC 대화 상자 위).
// 자리는 카드 판의 가운데(그림 %), 카드 판 폭 LETTER.card(그림 폭의 %).
export const LETTER = { card: 6.6, cols: 8, gap: 4.6, rows: [48, 57.5], cx: 56 };
// 흩어진 카드(시작): 묶음 순서대로 [x, y, 기울기°] — 네 줄로 고르게 흩되(이웃 줄은 엇갈려) 서로 글자를 가리지 않게
const PILE = [[40.9, 60.4, -12], [64.0, 48.5, 9], [45.6, 67.8, -6], [40.2, 47.6, 14], [60.7, 55.1, -9], [61.5, 67.7, 7], [43.9, 54.2, -15], [56.8, 61.5, 11],
  [48.3, 47.5, -4], [53.6, 67.9, 16], [52.1, 54.7, -10], [48.6, 60.4, 6], [56.0, 48.3, -13], [68.9, 54.3, 10], [64.2, 61.5, -7], [71.4, 47.9, 6]];

/** i번째 묶음 카드의 자리(그림 %): grouped면 두 줄 봉인 칸, 아니면 흩어진 더미 */
export function letterPos(i, grouped) {
  if (!grouped) { const [x, y, rot] = PILE[i]; return { x, y, rot }; }
  const r = Math.floor(i / LETTER.cols);
  const c = i % LETTER.cols;
  return { x: +(LETTER.cx + (c - (LETTER.cols - 1) / 2) * LETTER.gap).toFixed(3), y: LETTER.rows[r], rot: 0 };
}

/** 묶음 글자(앞의 수를 뗀 글자 하나: '6a' → 'a', 'cc' → 'c', 'æ' → 'æ')와 그 글자 수 */
export function letterOf(g) {
  const m = /^(\d*)(\D)\2*$/u.exec(g);
  const ch = m[2];
  return { ch, n: m[1] ? Number(m[1]) : [...g].length };
}

// ── 4장 사건 「상자 접기」(box-fold): 양철장이 작업대(ev-tin-box, 1536×1024). 한 변 12치 양철판 네 귀퉁이를 x치씩 잘라 접은 뚜껑 없는 상자.
/** 담기는 양 V = x(12 − 2x)² — 1치 100, 2치 128, 3치 108(대본과 같음) */
export function boxVolume(x) {
  return x * (12 - 2 * x) ** 2;
}
// 작업대의 빈 곳: 그림 x 30~70%, 윗면 y 46~77%(앞 끝). 조각(1024² 정사각 판, 폭 BOX.w%)은 그린 것의 아래 끝(판 세로 %)이 BOX.base에 오게 선다.
// 판 안 그린 것의 아래 끝: tin-sheet 88.1%, tin-box-1 65.2%, -2 75.3%, -3 83.2%. 위 끝: 11.6, 31.4, 23.1, 12.8%.
export const BOX = { x: 50, base: 70, w: 24, art: ['tin-sheet', 'tin-box-1', 'tin-box-2', 'tin-box-3'], bottom: [88.1, 65.2, 75.3, 83.2], top: [11.6, 31.4, 23.1, 12.8] };

// ── 4장 사건 「유령이 사라지는 순간」(ghost-vanish): 깊은 밤 서재 책상(ev-ghost-calc, 1536×1024). 책상 윗면의 빈 곳: 그림 x 25~70%, y 42~72%
// (왼쪽 촛대·잉크병 ~24%, 오른쪽 종이 더미 70%~). PC 대화 상자가 y 74% 아래를 덮는다.
// 셈 카드(card-blank, 1024² 판 — 그린 카드는 가로 18.9~81%, 세로 5.6~92.9%) 셋이 책상 위 한 줄로 놓인다. 자리 = 카드 판의 아래 끝 가운데(판의 93%).
// 유령(mon-infinitesimal-ghost, 1024² 판 — 그린 것은 가로 18~85%, 세로 2~95%)은 카드 사이 뒤에서 떠오른다. 자리 = 판의 아래 끝 가운데(판의 95%).
// 폰 화면(그림 폭의 약 38%, 카메라 .5)에 카드 셋과 유령이 다 들어온다(카드 x 35.6~64.4%, 유령 x 42.6~57.4%).
export const GHOST = { cards: [39.5, 50, 60.5], base: 67, card: 11, ghost: { x: 50, base: 59, w: 22 } };

// ── 5장 사건 「넘지 않는 벽」(wall-stack): 바젤의 부분합 1 + 1/4 + 1/9 + … (대본 05-상트페테르부르크 eul-1)
/** baselPartial(n) = Σ_{k=1..n} 1/k² — 1, 1.25, 1.3611…, 1.4236… (늘 2보다 작고 π²/6 = 1.6449…에 다가간다) */
export function baselPartial(n) {
  let s = 0;
  for (let k = n; k >= 1; k--) s += 1 / (k * k); // 작은 것부터 더해 반올림 오차를 줄인다
  return s;
}
// 벽 그림(ev-square-wall, 1536×1024): 위쪽 금테 가로줄(그림 y 20~25.5%)이 '2'의 틀. 탁자 윗면(y 79%~)은 PC 대화 상자(y 74% 아래)에 덮이므로
// 네모들은 벽에 붙여 아래 끝 y 71%에서 쌓는다. 높이 2칸 = 71 − 25.6 → 한 칸(넓이 1인 네모의 한 변) = 22.7%(그림 높이) = 15.13%(그림 폭).
// 쌓는 법(정직한 그림): 폭 1칸 기둥 안에 줄 j(높이 1/2^j)마다 한 변 1/2^j ~ 1/2^(j+1)인 네모를 나란히 놓는다 — 한 줄의 폭은 1을 넘지 않고
// 줄 높이의 합 1 + 1/2 + 1/4 + … 은 2를 넘지 않으니, 아무리 쌓아도 금테(높이 2)를 넘지 않는다. 세 번 누르면: 1 / 1/2·1/3(둘째 줄) / 1/4(셋째 줄).
// 네모 조각(square-tile, 1024² 판): 그린 네모는 판의 가로 14.2~85.7%, 세로 15.7~83.6%.
export const WALL = { x: 50, base: 71, top: 25.6, art: 'square-tile', paint: [0.142, 0.157, 0.857, 0.836] };
WALL.unitH = (WALL.base - WALL.top) / 2; // 그림 높이 %
WALL.unitW = (WALL.unitH * 1024) / 1536; // 그림 폭 %

/** k번째(1부터) 네모(넓이 1/k², 한 변 1/k칸)의 자리 — 그린 네모의 왼쪽 위 모서리와 한 변(그림 %: 가로 w, 세로 h) */
export function wallSquare(k) {
  const j = Math.floor(Math.log2(k)); // 줄: 한 변 1/2^j ~ 1/2^(j+1)
  let left = 0;
  for (let i = 2 ** j; i < k; i++) left += 1 / i; // 같은 줄에서 앞의 네모 폭
  const rowBottom = 2 - 2 / 2 ** j; // 그 줄의 바닥 높이(칸): 0, 1, 1.5, 1.75 …
  const side = 1 / k;
  const x0 = WALL.x - WALL.unitW / 2;
  return {
    x: +(x0 + left * WALL.unitW).toFixed(4),
    y: +(WALL.base - (rowBottom + side) * WALL.unitH).toFixed(4),
    w: +(side * WALL.unitW).toFixed(4),
    h: +(side * WALL.unitH).toFixed(4),
  };
}

// ── 5장 사건 「사인 곡선의 구슬」(sine-beads): 밤의 서재 종이(ev-sine-beads, 1536×1024)에 그린 물결과 바닥줄(그림 y 412px = 40.23%).
// 물결이 바닥줄에 닿는 자리는 그림에서 쟀다(닿는 곳 양옆 곡선을 곧은 줄로 맞춰 바닥줄과 만나는 x, px):
//   355.5 · 456.8 · 537.3 · 637.7 · 720.2 · 817.2 · 897.4 · 993.3 · 1069.8 · 1167.4 (오르며 닿는 곳: 355.5·537.3·720.2·897.4·1069.8)
// sin은 0에서 오르며 바닥줄을 지나므로 0 = 가운데에 가까운 오르는 자리 720.2px. 그린 물결이라 반 주기가 80~100px로 조금 고르지 않다 — 구슬은 그린 자리에 꿴다.
// SINE_ZEROS[n] = n·π 자리의 x(그림 %), n = −3 … 3. ends = 양 끝 '…' 금박 자리(±4π에 닿는 곳).
export const SINE_ZEROS = { '-3': 29.74, '-2': 34.98, '-1': 41.52, 0: 46.89, 1: 53.2, 2: 58.42, 3: 64.67 };
export const SINE = { y: 40.23, ends: [23.15, 69.65], bead: 3.4, paint: [0.161, 0.15, 0.835, 0.828] };
/** 누름 n(1·2·3)에 꿰는 구슬 자리(π의 배수): 0 / ±1 / ±2·±3 */
export const SINE_STEPS = [[0], [-1, 1], [-2, 2, -3, 3]];

// ── 5장 사건 「이름 부르기」(name-call): 깊은 밤 서재(ev-name-gold, 1536×1024). 가운데 바닥(그림 x 30~70%, y 55~75%)이 비어 있다.
// 보스(mon-nameless-sum, 1536×1024 판 — 그린 것은 가로 21.8~79.4%, 세로 3.6~95.4%)는 가운데에 서고(그린 아래 끝 y 64%),
// 그 앞을 숫자 띠(scroll-strip, 1536×1024 판 — 그린 띠는 가로 5.5~95.3%, 세로 37.5~58.6%, 오른쪽 끝이 말린 두루마리)가 가로지른다.
// 띠는 처음엔 왼쪽이 말려 들어간 채(오른쪽 START만 보임) — 첫 누름에 왼쪽으로 다 풀린다(같은 그림을 clip-path로 드러냄).
// 금박 'π²/6'(fx-gold-leaf를 글자 모양으로 자름)은 위에서 내려와 보스 머리 위(hover)에 멈췄다가, 셋째 누름에 띠 위(land)에 내려앉는다.
export const NAME = {
  boss: { x: 50, base: 64, h: 44, paint: [0.218, 0.036, 0.794, 0.954] },
  strip: { x: 50, y: 53.5, w: 54, paint: [0.055, 0.375, 0.953, 0.586], start: 0.42 },
  gold: { x: 50, from: 4, hover: 17, land: 53.5 },
  digits: [0.64, 0.5], // 숫자 글의 가운데(띠 판 가로 비율): 처음(풀린 오른쪽 부분) · 다 풀린 뒤
};

// ── 5장 사건 「불어나는 저금통」(piggy-bank): 야코프 베르누이의 복리 (1 + 1/n)ⁿ (대본 05-상트페테르부르크 debt-1)
/** compound(n) = (1 + 1/n)ⁿ — 한 해 이자 100%를 n번 나눠 붙인 뒤의 돈(1루블에서). n = 1 · 2 · 12 · 365 → 2 · 2.25 · 2.613… · 2.7146… (e = 2.71828…에 다가간다) */
export const compound = (n) => (1 + 1 / n) ** n;
export const PIGGY_NS = [1, 2, 12, 365]; // 한 해 한 번 · 반년마다 · 달마다 · 날마다
// 여관 탁자 그림(ev-piggy-bank, 1536×1024): 저금통(그림 x 10~24%, y 52~72%)이 왼쪽 촛대 옆에 있고, 탁자 윗면은 y 60~77%.
// PC 대화 상자가 그림 y 74% 아래를 덮으므로 동전 더미(coin-side, 4장 은화 — 판 안 그린 은화 y 31~69%)는 저금통 바로 오른쪽(x 31%)의
// 탁자 뒤쪽에 아래 끝 y 69%로 쌓는다. 1루블 = 그림 높이 9.5% → 동전 한 닢 = 0.1루블(0.95%씩 쌓임). 더미의 맨 위 동전은 값에 맞춰
// 조금 겹쳐 놓아 더미 높이가 값과 꼭 비례한다(2 → 19% · e → 25.8%). 금줄 '2.718…'은 e 높이의 금박 띠(fx-gold-leaf를 가는 띠로 자름).
export const PIGGY = { x: 31, base: 69, w: 7, per: 9.5, unit: 0.1, bottom: 69, top: 31 };
PIGGY.step = PIGGY.per * PIGGY.unit; // 한 닢(그림 높이 %)
/** 값 v(루블)의 동전 더미 — 동전마다 그린 은화 아래 끝의 높이(그림 %), 아래부터. 맨 위 동전은 더미 높이가 v에 꼭 비례하도록 놓는다. */
export function piggyCoins(v) {
  const c = Math.ceil(v / PIGGY.unit - 1e-9);
  return Array.from({ length: c }, (_, i) => +(PIGGY.base - Math.min(i, v / PIGGY.unit - 1) * PIGGY.step).toFixed(4));
}

// ── 5장 사건 「다리 지도」(bridge-map): 쾨니히스베르크의 땅 넷·다리 일곱 (대본 05-상트페테르부르크 bridge-1)
// 땅: island(크나이프호프 섬) · north(북쪽 강가) · south(남쪽 강가) · east(동쪽 땅). 다리: 섬–북 둘 · 섬–남 둘 · 섬–동 하나 · 동–북 하나 · 동–남 하나.
// 그린 지도(ev-bridge-map, 1536×1024)에서 잰 다리 양 끝(그림 %): a = edges[i][0] 쪽 끝, b = edges[i][1] 쪽 끝.
// 섬은 그림 x 17~55%, 동쪽 땅은 강 가운데의 둘째 섬처럼 그려진 x 59~90%(크나이프호프와 다리 하나로 이어짐).
export const KONIGSBERG = {
  lands: ['island', 'north', 'south', 'east'],
  edges: [['island', 'north'], ['island', 'north'], ['island', 'south'], ['island', 'south'], ['island', 'east'], ['east', 'north'], ['east', 'south']],
  bridges: [
    { a: [35.6, 30.2], b: [37.0, 23.8] }, // 섬–북 (서쪽)
    { a: [44.4, 30.4], b: [45.0, 24.2] }, // 섬–북 (동쪽)
    { a: [31.3, 51.5], b: [29.6, 58.6] }, // 섬–남 (서쪽)
    { a: [41.3, 51.8], b: [41.2, 58.8] }, // 섬–남 (동쪽)
    { a: [54.6, 42.3], b: [59.4, 42.4] }, // 섬–동
    { a: [73.2, 29.3], b: [73.6, 23.8] }, // 동–북
    { a: [71.6, 56.2], b: [69.9, 63.0] }, // 동–남
  ],
  // 땅마다 닿는 다리 수(금박 수)를 얹을 자리(그림 %) — 발자국 길과 겹치지 않는 빈 땅
  // 폰 화면(그림 폭의 약 35%)에 넷이 함께 들도록 가운데(x 49~66%)에 모았다
  label: { island: [49.5, 36.5], north: [55, 15.5], south: [53, 66.5], east: [65.5, 49.5] },
};
/** 땅마다 닿는 다리 수(차수). edges = [땅, 땅] 목록 → { 땅: 수 } */
export function degrees(edges) {
  const d = {};
  for (const [p, q] of edges) { d[p] = (d[p] ?? 0) + 1; d[q] = (d[q] ?? 0) + 1; }
  return d;
}
/** 한붓에 다 건널 수 있나(오일러): 이어진 그래프에서 홀수 땅이 0개 또는 2개 */
export const eulerWalk = (edges) => [0, 2].includes(Object.values(degrees(edges)).filter((v) => v % 2).length);
// 발자국 길(대본 bridge-1): 1번 섬 → 북 → 섬 → 남 → 섬(다리 0·1·2·3), 2번 섬 → 동 → 북(다리 4·5)에서 멈춤 — 남은 다리 6(동–남).
// 길 = 땅 위 걸음 자리(그림 %)와 다리 번호(그 다리의 가까운 끝 → 먼 끝으로 건넌다)를 차례로.
export const BRIDGE_WALK = [
  [[40, 45], [37.5, 37], 0, [38.5, 21.4], [44, 21.4], 1, [39.5, 40], [34, 47.5], 2, [32, 61.6], [39.5, 61.6], 3, [44.5, 46]],
  [[44.5, 46], [50, 44.2], 4, [64, 41], [71.5, 34], 5, [73.8, 20.4]],
];

// ── 5장 사건 「뒤집히는 동전」(coin-flip, gap-egg): 촛불 켠 밤 탁자(ev-coin-egg, 1536×1024 — 탁자 윗면 y 37~82%, 왼쪽 종이 x 0~30%, 오른쪽 촛대 x 83~100%)
// 빈 탁자 가운데 위에서 동전(1024² 판, 그린 동전은 판의 9~92%)이 뒤집힌다 — 가운데 (50, 46), 폭 12%(PC 대화 상자 y 74% 위).
// 검은 알(mon-both-egg, 1024² 판 — 그린 알 가로 22~79%, 세로 13~86%)은 동전 그림자(아래 끝 y 60%)에서 나와 왼쪽 어둠(그림 밖 x −6%)으로 굴러 나간다.
// 자리 = 알 판의 아래 끝 가운데.
export const COIN_EGG = { coin: { x: 50, y: 46, w: 12 }, egg: { w: 6, from: [52, 62], to: [-6, 66], turn: -600 } };

// ── 6장 사건 「끝없이 자라는 탑」(harmonic-tower): 조화수 H(n) = 1 + 1/2 + … + 1/n (대본 06-괴팅겐 gau-1)
/** harmonic(n) = Σ_{k=1..n} 1/k — H(2) 1.5 · H(4) 2.0833… · H(8) 2.7178… · H(16) 3.3807… (끝없이 커진다) */
export function harmonic(n) {
  let s = 0;
  for (let k = n; k >= 1; k--) s += 1 / k; // 작은 것부터 더해 반올림 오차를 줄인다
  return s;
}
/** harmonicGroup(k) = 1/(2ᵏ⁻¹+1) + … + 1/2ᵏ — 2ᵏ⁻¹장 묶음. 장마다 1/2ᵏ 이상이니 묶음은 늘 1/2 이상(오렘의 묶기) */
export function harmonicGroup(k) {
  let s = 0;
  for (let i = 2 ** k; i > 2 ** (k - 1); i--) s += 1 / i;
  return s;
}
// 탑 그림(ev-harmonic-tower, 1536×1024): 가운데 빈 나무 받침판 — 윗면 뒤쪽 가장자리 y 61%(x 35.6~64.9), 앞쪽 가장자리 y 70%(x 31.8~68.7).
// 벽돌(fx-brick, 1024² 판 — 그린 벽돌은 판의 가로 7.3~92.5%, 세로 28.4~68.8%)을 윗면 가운데(y 66%)에 눕혀 쌓는다.
// 벽돌 1/k의 두께 = unit/k(그림 높이 %), 폭은 모두 같다(w, 그림 폭 %). unit 21%: H(8)의 꼭대기 y 8.9%(그림 안) · H(16)의 꼭대기 y −5%(그림 위로 넘침).
// 넘친 부분은 사건 칸 안에서 잘린다(.ht-tower overflow) — 폰에서도 화면 밖으로 나가지 않는다.
export const TOWER = { x: 50.3, base: 66, unit: 21, w: 24, art: 'fx-brick', paint: [0.073, 0.284, 0.925, 0.688], band: { gap: 0.5, w: 1.1 } };
/** 누름마다 얹는 벽돌(1/k의 k): 시작 1·1/2 / 1/3·1/4 / 1/5~1/8 / 1/9~1/16 */
export const TOWER_STEPS = [[1, 2], [3, 4], [5, 6, 7, 8], [9, 10, 11, 12, 13, 14, 15, 16]];
/** 벽돌 1/k의 자리 — 그린 벽돌의 왼쪽 위 모서리와 크기(그림 %: 가로 w, 세로 h) */
export function towerBrick(k) {
  const h = TOWER.unit / k;
  return { x: +(TOWER.x - TOWER.w / 2).toFixed(4), y: +(TOWER.base - harmonic(k) * TOWER.unit).toFixed(4), w: TOWER.w, h: +h.toFixed(4) };
}
/** m번째 묶음(m = 2·3·4 → 1/3~1/4 · 1/5~1/8 · 1/9~1/16)의 위·아래(그림 높이 %) — 금박 띠 '1/2보다 큼'이 그 옆에 선다 */
export function towerGroup(m) {
  return { top: +(TOWER.base - harmonic(2 ** m) * TOWER.unit).toFixed(4), bottom: +(TOWER.base - harmonic(2 ** (m - 1)) * TOWER.unit).toFixed(4) };
}

// ── 6장 사건 「비율 저울」(ratio-scale): 다음 수가 앞 수의 몇 배인가 (대본 gau-3 — 0.5 · 0.9 · 0.99 · 0.9801)
/** ratio(a, b) = b / a — 앞 수 a 다음 수 b의 비율(열두 자리에서 반올림: 0.9000000000000001 → 0.9) */
export const ratio = (a, b) => +(b / a).toFixed(12);
/** 바늘 각도(도) = (1 − r) × 60 — 0.5 → 30° · 0.9 → 6° · 0.99 → 0.6° · 1이면 똑바로('1' 표시) */
export const needleAngle = (r) => +((1 - r) * 60).toFixed(6);
// 천칭 그림(ev-ratio-scale, 1536×1024)에서 잼: 가로대 가운데 둥근 마디 x 50.3~51.9%, y 28.3~31.0% → 받침점(바늘이 도는 축) (51.1, 29.6).
// 위로 솟은 꼭지(y 20~27%)가 있어 바늘(금박을 가는 바늘 모양으로 자름)은 그 앞에서 위로 선다. 그림에는 눈금이 없다.
export const SCALE_PIVOT = { x: 51.1, y: 29.6 };
// 접시: 왼쪽 테두리 x 30.4~43.9%, 오른쪽 x 59.8~71.7%, 둘 다 테두리 y 57.5% · 바닥 y 61% — 카드(fx-number-card, 세움)의 아래 끝을 접시 안 y 59.3%에 둔다.
// card = 카드 폭(그림 폭 %), needle = 바늘(길이 = 그림 높이 %, 폭 = 그림 폭 %), one = '1' 글자의 세로 자리(그림 %).
export const RATIO = { pans: [{ x: 37.15, y: 59.3 }, { x: 65.75, y: 59.3 }], card: 6.4, needle: { len: 12, w: 1.3 }, one: 13.4, rest: 60 };
// 숫자 카드 판(fx-number-card, 1024²): 그린 카드는 판의 가로 19.7~80%, 세로 5.2~92.9%(세로로 긴 카드, 폭:높이 = 0.603:0.877)
export const NUMBER_CARD = { paint: [0.197, 0.052, 0.8, 0.929] };

// ── 6장 사건 「따지기」(weigh-sums): 값표 석 장 (대본 got-boss)
// 밤의 탑 그림(ev-weigh-sums, 1536×1024): 가운데 천칭 — 왼쪽 접시 테두리 x 35.4~45.2%, y 70.6% / 오른쪽 x 53.5~63.8%, y 71.8%, 꼭지 y 47%.
// 그 위(x 36~62%, y 4~48%)에 금빛 카드가 떠 있고 그림자 얼굴(눈 y 25%)이 있다 — 보스(boss-trusted-sum, 1024² 판, 그린 것 가로 10.3~90.2%, 세로 2.3~96%)를
// 그 자리에 세운다(그린 위 끝 y 11%, 아래 끝 y 46% — 천칭 꼭지 바로 위). 보스는 짙기(look)만 바뀐다.
// 값표 카드는 숫자 카드를 눕혀(90° 돌림, 폭:높이 = aspect) 왼쪽 접시에 세운다(아래 끝 y 71.4%). 셋째 카드에만 둥근 금박 인장.
// hand = 보스가 쳐든 손의 카드(판 비율) — 값표가 거기서 내려온다.
export const WEIGH = {
  pan: { x: 40.3, y: 71.4 },
  card: { w: 13, aspect: 0.877 / 0.603 },
  boss: { x: 49, top: 11, base: 46, paint: [0.103, 0.023, 0.902, 0.96], hand: [0.2, 0.16] },
  seal: { x: 0.8, y: 0.68, d: 0.3 }, // 카드 안 인장 가운데(카드 비율)와 지름(카드 높이 비율)
  sealed: [false, false, true],
  look: [1, 0.75, 0.6, 0.45],
  rest: { x: 5, y: 4, turn: 9 }, // 부서진 두 조각의 정지 자리: 바깥으로 x%(카드 폭)·아래로 y%(카드 높이), 카드 아래 끝 가운데를 축으로 turn°
};

// ── 6장 사건 「1부터 100까지」(pair-rope, 대본 pair-1): 양 끝에서 짝을 지으면 쌍마다 101
/** gaussSum(n) = 1 + 2 + … + n = n(n + 1)/2 — gaussSum(100) = 5050 */
export const gaussSum = (n) => (n * (n + 1)) / 2;
/** pairs(n) = [[1, n], [2, n − 1], …] — 양 끝에서 지은 짝(n이 짝수면 n/2쌍, 모두 합 n + 1) */
export const pairs = (n) => Array.from({ length: Math.floor(n / 2) }, (_, i) => [i + 1, n - i]);
// 장터 그림(ev-pair-rope, 1536×1024): 두 기둥 사이 밧줄에 빈 빨래집게가 27개 그려져 있다(그림 작업 보고의 '25개'보다 둘 많음).
// 기둥에 가장 가까운 양 끝 둘(x 176·1392px — 오른쪽 끝은 간격도 74px로 벌어짐)은 비워 두고, 가운데 25개에 카드를 건다.
// 집게 자리(그림 %) = [가운데 x, 아래 끝 y] — x는 집게 다리 아래쪽(y 440~458px) 금빛 세로 줄의 가운데를 키운 사진에서 잼,
// y는 집게 아래 끝을 잰 값(밧줄이 가운데로 처져 47%까지 내려감)을 매끈한 2차식으로 고른 것(잰 값과 4px 안).
export const PEGS = [[14.97, 44.61], [18.36, 45.03], [21.74, 45.41], [24.74, 45.71], [28.06, 46.01], [31.18, 46.26], [34.31, 46.47], [37.04, 46.63],
  [39.84, 46.77], [42.97, 46.89], [46.16, 46.98], [48.89, 47.03], [51.76, 47.06], [54.49, 47.05], [57.55, 47.02], [60.61, 46.95], [63.67, 46.86],
  [66.6, 46.73], [69.53, 46.58], [71.74, 46.44], [74.15, 46.28], [77.02, 46.05], [79.95, 45.8], [83.07, 45.49], [86.07, 45.16]];
/** 집게마다 거는 카드: 1~12 · '…'(글자만) · 89~100 */
export const ROPE_CARDS = [...Array.from({ length: 12 }, (_, i) => i + 1), '…', ...Array.from({ length: 12 }, (_, i) => 89 + i)];
// card: 카드(fx-number-card, 그린 카드 폭:높이 = 0.603:0.877)의 그린 폭(그림 폭 %)과 집게에 물린 깊이(tuck, 그림 높이 %) —
//   카드 위 끝은 집게 아래 끝보다 tuck만큼 위. 집게(peg: 폭·높이)는 같은 그림을 집게 모양 칸으로 잘라 카드 위에 다시 얹어 '물린' 모습이 된다.
// arc: 쌍 k(1~12)의 금실이 가장 낮게 처지는 곳 = top + (12 − k) × step(바깥 쌍일수록 아래) — 가장 바깥(1–100)도 PC의 사건 단추 줄(y 65%부터) 위.
// sum: 쌍마다의 '101' 자리 — 실 위, 가운데에서 dx(쌍 폭의 frac배를 넘지 않게)만큼 홀수 쌍은 왼쪽·짝수 쌍은 오른쪽(같은 쪽 101끼리 위아래 2칸 — 글자가 겹치지 않게).
// thread: 금실 그림(fx-gold-thread)을 마디로 잘라 얹을 때의 가로 배율(sx)·세로 배율(sy, 실 굵기).
// total: 셋째 누름의 금박 '50 × 101 = 5050' 자리(밧줄 위 가운데). cam: 좁은 화면 카메라(--cx) — 가운데 '…'와 101 줄.
// inset: 좁은 화면 전용 '이름 붙인 쌍' 칸 — 1번·2번 누름의 대사가 부르는 카드(1·100 / 2·99 · 3·98)는 밧줄 양 끝이라 폰 화면(그림 가로 약 40%) 밖이다.
//   그래서 같은 카드 그림 조각을 작은 사본으로 화면 가운데 위쪽(카메라 --cx를 따라 움직이는 칸)에 놓고 짧은 금실 토막으로 잇는다.
//   자리는 카메라가 가운데(cam)일 때의 그림 %: 카드 폭 card, 왼·오른 카드 가운데 x, 줄마다 카드 위 끝 y(rows).
export const PAIR_ROPE = { inset: { card: 3.2, x: [42, 61], rows: [11, 19.8] }, card: { w: 2.4, tuck: 2.2 }, peg: { w: 1.5, h: 3.4 }, arc: { top: 52.6, step: 1 }, sum: { dx: 2.4, frac: 0.3 }, thread: { sx: 1.2, sy: 0.18 }, total: { x: 51.76, y: 33 }, cam: 0.515 };
/** 누름마다 새로 잇는 쌍(k: k와 101 − k): 1 / 2·3 / 4~12(보이는 열두 쌍 모두) */
export const PAIR_STEPS = [[1], [2, 3], [4, 5, 6, 7, 8, 9, 10, 11, 12]];
/** i번째 카드의 그린 카드 자리(그림 %: 왼쪽 위 x·y, 폭 w, 높이 h) */
export function ropeCard(i) {
  const { w, tuck } = PAIR_ROPE.card;
  const [px, py] = PEGS[i];
  return { x: px - w / 2, y: py - tuck, w, h: w * (0.877 / 0.603) * 1.5 };
}
/** 쌍 k(k와 101 − k)의 금실: 두 카드 아래 끝 가운데를 잇고 아래로 처진 꺾은선(그림 %), 가장 낮은 곳 bottom, 가운데 x mid, '101' 자리 sum(실 위의 점) */
export function pairArc(k, n = 12) {
  const a = ropeCard(k - 1);
  const b = ropeCard(ROPE_CARDS.indexOf(101 - k));
  const [x0, y0] = [a.x + a.w / 2, a.y + a.h];
  const [x1, y1] = [b.x + b.w / 2, b.y + b.h];
  const bottom = +(PAIR_ROPE.arc.top + (12 - k) * PAIR_ROPE.arc.step).toFixed(4);
  const D = bottom - (y0 + y1) / 2;
  const at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + D * 4 * t * (1 - t)];
  const pts = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const dx = Math.min(PAIR_ROPE.sum.dx, PAIR_ROPE.sum.frac * (x1 - x0)) * (k % 2 ? -1 : 1);
  return { pts, bottom, mid: (x0 + x1) / 2, sum: at(0.5 + dx / (x1 - x0)) };
}

// ── 6장 사건 「서랍」(drawer-seep): 닫힌 서랍(ev-drawer) 위에 틈으로 어둠이 새는 그림(ev-drawer-seep)을 겹쳐 바꿔 보인다.
// 두 그림은 같은 책상을 그렸지만 꼭 겹치지는 않는다(서랍 손잡이 y 41~45% / 39~43%) — 그래서 한 번에 바꾸지 않고, 그림자가 기어 온 왼쪽 아래에서
// 서랍 쪽(오른쪽 위)으로 부드러운 가장자리를 가진 가림막(mask)을 밀어 올리며 새 그림이 번져 들게 한다(from: 번지는 방향 각도°, 가장자리 폭 %).
export const DRAWER = { seep: 'ev-drawer-seep', angle: 30, feather: 35 };

// ── 6장 사건 「금 가는 알」(egg-crack): 책상 그림(ev-egg-crack, 1536×1024 — 책상 윗면 y 27~80%, 왼쪽 종이·망원경 x 0~30%, 오른쪽 촛대 x 84~98%)
// 빈 책상 가운데에 5장의 검은 알(mon-both-egg)이 오른쪽 끝에서 굴러 와 멈추고, 금 간 알(fx-egg-crack)로 바뀐다.
// paint = 판(1024²) 안 그린 알의 [왼, 위, 오른, 아래](알파로 잼). 금 간 알은 조금 더 크게 그려져 있어 crackScale만큼 줄여 같은 키로 맞춘다.
// rest = 멈춘 알의 아래 끝 가운데(그림 %), w = 성한 알 판의 폭(그림 폭 %), from = 굴러오기 시작하는 자리(그림 오른쪽 끝 밖).
export const EGG_CRACK = { rest: [52, 66], w: 26, from: [106, 66], turn: 720, crackScale: 0.942,
  paint: { whole: [0.215, 0.131, 0.788, 0.861], crack: [0.22, 0.111, 0.802, 0.886] } };

// ── 6장 사건 「봉투의 이름」(envelope-name, 대본 blanc-1): 도서관 창가 탁자(ev-envelope, 1536×1024)
// env: 봉투(뒷면, 밀랍 봉인 x 30 y 67.5)의 네 모서리(그림 %) — 겉봉 글('르블랑 씨로부터, 파리' · '1804년')은 봉인 왼쪽 위 덮개 자리에, 봉투 결을 따라 turn°
//   (봉인 아래 삼각 자리는 PC 대화 상자(y 74%)에 걸린다).
// page: 펼친 편지의 네 모서리 — 둘째 누름에 이 모양으로 자른 같은 그림을 밝게 얹는다.
// sign: 서명 자리 = 오른쪽 쪽 손글씨 끝 무렵(x 58, y 62.5). 편지 아래쪽(y 65% 아래)은 PC의 사건 단추 줄(x 66% 오른쪽)·대화 상자(y 74%)에 가려 그보다 위에 둔다.
//   '르블랑'(먹 글씨, 종이빛 테두리로 손글씨 위에서도 읽힘)을 게임이 얹고, 셋째 누름에 금박 띠가 덮는다.
// gold: 금박 띠 그림(fx-gold-name, 1536×1024 판 — 그린 띠는 가로 12~90%, 굵은 몸통은 가로 45~60%에서 판 높이의 약 9%, 그 가운데 (52%, 47.5%))의 자리:
//   판 왼쪽 위 x·y(그림 %), 판 폭 w(그림 폭 % = 판 높이의 그림 높이 %), band = 판 안 몸통 가운데(이 점이 서명 자리에 온다), turn = 몸통을 글줄에 맞추는 회전°.
// cam: 좁은 화면 카메라 — 처음·첫 누름은 봉투, 둘째·셋째는 편지.
export const ENVELOPE = {
  env: { poly: [[17.8, 63.5], [33.9, 57.5], [40.4, 70], [22.6, 77.4]], text: [25.5, 63.6], turn: -15 },
  page: { poly: [[40.2, 53.2], [66.9, 52.4], [79.2, 76.5], [43.8, 79.4]] },
  sign: { at: [58, 62.5], turn: -4 },
  gold: { x: 42.4, y: 48.25, w: 30, band: [0.52, 0.475], turn: 8 },
  cam: [0.3, 0.3, 0.6, 0.6],
};

// ── 7장 공통 조각: 화살(fx-arrow, 1024² 판). 그린 화살은 왼쪽 위 꼬리(69, 69)에서 오른쪽 아래 촉(944, 947)으로 45.08° 기울었다(알파로 잼, 살대 직선 맞춤).
// 판 가운데(512, 512)를 지나는 살대 축을 따라 꼬리 −626 ~ 촉 +613px, 축에 수직으로 깃 −72 ~ +109px(아래 = 양수).
// 그래서 '화살 상자'(살대 축 방향 1239 × 181)를 두고, 판을 가운데 기준으로 turn° 돌려 상자 안 at 자리에 판 가운데를 놓으면
// 화살이 상자 왼쪽 끝(꼬리)에서 오른쪽 끝 가운데(촉)로 눕는다 — 상자 오른쪽 가운데 = 촉.
export const ARROW = { turn: -45.08, box: [1239, 181], at: [626, 72] };
// 금박 원(fx-gold-ring, 1024² 판): 원 가운데는 판의 (0.5001, 0.4758), 금테 한가운데 반지름은 판 폭의 0.3448(알파 원 맞춤 — 테 두께 333~371px)
export const RING = { c: [0.5001, 0.4758], r: 0.3448 };

// ── 7장 사건 「아주 가까이?」(near-target, 대본 07-파리 cau-1): 0.9 · 0.99 · 0.999
export const nearValues = [0.9, 0.99, 0.999];
/** gap(v, L) = |L − v| (열두 자리에서 반올림: 1 − 0.99 = 0.010000000000000009 → 0.01) */
export const gap = (v, L) => +Math.abs(L - v).toFixed(12);
// 과녁 그림(ev-near-target, 1536×1024)에서 잼: 금박 점(1) 가운데 (769.5, 436.6)px · 지름 30px, 은박 점(2) 가운데 (864.3, 437.9)px · 지름 21.5px.
// 과녁 가운데 크림색 판은 가로 702~836px.
export const TARGET = { one: { x: 50.1, y: 42.64, d: 1.95 }, two: { x: 56.27, y: 42.76, d: 1.4 } };
// 실제 비율로 그리면 0.99와 0.999의 화살 끝이 한 점에 겹친다(0.009 : 0.1). 그래서 보이는 거리는 '한 걸음씩 가까이'의 로그 눈금 —
// 화살 k의 촉 = 1의 자리 − step × (4 − k). 정확한 수는 이름표가 말한다. 화살은 줄(rows, 살대 축의 세로 %)을 달리해 겹치지 않는다 — 마지막 화살은 1과 같은 높이.
// len = 화살 길이(그림 폭 %).
export const NEAR = { step: 1.5, len: 8, rows: [32.64, 37.64, 42.64] };
export const nearArrowX = (k) => +(TARGET.one.x - NEAR.step * (4 - k)).toFixed(4);

// ── 7장 사건 「약속의 과녁」(promise-target, cau-3): 화살 n = 1 − 10⁻ⁿ, 1과의 거리 10⁻ⁿ
/** firstInside(ε) = 거리가 ε보다 엄격히 작은 첫 화살의 차례(10⁻ᵏ → k + 1). 테두리 위(거리 = ε)는 '안'이 아니다 */
export function firstInside(eps) {
  for (let n = 1; n < 30; n++) if (+(10 ** -n).toPrecision(12) < +eps.toPrecision(12)) return n;
  return null;
}
// 과녁 가까이 그림(ev-promise-target): 가운데 솟은 금박 점 = 금빛 원판(가로 563~968, 세로 239~640px)과 남색 띠(세로 29~861px)의 가운데 → (766, 440)px.
// 그림 세로 가운데(512)보다 조금 위다. 누름마다 그림을 이 점 둘레로 10배씩 2D 확대한다(원·화살 크기는 그대로).
export const PROMISE_CENTER = { x: 49.87, y: 42.97 };
// r = 금박 원 반지름(그림 폭 %), len = 화살 길이, angles = 화살 1~4가 날아오는 쪽(꼬리 방향, 화면 각도° — 0 오른쪽·90 아래). 모두 왼쪽에서 와 가운데에 꽂힌다.
// 값 이름표(0.9 …)는 꼬리 너머 tagGap에. 거리 이름표는 원 오른쪽(화살이 오지 않는 쪽).
export const PROMISE = { r: 7, len: 8, angles: [200, 150, 235, 125], tagGap: 2, zoom: 10 };
/** promiseOffsets(p) = 누름 p(그림 ×10^(p−1))에서 화살 1~4의 촉과 가운데 사이(그림 폭 %) = r × 10^(p − k) */
export const promiseOffsets = (p) => [1, 2, 3, 4].map((k) => +(PROMISE.r * 10 ** (p - k)).toFixed(9));

// ── 7장 사건 「깜빡이는 합」(blink-sum, par-boss): 1 − 1 + 1 − …의 부분합
/** grandi(n) = 부분합 n개: 1, 0, 1, 0, … */
export const grandi = (n) => Array.from({ length: n }, (_, i) => (i % 2 ? 0 : 1));
/** inRing(L, r, s) = s가 L 둘레 반지름 r의 원 안(엄격) */
export const inRing = (L, r, s) => Math.abs(s - L) < r - 1e-12;
/** staysFrom(L, r, seq) = 몇째(1부터)부터 그 뒤로 늘 원 안인지. '그 뒤로 늘'을 믿으려면 뒤쪽이 길어야 하므로 앞쪽 절반 안에서만 찾는다 — 없으면 null */
export function staysFrom(L, r, seq) {
  for (let n = 1; n <= Math.ceil(seq.length / 2); n++) if (seq.slice(n - 1).every((s) => inRing(L, r, s))) return n;
  return null;
}
// 밤 강의실 그림(ev-blink-sum): 칠판 가운데 짧은 금빛 막대 — 왼쪽 눈금(0) x 641.5px, 오른쪽 눈금(1) x 862.5px, 막대 y 507px(눈금 496~517px).
export const BLINK_BAR = { x0: 41.76, x1: 56.15, y: 49.51 };
/** 막대 위 값 v의 가로 자리(그림 %) */
export const blinkX = (v) => (v === 0 ? BLINK_BAR.x0 : v === 1 ? BLINK_BAR.x1 : +(BLINK_BAR.x0 + (BLINK_BAR.x1 - BLINK_BAR.x0) * v).toFixed(4));
// card = 부분합 카드(fx-number-card)의 그린 폭(그림 폭 %) — 카드 아래 끝이 그 값의 눈금 위 lift(그림 높이 %)에 선다.
// ticks = 눈금 이름표(0 · 1/2 · 1)의 세로 자리, rows = 원 이름표 세 줄(1/2 · 1 · 0)의 세로 자리. 원 반지름 = 막대 길이 × 0.1(거리 0.1 그대로).
export const BLINK = { card: 3, lift: 0.4, ticks: 53.6, rows: [58, 62.5, 67], r: 0.1 };

// ── 7장 사건 ② 「물결 겹치기」(wave-stack, heat-1) · 「코시의 빈틈」(sum-jump, cau-gap): 톱니 x/2 = sin x − sin 2x/2 + sin 3x/3 − … (−π < x < π)
/** sawPartial(N, x) = Σ_{n=1..N} (−1)^(n+1) sin(nx)/n — 물결 N개를 겹친 높이 */
export function sawPartial(N, x) {
  let s = 0;
  for (let n = 1; n <= N; n++) s += ((n % 2 ? 1 : -1) * Math.sin(n * x)) / n;
  return s;
}
/** 0 < x < π에서 sawPartial(N, ·)이 가장 높은 곳의 x(촘촘히 훑은 뒤 황금 분할로 좁힘) */
export function sawPeakX(N) {
  const K = 4000;
  let best = 0;
  for (let i = 1; i < K; i++) if (sawPartial(N, (Math.PI * i) / K) > sawPartial(N, (Math.PI * best) / K)) best = i;
  let a = (Math.PI * (best - 1)) / K;
  let b = (Math.PI * (best + 1)) / K;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 80; i++) {
    const c = b - g * (b - a);
    const d = a + g * (b - a);
    if (sawPartial(N, c) > sawPartial(N, d)) b = d; else a = c;
  }
  return (a + b) / 2;
}
/** 물결 N개의 가장 높은 곳(1개 1.0000 · 5개 1.5829 · 20개 1.7765 — 톱니 끝 π/2 = 1.5708보다 높은 '작은 혹') */
export const sawPeak = (N) => sawPartial(N, sawPeakX(N));
// 물결 조각(fx-wave-1·5·20, 1536×1024 판)의 좌표틀: x 0~2π → 가로 192~1344px(끊긴 곳 x = π → 768), 높이 1 = 200px, 0 = 세로 512px.
export const WAVE_IDS = ['fx-wave-1', 'fx-wave-5', 'fx-wave-20'];
export const WAVE_FRAME = { x0: 192, mid: 768, x1: 1344, y0: 512, unit: 200 };
// 그린 조각 속 '끊긴 곳'(가운데에서 곡선이 0을 지나 떨어지는 자리)의 가로 px — 알파의 밝은 심을 재서 얻음:
//   fx-wave-1 758.6(제 가운데 줄 534.6에서 — 조각 전체가 좌표틀보다 약 24px 아래), fx-wave-5 801.5(2.2% 오른쪽 — 가장 큰 어긋남), fx-wave-20 764.2.
export const WAVE_BREAK = { 'fx-wave-1': 758.6, 'fx-wave-5': 801.5, 'fx-wave-20': 764.2 };
// 조각마다 좌표틀에 맞추는 옮김 [가로, 세로](조각 px): fx-wave-5는 위아래 끝(195·823px)의 가운데가 509 → 세로 +3.
export const WAVE_NUDGE = { 'fx-wave-1': [9, -24], 'fx-wave-5': [-33, 3], 'fx-wave-20': [4, -2] };
// 칠판 그림 속 분필 톱니(그림 px, 선을 따라 밝은 결을 재고 직선 맞춤):
//   ev-wave-stack: 끊긴 곳 세로선 x 702, 위 끝 210.9, 아래 끝 711.6, 비탈 −0.595·−0.574 → 좌표틀보다 작고 왼쪽(가로 0.743배·세로 0.797배).
//   ev-sum-jump: 끊긴 곳 x 773, 위 192.2, 아래 772.7, 비탈 −0.545·−0.528 → 좌표틀의 0.94·0.92배(계획의 '1:1'보다 조금 작다 — 재서 맞춤).
//   region = 보기 칸(물결 20개의 혹까지 드는 그림 px 사각형 [x0, y0, x1, y1]). narrow.s = 좁은 화면에서 끊긴 곳 둘레로 줄이는 배율.
//   rows = 정지 그림 세 줄(같은 칸을 s배로 줄여 끊긴 곳 x에 세로로 쌓음 — y = 줄 가운데 세로 %).
export const WAVE_STACK = { brk: 702, top: 210.9, bottom: 711.6, region: [226, 130, 1150, 770], narrow: { s: 0.55 },
  rows: { wide: { s: 0.28, y: [21, 40, 59] }, narrow: { s: 0.42, y: [23.5, 50, 76.5] } } };
export const SUM_JUMP = { brk: 773, top: 192.2, bottom: 772.7, region: [200, 120, 1350, 845], narrow: { s: 0.44 }, wide: { s: 0.84, y: 405 } };
// wide = 넓은 화면에서 끊긴 곳을 세로 405px로 올리며 0.84배 — 제자리면 떨어진 아래 끝(물결 20개 약 825px)이 대화 상자(그림 약 71%) 뒤로 숨는다.
//   0.84배 · 405px이면 아래 끝 693px(67.7%), 혹 꼭대기 121px(11.8%, 위 글 띠 아래), 함께 줄어든 그림 판이 그림판 안(0~860px)에 든다.
// 좌표틀(px) → 그림(px): X = sx·x + dx, Y = sy·y + dy (끊긴 곳·위아래 끝·비탈을 맞춤)
export const WAVE_FIT = { sx: 0.7434, sy: 0.7969, dx: 131.06, dy: 53.25 };
export const SUM_FIT = { sx: 0.94, sy: 0.9239, dx: 51.08, dy: 9.41 };
/** 좌표틀의 (x = t, 높이 v)가 그림에서 놓이는 px */
export const framePt = (fit, t, v) => [fit.sx * (WAVE_FRAME.x0 + (t / (2 * Math.PI)) * (WAVE_FRAME.x1 - WAVE_FRAME.x0)) + fit.dx, fit.sy * (WAVE_FRAME.y0 - WAVE_FRAME.unit * v) + fit.dy];
/** 조각 id를 그림 위에 얹는 자리: 판 왼쪽 위(그림 %)와 배율 — translate(left, top) scale(sx, sy), 기준점은 판 왼쪽 위 */
export function wavePlace(id, fit) {
  const [nx, ny] = WAVE_NUDGE[id];
  return { left: ((fit.sx * nx + fit.dx) / 1536) * 100, top: ((fit.sy * ny + fit.dy) / 1024) * 100, sx: fit.sx, sy: fit.sy };
}
/** 맞춘 뒤 조각 속 끊긴 곳이 그림에서 놓이는 가로 px */
export const waveBreakX = (id, fit) => fit.sx * (WAVE_BREAK[id] + WAVE_NUDGE[id][0]) + fit.dx;

// ── 「떨리는 판」(chladni-plate, sophie-1): ev-chladni의 판(모래가 깔린 안쪽)은 위가 좁은 사다리꼴 — 귀퉁이를 크게 키운 사진에서 잼(그림 px).
//   왼쪽 위 (547, 302) · 오른쪽 위 (1008, 302) · 오른쪽 아래 (1049, 719) · 왼쪽 아래 (518, 719). 활은 판 위쪽 모서리(세로 약 310~322).
//   모래 무늬 그림(fx-sand-cross·star, 1024² 판)은 네 귀퉁이를 판 귀퉁이에 가장 가깝게 보내는 2D 아핀(최소제곱)으로 얹고, 판 모양으로 잘라 낸다.
//   bow = 이름표 '활을 그으면 모래가 튐'의 자리(활 위), lines = '떨지 않는 선에…'(십자 왼쪽 위 칸), high = '더 높은 소리…'(큰 판 아래쪽 칸).
//   mini = 정지 그림의 작은 판(같은 판을 0.4배): 넓은 화면은 큰 판 오른쪽(대화 상자가 판 바로 아래를 가린다), 좁은 화면은 큰 판 아래 — 판 둘레 상자 가운데(그림 px).
//     좁은 화면의 세로 818은 작은 판이 큰 판 아래 끝(725)과 띄어지고, 함께 줄어든 그림 판이 그림판 아래(1024)를 넘지 않는 자리.
//   jump = 첫 누름에 튀어 오르는 모래 조각(판 위 모래를 동그랗게 잘라 낸 것)의 가운데(그림 px), 반지름 jr.
export const PLATE = {
  quad: [[547, 302], [1008, 302], [1049, 719], [518, 719]],
  bow: [782, 268], lines: [660, 400], high: [782, 640],
  mini: { s: 0.4, wide: [1206, 430], narrow: [782, 818] }, miniTag: { wide: [1206, 548], narrow: [782, 932] },
  jump: [[610, 380], [720, 350], [860, 372], [950, 420], [640, 520], [800, 470], [910, 560], [700, 630], [600, 660], [985, 660], [780, 580]], jr: 15,
};
/** 무늬 판(1024² px) → 그림 px의 2D 아핀 [a, b, c, d, e, f]: (u, v) → (a·u + c·v + e, b·u + d·v + f). 네 귀퉁이 최소제곱 */
export function plateAffine(quad = PLATE.quad) {
  const src = [[0, 0], [1024, 0], [1024, 1024], [0, 1024]];
  // 정규 방정식: [u v 1]ᵀ[u v 1] · p = [u v 1]ᵀ · X — 귀퉁이 넷이 대칭이라 손으로 풀린다(u, v ∈ {0, 1024})
  const solve = (k) => {
    const [x0, x1, x2, x3] = quad.map((q) => q[k]);
    const a = ((x1 + x2) - (x0 + x3)) / 2 / 1024; // u 방향
    const c = ((x2 + x3) - (x0 + x1)) / 2 / 1024; // v 방향
    const e = (x0 + x1 + x2 + x3) / 4 - 512 * (a + c);
    return [a, c, e];
  };
  const [a, c, e] = solve(0);
  const [b, d, f] = solve(1);
  return [a, b, c, d, e, f];
}
export const applyAffine = (m, [u, v]) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]];

// ── 「줄 바꾸기」(row-swap, dir-stone): 1 + 1/2 + 1/4 + … = 2(어떤 차례로도) / 1 − 1/2 + 1/3 − … = ln 2 ≈ 0.69 → '양수 하나, 음수 둘'이면 ln 2 / 2 ≈ 0.35
/** altHarmonic(n) = 1 − 1/2 + 1/3 − … 의 앞 n개 */
export function altHarmonic(n) {
  let s = 0;
  for (let k = 1; k <= n; k++) s += (k % 2 ? 1 : -1) / k;
  return s;
}
/** '양수 하나, 음수 둘' 차례의 앞 n개 항: 1, −1/2, −1/4, 1/3, −1/6, −1/8, 1/5, … */
export function oneTwoOrder(n) {
  const out = [];
  let odd = 1;
  let even = 2;
  while (out.length < n) {
    out.push(1 / odd); odd += 2;
    if (out.length < n) { out.push(-1 / even); even += 2; }
    if (out.length < n) { out.push(-1 / even); even += 2; }
  }
  return out;
}
/** rearrangeOneTwo(n) = 그 차례의 앞 n개 항의 합(배열을 만들지 않고 셈) */
export function rearrangeOneTwo(n) {
  let s = 0;
  let odd = 1;
  let even = 2;
  for (let i = 0; i < n; i++) {
    if (i % 3 === 0) { s += 1 / odd; odd += 2; } else { s -= 1 / even; even += 2; }
  }
  return s;
}
// 카드 줄: values = 앞 네 장의 값, before/after = 자리 0~3에 놓이는 카드 번호(바꾸기 전·뒤). 다섯째 자리는 '…' 카드.
// layout(그림 %): head = 줄 머리 이름표 칸 폭, card = 카드 폭, gap = 카드 사이, rows = 줄 위 끝(세로 %). 카드 높이 = 폭 × 1.5 ÷ (그린 카드 가로/세로 0.603/0.877).
//   live = 움직임이 있을 때 두 줄(윗줄·아랫줄), still = 정지 그림 네 줄(윗줄 전·뒤, 아랫줄 전·뒤). 묶음(머리 + 앞 네 장)은 그림 가운데(x 50%)에 모은다.
//   책 노점 탁자(ev-row-swap)는 세로 41% 아래 — 넓은 화면은 대화 상자 윗변(약 71%) 위, 좁은 화면은 사건 단추 줄(약 89%) 위.
export const ROW_SWAP = {
  top: { values: [1, 1 / 2, 1 / 4, 1 / 8], before: [0, 1, 2, 3], after: [2, 0, 3, 1] },
  bottom: { values: [1, -1 / 2, 1 / 3, -1 / 4], before: [0, 1, 2, 3], after: [0, 1, 3, 2] },
  x: 50,
  layout: {
    wide: { live: { head: 7, card: 4.6, gap: 1.2, rows: [43, 55.5] }, still: { head: 5.4, card: 2.75, gap: 0.7, rows: [42.5, 49.5, 56.5, 63.5] } },
    narrow: { live: { head: 6.5, card: 4.6, gap: 1, rows: [44, 58] }, still: { head: 6.5, card: 4.3, gap: 0.9, rows: [42, 53.5, 65, 76.5] } },
  },
};

// ══ 8장 괴팅겐 · 리만 사건 ①(하숙방 셋) ══
// ── 수: 마다바의 합 1 − 1/3 + 1/5 − … = π/4, '양수 둘, 음수 하나' = π/4 + ln 2 / 4 ≈ 0.9587, 두 주머니, 목표로 몰기
/** madhavaTerm(k) = (−1)^k / (2k + 1) — k = 0부터: 1, −1/3, 1/5, −1/7, … */
export const madhavaTerm = (k) => (k % 2 ? -1 : 1) / (2 * k + 1);
/** inOrder(n) = 차례대로 앞 n장의 합(부분합) */
export function inOrder(n) {
  let s = 0;
  for (let k = 0; k < n; k++) s += madhavaTerm(k);
  return s;
}
/** '양수 둘, 음수 하나' 차례의 앞 n장: 1, 1/5, −1/3, 1/9, 1/13, −1/7, … */
export function twoOneTerms(n) {
  const out = [];
  for (let j = 0; out.length < n; j++) out.push(1 / (8 * j + 1), 1 / (8 * j + 5), -1 / (4 * j + 3));
  return out.slice(0, n);
}
/** twoOne(m) = 석 장씩 m묶음의 합(배열 없이 셈) */
export function twoOne(m) {
  let s = 0;
  for (let j = 0; j < m; j++) s += 1 / (8 * j + 1) + 1 / (8 * j + 5) - 1 / (4 * j + 3);
  return s;
}
/** 이름표 수: 소수 d자리, 음수는 참 빼기표(−). 딱 떨어지는 정수(1, 2)는 소수점 없이 */
export function fmtTag(x, d) {
  const a = Math.abs(x);
  const r = Math.abs(a - Math.round(a)) < 1e-9 && a >= 1 ? String(Math.round(a)) : a.toFixed(d);
  return (x < 0 ? '−' : '') + r;
}
/** 카드 글: ±1/n 꼴(1은 '1') */
export function cardText(v) {
  const n = Math.round(1 / Math.abs(v));
  return (v < 0 ? '−' : '') + (n === 1 ? '1' : `1/${n}`);
}
/** 양수 주머니 1, 1/5, 1/9, … 의 앞 m장 · 음수 주머니 −1/3, −1/7, … 의 앞 m장 */
export function posPouch(m) {
  let s = 0;
  for (let k = 0; k < m; k++) s += 1 / (4 * k + 1);
  return s;
}
export function negPouch(m) {
  let s = 0;
  for (let k = 0; k < m; k++) s -= 1 / (4 * k + 3);
  return s;
}
/** steer(T, pos, neg, n): 합이 T 이하이면 다음 양수 카드 pos(i), T를 넘으면 다음 음수 카드 neg(j) — 앞 n개의 부분합 */
export function steer(T, pos, neg, n) {
  const out = [];
  let s = 0;
  let i = 0;
  let j = 0;
  for (let t = 0; t < n; t++) {
    if (s <= T) { s += pos(i); i += 1; } else { s += neg(j); j += 1; }
    out.push(s);
  }
  return out;
}
export const POUCH_CARD = { pos: (i) => 1 / (4 * i + 1), neg: (j) => -1 / (4 * j + 3) };
/** 목표 T를 넘나드는 꺾임점(넘었다가 가장 높은 합, 모자라 가장 낮은 합)의 앞 count개 — 두 주머니 카드로 */
export function steerTurns(T, count) {
  const s = steer(T, POUCH_CARD.pos, POUCH_CARD.neg, 4000);
  const out = [];
  for (let t = 1; t < s.length - 1 && out.length < count; t++) {
    if ((s[t] > s[t - 1] && s[t] > s[t + 1]) || (s[t] < s[t - 1] && s[t] < s[t + 1])) out.push(s[t]);
  }
  return out;
}
/** 1 + 1/3 + 1/5 + … 의 앞 n장(부호를 뗀 마다바의 합) · 1 + 1/2 + 1/4 + … 의 앞 n장 */
export function oddHarmonic(n) {
  let s = 0;
  for (let k = 0; k < n; k++) s += 1 / (2 * k + 1);
  return s;
}
export function halves(n) {
  let s = 0;
  for (let k = 0; k < n; k++) s += 1 / 2 ** k;
  return s;
}

// ── 「줄 서는 순서」(line-order, rie-1): 빈 책상(ev-line-order 1536×1024 — 윗면 세로 345~760px = 33.7~74.2%, 왼쪽 촛대 x ≤ 16%, 오른쪽 원고 더미 x ≥ 83%) 위 카드 두 줄.
// 줄 0 = 차례대로 여덟 장, 줄 1 = '양수 둘, 음수 하나' 석 장씩 네 묶음. 카드 높이 = 폭 × 1.5 ÷ (그린 카드 가로/세로).
//   wide: 머리 이름표(오른쪽 맞춤, 오른쪽 끝 = head)가 줄 왼쪽, 묶음(머리 + 카드)은 그림 가운데 70%(x 15~85%) 안.
//   narrow(폰, 그림 가로 약 34%만 보임): 머리 이름표는 줄 위(왼쪽 끝 = head), 앞 석 장이 카메라(x 50%) 가운데 — 나머지는 오른쪽으로 이어져 화면 밖.
// 흐름 이름표(flowY)는 카드 아래. 줄 1의 첫 묶음 아래 '0.867', 그 오른쪽(폰은 다음 줄 가운데)에 흐름 이름표.
export const CARD_ROWS = {
  x: 50,
  wide: { headW: 14, headGap: 1, card: 3.4, gap: 0.5, group: 1.3, y: [37.5, 50], flowGap: 1.7 },
  narrow: { card: 3.9, gap: 0.45, group: 0.9, headY: [37, 55], y: [39.5, 57.5], flowGap: 2.1, firstGap: 2.1, flow2Gap: 5.7 },
};
export const cardHeight = (w) => (w * 1.5 * (NUMBER_CARD.paint[3] - NUMBER_CARD.paint[1])) / (NUMBER_CARD.paint[2] - NUMBER_CARD.paint[0]);
/** 카드 n장의 왼쪽 끝(per장마다 group만큼 더 띄움) */
function cardSlots(x0, n, { card, gap, group = 0 }, per = 0) {
  const out = [];
  let x = x0;
  for (let i = 0; i < n; i++) {
    if (i && per && i % per === 0) x += group;
    out.push(+x.toFixed(4));
    x += card + gap;
  }
  return out;
}
export function lineOrderLayout(narrow) {
  const C = CARD_ROWS[narrow ? 'narrow' : 'wide'];
  const h = cardHeight(C.card);
  if (!narrow) {
    const span = C.headW + C.headGap + 12 * C.card + 11 * C.gap + 3 * C.group;
    const x0 = CARD_ROWS.x - span / 2;
    const c0 = x0 + C.headW + C.headGap;
    const rows = [cardSlots(c0, 8, C), cardSlots(c0, 12, C, 3)].map((cards, r) => {
      const y = C.y[r];
      return { y, cards, head: x0 + C.headW, headY: y + h / 2, flowY: y + h + C.flowGap, flowX: r ? cards[3] : cards[0] };
    });
    return { card: C.card, h, headW: C.headW, rows, first: { x: (rows[1].cards[0] + rows[1].cards[2] + C.card) / 2, y: rows[1].flowY } };
  }
  const c0 = CARD_ROWS.x - (3 * C.card + 2 * C.gap) / 2;
  const rows = [cardSlots(c0, 8, C), cardSlots(c0, 12, C, 3)].map((cards, r) => {
    const y = C.y[r];
    return { y, cards, head: c0, headY: C.headY[r], flowY: y + h + (r ? C.flow2Gap : C.flowGap), flowX: CARD_ROWS.x };
  });
  return { card: C.card, h, headW: 0, rows, first: { x: (rows[1].cards[0] + rows[1].cards[2] + C.card) / 2, y: rows[1].y + h + C.firstGap } };
}

// ── 「두 주머니」(two-pouch, rie-3): ev-two-pouch(1536×1024) 책상 위 금빛 눈금 줄 — 그림에서 잰 값.
//   띠 x 177~1327px(11.5~86.4%), 윗변 582px(56.8%)·가운데 589px(57.5%), 가운데 긴 눈금(0) x 763.5px(49.7%), 눈금 간격 45.7px(2.975%).
//   그림에는 주머니가 없다 — 그린 주머니 조각(fx-pouch-neg·pos, 1024² — 칠한 범위 paint)을 0 양옆 책상 위(바닥이 눈금 줄 위)에 세운다.
//   눈금 1 = 눈금 넷(넓은 화면) / 둘(폰 — 눈금 줄을 짧게 읽어 2.78·−2.00 더미가 화면 안). 눈금에는 글자가 없어 '0'과 수는 게임이 얹는다.
export const RULER = { zero: (763.5 / 1536) * 100, y: (589 / 1024) * 100, top: (582 / 1024) * 100, tick: (45.7 / 1536) * 100, x0: (177 / 1536) * 100, x1: (1327 / 1536) * 100, per: { wide: 4, narrow: 2 } };
/** 눈금 값 v의 그림 x(%) */
export const rulerX = (v, narrow = false) => RULER.zero + v * RULER.tick * RULER.per[narrow ? 'narrow' : 'wide'];
const POUCH_PAINT = { pos: [15 / 1024, 43 / 1024, 902 / 1024, 999 / 1024], neg: [155 / 1024, 56 / 1024, 864 / 1024, 920 / 1024] };
// 주머니 상자(그림 %, 정사각 판 — 높이 = 폭 × 1.5): 칠한 가장자리가 0에서 gap만큼 떨어지고, 칠한 바닥이 눈금 줄 윗변 바로 위
function pouchBox(side, w, gap) {
  const P = POUCH_PAINT[side];
  const x = side === 'pos' ? RULER.zero + gap - w * P[0] : RULER.zero - gap - w * P[2];
  return { x: +x.toFixed(4), y: +(RULER.top - 0.2 - w * 1.5 * P[3]).toFixed(4), w };
}
// card = 더미 카드 폭, steer = 1.5를 넘나드는 카드 폭(수 글이 들어가게 조금 큼), flag = 금박 표(장대 + 깃발 — 금박을 그 모양으로 오림) 상자, waves = 더미가 10·100·1000장 자리까지 자라는 카드 수
// tickY = 더미 아래 수 글(폰, 두 줄 번갈아 — 넓은 화면은 null: 물결마다 끝 카드 위에 수를 쓴다. 대화 상자 위 오른쪽의 사건 단추 줄(세로 약 66% 아래, 가로 63% 오른쪽)을 비킨다)
// labelY = 주머니 이름표 [양수, 음수, '1.5로'](넓은 화면: 책상 위 벽 — 단추 줄을 비킴 / 폰: 그림 아래 글 줄 셋)
export const POUCH = {
  paint: POUCH_PAINT,
  waves: [4, 2, 2],
  wide: { pos: pouchBox('pos', 9, 0.6), neg: pouchBox('neg', 9, 0.6), card: 3, steer: 3.4, flag: { w: 3.6, h: 11 }, tickY: null, labelY: [36, 36, 41.2] },
  narrow: { pos: pouchBox('pos', 6, 0.6), neg: pouchBox('neg', 6, 0.6), card: 2.4, steer: 3.2, flag: { w: 3.2, h: 10 }, tickY: [65.4, 67.5], labelY: [71, 74.6, 78.2] },
  pileY: RULER.y + 1.1,
};
/** 더미 카드: 0 곁에서 시작해 물결(wave) 0·1·2마다 10·100·1000장 자리(rulerX)까지 — 마지막 카드의 바깥 끝이 그 자리. x = 카드 왼쪽 끝 */
export function pileCards(side, narrow = false) {
  const P = POUCH[narrow ? 'narrow' : 'wide'];
  const sgn = side === 'pos' ? 1 : -1;
  const reach = [10, 100, 1000].map((m) => rulerX(side === 'pos' ? posPouch(m) : negPouch(m), narrow));
  const start = RULER.zero + sgn * (0.4 + P.card); // 첫 카드의 바깥 끝
  const out = [];
  let from = start;
  POUCH.waves.forEach((n, w) => {
    for (let i = 0; i < n; i++) {
      const e = w === 0 ? start + ((reach[0] - start) * i) / (n - 1) : from + ((reach[w] - from) * (i + 1)) / n;
      out.push({ x: +(sgn > 0 ? e - P.card : e).toFixed(4), wave: w, rot: (out.length % 2 ? -1 : 1) * (3 + (out.length % 3)) });
    }
    from = reach[w];
  });
  return out;
}

// ── 「순서 고정」(thread-order, rie-boss): 같은 하숙방 그림(ev-line-order)을 밤 밝기(night = 2D filter: brightness)로. 세 줄을 세로로 쌓는다 —
//   줄 0 = 금실로 꿴 마다바의 합, 줄 1 = 부호 뗀 1 + 1/3 + …, 줄 2 = 1 + 1/2 + 1/4 + …(생각 조각이 빛나며). 줄마다 여섯 장 + '…'.
//   wide: 머리 이름표는 줄 왼쪽(오른쪽 끝 = head), 생각 조각은 그 왼쪽. narrow: 머리 이름표는 줄 위, 앞 석 장이 가운데, 조각은 줄 2 왼쪽.
//   scatter = 처음 흐트러진 카드(줄 0의 일곱 장) 자리·돌림. thread = 금실이 지나는 가로 범위·높이(카드 위 끝에서 카드 높이 20% 아래).
export const THREAD_ROWS = {
  night: 0.55,
  wide: { headW: 13, headGap: 1, card: 3.4, gap: 0.5, y: [35, 46.5, 58], flowGap: 1.6, piece: { x: 28.4, w: 3.6 },
    scatter: [[30, 40, -14], [41, 52, 11], [52, 37, -6], [60, 55, 17], [36, 58, 8], [68, 42, -19], [48, 61, 13]] },
  narrow: { card: 4.2, gap: 0.6, headY: [32, 49.5, 67], y: [34.5, 52, 69.5], flowGap: 2.1, piece: { dx: -5, w: 4 },
    scatter: [[37, 40, -14], [45, 52, 11], [53, 37, -6], [58, 55, 17], [40, 60, 8], [56, 44, -19], [48, 47, 13]] },
};
export function threadLayout(narrow) {
  const C = THREAD_ROWS[narrow ? 'narrow' : 'wide'];
  const h = cardHeight(C.card);
  let rows;
  let piece;
  if (!narrow) {
    const x0 = CARD_ROWS.x - (C.headW + C.headGap + 7 * C.card + 6 * C.gap) / 2;
    const c0 = x0 + C.headW + C.headGap;
    rows = C.y.map((y) => ({ y, cards: cardSlots(c0, 7, C), head: x0 + C.headW, headY: y + h / 2, flowY: y + h + C.flowGap, flowX: c0 }));
    piece = { x: C.piece.x, w: C.piece.w };
  } else {
    const c0 = CARD_ROWS.x - (3 * C.card + 2 * C.gap) / 2;
    rows = C.y.map((y, r) => ({ y, cards: cardSlots(c0, 7, C), head: c0, headY: C.headY[r], flowY: y + h + C.flowGap, flowX: CARD_ROWS.x }));
    piece = { x: c0 + C.piece.dx, w: C.piece.w };
  }
  piece.h = piece.w * 1.5 * 1.2; // 조금 길쭉한 조각(그림 % — 화면에서 폭의 1.2배 높이)
  piece.y = rows[2].y + (h - piece.h) / 2;
  const r0 = rows[0];
  return {
    card: C.card, h, headW: C.headW ?? 0, rows, piece,
    scatter: C.scatter.map(([x, y, rot]) => ({ x, y, rot })),
    thread: { x0: r0.cards[0] - 0.6, x1: r0.cards.at(-1) + C.card + 0.6, y: r0.y + h * 0.2, band: 3 },
  };
}

// ══ 8장 괴팅겐 · 리만 사건 ②(잘게 자르기 · 휘어진 공간 · 바늘 신호 · 빈자리 채우기) ══
// ── 「잘게 자르기」(fine-strips, strip-1): 0~1의 y = x² 아래를 띠 n개로 자른 아래 합·위 합(리만 합). 틈(위 − 아래) = 1/n.
/** riemannSums(n) = { lo: 띠마다 왼쪽 끝 높이, hi: 오른쪽 끝 높이 } — n = 4·16·64 → 0.2188/0.4688 · 0.3027/0.3652 · 0.3256/0.3412 */
export function riemannSums(n) {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < n; i++) { lo += (i / n) ** 2 / n; hi += ((i + 1) / n) ** 2 / n; }
  return { lo, hi };
}
// 띠 조각(fx-strips-4·16·64, 1536×1024)의 좌표틀: x 0~1 → 가로 476~1142px, y 0~1 → 세로 822~168px. 띠 조각은 칠판 그림(ev-fine-strips)과 같은 크기로 겹친다.
export const STRIP_FRAME = { x0: 476, x1: 1142, y0: 822, y1: 168 };
// 그림의 분필 곡선 높이(세로 px, 선 굵기의 가운데) — x = 0.25·0.5·0.75·1 자리 세로 줄에서 밝은 분필을 재서 얻음(2026-11-20).
//   틀의 y = x²라면 781.1 · 658.5 · 454.1 · 168이어야 한다 → 0.25에서 11.6px 위, 0.75에서 13.4px 아래(그린 곡선이 x² 보다 덜 굽음).
export const CURVE_PAINTED = [[0.25, 769.5], [0.5, 659.5], [0.75, 467.5], [1, 168.5]];
/** 틀 세로 2D 맞춤(h = dy + sy·x², 높이 단위 = 틀 높이): 네 점의 가장 큰 어긋남을 가장 작게 하는 sy·dy와 그 어긋남(err, 틀 높이 비) */
export function stripFit(pts = CURVE_PAINTED, F = STRIP_FRAME) {
  const hs = pts.map(([t, y]) => [t, (F.y0 - y) / (F.y0 - F.y1)]);
  const spread = (sy) => {
    const r = hs.map(([t, h]) => h - sy * t * t);
    return [(Math.max(...r) - Math.min(...r)) / 2, (Math.max(...r) + Math.min(...r)) / 2];
  };
  let a = 0.8;
  let b = 1.2;
  for (let i = 0; i < 80; i++) { // 가장 큰 어긋남은 sy에 대해 볼록 — 세 등분 찾기
    const m1 = a + (b - a) / 3;
    const m2 = b - (b - a) / 3;
    if (spread(m1)[0] <= spread(m2)[0]) b = m2; else a = m1;
  }
  const sy = (a + b) / 2;
  const [err, dy] = spread(sy);
  return { sy, dy, err };
}
// 맞춤 뒤에도 가장 큰 어긋남이 1.42%(1% 넘음) — 띠를 옮기지 않는다(띠는 셈한 모양이 정답). 사용자 눈 확인 목록에 넣음.
export const STRIP_FIT_ERR = 0.0142;
export const STRIP_NUDGE = null;
export const STRIP_IDS = ['fx-strips-4', 'fx-strips-16', 'fx-strips-64'];
export const STRIP_NS = [4, 16, 64];
// 자리(그림 %): curve = 곡선 0~1의 상자(보임 시험), live = 움직이는 이름표(칠판 왼쪽 위 빈 곳), dot = 셋째 누름의 금박 점(곡선 끝 왼쪽 위 빈 칠판, 지름 px)과 '1/3'.
//   still = 정지 그림: 같은 칠판을 잘라 낸 칸(region, 그림 px) 셋을 위아래로 — 칸마다 그 띠 조각과 이름표. 그림판 위 큰 분필 곡선·밑줄은 옆 칠판 결로 덮는다(patch).
//   덮개(patch)가 가져오는 결은 분필이 없는 빈 칠판: 곡선은 왼쪽 위(46, 40px 안쪽), 밑줄은 46px 아래(그림 y 약 870) — shift는 그림을 옮기는 양.
//   폰(fit): 곡선 가운데(x 0.5 → 그림 x 52.7%)를 카메라로 하고, 그림판을 필요한 폭(need, 그림 가로 비)이 화면에 들 만큼 줄인다(2D — 그림판 높이를 줄임).
export const FINE_STRIPS = {
  curve: [476, 168, 1142, 822],
  live: { wide: [33, 24], narrow: [52.7, 35] },
  dot: { x: 1098, y: 196, d: 30 },
  region: [440, 140, 1180, 850],
  //   still: s = 칸 배율, x = 칸 가운데(그림 %), y = 칸 가운데 셋, lx = 이름표 왼쪽 끝(칸 오른쪽), total = '모이는 값' 이름표(왼쪽 끝 x, 가운데 y)
  still: { wide: { s: 0.25, x: 30, y: [19, 37, 55], lx: 37.5, total: [37.5, 62.5] }, narrow: { s: 0.27, x: 43, y: [22, 43, 64], lx: 49.8, total: [43, 76.5] } },
  patch: { curve: [[470, 818], [520, 810], [580, 795], [642, 769], [700, 740], [760, 700], [809, 659], [860, 610], [920, 545], [976, 467], [1030, 380], [1075, 299], [1110, 230], [1146, 162]], base: [[425, 824], [1100, 824]], shift: { curve: [46, 40], base: [0, -46] } },
  liveWide: { s: 0.78, y: 405 }, // 넓은 화면: 칠판 칸을 0.78배로 줄여 가운데를 세로 405px로 — 곡선 0~1이 세로 150~660px(대화 상자 약 71% 위), 가로 549~1069px
  focus: 0.527, need: 0.54,
};

// ── 「휘어진 공간」(curved-space, aula-lecture): ev-curved-space(1536×1024) 칠판 — 칠판 안쪽 x 428~1135, y 120~505px.
//   FLAT_PAINTED = 그림에 그려진 금박 삼각형 꼭짓점(위·왼쪽 아래·오른쪽 아래, px) — 금빛 픽셀 범위에서 잼(위 끝 y 183, 밑변 y 464.5, x 472.5~730.5).
//     세 각이 약 65.4°·65.4°·49.3°라 정삼각형이 아니다 → 금박(fx-gold-leaf)을 정확한 정삼각형으로 오린 FLAT_TRI를 그 위에 얹어 완전히 덮는다.
//   FLAT_STACK = 폰에서 위아래로 쌓을 때의 같은 금박 정삼각형(칠판 오른쪽 빈자리).
//   SPHERE_SPOT = 칠판 오른쪽 빈자리(x 760~1130)에 공 위 삼각형 조각이 내려앉을 자리(가운데 px, 공 지름 px).
//   fx-sphere-triangle(1024²): 공 = 가운데 (514, 511) 반지름 약 421px(불투명 범위 93~935 × 99~923), 빛나는 세 줄의 모서리(위·왼쪽·오른쪽, 조각 px)를 잼.
/** 위 꼭짓점 (x, top), 밑변 y = bottom인 정삼각형의 꼭짓점 셋(위·왼쪽 아래·오른쪽 아래) — 변 = 높이 ÷ (√3/2) */
export function equilateral({ x, top, bottom }) {
  const half = (bottom - top) / Math.sqrt(3);
  return [[x, top], [x - half, bottom], [x + half, bottom]];
}
/** 세 꼭짓점의 각(도) */
export const triAngles = (pts) => pts.map((p, i) => {
  const [a, b] = [pts[(i + 1) % 3], pts[(i + 2) % 3]].map(([x, y]) => [x - p[0], y - p[1]]);
  return (Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI;
});
export const FLAT_PAINTED = [[601.5, 183], [472.5, 464.5], [730.5, 464.5]];
export const FLAT_TRI = equilateral({ x: 602, top: 177, bottom: 467 });
export const FLAT_STACK = equilateral({ x: 955, top: 147, bottom: 284 });
export const SPHERE_SPOT = { x: 945, y: 312, d: 310 };
export const SPHERE_PIECE = { size: 1024, disk: { x: 514, y: 511, r: 421 }, tri: [[500, 148], [290, 646], [737, 640]] };
/** 공 조각을 지름 d px로 (x, y)에 놓을 때의 상자(그림 px)와 배율 */
export function spherePlace({ x, y, d }) {
  const k = d / (2 * SPHERE_PIECE.disk.r);
  return { k, left: x - SPHERE_PIECE.disk.x * k, top: y - SPHERE_PIECE.disk.y * k, size: SPHERE_PIECE.size * k };
}
/** 삼각형 꼭짓점들 곁(무게중심에서 바깥으로 out px)의 이름표 자리와 무게중심 */
export function cornerTags(pts, out) {
  const c = [pts.reduce((m, p) => m + p[0], 0) / pts.length, pts.reduce((m, p) => m + p[1], 0) / pts.length];
  return { center: c, corners: pts.map(([x, y]) => { const d = Math.hypot(x - c[0], y - c[1]) || 1; return [x + ((x - c[0]) / d) * out, y + ((y - c[1]) / d) * out]; }) };
}
/** 정삼각형의 '60°' 이름표 자리: 위 꼭짓점 위(gap), 밑변 두 꼭짓점 아래(gap)에서 안쪽으로 inset — 칠판 틀에 걸리지 않게 */
export const flatTags = ([a, b, c], { gap, inset }) => [[a[0], a[1] - gap], [b[0] + inset, b[1] + gap], [c[0] - inset, c[1] + gap]];
// 좁은 화면(폰): 그림판을 키워(zoom = 화면 폭에 보일 그림 가로 비) 칠판 오른쪽 빈자리로 카메라를 옮기고, 금박 정삼각형(FLAT_STACK) 아래 공(narrow.sphere)을 쌓는다 — 둘 다 칠판 위.
//   그림에 그려진 큰 삼각형은 화면 밖이지만(폭에 따라 걸칠 수 있음), 같은 칠판의 오른쪽 빈 결을 옮겨 쓴 덮개(cover: box 자리에 dx만큼 오른쪽 결, 가장자리 mask)로 늘 덮는다.
//   flatTag = '60°' 이름표 거리, sumUp = '합' 이름표를 밑변에서 올리는 거리(px), still = 정지 그림 이름표 가운데 높이(px — 평평한 판 · 공).
export const CURVED_SPACE = {
  focus: 0.5,
  flatTag: { wide: { gap: 21, inset: 24 }, narrow: { gap: 13, inset: -2 } },
  sumUp: { wide: 84, narrow: 36 },
  still: { wide: [488, 488], narrow: [299, 494] },
  sphereTag: { wide: 26, narrow: 18 },
  narrow: { focus: 0.625, zoom: 0.25, sphere: { x: 955, y: 408, d: 150 } },
  cover: { box: [436, 150, 768, 492], dx: 340 },
};

// ── 「바늘 신호」(needle-signal, wire-1): 흔들림 k번의 낱말 = '오'·'왼'을 k개 늘어놓은 것(차례가 다르면 다른 낱말) — 2ᵏ개
export function swingWords(k) {
  let out = [''];
  for (let i = 0; i < k; i++) out = out.flatMap((w) => [`${w}오`, `${w}왼`]);
  return out;
}
/** swingTotal(m) = 1번부터 m번까지 흔든 낱말 수의 합 — swingTotal(4) = 2 + 4 + 8 + 16 = 30(알파벳 26자를 다 담는다) */
export const swingTotal = (m) => Array.from({ length: m }, (_, i) => swingWords(i + 1).length).reduce((a, b) => a + b, 0);
// ev-needle(1536×1024): 틀 가로대에서 내려온 쇠막대 끝의 빈 고리 — 굽은 바닥(실을 걸 자리) (789, 516)px(세 배로 키운 사진에서 잼).
// fx-needle(1024²): 실 위 끝(돌림 축) (507, 0)px, 바늘 막대 x 54~961 · y 740~797. 배율 0.2면 막대가 그림의 코일(x 640~940) 안 세로 약 670px에 걸린다.
export const NEEDLE_HOOK = { x: 789, y: 516 };
export const NEEDLE = { pivot: [507, 0], size: 1024, scale: 0.2, swing: 13, bar: [54, 740, 961, 797] };
/** 바늘 조각 상자(그림 px) — 실 위 끝이 고리에 오도록 */
export function needleBox() {
  const s = NEEDLE.scale;
  return { left: NEEDLE_HOOK.x - NEEDLE.pivot[0] * s, top: NEEDLE_HOOK.y - NEEDLE.pivot[1] * s, size: NEEDLE.size * s };
}

// ── 「빈자리 채우기」(fill-seats, eight-1): ev-seats(1536×1024) 의자 여덟(앞줄 넷 · 뒷줄 넷)의 앉는 판 가운데(px) — 키운 사진에서 잼.
//   앞줄 판 폭 약 180px, 뒷줄 약 120px(멀어서 작다). 앉은 자리 y = 앉는 판 앞쪽(무릎이 판 앞 끝에 오게).
//   who = 학생 그림(서로 다른 셋 — fx-student-a·b·c), 이웃(옆·앞뒤)은 다른 얼굴. flip = 좌우 뒤집기, light = 밝기.
export const SEATS = [
  { x: 402, y: 676, row: 0, who: 'a', flip: false, light: 1 }, { x: 610, y: 676, row: 0, who: 'b', flip: false, light: 0.96 },
  { x: 855, y: 679, row: 0, who: 'c', flip: false, light: 1.04 }, { x: 1078, y: 680, row: 0, who: 'b', flip: true, light: 1 },
  { x: 527, y: 566, row: 1, who: 'c', flip: true, light: 0.86 }, { x: 676, y: 566, row: 1, who: 'a', flip: true, light: 0.9 },
  { x: 822, y: 566, row: 1, who: 'b', flip: true, light: 0.86 }, { x: 986, y: 566, row: 1, who: 'a', flip: false, light: 0.84 },
];
// 학생 그림 셋(칠해진 곳만 오려 담은 webp의 px): w·h = 그림 크기, seat = 엉덩이가 판에 닿는 자리, knee = 무릎 아래 끝, face = 얼굴 가운데, faceR = 얼굴 반지름.
//   scale = 앞줄 배율(셋의 무릎 아래 길이를 견주어 같은 사람 크기로). 뒷줄은 BACK_ROW배(등받이 폭 비 0.76보다 조금 크게 — 앞줄 머리 위로 얼굴이 보이게).
export const STUDENTS = {
  a: { id: 'fx-student-a', w: 521, h: 1131, seat: [222, 740], knee: 780, face: [238, 150], faceR: 82, scale: 0.41 },
  b: { id: 'fx-student-b', w: 459, h: 939, seat: [229, 605], knee: 640, face: [232, 115], faceR: 72, scale: 0.48 },
  c: { id: 'fx-student-c', w: 491, h: 1183, seat: [245, 735], knee: 790, face: [225, 130], faceR: 88, scale: 0.385 },
};
export const BACK_ROW = 0.83;
// 무리(누름마다 앉는 의자, SEATS 차례): 장터 셋(왼쪽) · 여관 셋(가운데) · 복도 둘(오른쪽) — 앞줄이 뒷줄 옆자리보다 늦게 앉지 않게(뒷줄 학생은 앞줄 학생 뒤에 숨는다)
export const SEAT_GROUPS = [[0, 4, 1], [5, 2, 6], [3, 7]];
export const seatCounts = () => SEAT_GROUPS.reduce((acc, g) => [...acc, (acc.at(-1) ?? 0) + g.length], []);
const seatScale = (S) => STUDENTS[S.who].scale * (S.row ? BACK_ROW : 1);
/** 학생 조각 상자(그림 px) */
export function studentBox(i) {
  const S = SEATS[i];
  const P = STUDENTS[S.who];
  const k = seatScale(S);
  const ax = S.flip ? P.w - P.seat[0] : P.seat[0];
  return { left: S.x - ax * k, top: S.y - P.seat[1] * k, w: P.w * k, h: P.h * k };
}
/** 사람 상자(칠해진 곳 — 오린 그림 둘레 8px은 빈칸): l·t·r·b, 무릎 아래 끝(knee), 얼굴 가운데(face)·반지름(faceR) — 그림 px */
export function studentBody(i) {
  const S = SEATS[i];
  const P = STUDENTS[S.who];
  const k = seatScale(S);
  const b = studentBox(i);
  return { l: b.left + 8 * k, t: b.top + 8 * k, r: b.left + b.w - 8 * k, b: b.top + b.h - 8 * k, knee: b.top + P.knee * k,
    face: [b.left + (S.flip ? P.w - P.face[0] : P.face[0]) * k, b.top + P.face[1] * k], faceR: P.faceR * k };
}
// 이름표 자리(그림 %): 무리 이름표(무리 위 벽 — 벽 그림 액자와 뒷줄 모자 사이), 수(가운데 위). 폰은 그림판을 줄여(need) 학생 조각 상자 여덟(x 16.8~79.6%)이 다 든다.
export const FILL_SEATS = { groups: [[32.5, 27.6], [53, 27.6], [67.5, 27.6]], count: [48, 20.5], focus: 0.48, need: 0.66 };

// ══ 9장 베를린(쌓이는 물결 · 확대경 · 고르게 묶기 · 좁아지는 폭 · 또렷해지는 초상 · 한 칼에 자른 선 · 같은 강의, 두 방 · 꺼지지 않는 등불) ══
//   그림에서 재야 하는 자리(칠판·확대경·책상·등불·자의 자리)는 그림이 온 뒤 사건 조각에서 더한다.
// ── 괴물 함수 f(x) = Σ 2⁻ᵏ cos(13ᵏπx). (7장의 sawPartial은 다른 톱니 — x/2의 물결 합)
/** sawSum(x, n) = 앞 n개 물결의 합 Σ_{k<n} 2⁻ᵏ cos(13ᵏπx). 배정밀도라 n은 11쯤까지만 정확하다(오차 약 1e-7, 20이면 약 2e-4). */
export function sawSum(x, n) {
  let s = 0;
  for (let k = 0; k < n; k++) s += 2 ** -k * Math.cos(13 ** k * Math.PI * x);
  return s;
}
/** 물결 k(0부터) 하나의 가장 가파른 기울기 2⁻ᵏ·13ᵏπ = 6.5ᵏπ — 3.14 · 20.42 · 132.73 */
export const sawSlope = (k) => 6.5 ** k * Math.PI;
/** 이름표의 가파름 글: 소수 첫째 자리 */
export const fmtSlope = (v) => v.toFixed(1);
/** 앞 n개를 뺀 꼬리의 크기 1/2ⁿ + 1/2ⁿ⁺¹ + … = 2^(1−n) — 어느 x에서나 이 안 */
export const sawTail = (n) => 2 ** (1 - n);
/** 동그라미를 m배로 본 창(반폭 = 반지름 ÷ m)에서 굽은 폭 ÷ 창 지름 — m = 10 → 1/39.9, 100 → 1/400 */
export const sagRatio = (m) => (1 - Math.sqrt(1 - 1 / (m * m))) / (2 / m);
// 톱니 조각 판(tools/gen-art.py saw_frame): fx-saw-1·2·3은 x 0~2 → 가로 120~1800, y 0 → 세로 640, 1 = 280px.
//   fx-saw-z13·z169는 x = at 둘레를 키운 정사각 판 — X −1~1 → 가로 c ± r, Y 0 → 세로 c, 1 = one. 확대경 원 = 가운데 (c, c) 반지름 r 안쪽.
export const SAW_FRAME = { w: 1920, h: 1280, x0: 120, unit: 840, y0: 640, one: 280 };
export const SAW_ZOOM = { size: 1920, c: 960, r: 840, one: 280, at: 1 / 5 };
/** (x, y) → fx-saw-1·2·3 판의 px */
export const sawPt = ([x, y]) => [SAW_FRAME.x0 + SAW_FRAME.unit * x, SAW_FRAME.y0 - SAW_FRAME.one * y];
/**
 * 동그라미를 m배로 본 확대경 창 안의 원판(계획서 판단 12) — 0~1 상자(창 원이 꼭 들어맞는 정사각형), 아래가 +.
 * 창 한가운데가 동그라미의 맨 위 점이다. 창 반지름을 1로 하면 원판은 가운데 (0, m) · 반지름 m.
 * 앞의 n + 1점 = 윗변(원의 굽이, 왼쪽 → 오른쪽), 나머지 n − 1점 = 창 원을 따라 아래로 돌아오는 변.
 */
export function discPoly(m, n = 48) {
  const u0 = Math.sqrt(1 - 1 / (4 * m * m)); // 원판과 창 원이 만나는 곳: 아래로 1/(2m)
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = u0 * ((2 * i) / n - 1);
    out.push([u, m - Math.sqrt(m * m - u * u)]);
  }
  const t0 = Math.asin(1 / (2 * m));
  for (let i = 1; i < n; i++) {
    const t = t0 + ((Math.PI - 2 * t0) * i) / n;
    out.push([Math.cos(t), Math.sin(t)]);
  }
  return out.map(([u, v]) => [(u + 1) / 2, (v + 1) / 2]);
}
/**
 * 구간 [x0, x1]에서 sawSum(·, n)의 값을 꼭 감싸는 범위 { lo, hi }: 64칸으로 재고, 잰 점 사이의 모자람을 식으로 더한다
 * (물결 k는 칸 h 안에서 2⁻ᵏ(13ᵏπh)²/8까지 더 나갈 수 있다. 그 값이 높이 2⁻ᵏ보다 커지는 잔물결은 재지 않고 높이를 통째로 더한다).
 */
function sawRange(x0, x1, n) {
  const SUB = 64;
  const h = (x1 - x0) / SUB;
  let K = 0; // 재는 물결의 수
  let slack = 0;
  for (let k = 0; k < n; k++) {
    const miss = (13 ** k * Math.PI * h) ** 2 / 8; // k가 커질수록 커진다
    if (miss < 1) K = k + 1;
    slack += 2 ** -k * Math.min(1, miss);
  }
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= SUB; i++) {
    const v = sawSum(x0 + h * i, K);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  return { lo: lo - slack, hi: hi + slack };
}
/** 열마다의 범위 [{ lo, hi }]를 띠 다각형으로: 열 경계 i마다 양옆 두 열의 가장 높은·낮은 값(그래서 띠가 열 안의 곡선을 늘 감싼다). at(i, hi, lo) → [윗점, 아랫점] */
function bandPoly(ranges, at) {
  const n = ranges.length;
  const row = Array.from({ length: n + 1 }, (_, i) => {
    const l = ranges[Math.max(0, i - 1)];
    const r = ranges[Math.min(n - 1, i)];
    return at(i, Math.max(l.hi, r.hi), Math.min(l.lo, r.lo));
  });
  return [...row.map((p) => p[0]), ...row.map((p) => p[1]).reverse()];
}
/** 「고르게 묶기」의 금박 띠: 물결 셋의 곡선 위아래 ±pad를 cols열로 감싼 다각형(fx-saw-1·2·3 판의 0~1 상자 — polygonClip에 바로). 꼭짓점 2(cols + 1).
 *  420열에서는 pad와 상관없이 두께 바닥이 약 0.5(열마다 0.37~0.65 — 촘촘한 169 물결의 폭)라, pad가 0.3보다 작으면 실처럼 보이지 않는다. 실 굵기는 조각 그림(fx-saw-3) mask로. */
export function tailBand(cols, pad) {
  const w = 2 / cols;
  const pt = (x, y) => { const [px, py] = sawPt([x, y]); return [px / SAW_FRAME.w, py / SAW_FRAME.h]; };
  return bandPoly(Array.from({ length: cols }, (_, c) => sawRange(c * w, (c + 1) * w, 3)), (i, hi, lo) => [pt(i * w, hi + pad), pt(i * w, lo - pad)]);
}

// ── 사건 ① 화면의 자리(saw-grow · lens-zoom · tail-bind). 그림에서 잰 값(1536×1024 px)
// SAW_BOARD = ev-saw-board의 칠판 안쪽 [왼, 위, 오른, 아래]: 나무틀의 붉은 갈색이 끝나는 자리를 세 줄씩 재서 x 270~1263, y 122~757 — 틀에 닿지 않게 2~4px 들임
export const SAW_BOARD = [272, 126, 1260, 754];
export const SAW_IDS = ['fx-saw-1', 'fx-saw-2', 'fx-saw-3'];
/** 톱니 조각 판을 s배로 줄여 곡선 가운데(x = 1, y = 0)를 그림의 점 c에 놓을 때 판의 상자 { left, top, w, h }(그림 px) */
export function sawPlate(c, s) {
  const [px, py] = sawPt([1, 0]);
  return { left: c[0] - px * s, top: c[1] - py * s, w: SAW_FRAME.w * s, h: SAW_FRAME.h * s };
}
/** 같은 자리의 곡선 한 바퀴 상자(x 0~2, 세로 ±half) { left, top, w, h } */
export const sawSpan = (c, s, half) => ({ left: c[0] - SAW_FRAME.unit * s, top: c[1] - half * SAW_FRAME.one * s, w: 2 * SAW_FRAME.unit * s, h: 2 * half * SAW_FRAME.one * s });
// live = 움직임: 곡선 가운데 c, 배율 s, 이름표 두 줄의 세로(곡선 아래). 넓은 화면은 세로 −2~2(448px)가 대화 상자·단추 위에 다 들게 줄여 올린다.
//   폰은 곡선 한 바퀴가 그림 가로의 33%(가장 좁은 360×800은 34.6%가 보인다).
// rows = 정지 그림 세 줄: 곡선 가운데 x · 줄마다 세로 y · 배율 s. 넓은 화면 이름표는 줄 오른쪽(lx), 폰은 줄 아래(labels). 넓은 화면 셋째 줄은 1280×720(그림 세로 710px까지 보임)에서도 대화 상자 위.
const SAW_LIVE = { wide: { c: [768, 352], s: 0.4, labels: [600, 642] }, narrow: { c: [768, 385], s: 0.302, labels: [576, 618] } };
export const SAW_GROW = {
  live: SAW_LIVE, half: [1, 1.5, 1.75],
  rows: { wide: { x: 700, y: [193, 367, 586], s: 0.225, lx: 916 }, narrow: { x: 768, y: [187, 370, 597], s: 0.21, labels: [264, 476, 718] } },
};
// 「고르게 묶기」: 같은 자리, 밤 밝기. pad = 첫 띠의 폭(±1/4), half = 줄마다 곡선(과 띠)의 세로 반폭
export const TAIL_BIND = {
  live: SAW_LIVE, night: 0.55, cols: 420, pad: sawTail(3), half: [2, 1.75, 1.75],
  rows: { wide: { x: 700, y: [226, 414, 590], s: 0.175, lx: 870 }, narrow: { x: 768, y: [219, 422, 615], s: 0.16, labels: [325, 518, 711] } },
};
// 「확대경」: ev-lens-desk의 연필 동그라미(720방향에서 가장 어두운 자리에 타원을 맞춤 — 가운데 (436.2, 488.7), 반지름 125.5·116.3의 아주 조금 타원)와 종이(세로 489 줄에서 x 265~1322, y 176~800)
export const LENS_SPOT = { x: 436.2, y: 488.7, r: 121 };
export const LENS_PAPER = [265, 176, 1322, 800];
// fx-lens(1024²) 유리 구멍: 가운데, 안쪽 반지름 194.9~202.4(조금 찌그러짐)를 다 덮는 창 반지름 r, 고리 바깥 반지름 ring(약 234~250 — 손잡이 쪽은 이음쇠)
export const LENS_HOLE = { x: 389.7, y: 293.2, r: 206, ring: 248, size: 1024 };
/** 창(가운데 c, 반지름 r)에 고리가 맞도록 확대경 그림을 놓는 상자 { k, left, top, size }(그림 px) */
export function lensPlace(c, r) {
  const k = r / LENS_HOLE.r;
  return { k, left: c[0] - LENS_HOLE.x * k, top: c[1] - LENS_HOLE.y * k, size: LENS_HOLE.size * k };
}
// live = 그림 한가운데의 확대경(창 지름 23~24%, 그림 가로 30% 안 — 손잡이까지 그림 안). still = 정지 그림 네 창(넓은 화면 두 줄 두 칸, 폰 위아래 네 칸). cam = 폰 카메라(처음엔 종이 위 동그라미 → 첫 누름에 한가운데)
export const LENS_ZOOM = {
  mags: [10, 100], zoom: ['fx-saw-z13', 'fx-saw-z169'],
  live: { wide: { c: [768, 372], r: 170, label: [736, 614] }, narrow: { c: [768, 352], r: 185, label: [768, 628] } },
  still: {
    wide: { r: 92, at: [[700, 240], [1060, 240], [700, 508], [1060, 508]], label: [0, 137] },
    narrow: { r: 68, at: [[650, 205], [650, 376], [650, 547], [650, 717]], label: [94, 0] },
  },
  cam: [LENS_SPOT.x / 1536, 0.5],
};

// ── 「좁아지는 폭」(band-narrow, wei-3): 자리 a = 2/7, 오차 ε마다 남기는 물결 N과 폭 δ
export const CONT_STEPS = [{ eps: 1, N: 3, delta: 1 / 400 }, { eps: 0.5, N: 4, delta: 1 / 5000 }, { eps: 0.25, N: 5, delta: 1 / 70000 }];
/** |f(x) − f(a)|의 약속된 한도: 앞 N개 물결의 기울기 합 π(6.5ᴺ − 1)/5.5 × δ + 두 자리 꼬리 4/2ᴺ — 0.8907 · 0.4538 · 0.2197 */
export const contBound = (N, delta) => ((Math.PI * (6.5 ** N - 1)) / 5.5) * delta + 4 / 2 ** N;
const BAND_VIEW = { x: 3, y: 1.6 }; // 창의 반폭 = δ의 세 배, 반높이 = ε의 1.6배
/** 창의 반폭·반높이 { x: 3δ, y: 1.6ε } — 자리 (a, f(a))를 가운데로 */
export const bandWindow = (step) => ({ x: BAND_VIEW.x * step.delta, y: BAND_VIEW.y * step.eps });
/**
 * 창 [a − half, a + half]를 cols열로 나눈 f(x) − f(a)의 범위 [{ lo, hi }]. 열마다 64칸, 물결 9개(그보다 잔물결은 2⁻⁸ 아래라 창에서 안 보인다).
 * 열 안의 어느 자리도 범위 밖으로 나가지 않는다(sawRange).
 */
export function sawEnvelope({ a, half, cols = 120, waves = 9 }) {
  const c = sawSum(a, waves);
  const w = (2 * half) / cols;
  return Array.from({ length: cols }, (_, k) => {
    const r = sawRange(a - half + k * w, a - half + (k + 1) * w, waves);
    return { lo: r.lo - c, hi: r.hi - c };
  });
}
/** 곡선 범위를 창(세로 ±1.6ε)의 0~1 상자 다각형으로. pad = 창 높이에 견준 반 두께 — 그보다 가느다란 곳만 넓힌다(보이는 최소 2px = 1px ÷ 창 높이) */
export function envelopePoly(env, { eps, pad }) {
  const y = (v) => 0.5 - v / (2 * BAND_VIEW.y * eps);
  return bandPoly(env, (i, hi, lo) => {
    const thin = Math.max(0, 2 * pad - (y(lo) - y(hi))) / 2;
    return [[i / env.length, y(hi) - thin], [i / env.length, y(lo) + thin]];
  });
}

/**
 * 창(0~1 상자) 안의 띠 자리: 위아래 금박 띠는 안쪽 변이 꼭 ±ε, 양옆 은빛 띠는 안쪽 변이 꼭 ±δ(두께 t·s는 바깥으로).
 * 창이 늘 폭의 세 배 · 오차의 1.6배라 세 창의 자리가 같다(ε → 0.1875, δ → 1/3).
 */
export function bandMarks(step, { t, s }) {
  const w = bandWindow(step);
  const y = step.eps / (2 * w.y);
  const x = step.delta / (2 * w.x);
  return { top: [0.5 - y - t, 0.5 - y], bottom: [0.5 + y, 0.5 + y + t], left: [0.5 - x - s, 0.5 - x], right: [0.5 + x, 0.5 + x + s] };
}
/**
 * 앞 창 → 다음 창으로의 2D 확대: 두 창이 같은 때에 같은 비(가로 sx · 세로 sy = 두 창의 실제 비)로 함께 커진다.
 * steps = [{ at: 0~1, old: [가로, 세로 배율](1 → sx·sy), now: [가로, 세로 배율](1/sx·1/sy → 1) }] — 로그 간격이라 커지는 빠르기가 고르고, 어느 순간에도 old ÷ now = sx·sy.
 */
export function bandZoom(from, to, n = 14) {
  const [a, b] = [bandWindow(from), bandWindow(to)];
  const [sx, sy] = [a.x / b.x, a.y / b.y];
  const steps = Array.from({ length: n + 1 }, (_, i) => ({ at: i / n, old: [sx ** (i / n), sy ** (i / n)], now: [sx ** (i / n - 1), sy ** (i / n - 1)] }));
  return { sx, sy, steps };
}
// 화면의 자리(ev-saw-board 그림 px): 창의 가운데 c · 가로 w(그림의 34% 안) · 세로 h, 이름표 두 줄의 세로(창 위 '오차' · 창 아래 '폭'), t·s = 금박·은빛 띠의 두께(창에 견준 비), pad = 곡선의 가장 가는 반 두께(창 높이에 견준 비).
//   rows = 정지 그림 세 창: 넓은 화면은 이름표가 창 오른쪽(lx), 폰은 창 아래(labels).
export const BAND_NARROW = {
  a: 2 / 7, cols: 120, waves: 9, evening: 0.8,
  live: {
    wide: { c: [768, 392], w: 500, h: 392, labels: [172, 614], t: 0.026, s: 0.02, pad: 0.005 },
    narrow: { c: [768, 410], w: 500, h: 420, labels: [172, 650], t: 0.026, s: 0.02, pad: 0.005 },
  },
  rows: {
    wide: { x: 640, y: [222, 404, 586], w: 400, h: 156, lx: 866, t: 0.045, s: 0.018, pad: 0.0115 },
    narrow: { x: 768, y: [202, 408, 614], w: 364, h: 128, labels: [288, 494, 700], t: 0.05, s: 0.018, pad: 0.0135 },
  },
};

// ── 「또렷해지는 초상」(edge-clear, door-open): ev-atlas-portraits(1536×1024) 나선 액자 열하나의 가운데 · 안쪽 타원 반지름(그림 px) · 기울기(도, −는 시계 반대).
//   그린 그림에서 잼: 가운데서 240방향으로 나가며 금빛 안쪽 테(빨강 148 넘음)를 처음 만나는 자리에 기운 타원을 맞춤(튀는 점은 버림). 안쪽(옛날)부터 — 그림 담당이 셈한 본보다 가로로 벌어져 나왔다.
export const ATLAS_FRAMES = [[767, 441, 44, 55, -4.8], [939, 366, 43, 54, -4], [840, 246, 42.5, 53, -4.4], [699.5, 215.5, 42.5, 52, -1.3], [589, 303.5, 44.5, 56.5, -0.8], [537.5, 455.5, 43, 55.5, -3.2],
  [588.5, 625, 44.5, 56.5, -4.3], [716.5, 713.5, 43.5, 54, -5.8], [833, 742.5, 41.5, 52.5, -6.6], [927, 658.5, 45, 56, -5], [1016, 531.5, 45, 55.5, -4.4]]
  .map(([x, y, rx, ry, tilt]) => ({ x, y, rx, ry, tilt }));
/** 액자 F의 기운 타원을 g px 키운 다각형(그림판 0~1 상자, n점 — polygonClip에) */
export function atlasPoly(F, g = 0, n = 48) {
  const t = (F.tilt * Math.PI) / 180;
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    const x = (F.rx + g) * Math.cos(a);
    const y = (F.ry + g) * Math.sin(a);
    return [(F.x + x * Math.cos(t) - y * Math.sin(t)) / 1536, (F.y + x * Math.sin(t) + y * Math.cos(t)) / 1024];
  });
}
// 첫 누름에 또렷해지는 안쪽 초상의 수, rim = 금테를 다 덮는 키움(px), 액자가 다 들게 그림판을 맞추는 범위 — need: 폰에서 화면 폭에 들어야 할 그림 가로, y: 넓은 화면에서 대화 상자 위에 들어야 할 그림 세로
export const EDGE_CLEAR = { first: 5, rim: 14, night: 0.8, fit: { need: 0.415, y: [0.137, 0.8] } };
export const ATLAS_WHO = ['zeno', 'archimedes', 'madhava', 'newton', 'leibniz', 'euler', 'gauss', 'cauchy', 'riemann', 'weierstrass', 'cantor'];

// ── 「한 칼에 자른 선」(line-cut, ded-stone): 세로 자 — ruler = { bottom: 눈금 0의 세로, top: 눈금 2의 세로 }
// CUT_RULER = ev-cut-line의 세로 자(그림 px): 나무빛(빨강 − 파랑 > 70)이 시작되고 끝나는 자리를 가로 아홉 줄·세로 다섯 줄에서 잼 — x 749.5~788, y 46~785
export const CUT_RULER = { left: 750, right: 788, x: 769, top: 46, bottom: 785 };
export const cutY = (v, ruler) => ruler.bottom + ((ruler.top - ruler.bottom) * v) / 2;
export const CUTS = [Math.SQRT2, Math.SQRT2, 1]; // 누름마다 칼이 닿는 자리: 빈틈 · 채움 · 1
/** 1로 다가가는 점 1/2, 3/4, 7/8, … = 1 − 1/2ⁿ */
export const halvesUp = (n) => 1 - 1 / 2 ** n;

// 칼 조각 fx-knife(1024²): 날끝과 손잡이 끝, 칠해진 범위 paint [왼, 위, 오른, 아래](그림에서 잼). 금실 조각 fx-gold-thread(1536×1024): 별빛이 없는 고른 토막과 그 가운데 선(별빛이 남으면 선 위의 점처럼 보인다)
export const KNIFE = { tip: [42, 469], end: 956, paint: [42, 437, 956, 526], size: 1024 };
export const CUT_ROPE = { x0: 510, x1: 690, y: 474, w: 1536, h: 1024 };
/** 금실 조각을 자 길이에 맞춰 세우는 배율 { k }(토막의 왼쪽 끝이 0, 오른쪽 끝이 2) */
export const ropeBox = (ruler) => ({ k: (ruler.bottom - ruler.top) / (CUT_ROPE.x1 - CUT_ROPE.x0) });
/** 날끝이 자리 (x + off, y)에 오게 칼을 k배로 놓는 상자 { left, top, w, h }(그림 px) */
export const knifeBox = ([x, y], k) => ({ left: x + LINE_CUT.off - KNIFE.tip[0] * k, top: y - KNIFE.tip[1] * k, w: KNIFE.size * k, h: KNIFE.size * k });
// off = 날끝이 금실 가운데에서 떨어진 거리, rope = 금실 띠의 반폭, gap = 빈틈, lap = 이어졌을 때 두 반쪽이 겹치는 길이의 반(실금이 비치지 않게), dot·half = 칼끝의 점과 다가가는 점의 지름(그림 px). label = 이름표 왼쪽 가운데의 자리(자 가운데 x, 칼끝 y에서).
// fit = 넓은 화면에서 대화 상자 위에 다 들어야 할 그림 세로(자의 위 끝~아래 끝). still = 정지 그림 자 셋의 가로(가운데는 그린 자 그대로, 양옆은 그 자를 잘라 낸 세로 사본). 폰은 이름표가 자 아래(labelY)
export const LINE_CUT = {
  off: 4, rope: 4.5, gap: 12, lap: 1.4, dot: 26, half: 19, fit: [0.035, 0.777],
  live: { wide: { k: 0.4, label: [34, 54] }, narrow: { k: 0.26, label: [30, 66] } },
  still: { wide: { x: [490, 769, 1048], k: 0.2, label: [30, 60] }, narrow: { x: [604, 769, 934], k: 0.103, labelY: 800 } },
};

// ── 「같은 강의, 두 방」(two-rooms, sun-1): 여섯 쪽지 가운데 서재에 있는 것 · 빠진 것(강의실에서 베껴 옮기는 것)
export const SLIP_HAVE = [1, 3, 6];
export const SLIP_MISSING = [2, 4, 5];
// 쪽지 조각 fx-lecture-slip(1024²): 칠해진 범위 paint [왼, 위, 오른, 아래]. 비스듬히 그려져 있어 tilt(도)만큼 돌리면 위아래 변이 수평이 된다 —
//   돌린 뒤의 칠해진 범위 box(칠해진 가운데에서 잰 px). flat = 책상 면에 눕힌 만큼의 세로 비(2D).
export const SLIP = { size: 1024, paint: [56, 238, 931, 776], tilt: -14, box: [-412, -217, 403, 196], flat: 0.8 };
// ROOMS = ev-two-rooms의 두 책상(위 강의실 · 아래 서재). desk = 책상 면의 세로 [뒤 모서리, 앞 모서리](가로 다섯 줄에서 잼),
//   rows = 쪽지 두 줄(뒤 · 앞): 세로 y, 가로 크기 w, 옆 장까지의 거리 dx — 뒤 줄이 조금 작고 촘촘하다(원근). 여섯 장이 모두 그림 가운데 34% 안.
export const ROOMS = [
  { desk: [169, 345], rows: [{ y: 217, w: 138, dx: 154 }, { y: 296, w: 150, dx: 168 }], pile: [768, 258] },
  { desk: [658, 852], rows: [{ y: 713, w: 144, dx: 160 }, { y: 788, w: 156, dx: 173 }], pile: [768, 752] },
];
const SLIP_TURN = [-2, 1.6, -1, 2.2, -1.4, 0.8]; // 손으로 놓은 것처럼 조금씩 다르게(도)
const slipH = (w) => (w * SLIP.flat * (SLIP.box[3] - SLIP.box[1])) / (SLIP.box[2] - SLIP.box[0]);
/** 방(0 강의실 · 1 서재)의 여섯 자리 [{ x, y(가운데), w, h(칠해진 크기), turn }] — 읽는 차례(뒤 줄 1·2·3, 앞 줄 4·5·6) */
export const slipSpots = (room) => ROOMS[room].rows.flatMap((R, r) => [-1, 0, 1].map((c, i) => ({ x: 768 + c * R.dx, y: R.y, w: R.w, h: slipH(R.w), turn: SLIP_TURN[(r * 3 + i + room * 2) % 6] })));
/** 누르기 전: 같은 쪽지들이 책상 한가운데 묶음으로(강의실 여섯 · 서재 셋, 뒤가 위) */
export const slipPile = (room) => {
  const S = slipSpots(room);
  const n = room ? SLIP_HAVE.length : S.length;
  return S.map((q, i) => { const k = room ? SLIP_HAVE.indexOf(i + 1) : i; const at = k < 0 ? 0 : k; return { ...q, x: ROOMS[room].pile[0] + (at % 2 ? 3 : -3), y: ROOMS[room].pile[1] + (n - 1) * 1.5 - at * 3 }; });
};
/** 쪽지 q의 상자(w × h) 안에 조각 그림을 놓는 자리 { size, left, top, origin }: 칠해진 가운데를 축으로 돌리고 눕힌 모습이 상자에 꼭 찬다 */
export function slipImg(q) {
  const k = q.w / (SLIP.box[2] - SLIP.box[0]);
  const c = [(SLIP.paint[0] + SLIP.paint[2]) / 2, (SLIP.paint[1] + SLIP.paint[3]) / 2];
  return {
    size: SLIP.size * k,
    left: q.w / 2 - c[0] * k - (k * (SLIP.box[0] + SLIP.box[2])) / 2,
    top: q.h / 2 - c[1] * k - (k * SLIP.flat * (SLIP.box[1] + SLIP.box[3])) / 2,
    origin: c.map((v) => v / SLIP.size),
  };
}
// 이름표는 두 책상 사이의 어두운 나무(세로 345~478). fit = 넓은 화면에서 대화 상자 위에 다 들어야 할 그림 세로
export const TWO_ROOMS = { label: [768, 412], fit: [0.14, 0.905] };
// ── 「꺼지지 않는 등불」(night-lamps, lamp-1): 뮌스터 · 도이치크로네 · 브라운스베르크의 햇수와 모두
export function lampYears() {
  const years = [1, 6, 7];
  return [...years, years.reduce((a, b) => a + b, 0)];
}
// ev-country-night에서 잰 것(그림 px). NIGHT_PANES = 창 유리 네 칸 [왼, 위, 오른, 아래]: 파랑 − 빨강 > 45인 자리를 가로 여덟 줄·세로 아홉 줄에서 재고, 풀밭인 아랫변은 창턱의 밝은 줄(428) 바로 위. NIGHT_WINDOW = 창틀 바깥
export const NIGHT_PANES = [[661, 148, 765, 278], [779, 148, 884, 278], [661, 288, 765, 427], [780, 288, 884, 427]];
export const NIGHT_WINDOW = [612, 98, 938, 475];
// 등불 조각 fx-lamp(1024²): 칠해진 범위 paint, 받침의 가로 foot, 불꽃 한가운데 flame
export const LAMP_ART = { size: 1024, paint: [320, 46, 713, 962], foot: [371, 658], flame: [517, 400] };
// LAMP_SPOT = 등불 받침의 아래 가운데(책상 윗면 세로 519~561 — 잉크병과 책 사이의 빈 곳 한가운데)와 등불의 높이
export const LAMP_SPOT = { x: 768, y: 552, h: 178 };
/** 등불 그림(1024²)을 자리 L에 세우는 상자 { left, top, size } */
export function lampBox(L) {
  const k = L.h / (LAMP_ART.paint[3] - LAMP_ART.paint[1]);
  return { left: L.x - ((LAMP_ART.foot[0] + LAMP_ART.foot[1]) / 2) * k, top: L.y - LAMP_ART.paint[3] * k, size: LAMP_ART.size * k };
}
// 이름표 세 줄은 등불 아래 책상 앞면(가로 480~1025, 세로 576~820). fit = 넓은 화면에서 대화 상자 위에 다 들어야 할 그림 세로(창틀 위 ~ 셋째 줄)
export const NIGHT_LAMPS = { labels: [624, 669, 714], fit: [0.075, 0.728] };

// ══ 10장 할레(의자와 사람 · 짝수 짝짓기 · 들고 온 생각들 · 대각선 …) ══
//   그림 자리 상수는 그림 보고(.superpowers/ch10/ch10-art-report.md (다))에서 잰 값 그대로. 조각 그림의 칠해진 범위는 알파 > 40에서 잼.
// ── 장부 ev-ledger(1536×1024, 옮긴 뒤): 목록 6줄 표의 네 모서리(조금 원근 — 아래가 넓음)와 새 수 줄
export const LEDGER = { tl: [578, 166], tr: [983, 157], bl: [545, 579], br: [992, 575], newRow: { x: [539, 995], y: [610, 679] } };
/** 표 안의 점(u 가로 0~1, v 세로 0~1): 네 모서리의 쌍선형 보간 */
export function ledgerPoint(u, v) {
  const { tl, tr, bl, br } = LEDGER;
  return [0, 1].map((k) => (1 - u) * (1 - v) * tl[k] + u * (1 - v) * tr[k] + (1 - u) * v * bl[k] + u * v * br[k]);
}
/** 칸 (row 0~5, col 0~5)의 모서리 점(a = 세로선 0~6, b = 가로선 0~6). row 6 = 새 수 줄(곧은 네모) */
function ledgerCorner(row, a, b) {
  if (row < 6) return ledgerPoint(a / 6, b / 6);
  const { x, y } = LEDGER.newRow;
  return [x[0] + ((x[1] - x[0]) * a) / 6, y[0] + (y[1] - y[0]) * (b - 6)];
}
/** 칸 가운데 [x, y] */
export const ledgerCell = (row, col) => ledgerCorner(row, col + 0.5, row + 0.5);
/** 칸의 네 모서리(왼위 · 오위 · 오아래 · 왼아래) — inset(칸 크기에 견준 비)만큼 안쪽으로 */
export const ledgerQuad = (row, col, inset = 0) => [[col + inset, row + inset], [col + 1 - inset, row + inset], [col + 1 - inset, row + 1 - inset], [col + inset, row + 1 - inset]].map(([a, b]) => ledgerCorner(row, a, b));
// ── 대각선의 수(대본 머리 '대각선의 수' — 이 장 전체에서 같다)
export const DIAG_ROWS = ['314159', '550000', '141421', '718281', '123456', '618033'];
/** n번 수의 n째 자리 */
export const diagDigits = () => DIAG_ROWS.map((r, n) => Number(r[n]));
/** 5가 아니면 5로, 5면 4로(0과 9를 쓰지 않아 쓰는 법이 둘인 수를 피한다) */
export const flipDigit = (d) => (d === 5 ? 4 : 5);
export const diagNumber = () => diagDigits().map(flipDigit).join('');
// ── 강당 앞줄 ev-hall-rows: 이름 카드를 얹을 앉는 자리 가운데(윗줄 넷 · 아랫줄 넷). 빈 의자 = 윗줄 둘째
export const HALL_SEATS = [[595, 573], [710, 578], [819, 573], [934, 578], [578, 775], [702, 770], [832, 775], [956, 770]];
export const EMPTY_SEAT = 1;
// ── 모두 빛나는 지도 ev-map-all: 액자 안쪽 타원(가운데 · 반지름) 열하나 — 9장 ATLAS_FRAMES와 같은 순서지만 그림이 옮겨져 다른 값
export const MAP_ALL_FRAMES = [[768.4, 434.2, 41, 49.5], [936.5, 363.9, 40, 49], [835.4, 241.8, 40.5, 49.5], [695.8, 218.5, 39.5, 49], [580.2, 295.7, 40, 49.5], [510.1, 436.6, 40, 49.5],
  [553.9, 603.3, 39.5, 49], [677.0, 705.6, 40, 49], [821.6, 720.4, 39.5, 49.5], [939.1, 661.1, 39.5, 49], [1008.1, 525.3, 41, 50.5]].map(([x, y, rx, ry]) => ({ x, y, rx, ry }));
/** 「들고 온 생각들」 누름마다 금빛 테를 두르는 칸(ATLAS_WHO 차례): 안쪽 셋 · 가운데 넷 · 바깥 셋. 칸 10 = 칸토어(끝까지 어둡다) */
export const memoryGroups = [[0, 1, 2], [3, 4, 5, 6], [7, 8, 9]];
// 「들고 온 생각들」은 9장 액자 지도(ev-atlas-portraits — 대본 〔그림〕)를 다시 쓴다: 자리는 ATLAS_FRAMES, 폰·넓은 화면 맞춤은 9장 edge-clear 그대로
export const MEMORY_FRAMES = { groups: memoryGroups, rim: EDGE_CLEAR.rim, fit: EDGE_CLEAR.fit };

// ── 금실 fx-gold-thread(1536×1024): 칠해진 실(양 끝 가늘어지는 데까지 x 35~1467)과 그 띠(세로 434~524)
export const THREAD = { w: 1536, h: 1024, x0: 35, x1: 1467, y0: 434, y1: 524 };
/** 실을 p에서 q까지: 시작점 { x, y }, 길이 len, 돌림 angle(도, 2D rotate만) */
export function threadBetween(p, q) {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  return { x: p[0], y: p[1], len: Math.hypot(dx, dy), angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}
// ── 조각 그림의 칠해진 범위 [왼, 위, 오른, 아래]. seat = 의자 앉는 판의 앞 가장자리 세로, hip = 손님 허리(앉으면 여기서 아래를 가린다), tip = 펜촉
export const CHAIR_ART = { w: 1024, h: 1024, paint: [225, 30, 770, 984], seat: 560 };
export const GUEST_ART = { w: 1024, h: 1536, paint: [284, 117, 743, 1409], hip: 1000 };
export const CARD_ART = { w: 1024, h: 1024, paint: [212, 67, 817, 953] };
export const PEN_ART = { w: 1024, h: 1024, paint: [60, 204, 976, 758], tip: [68, 712] };

// ── 「의자와 사람」(chair-pair, can-1) — ev-chair-room: 문가(문틀 x 614~879, 세로 213~563)와 빈 마루(세로 590 아래)
//   의자 일곱 = 세로 두 줄(4 + 3, 대본 '폰' 칸 — 넓은 화면도 같은 배치), x = 다리 가운데, y = 다리 끝(바닥), h = 칠해진 높이(가까울수록 조금 크게)
//   손님 여섯 = 문가의 무리(뒤 셋 · 앞 셋), x = 가운데, y = 발, h = 키. 모두 그림 가운데 34%(507~1029) 안
const chairAt = (x, y) => ({ x, y, h: 84 + (y - 690) * 0.1 });
const DOOR = 0.64; // 문가 무리의 키 배율 — 문가(뒤)의 손님이 앞쪽 마루에 앉은 손님(같은 실루엣의 배율)보다 작게 보이게(원근)
export const CHAIR_PAIR = {
  chairs: [[690, 690], [690, 757], [690, 824], [690, 891], [846, 723], [846, 790], [846, 857]].map(([x, y]) => chairAt(x, y)),
  guests: [[700, 566, 180], [768, 566, 180], [836, 566, 180], [650, 604, 198], [768, 604, 198], [886, 604, 198]].map(([x, y, h]) => ({ x, y, h: h * DOOR })),
  seats: [0, 1, 2, 4, 5, 6], // 손님 i가 앉는 의자 — 앉은 손님(허리 아래 가림 포함)이 폰 사건 단추 위에 들게 왼쪽 줄 맨 아래는 비운다
  empty: 3, // 빈 의자 = 왼쪽 줄 맨 아래
  sit: 1.14, // 앉은 손님의 배율 ÷ 의자의 배율
  label: [768, 336], // 문틀 위쪽(손님 머리 위)
  fit: [0.3, 0.9], // 넓은 화면에서 대화 상자 위에 다 들어야 할 그림 세로(이름표 ~ 맨 아래 의자)
};
/** 의자 c의 칠해진 상자 { left, top, w, h } */
export function chairBox(c) {
  const [l, t, r, b] = CHAIR_ART.paint;
  const w = (c.h * (r - l)) / (b - t);
  return { left: c.x - w / 2, top: c.y - c.h, w, h: c.h };
}
/** 의자 c에 앉은 손님: 허리 자리 { x, y }와 손님 그림의 배율 k(손님 그림 px → 장면 px) */
export function seatSpot(c) {
  const kc = c.h / (CHAIR_ART.paint[3] - CHAIR_ART.paint[1]);
  return { x: c.x, y: c.y - c.h + (CHAIR_ART.seat - CHAIR_ART.paint[1]) * kc, k: CHAIR_PAIR.sit * kc };
}
/** 손님 그림의 칠해진 상자(서 있음): 발 (x, y), 키 h */
export function guestBox(g) {
  const [l, t, r, b] = GUEST_ART.paint;
  const k = g.h / (b - t);
  return { left: g.x - ((r - l) * k) / 2, top: g.y - g.h, w: (r - l) * k, h: g.h, k };
}
/** 앉은 손님의 칠해진 상자(허리 아래는 clip-path로 가린다) */
export function seatedBox(c) {
  const s = seatSpot(c);
  const [l, t, r, b] = GUEST_ART.paint;
  return { left: s.x - ((r - l) * s.k) / 2, top: s.y - (GUEST_ART.hip - t) * s.k, w: (r - l) * s.k, h: (b - t) * s.k, k: s.k };
}
/** 앉은 손님의 아래 가림(칠해진 상자에 견준 비) */
export const SEATED_CUT = (GUEST_ART.paint[3] - GUEST_ART.hip) / (GUEST_ART.paint[3] - GUEST_ART.paint[1]);
// 앉은 손님과 그 의자를 잇는 금실 한 올(대본 '앉을 때마다 금실 한 올이 손님과 의자를 잇는다'): 손님 실루엣 오른쪽 가슴께(칠해진 상자 가로 .75 · 세로 .3)에서
//   그 의자 오른쪽 끝(의자 칠해진 상자 가로 .98, 앉는 판 세로 − 4)까지 비스듬히. 짧고, 의자마다 제 자리 안이라 서로 엇갈리지 않는다
export const SEAT_THREAD = { from: [0.75, 0.3], to: [0.98, -4] };
/** 의자 c에 앉은 손님 → 그 의자: 금실의 두 끝 [p, q](그림 px) */
export function seatThread(c) {
  const g = seatedBox(c);
  const b = chairBox(c);
  return [[g.left + g.w * SEAT_THREAD.from[0], g.top + g.h * SEAT_THREAD.from[1]], [b.left + b.w * SEAT_THREAD.to[0], seatSpot(c).y + SEAT_THREAD.to[1]]];
}

// ── 「짝수 짝짓기」(even-pair, can-2) — ev-number-cards: 가운데 빈 책상(뒤 모서리 세로 약 418). 대본 '폰' 칸대로 위아래로 길게 쌓은 두 기둥(넓은 화면도 같은 배치)
//   cols = 두 기둥 가운데 x(왼쪽 자연수 · 오른쪽 짝수), 첫 카드 가운데 y = top, 카드 사이 gap, 카드 크기 card(카드 그림의 칠해진 꼴 그대로), rows = 수 카드 줄 수(그 아래 '…' 카드 한 줄)
export const EVEN_PAIR = { cols: [690, 846], top: 460, gap: 74, card: [48, 70.2], rows: 5, label: [768, 392], fit: [0.36, 0.865] };
/** 자연수 n과 그 짝 2n — 앞 count쌍 */
export const evenPairs = (count) => Array.from({ length: count }, (_, i) => [i + 1, 2 * (i + 1)]);
/** 기둥 col(0 · 1)의 i째 카드 자리 { x, y(가운데), w, h } — i = rows는 '…' */
export const cardSpot = (col, i) => ({ x: EVEN_PAIR.cols[col], y: EVEN_PAIR.top + EVEN_PAIR.gap * i, w: EVEN_PAIR.card[0], h: EVEN_PAIR.card[1] });

// ── 「대각선」(diagonal, can-3) — 펜은 새 수 줄의 칸마다 펜촉을 대고 쓴 뒤 줄 아래에 눕는다(rest = 펜촉 자리, k = 배율). 이름표는 그 아래 종이 위.
export const DIAGONAL = { pen: { k: 0.16, rest: [760, 772] }, label: [768, 814], fit: [0.12, 0.84] };
/** 펜촉이 자리 [x, y]에 오게 펜 그림(1024²)을 k배로 놓는 상자 { left, top, size } */
export const penBox = ([x, y], k) => ({ left: x - PEN_ART.tip[0] * k, top: y - PEN_ART.tip[1] * k, size: PEN_ART.w * k });

// ══ 10장 사건 ②(선과 정사각형 · 빈 의자 · 모두 빛나는 지도 · 점들의 길이). 그림 자리는 docs/확인/10장-그림-잰값.md 그대로
// ── 조각 그림의 칠해진 범위(알파 > 40): 점(빛 번짐까지) · 초대장 · 이름 카드 · 답장
export const DOT_ART = { w: 1024, h: 1024, paint: [368, 332, 643, 599] };
export const INVITE_ART = { w: 1024, h: 1024, paint: [75, 205, 948, 772] };
export const NAME_CARD_ART = { w: 1024, h: 1024, paint: [78, 269, 950, 730] };
export const REPLY_ART = { w: 1024, h: 1024, paint: [77, 195, 966, 826] };
/** 점 조각을 (x, y)에 지름 d(칠해진 범위의 가로)로 놓는 상자 */
export function dotBox([x, y], d) {
  const [l, t, r, b] = DOT_ART.paint;
  const h = (d * (b - t)) / (r - l);
  return { left: x - d / 2, top: y - h / 2, w: d, h };
}

// ── 「선과 정사각형」(line-square, seen-1) — ev-letters-desk 흰 종이 위. 대본 '폰' 칸대로 선은 세로, 정사각형은 그 아래(넓은 화면도 같은 배치)
/** 자릿수를 번갈아 나눈다(홀수째 · 짝수째): '142857' → ['125', '487'] */
export const splitDigits = (s) => [0, 1].map((k) => [...s].filter((_, i) => i % 2 === k).join(''));
export const LINE_SQUARE = {
  paper: [557, 108, 1060, 862], // 흰 종이(그림에서 잼)
  line: { x: 830, top: 150, bottom: 410 }, // 세로 금실 선: 아래 끝 0, 위 끝 1
  square: { left: 700, top: 450, size: 260 }, // 금박 정사각형: 왼쪽 아래 = (0, 0)
  point: '142857', // 첫 편지의 점 0.142857…(대본 seen-1)
  lone: [0.62, 0.78], // 둘째 편지: 정사각형 위 짝 없는 점의 자리(그림 속 한 자리 — 수를 말하지 않는다)
  dense: ['142857', '271828', '314159', '414213', '577215', '618033', '707106', '866025', '161803', '236067'], // 셋째 편지: 촘촘한 짝(선 위의 점 → 자릿수를 나눈 정사각형의 점)
  dot: 26, // 점 조각의 지름(빛 번짐까지)
  // 편지 = 그린 편지 묶음 맨 위 장의 손글씨 조각(clip, 그림 px)을 종이 왼쪽 위(at = 가운데)로 옮겨 k배, 조금씩 기울인다(tilt 도)
  letter: { clip: [[196, 186], [304, 141], [340, 238], [226, 264]], at: [[640, 196], [660, 222], [680, 248]], k: 1.15, tilt: [-7, 3, 9] },
  label: [830, 752], gap: 38, // 이름표(움직임: 한 줄, 정지 그림: gap 간격 세 줄)
  fit: [0.12, 0.86],
};
export const linePoint = (v) => [LINE_SQUARE.line.x, LINE_SQUARE.line.bottom - v * (LINE_SQUARE.line.bottom - LINE_SQUARE.line.top)];
export const squarePoint = ([u, v]) => [LINE_SQUARE.square.left + u * LINE_SQUARE.square.size, LINE_SQUARE.square.top + (1 - v) * LINE_SQUARE.square.size];
/** 선 위의 점 0.s…와 그 짝(자릿수를 번갈아 나눈 정사각형의 점) — [선 위 점, 정사각형 점](그림 px) */
export function pairOf(s) {
  const [a, b] = splitDigits(s);
  return [linePoint(Number(`0.${s}`)), squarePoint([Number(`0.${a}`), Number(`0.${b}`)])];
}

// ── 「빈 의자 하나」(empty-chair, meet-1) — ev-hall-rows 앞줄 여덟 자리(HALL_SEATS)에 이름 카드, 빈 의자(EMPTY_SEAT)의 등받이에 답장
export const EMPTY_CHAIR = {
  card: 100, // 이름 카드 가로(그림 px)
  sink: 10, // 카드 아래 끝이 앉는 자리 가운데보다 이만큼 아래(방석 위에 선다)
  reply: { w: 88, y: 496, tilt: -6 }, // 답장: 빈 의자 등받이 가운데(세로 y)
  invite: { w: 64, from: [768, 330] }, // 초대장이 모였다 나가는 자리(강당 단 위)
  label: [768, 412], // 의자 등받이(457~) 위
  fit: [0.36, 0.9],
};
/** 자리 [x, y]에 놓는 이름 카드 상자 — 카드 그림의 칠해진 꼴 그대로 */
export function hallCardBox([x, y]) {
  const [l, t, r, b] = NAME_CARD_ART.paint;
  const w = EMPTY_CHAIR.card;
  const h = (w * (b - t)) / (r - l);
  return { left: x - w / 2, top: y + EMPTY_CHAIR.sink - h, w, h };
}
/** 빈 의자 등받이에 기대 놓인 답장 상자 */
export function replyBox() {
  const [l, t, r, b] = REPLY_ART.paint;
  const { w, y } = EMPTY_CHAIR.reply;
  const h = (w * (b - t)) / (r - l);
  return { left: HALL_SEATS[EMPTY_SEAT][0] - w / 2, top: y - h / 2, w, h };
}

// ── 「모두 빛나는 지도」(all-threads, all-glow) — ev-map-all 액자 열하나(MAP_ALL_FRAMES)와 맨 끝의 빈 쪽
export const MAP_ALL_PAGE = [[1213, 213], [1353, 249], [1304, 413], [1157, 370]];
// 폰: 그림판을 줄여(fitStage need) 나선 전체와 빈 쪽까지 들게 하고, 카메라(EVENT_FOCUS ev-map-all)를 그 가운데로. 넓은 화면은 액자가 대화 상자 위에(fitWide y)
export const ALL_THREADS = { fit: { need: 0.6, y: [0.137, 0.8] }, thick: 6 };
/** 액자 i와 i+1을 잇는 금실의 두 끝: 두 가운데를 잇는 곧은 줄을 두 타원 둘레에서 자른다 */
export function frameLink(i) {
  const [A, B] = [MAP_ALL_FRAMES[i], MAP_ALL_FRAMES[i + 1]];
  const d = Math.hypot(B.x - A.x, B.y - A.y);
  const [c, s] = [(B.x - A.x) / d, (B.y - A.y) / d];
  const rim = (F) => 1 / Math.hypot(c / F.rx, s / F.ry); // 그 방향의 타원 반지름
  return [[A.x + c * rim(A), A.y + s * rim(A)], [B.x - c * rim(B), B.y - s * rim(B)]];
}

// ── 「점들의 길이」(point-length, leb-stone) — ev-measure-rule 칠판 앞 세로 자(아래 끝 0, 위 끝 1)
export const MEASURE_RULER = { left: 763, right: 784, x: 773.5, top: 106, bottom: 588 };
/** 덮개를 씌우는 분수 점(한 줄로 세운 차례) */
export const COVER_DOTS = [1 / 2, 1 / 3, 2 / 3, 1 / 4, 3 / 4];
/** 덮개 길이: k번째 점에 eps / 2^(k+1) — 다 이어도 eps를 넘지 않는다 */
export const coverLengths = (eps, k) => Array.from({ length: k }, (_, i) => eps / 2 ** (i + 1));
export const rulerY = (v) => MEASURE_RULER.bottom - v * (MEASURE_RULER.bottom - MEASURE_RULER.top);
// eps = 누름마다의 덮개 합(마지막 0 = 보이지 않을 만큼), dot = 점 지름, cover = 덮개 가로, min = 너무 짧은 덮개도 보이게 하는 세로(그림 px),
// still = 정지 그림의 자 셋(가운데는 그린 자 그대로, 양옆은 그 자를 잘라 낸 사본), label = 이름표 세로(자 아래 받침 밑 벽판)
export const POINT_LENGTH = { eps: [1 / 10, 1 / 100, 0], dot: 22, cover: 40, min: 2, still: [640, 773.5, 907], label: 650, fit: [0.08, 0.7] };
/** 자 가로 x의 점 v에 길이 len(자 길이에 견준 비)의 덮개 상자 */
export function coverBox(x, v, len) {
  const h = Math.max(len * (MEASURE_RULER.bottom - MEASURE_RULER.top), POINT_LENGTH.min);
  return { left: x - POINT_LENGTH.cover / 2, top: rulerY(v) - h / 2, w: POINT_LENGTH.cover, h };
}
