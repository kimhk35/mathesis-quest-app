// 주인공·동료의 기술과 성장표. 화면 글(이름·설명·note)은 모두 여기에 둔다.
// kind: attack(피해) | ask(약점 드러내기) | cheer(동료 영감 회복) | heal(싸우는 자리 모두 집중력 회복, 5장 바젤의 합) | skip(다음 차례 건너뜀) | combo(둘이 함께 쓰는 합동 기술)
//       | support(파티 전체에 거는 기술 — 대상 고르기 없음, 4장 dx의 기호 · 6장 최소제곱 · 7장 수렴 판정 · 8장 순서 고정 · 9장 엡실론–델타)
// note는 확정 대본(docs/대본/01-엘레아.md, 사용자 확인 2026-10-22)과 같다 — 난이도별 {middle, high, univ, adult}(adult = 대본의 note 칸).
export const COMPANIONS = {
  hero: {
    name: '주인공',
    skills: ['retort', 'ask', 'cheer'],
  },
  zeno: {
    name: '제논',
    base: { curiosity: 3, insight: 3, grit: 4, rigor: 4 },
    growth: { curiosity: 0.5, insight: 1, grit: 0.5, rigor: 1 },
    skills: ['dichotomy', 'arrow', 'reductio'],
  },
  // 시험판에서는 동료가 되지 않는다(자료만 정의).
  archimedes: {
    name: '아르키메데스',
    base: { curiosity: 4, insight: 5, grit: 3, rigor: 4 },
    growth: { curiosity: 0.5, insight: 1.2, grit: 0.5, rigor: 0.8 },
    skills: ['exhaustion', 'lever'],
  },
  // 3장 케랄라: 손님으로 오고 보스 뒤 정식 동료. 기술의 특수 효과(교대 두 번 치기·나머지 보정)는 Task 2에서 규칙에 넣는다.
  madhava: {
    name: '마다바',
    base: { curiosity: 4, insight: 5, grit: 4, rigor: 4 },
    growth: { curiosity: 0.5, insight: 1, grit: 0.6, rigor: 0.9 },
    skills: ['alternating', 'correction'],
  },
  // 4장 케임브리지·하노버: 손님 단계 없이 바로 정식(cam-letter·han-end). 능력치·기술은 4장 계획서 Task 2 그대로.
  newton: {
    name: '뉴턴',
    base: { curiosity: 5, insight: 6, grit: 4, rigor: 5 },
    growth: { curiosity: 0.7, insight: 1, grit: 0.6, rigor: 0.9 },
    skills: ['fluxion', 'binomial'],
  },
  leibniz: {
    name: '라이프니츠',
    base: { curiosity: 6, insight: 5, grit: 3, rigor: 5 },
    growth: { curiosity: 1, insight: 0.8, grit: 0.5, rigor: 0.9 },
    skills: ['dx-sign', 'integral-sum'],
  },
  // 5장 상트페테르부르크: eul-end에서 손님, sum-fall에서 정식. 능력치·기술은 5장 계획서 Task 2 그대로.
  euler: {
    name: '오일러',
    base: { curiosity: 6, insight: 6, grit: 4, rigor: 5 },
    growth: { curiosity: 0.9, insight: 1, grit: 0.6, rigor: 0.9 },
    skills: ['infinite-product', 'basel-sum'],
  },
  // 6장 괴팅겐: gau-end에서 손님, trust-fall에서 정식. 능력치·기술은 6장 계획서 Task 2 그대로.
  gauss: {
    name: '가우스',
    base: { curiosity: 5, insight: 7, grit: 4, rigor: 6 },
    growth: { curiosity: 0.7, insight: 1.1, grit: 0.5, rigor: 1 },
    skills: ['judge', 'least-squares'],
  },
  // 7장 파리: cau-end에서 손님, near-fall에서 정식. 능력치·기술은 7장 계획서 Task 2 그대로(대본 '기술 설명' 근거 메모 제안)
  cauchy: {
    name: '코시',
    base: { curiosity: 5, insight: 6, grit: 5, rigor: 7 },
    growth: { curiosity: 0.7, insight: 0.9, grit: 0.6, rigor: 1.1 },
    skills: ['eps-promise', 'conv-test'],
  },
  // 8장 괴팅겐(리만): rie-end에서 손님, swap-fall에서 정식. 능력치·기술은 대본 '기술 설명' 근거 메모 제안 그대로(8장 계획서 Task 2).
  riemann: {
    name: '리만',
    base: { curiosity: 6, insight: 7, grit: 4, rigor: 6 },
    growth: { curiosity: 0.8, insight: 1.0, grit: 0.5, rigor: 0.9 },
    skills: ['fine-cut', 'order-lock'],
  },
  // 9장 베를린: wei-end에서 손님, saw-fall에서 정식. 능력치·기술은 대본 '기술 설명' 근거 메모 제안 그대로(합 23, 9장 계획서 Task 2).
  weierstrass: {
    name: '바이어슈트라스',
    base: { curiosity: 4, insight: 6, grit: 5, rigor: 8 },
    growth: { curiosity: 0.5, insight: 0.9, grit: 0.6, rigor: 1.2 },
    skills: ['eps-delta', 'even-bind'],
  },
  // 10장 할레: 손님 단계 없이 can-join에서 바로 정식. 능력치는 대본 '기술 설명' 근거 메모 제안 그대로(합 23, 10장 계획서 Task 1).
  cantor: {
    name: '칸토어',
    base: { curiosity: 7, insight: 7, grit: 3, rigor: 6 },
    growth: { curiosity: 0.9, insight: 0.9, grit: 0.4, rigor: 0.8 },
    skills: ['pair-up', 'diagonal-arg'],
  },
};

export const SKILLS = {
  retort: {
    name: '되묻기', cost: 0, kind: 'attack', target: 'foe', power: 4,
    desc: '상대의 말을 되물어 허점을 파고든다.',
    note: { middle: '계속 되물어서 상대 말의 빈틈을 찾는 방법.', high: '질문을 거듭해 상대 주장의 빈틈을 드러내는 문답법. 소크라테스가 이 방법으로 유명하다.', univ: '소크라테스의 논박술(엘렝코스): 상대가 동의한 전제들을 차례로 끌어내, 처음 주장과 모순되는 결론에 이르게 한다. 플라톤의 초기 대화편들에 전한다.', adult: '질문을 거듭해 상대 주장의 빈틈을 드러내는 문답법. 소크라테스로 유명하다.' },
  },
  ask: {
    name: '호기심의 눈', cost: 3, kind: 'ask', target: 'foe',
    desc: '적의 약점을 드러내고 도감에 기록한다. 피해는 없다.',
    note: { middle: "'왜?'라는 질문 하나가 탐구의 시작이다.", high: '제논의 역설은 질문 하나로 2천 년 넘게 살아남아, 무한급수와 극한이라는 생각을 낳았다.', univ: "제논의 질문은 무한급수의 수렴(코시), 실수의 연속성(데데킨트), 무한집합의 크기(칸토어)로 이어지는 '무한과 극한' 줄기의 출발점이다.", adult: "'왜?'에서 탐구가 시작된다. 제논의 역설도 질문 하나로 2천 년을 살아남았다." },
  },
  cheer: {
    name: '응원', cost: 4, kind: 'cheer', target: 'ally', amount: 6,
    desc: '동료 1명의 영감을 6 되살린다.',
    note: { middle: '옛 학자들도 함께 이야기하며 생각을 키웠다.', high: '파르메니데스와 제논처럼, 고대 학자들은 혼자가 아니라 스승·제자와 토론하며 생각을 키웠다.', univ: '엘레아학파나 플라톤의 아카데메이아처럼 그리스 철학·수학은 학파 안의 문답과 토론으로 자랐다. 플라톤은 제논의 책이 스승을 변호하려고 쓴 것이라고 전한다(『파르메니데스』 128c–d).', adult: '고대 학자들은 혼자가 아니라 스승·제자와 토론하며 생각을 키웠다.' },
  },
  dichotomy: {
    name: '이분법', cost: 0, kind: 'attack', target: 'foe', power: 6, tag: 'paradox',
    desc: '거리를 절반씩 나누는 역설로 공격한다.',
    note: { middle: '가려면 먼저 절반을 가야 한다는 제논의 역설.', high: '목적지에 닿으려면 먼저 절반, 그다음 남은 길의 절반… 가야 할 단계가 끝없이 나온다는 역설. 아리스토텔레스 『자연학』에 전한다.', univ: '『자연학』 6권 9장(239b9–13). 아리스토텔레스는 시간도 같은 방식으로 무한히 나뉜다고 답한 뒤(6권 2장), 8권 8장에서 가능적 무한과 실제적 무한을 구분해 답을 보완했다.', adult: '목적지에 닿으려면 먼저 절반을 가야 한다는 역설. 아리스토텔레스 『자연학』에 전한다.' },
  },
  arrow: {
    name: '화살의 순간', cost: 6, kind: 'skip', target: 'foe',
    desc: '적 1명의 다음 차례를 건너뛰게 한다.',
    note: { middle: '날아가는 화살도 한순간에는 멈춰 있다는 역설.', high: '날아가는 화살도 한순간만 보면 제자리에 있다. 그런 순간들이 모여 어떻게 움직임이 되는가를 묻는 역설. 『자연학』에 전한다.', univ: "『자연학』 6권 9장(239b5–9, 239b30–33). 아리스토텔레스는 시간이 쪼갤 수 없는 '지금'들로 이루어져 있지 않다고 답했다. 근대 해석학은 순간 속도를 극한으로 정의한다.", adult: '날아가는 화살도 한순간에는 제자리에 있다는 역설. 역시 『자연학』에 전한다.' },
  },
  reductio: {
    name: '귀류법', cost: 9, kind: 'attack', target: 'foe', power: 14, tag: 'logic',
    desc: '모순을 끌어내 상대의 주장을 무너뜨린다.',
    note: { middle: '상대 말이 맞다고 해 보고, 이상한 결론이 나오면 틀렸다고 보이는 방법.', high: "가정에서 모순을 끌어내 그 가정을 무너뜨리는 논증. 아리스토텔레스는 제논을 '변증술의 창시자'라 했다고 전해진다.", univ: '귀류법(reductio ad absurdum). 아리스토텔레스가 제논을 변증술의 창시자라 불렀다는 말은 디오게네스 라에르티오스(8권 57절, 9권 25절)가 전한다. √2가 분수가 아님을 보이는 증명처럼 그리스 수학 증명의 기본 도구가 되었다.', adult: "상대의 가정에서 모순을 끌어내는 논증. 아리스토텔레스는 제논을 '변증술의 창시자'라 했다고 전해진다." },
  },
  // 합동 기술(설계서 10.13): 주인공과 제논이 함께 쓴다(combo). zeno-confess 끝 〔합동〕 줄로 익힌다(flags.combos).
  // hits = 차례로 치는 세 번의 힘 비율(1, 1/2, 1/4 — 합 7/4배). 꼬리표 series: 「소리 없는 좁쌀」의 약점을 친다.
  'half-cubed': {
    name: '반의 반의 반', cost: 8, kind: 'combo', target: 'foe', power: 6, hits: [1, 0.5, 0.25], tag: 'series', combo: ['hero', 'zeno'],
    desc: '적 하나를 세 번 친다. 둘째는 첫째의 반, 셋째는 또 그 반.',
    note: { middle: '한 번, 그 반, 또 그 반 — 세 번 연달아 치는 둘의 합동 기술.', high: '세 번의 피해는 1 + 1/2 + 1/4 = 7/4배. 끝없이 이어 쳐도 두 배를 넘지 못한다 — 1/2 + 1/4 + … = 1이기 때문이다.', univ: "피해의 비율은 등비수열 1, 1/2, 1/4. 세 번의 합은 S₃ = 2 − 1/4 = 7/4이고, 무한히 친다면 Σ(1/2)ᵏ (k = 0, 1, 2, …) = 2로 수렴한다. 이분법의 '끝없는 반'이 유한한 합을 낸다는 것을 기술로 보인 것.", adult: '적 하나를 세 번 연달아 친다. 둘째는 첫째의 반, 셋째는 또 그 반. 제논의 이분법을 거꾸로 무기로 쓴 기술(게임의 상상).' },
  },
  // 2장(대본 02-시라쿠사.md '기술 설명' 표 그대로). 수치는 빌더 조정.
  exhaustion: {
    name: '실진법', cost: 8, kind: 'attack', target: 'foe', power: 12, tag: 'exhaustion',
    desc: '다각형으로 다가가며 값을 좁혀 간다.',
    note: { middle: '조금씩, 그러나 반드시 깎아 끝을 내는 방법.', high: '반 넘게 덜어 내기를 거듭하면 남은 것은 어떤 양보다도 작아진다(흔히 에우독소스에게서 왔다고 본다).', univ: "『원론』 10권 1과 이중 귀류법. 극한 없이 '크지도 작지도 않다'로 같음을 보인다.", adult: '남은 것을 원하는 만큼 작게 깎아 들어가는 방법. 끝은 반드시 온다. 「끝없는 반걸음」과 「모서리 원」에 강하다.' },
  },
  // 지렛대: 받은 아군의 다음 공격 한 번은 힘 x1.5이고 꼬리표 lever가 붙는다(쓰면 사라짐).
  lever: {
    name: '지렛대', cost: 5, kind: 'buff', target: 'ally', tag: 'lever',
    desc: '아군 하나의 다음 공격을 크게 한다.',
    note: { middle: '받침점을 잘 잡으면 작은 힘으로 무거운 것을 든다.', high: '무게 × 받침점까지 거리가 양쪽에서 같으면 평형. 그래서 긴 팔에 작은 힘을 걸면 짧은 팔의 큰 무게를 든다.', univ: '『평면의 평형에 관하여』 1권 명제 6–7: 같은 단위로 잴 수 있든 없든, 무게는 거리에 반비례할 때 평형을 이룬다.', adult: '아군 하나의 다음 기술 힘을 크게 한다. 거리와 무게의 비로 작은 힘이 큰 것을 움직인다. 「기울지 않는 저울」의 약점.' },
  },
  // 합동 기술(주인공 + 아르키메데스): 대본 arch-sphere의 〔합동〕 squeeze로 익힌다. 한 번 치되 적 집중력이 적을수록 세다.
  squeeze: {
    name: '안팎에서 조이기', cost: 8, kind: 'combo', target: 'foe', power: 7, hits: [1], scale: 'missing', tag: 'exhaustion', combo: ['hero', 'archimedes'],
    desc: '안팎에서 함께 친다. 적의 남은 집중력이 적을수록 세다.',
    note: { middle: '안에서 한 번, 밖에서 한 번. 둘이 함께 조여 끝을 낸다.', high: '원을 안팎의 다각형으로 가둔 것처럼, 위아래에서 함께 조여 값을 잡는다.', univ: "『원의 측정』의 안팎 다각형, 오늘의 '조임 정리'(샌드위치 정리)와 같은 생각: aₙ ≤ xₙ ≤ bₙ이고 aₙ, bₙ이 같은 값으로 가면 xₙ도 그리로 간다.", adult: '안쪽과 바깥쪽에서 함께 친다. 적의 남은 집중력이 적을수록 더 세게 들어가, 끝을 놓치지 않는다(게임의 상상).' },
  },
  // 3장(대본 03-케랄라.md '기술 설명' 표 그대로). 수치는 빌더 조정. 꼬리표 verse = 노래(외움), correction = 나머지 보정.
  alternating: {
    name: '교대 급수', cost: 5, kind: 'attack', target: 'foe', power: 7, hits: [1, 1 / 3], tag: 'verse',
    desc: '크게 한 번, 작게 한 번 번갈아 친다.',
    note: { middle: '크게 한 번, 작게 한 번 번갈아 치는 기술.', high: '1, 1/3 비율로 두 번 친다. 더했다 뺐다 하는 덧셈처럼.', univ: '두 번의 피해 비율 1 : 1/3. 교대급수 1 − 1/3 + …의 처음 두 항을 본뜬 것.', adult: '크게 한 번 치고, 작게 한 번 되받아 친다. 번갈아 치는 힘이 적의 방어를 흔든다(게임의 상상).' },
  },
  correction: {
    name: '나머지 보정', cost: 7, kind: 'attack', target: 'foe', power: 6, tag: 'correction', finishBelow: 0.25,
    desc: '남은 집중력이 25% 이하인 적을 바로 쓰러뜨린다. 아니면 보통으로 친다.',
    note: { middle: '거의 다 이겼을 때 남은 것을 한 번에 끝내는 기술.', high: '끝없는 덧셈의 남은 꼬리를 어림해 붙이는 마다바의 꾀를 본뜬 기술.', univ: '남은 집중력이 최대의 25% 이하이면 그만큼을 모두 덜어 낸다. 나머지 Rₙ을 보정 항 Fₙ으로 메우는 것에 빗댄 것.', adult: '적의 집중력이 조금만 남았으면, 남은 꼬리를 어림해 한 번에 끝낸다. 아니면 보통으로 친다(게임의 상상).' },
  },
  // 합동 기술(주인공 + 마다바): 대본 mad-name의 〔합동〕 tail-grip으로 익힌다. 적의 방어를 절반으로 보고 친다(halfGuard).
  'tail-grip': {
    name: '꼬리 붙잡기', cost: 8, kind: 'combo', target: 'foe', power: 7, hits: [1], halfGuard: true, tag: 'series', combo: ['hero', 'madhava'],
    desc: '둘이 함께 붙잡아 친다. 적의 방어를 절반으로 본다.',
    note: { middle: '둘이 함께 흔들리는 적을 붙잡는 기술.', high: '위에서 내려오는 값과 아래서 올라오는 값이 한 점에서 만나듯, 둘이 함께 조인다.', univ: '교대급수의 짝수·홀수 부분합이 같은 극한으로 모이는 것을 본뜬 합동 기술.', adult: '흔들리는 적을 둘이 위아래에서 붙잡아, 적의 피하기와 흔들기를 없애고 친다(게임의 상상).' },
  },
  // 4장(대본 04-케임브리지-하노버.md '기술 설명' 표 그대로, note 칸 = adult). 수치는 4장 계획서 Task 2. 꼬리표 flux = 유율, sign = 기호.
  // foresee: 맞은 적에 상태 foreseen을 그 수만큼(그 적의 행동 차례로 셈) — 다음 행동을 미리 보이고 그 적의 피해 ×0.5.
  // boostNext: 파티의 다음 동료 기술 하나(피해·회복, 주인공 혼자 쓰는 기술은 빼고 합동 기술은 넣음) ×값, 쓰면 사라지고 겹치지 않는다. gather: 상태 summa를 그 수만큼(한 바퀴씩 셈) — 모은 피해의 절반을 되돌려 친다.
  fluxion: {
    name: '유율법', cost: 5, kind: 'attack', target: 'foe', power: 5, tag: 'flux', foresee: 2,
    desc: '적의 다음 행동을 미리 보고, 그 적이 주는 피해를 2차례 절반으로 줄인다.',
    note: { middle: '적이 다음에 할 일을 미리 보는 기술.', high: '빠르기(유율)를 알면 짧은 뒤의 위치를 어림할 수 있다. 그 생각을 본뜬 기술.', univ: '유율 ẋ로 x(t + o) ≈ x(t) + ẋo를 어림하는 일차 근사를 본뜸. 설계서 3.4.2.', adult: '적의 다음 행동을 미리 본다. 흐름의 빠르기를 알면 다음 순간을 안다(게임의 상상).' },
  },
  binomial: {
    name: '일반 이항정리', cost: 6, kind: 'attack', target: 'foe', power: 4, hits: [1, 1 / 2, 1 / 4, 1 / 8], tag: 'flux',
    desc: '네 번 친다. 한 번 칠 때마다 절반으로 줄어든다.',
    note: { middle: '여러 번 나눠 치는 기술.', high: '(1 + x)의 거듭제곱을 끝없는 덧셈으로 펼치듯, 한 번의 힘을 여러 조각으로 나눈다.', univ: '(1 + x)^r = 1 + rx + r(r−1)x²/2! + …(∣x∣ < 1). 조각마다 피해가 줄어든다.', adult: '한 번의 힘을 끝없이 나눠, 점점 작아지는 여러 번의 공격으로 친다(게임의 상상).' },
  },
  'dx-sign': {
    name: 'dx의 기호', cost: 4, kind: 'support', target: 'party', tag: 'sign', boostNext: 1.5,
    desc: '다음 동료 기술 하나의 피해·회복을 1.5배로 키운다.',
    note: { middle: '동료 기술을 더 세게 만드는 기술.', high: 'dx, dy 같은 기호 덕분에 계산 규칙이 눈에 보인다. 그 힘을 동료에게 실어 준다.', univ: '연쇄법칙 dy/dx = (dy/du)(du/dx)처럼 기호가 계산을 대신한다. 설계서 3.4.2.', adult: '다음 동료 기술의 효과를 키운다. 좋은 기호는 생각을 덜어 준다(게임의 상상).' },
  },
  'integral-sum': {
    name: '∫ 모으기', cost: 8, kind: 'attack', target: 'foe', power: 4, tag: 'sign', gather: 2,
    desc: '친 뒤 2차례 동안 파티가 준 피해를 모아, 그 절반을 한 번 더 준다.',
    note: { middle: '모아 두었다가 한 번에 치는 기술.', high: "∫는 '합(summa)'의 S를 길게 늘인 기호다. 작은 조각을 모아 넓이를 만든다.", univ: '∫ y dx = 얇은 띠 y·dx의 합. 1675년 고안, 1686년 처음 인쇄.', adult: '몇 차례 동안 파티가 준 피해를 모았다가 한 번에 되돌려 친다(게임의 상상).' },
  },
  // 합동 기술(주인공 + 뉴턴 / 주인공 + 라이프니츠): 대본 new-flux의 〔합동〕 flow-read, leib-symbol의 〔합동〕 sign-link로 익힌다.
  'flow-read': {
    name: '흐름 읽기', cost: 8, kind: 'combo', target: 'foe', power: 6, tag: 'flux', foresee: 2, stun: 1, combo: ['hero', 'newton'],
    desc: '둘이 함께 친다. 적의 다음 행동을 미리 보고, 다음 차례 하나를 막는다(막기는 같은 적에게 한 판에 한 번).',
    note: { middle: '둘이 함께 적의 다음 수를 읽는 기술.', high: '빠르기를 알면 다음 위치를 안다. 둘이 함께 흐름을 읽어 미리 막는다.', univ: '위치·빠르기·빠르기의 빠르기(유율의 유율)로 더 멀리 내다본다. 2차 근사를 본뜬 합동 기술.', adult: '둘이 함께 적의 흐름을 읽어, 다음 두 차례의 적 행동을 보고 그중 하나를 막는다. 같은 적은 한 판에 한 번만 막힌다(게임의 상상).' },
  },
  'sign-link': {
    name: '기호 잇기', cost: 8, kind: 'combo', target: 'foe', power: 7, hits: [1, 1], tag: 'sign', combo: ['hero', 'leibniz'],
    desc: '둘이 기호를 이어 같은 힘으로 두 번 친다.',
    note: { middle: '둘이 기호를 이어 같은 기술을 두 번 쓰는 기술.', high: '좋은 기호는 한 번 정한 규칙을 몇 번이고 다시 쓰게 한다.', univ: '기호 규칙의 합성(연쇄법칙)을 본뜬 합동 기술.', adult: '주인공이 놓은 기술에 라이프니츠가 기호를 이어, 같은 기술을 한 번 더 쓴다(게임의 상상).' },
  },
  // 5장(대본 05-상트페테르부르크.md '기술 설명' 표 그대로, note 칸 = adult). 수치는 5장 계획서 Task 2. 꼬리표 name = 이름.
  // 무한곱 피해 비율은 대본 '기술 설명' 대학 칸 그대로 1, 1/4, 1/9, 1/16(합 약 1.42 — power 7로 계획서의 power 5 × 1, 1/2, 1/3, 1/4와 총량을 맞춤).
  // base(바젤의 합, kind heal): 싸우는 자리의 살아 있는 동료마다 기준값 = 자기 최대 집중력 × base(15%).
  //   회복량 = 기준값 × (1 + 1/4 + 1/9 + … = π²/6 ≈ 1.64) 반올림 ≈ 최대 집중력의 25% — 대본 univ note '기준값의 π²/6 ≈ 1.64배' 그대로.
  // expose(이름 붙이기): 맞은 적에 상태 named를 그 수만큼(그 적의 행동 차례로 셈, 다시 걸면 새로 3) — 그 적이 받는 약점 피해 ×1.3, 겹치지 않는다.
  'infinite-product': {
    name: '무한곱', cost: 6, kind: 'attack', target: 'foe', power: 7, hits: [1, 1 / 4, 1 / 9, 1 / 16], tag: 'name',
    desc: '네 번 친다. 1, 1/4, 1/9, 1/16로 점점 약해진다.',
    note: { middle: '여러 번 나눠 치는데, 갈수록 약해지는 기술.', high: '사인 곡선이 바닥에 닿는 자리마다 구슬을 꿰듯, 한 번씩 친다. 뒤로 갈수록 힘이 줄어든다.', univ: '피해 비율 1, 1/4, 1/9(제안). sin x = x∏(1 − x²/n²π²)의 인수 하나마다 한 번 치는 모습을 본뜸.', adult: '근마다 한 번씩, 점점 작아지는 여러 번의 공격으로 친다(게임의 상상).' },
  },
  'basel-sum': {
    name: '바젤의 합', cost: 7, kind: 'heal', target: 'party', base: 0.15,
    desc: '싸우는 자리의 동료 모두 집중력을 조금씩 회복한다.',
    note: { middle: '동료 모두를 조금씩 낫게 하는 기술.', high: '1 + 1/4 + 1/9 + …처럼 작은 회복을 여럿 모아, 모두에게 나눠 준다.', univ: '회복량 합이 기준값의 π²/6 ≈ 1.64배가 되도록 나눠 줌(제안).', adult: '파티 모두를 조금씩 회복한다. 작은 조각을 끝없이 모으면 한 값이 된다(게임의 상상).' },
  },
  // 합동 기술(주인공 + 오일러): 대본 eul-func의 〔합동〕 name-it으로 익힌다.
  'name-it': {
    name: '이름 붙이기', cost: 8, kind: 'combo', target: 'foe', power: 6, tag: 'name', expose: 3, combo: ['hero', 'euler'],
    desc: '둘이 함께 친다. 3차례 동안 그 적은 약점 공격에 더 크게 다친다.',
    note: { middle: '둘이 함께 적의 정체를 밝히는 기술.', high: '이름 없는 합에 π²/6이라는 이름을 붙이자 정체가 드러났듯, 적의 약점을 보이게 한다.', univ: '수치로만 알던 값을 닫힌 꼴로 밝히는 일을 본뜬 합동 기술. 약점 꼬리표가 숨겨진 적에게도 통함(제안).', adult: '둘이 함께 적의 정체를 밝혀 약점을 드러낸다. 몇 차례 동안 그 적은 약점 공격에 더 크게 다친다(게임의 상상).' },
  },
  // 6장(대본 06-괴팅겐.md '기술 설명' 표 그대로, note 칸 = adult). 수치는 6장 계획서 Task 2. 꼬리표 judge = 판정.
  // dispel(판정): 맞은 적의 강화 겹(status.swell)을 0으로, 회복(status.mend)을 지운다 — 강화는 다시 쌓일 수 있다. 믿어 버린 합의 '믿음' 방어(trustGuard)도 푼다.
  // sure(최소제곱): 파티의 다음 피해 기술 하나(주인공 포함, attack·combo)는 약점이 아니어도 약점 피해(×1.8). 이미 약점이면 더 붙지 않는다. dx의 기호와 따로 소모·함께 실림.
  // scale:'insp'(서랍 열기): 비용을 낸 뒤 피해 × (1 + 둘의 남은 영감 합 / 둘의 최대 영감 합), 최대 ×2(rules/battle.js INSP_MAX_MULT — desc의 '최대 2배').
  judge: {
    name: '판정', cost: 5, kind: 'attack', target: 'foe', power: 5, tag: 'judge', dispel: true,
    desc: '적 하나를 친다. 그 적이 쌓아 둔 강화와 회복을 모두 걷어 낸다.',
    note: { middle: '적의 힘이 진짜인지 달아 보고, 부풀린 힘을 빼는 기술.', high: '값이 있는 합인지 비율로 따져 보듯, 적이 믿고 있던 힘을 따져서 걷어 낸다.', univ: '가우스의 1812년 수렴 판정을 본뜸. 강화·회복 꼬리표 제거(제안).', adult: '적 하나를 저울에 달아, 쌓아 둔 강화와 회복 효과를 걷어 낸다(게임의 상상).' },
  },
  'least-squares': {
    name: '최소제곱', cost: 4, kind: 'support', target: 'party', sure: true,
    desc: '파티의 다음 공격 한 번이 반드시 약점을 맞힌다.',
    note: { middle: '빗나간 공격을 모아 다음엔 꼭 맞히게 하는 기술.', high: '여러 관측의 빗나감을 제곱해 그 합이 가장 작게 맞추는 방법으로 세레스를 다시 찾았다.', univ: '빗나감 제곱합 최소화(1809 『천체 운동론』). 파티 다음 한 번 명중 보장(제안).', adult: '지난 공격들의 빗나감을 고르게 다듬어, 파티의 다음 공격을 반드시 맞힌다(게임의 상상).' },
  },
  // 합동 기술(주인공 + 가우스): 대본 gau-drawer의 〔합동〕 open-drawer로 익힌다.
  'open-drawer': {
    name: '서랍 열기', cost: 9, kind: 'combo', target: 'foe', power: 6, hits: [1], tag: 'judge', scale: 'insp', combo: ['hero', 'gauss'],
    desc: '둘이 함께 크게 친다. 둘이 남겨 둔 영감이 많을수록 세다(최대 2배).',
    note: { middle: '둘이 함께 아껴 둔 힘을 한 번에 쓰는 기술.', high: '서랍에 넣어 둔 원고처럼, 쓰지 않고 모아 둔 힘을 꺼내 크게 친다.', univ: '남은 영감에 비례하는 피해(제안). 발표하지 않은 결과들이 뒤에 큰 이론이 된 일을 본뜸.', adult: '미뤄 둔 힘을 한꺼번에 풀어 놓는 큰 공격. 그동안 쓰지 않고 남겨 둔 영감이 많을수록 세다(게임의 상상).' },
  },
  // 7장(대본 07-파리.md '기술 설명' 표 그대로, note 칸 = adult). 수치는 7장 계획서 Task 2(= 표의 대학 칸). 꼬리표 limit = 극한.
  // pierce(ε 약속): 피해 셈에서 적의 막기를 0으로 친다(굳은 방어 nameGuard 배수도 0). 깜빡임 '없음'의 ×0.25도 받지 않는다.
  // conv(수렴 판정): 싸우는 자리의 살아 있는 동료 모두(쓰는 사람 포함)에 status.conv = 3 — 자기 행동을 마칠 때마다 최대 집중력 × 5% 회복하고 1 줄인다(rules/battle.js CONV_TURNS·CONV_HEAL).
  //   쓸 때 이미 걸려 있던 '다음 한 번' 강화(dx의 기호·최소제곱·지렛대)는 한 번 더 남는다(keep). 걸린 것이 없으면 아무것도 붙지 않는다.
  'eps-promise': {
    name: 'ε 약속', cost: 5, kind: 'attack', target: 'foe', power: 6, tag: 'limit', pierce: true,
    desc: '적 하나를 친다. 막기와 깜빡임을 무시한다.',
    note: { middle: '아무리 작은 틈이라도 그 안으로 파고드는 기술.', high: '상대가 어떤 거리를 정해도 그 안에 드는 차례를 대는 극한의 정의를 본뜸.', univ: "ε–N 정의를 본뜸. 비용 5, 위력 6, 꼬리표 `limit`. 적의 막기(guard)를 0으로 치고, 깜빡임 '없음' 상태에서도 피해가 줄지 않는다.", adult: '적이 정해 둔 거리 안으로 반드시 파고드는 공격. 막기와 깜빡임을 무시한다(게임의 상상).' },
  },
  'conv-test': {
    name: '수렴 판정', cost: 4, kind: 'support', target: 'party', conv: 3,
    desc: '3차례 동안 파티 모두 자기 차례 끝에 최대 집중력의 5%를 되찾는다. 이미 걸린 다음 한 번 강화는 한 번 더 남는다.',
    note: { middle: '동료들의 힘이 중간에 사라지지 않게 붙잡아 주는 기술.', high: '급수가 끝까지 한 값으로 모이는지 따지듯, 파티의 효과가 끝까지 이어지게 한다.', univ: "코시 판정법을 본뜸. 비용 4, 파티 지원. 3차례 동안 파티 모두 자기 차례가 끝날 때 최대 집중력의 5% 회복. 그리고 이미 걸린 '다음 한 번' 강화(dx의 기호 `boostNext`·최소제곱 `sure`·지렛대)가 쓰여도 한 번 더 남는다(이미 쓴 것을 되살리지는 않음, 겹치지 않음).", adult: '파티에 걸린 힘이 흩어지지 않고 끝까지 이어지게 한다(게임의 상상).' },
  },
  // 합동 기술(주인공 + 코시): 대본 cau-promise의 〔합동〕 hold-fast로 익힌다. 피해를 셈하기 전에 깜빡임을 '있음'으로 묶고(blinkLock, 전투 끝까지),
  // 멈춤(stun)은 6장 규칙 그대로 같은 적에게 한 판에 한 번(흐름 읽기와 그 '한 번'을 함께 쓴다).
  'hold-fast': {
    name: '붙잡기', cost: 9, kind: 'combo', target: 'foe', power: 7, hits: [1], tag: 'limit', blinkLock: true, stun: 1, combo: ['hero', 'cauchy'],
    desc: '둘이 함께 친다. 깜빡이는 적을 끝까지 붙잡고, 다음 차례 하나를 막는다(같은 적에게 한 판에 한 번).',
    note: { middle: '둘이 함께 깜빡이는 적을 꽉 붙잡는 기술.', high: "정하는 사람과 지키는 사람이 함께 하는 '극한의 약속'을 본뜸.", univ: "비용 9, 위력 7, 맞힘 [1], 꼬리표 `limit`. 맞힌 적의 깜빡임을 전투 끝까지 '있음'으로 묶고(`blinkLock`), 다음 차례 하나를 막는다(`stun:1`, 같은 적 한 판에 한 번 — 6장 규칙).", adult: '주인공이 거리를 정하고 코시가 그 안에 적을 붙잡는다. 깜빡이는 적을 한 상태로 묶는다(게임의 상상).' },
  },
  // 8장(대본 08-괴팅겐-리만.md '기술 설명' 표 그대로, note 칸 = adult). 수치는 8장 계획서 Task 2(= 표의 대학 칸). 꼬리표 order = 순서.
  // hits [1, 1, 1, 1](잘게 자르기): 이어 치는 세 번은 첫 피해 × 1 — 첫 피해에 막기 절반(halfGuard)이 이미 들어 있어 '맞힐 때마다 막기를 절반만 받는다'와 같다.
  // orderLock(순서 고정): 파티의 뒤섞임을 풀고 살아 있는 적 모두에 status.orderLock = 3(rules/battle.js ORDER_LOCK_TURNS, 다시 쓰면 3으로 되돌림 — 더하지 않음),
  //   표가 있는 적은 k = 0(순서 ×1.5)으로 맞춘다. 고정 중인 적은 자기 행동 끝에 표를 돌리지 않고 뒤섞임도 걸지 않는다.
  // orderFix(제타의 문, 주인공 + 리만): 맞은 적은 그 전투 끝까지 표가 k = 0에 멈추고 뒤섞임을 걸지 않는다(파티의 뒤섞임도 모두 푼다). 대본 rie-zeta의 〔합동〕으로 익힌다.
  //   대본 표의 '적 모두'는 '적 하나'로 고쳤다(엔진의 합동 기술은 모두 한 적을 친다 — 대본 근거 메모).
  'fine-cut': {
    name: '잘게 자르기', cost: 5, kind: 'attack', target: 'foe', power: 3, hits: [1, 1, 1, 1], tag: 'order', halfGuard: true,
    desc: '적 하나를 네 번 얇게 벤다. 막기는 절반만 받는다.',
    note: { middle: '얇게 여러 번 베는 기술.', high: '넓이를 잘게 자른 띠의 합으로 재는 리만 적분을 본뜸.', univ: '리만 합을 본뜸. 비용 5, 위력 3, 맞힘 [1, 1, 1, 1](네 번, 모두 같은 적), 꼬리표 `order`. 맞힐 때마다 그 적의 막기(guard)를 따로 받지만, 막기는 절반만 셈한다(`halfGuard`).', adult: '적을 여러 번 얇게 베는 공격. 띠를 잘게 자를수록 넓이가 정확해지듯, 여러 번 벨수록 빗나감이 줄어든다(게임의 상상).' },
  },
  'order-lock': {
    name: '순서 고정', cost: 4, kind: 'support', target: 'party', orderLock: 3,
    desc: '걸린 뒤섞임을 풀고, 3차례 동안 적이 순서를 섞지 못하게 한다. 그동안 보스의 약점은 순서(×1.5)로 고정된다.',
    note: { middle: '적이 차례를 뒤섞지 못하게 묶는 기술.', high: '차례를 정해 두면 급수의 합이 하나로 정해지는 것을 본뜸.', univ: '재배열 정리를 본뜸. 비용 4, 파티 지원. 걸린 \'뒤섞기\'(`shuffle`)를 바로 풀고, 3차례(적의 행동 차례 3번) 동안 모든 적의 `shuffle`을 막는다. 그동안 보스 `swap-sum`의 약점은 `order`(×1.5)로 고정된다. 보스에게는 표에 없는 꼬리표·꼬리표 없는 공격이 덜 든다(×0.75).', adult: '적이 순서를 바꾸는 효과를 막는다. 뒤바뀌는 합에게는 표에 없는 공격이 덜 든다(×0.75, 게임의 상상).' },
  },
  'zeta-gate': {
    name: '제타의 문', cost: 9, kind: 'combo', target: 'foe', power: 5, hits: [1, 0.5, 0.25], tag: 'series', orderFix: true, combo: ['hero', 'riemann'],
    desc: '둘이 함께 세 번 친다(1, 1/2, 1/4). 맞은 적은 이 전투 동안 순서를 섞지 못한다.',
    note: { middle: '지난 도시들의 합을 모두 불러내는 둘의 기술.', high: '1/2 + 1/4 + …, 4/3, π/4, π²/6 — 값이 있는 끝없는 합들이 한 함수로 이어짐을 본뜸.', univ: '제타 함수를 본뜸. 비용 9, 위력 5, 대상 적 하나, 맞힘 [1, 1/2, 1/4](세 번 — 합 7/4배), 꼬리표 `series`. 맞은 적의 `shuffle`을 풀고 그 전투 동안 다시 걸리지 않게 한다.', adult: '지난 장들의 끝없는 합을 한꺼번에 불러내는 문. 적 하나를 세 번 친다(게임의 상상).' },
  },
  // 9장(대본 09-베를린.md '기술 설명' 표 그대로, note 칸 = adult). 수치는 9장 계획서 Task 2(= 표의 대학 칸). 꼬리표 strict = 엄밀(능력치 rigor '엄밀함'과 헷갈리지 않게 따로 지은 이름).
  // noBack(엡실론–델타): 살아 있는 적 모두에 status.noBack = 2(rules/battle.js NO_BACK_TURNS, 다시 쓰면 2로 되돌림 — 더하지 않음). 그동안 그 적은 되튀지 않고 엄밀 기술 피해 ×1.5(STRICT_MULT).
  // bind(고르게 묶기): 때리기 전 톱니 겹 수에 따라 ×1 · 1.4 · 1.8 · 2.2(SAW_BIND), 때린 뒤 0겹. noScratch: 되튀지 않는 기술.
  // share(강의실의 문, 주인공 + 바이어슈트라스): 친 뒤 싸우는 자리의 살아 있는 동료 모두 집중력 10%·영감 2(SHARE_HEAL·SHARE_INSP, 최대까지). 대본 wei-nameless의 〔합동〕으로 익힌다.
  'eps-delta': {
    name: '엡실론–델타', cost: 4, kind: 'support', target: 'party', noBack: 2,
    desc: '2차례 동안 모든 적의 되튐을 막고, 그동안 엄밀 기술의 피해를 1.5배로 키운다.',
    note: { middle: '긁히지 않게 막고, 엄밀 기술을 세게 하는 기술.', high: '오차(ε)를 정하면 폭(δ)을 내놓는 연속의 정의를 본뜸.', univ: 'ε–δ 정의를 본뜸. 비용 4, 파티 지원. 2차례(적의 행동 차례 2번) 동안 모든 적의 되튐을 막고, 그동안 파티가 쓰는 꼬리표 `strict` 기술의 피해 ×1.5. 다시 쓰면 남은 차례를 2로 되돌린다(겹치지 않음).', adult: '오차를 먼저 정해 되튐을 막는다. 두 차례 동안 적의 톱니가 되튀지 못하고, 그동안 파티의 엄밀 기술이 더 세다(게임의 상상).' },
  },
  'even-bind': {
    name: '고르게 묶기', cost: 6, kind: 'attack', target: 'foe', power: 6, tag: 'strict', bind: true, noScratch: true,
    desc: '적 하나를 친다. 톱니가 한 겹 1.4배, 두 겹 1.8배, 세 겹 2.2배. 친 뒤 톱니를 모두 걷어 낸다. 되튀지 않는다.',
    note: { middle: '돋은 톱니를 모두 걷어 내며 때리는 기술.', high: '물결의 꼬리를 모든 자리에서 한꺼번에 묶는 고른 수렴을 본뜸.', univ: '균등수렴을 본뜸. 비용 6, 위력 6, 대상 적 하나, 꼬리표 `strict`. 때리기 전 톱니 겹 수 k = 0·1·2·3에 따라 피해 ×1 · ×1.4 · ×1.8 · ×2.2, 때린 뒤 톱니를 0겹으로. 이 공격은 되튀지 않는다.', adult: '쌓인 톱니를 한꺼번에 묶어 걷어 내며 때린다. 겹이 많을수록 세다(게임의 상상).' },
  },
  'lecture-door': {
    name: '강의실의 문', cost: 9, kind: 'combo', target: 'foe', power: 6, hits: [1], tag: 'strict', noScratch: true, share: { heal: 0.1, insp: 2 }, combo: ['hero', 'weierstrass'],
    desc: '둘이 함께 친다. 싸우는 자리의 모두가 집중력 10%와 영감 2를 되찾는다. 되튀지 않는다.',
    note: { middle: '문을 열고 모두에게 힘을 나누는 둘의 기술.', high: '강의로 넘긴 정의가 모두의 것이 되는 것을 본뜸.', univ: '비용 9, 위력 6, 대상 적 하나, 꼬리표 `strict`. 친 뒤 싸우는 자리의 살아 있는 동료 모두 집중력 10% 회복, 영감 +2. 되튀지 않는다.', adult: '문을 열어 생각을 나눈다. 적 하나를 치고, 싸우는 자리의 동료 모두에게 힘을 나눈다(게임의 상상).' },
  },
  // 10장(대본 10-할레.md '기술 설명' 표 그대로, note 칸 = adult). 수치는 표의 대학 칸. 꼬리표 size = 크기.
  // pair(짝짓기): 싸우는 자리의 살아 있는 아군 수 ≥ 살아 있는 적 수이면 ×PAIR_MULT · pierce(대각선 논법): 7장 ε 약속처럼 막기를 0으로(굳은 방어·톱니 막기 포함)
  // share {heal:0, insp:GATE_INSP}·cleanse 1(낙원의 문): 친 뒤 싸우는 자리의 살아 있는 동료 모두 영감 +2, 저마다 나쁜 상태 하나를 걷는다(rules/battle.js).
  'pair-up': {
    name: '짝짓기', cost: 3, kind: 'attack', target: 'foe', power: 4, tag: 'size', pair: true,
    desc: '적 하나를 친다. 싸우는 자리의 아군이 적보다 많거나 같으면 1.5배.',
    note: { middle: '짝을 지어 많은 쪽이 이기게 하는 기술.', high: '일대일 대응으로 크기를 견주는 것을 본뜸.', univ: '일대일 대응(기수 비교)을 본뜸. 비용 3, 위력 4, 대상 적 하나, 꼬리표 `size`. 싸우는 자리의 살아 있는 아군 수 ≥ 살아 있는 적 수이면 피해 ×1.5.', adult: '적과 아군을 하나씩 짝지어 견준다. 싸우는 자리에 선 아군이 적보다 많거나 같으면 더 세게 친다(게임의 상상).' },
  },
  'diagonal-arg': {
    name: '대각선 논법', cost: 5, kind: 'attack', target: 'foe', power: 7, tag: 'size', pierce: true,
    desc: '적 하나를 친다. 올린 방어를 꿰뚫고, 「끝없는 줄」의 다음 번호를 막는다.',
    note: { middle: '끝없는 방어도 꿰뚫는 기술.', high: '목록의 대각선을 바꿔 빠진 수를 만드는 증명을 본뜸.', univ: '대각선 논법을 본뜸. 비용 5, 위력 7, 대상 적 하나, 꼬리표 `size`. 적의 방어 올림(guard 강화)을 무시하고, 「끝없는 줄」의 \'다음 번호\'(한 번 되살아남)를 막는다. 마지막 싸움에서는 \'열한 번째 이름\'이 된다.', adult: '어떤 목록에도 빠진 수가 있듯, 끝없이 버티는 방어를 꿰뚫는다(게임의 상상).' },
  },
  'paradise-gate': {
    name: '낙원의 문', cost: 9, kind: 'combo', target: 'foe', power: 7, hits: [1], tag: 'size', share: { heal: 0, insp: 2 }, cleanse: 1, combo: ['hero', 'cantor'],
    desc: '둘이 함께 친다. 싸우는 자리의 모두가 영감 2를 받고, 나쁜 상태 하나를 걷는다.',
    note: { middle: '문을 열고 이름을 불러 힘을 주는 둘의 기술.', high: '끝없음에 이름(기수)을 붙여 다룰 수 있게 한 것을 본뜸.', univ: '비용 9, 위력 7, 대상 적 하나, 꼬리표 `size`. 친 뒤 싸우는 자리의 살아 있는 동료 모두 영감 +2, 나쁜 상태 하나 걷음.', adult: '문을 열고 끝없음에 이름을 부른다. 적 하나를 치고 아군의 영감을 채운다(게임의 상상).' },
  },
};
