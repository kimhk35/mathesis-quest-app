// 상트페테르부르크(오일러의 도시) 자료. 화면 글은 모두 여기에 둔다.
// scenes는 확정 대본 docs/대본/05-상트페테르부르크.md(사용자 확인 2026-11-12)와 똑같아야 한다
// — 시험 `st-petersburg scenes match the approved script`가 지킨다. 대본을 고치면 여기도 같이 고친다.
// 줄 모양·트리거 문법은 data/cities/elea.js 머리말과 같다(여기엔 이 도시에서 달라진 것만 적는다).
//   - 장면 id는 1~4장과 겹치지 않는다(flags.seen이 도시를 가리지 않으므로): pet-*·eul-*·ice-*·sasha-*·bridge-*·debt-*·basel-* …
//   - 화자 euler는 MATHESIS 초상, npc:사샤·시장 상인·여관 주인·카타리나는 반신 그림(data/cast.js — 이 도시의 '여관 주인'은
//     1장 엘레아의 여관 주인과 다른 사람이라 BUST_IN_CITY로 따로 둔다)
//   - 〔합류〕 euler는 eul-end에서 손님, sum-fall에서 정식(3장 마다바와 같은 틀). 손님 합류 레벨은 주인공 − 2(아래 joinLevel, 4장 규칙).
//     싸우는 자리가 꽉 차 있으면 대기 자리로 들어가고 '동료' 단추에 표시가 뜬다(rules/story.js joinParty)
//   - 보스 「이름 없는 합」은 물러나지 않고 쓰러진다(win:boss → sum-fall)
//   - 사건 줄({event})의 화면은 5장 Task 4~5에서 ui/events에 채워진다. 아직 화면이 없는 사건은 지금 규칙대로 그냥 지나간다.
//   - 괴물 자료(ENEMIES)와 오일러의 기술은 5장 Task 2

export const ST_PETERSBURG = {
  id: 'st-petersburg',
  name: '상트페테르부르크',
  era: '1735년',
  currency: '루블',
  // 배경 그림(game/assets/art/<id>.webp). 전투는 얼어붙은 강가(ice)·밤의 서재 보스(boss) 그림을 쓰고,
  // 곁가지 임무 전투 둘(일곱 다리 bridge · 불어나는 이자 debt)도 얼어붙은 강가 그림.
  art: { city: 'pet-city', battle: { ice: 'battle-ice', bridge: 'battle-ice', debt: 'battle-ice', boss: 'battle-night-study' } },
  placeArt: { house: 'place-euler-house', market: 'place-neva-market', kunst: 'place-kunst', inn: 'place-pet-inn', ice: 'place-ice' },
  // 도시 인장 단추 위치(pet-city 그림 3:2의 폭·높이에 대한 %, 그림 속 실제 자리).
  // 그림의 나무집은 둘이다: 강 건너 학술원(쿤스트카메라) 옆의 작은 나무집(가로 35~44%) = 오일러의 집(오일러는 학술원이 있는 바실리 섬에 살았다),
  // 앞쪽 큰 통나무집(가로 5~37%, 불 켜진 현관은 30% 언저리) = 여관. 세로 폰 화면에는 그림 가로 28~80%만 보이므로(quest.css .art-stage --cx)
  // 여관 인장은 통나무집 오른쪽 끝 현관 등불 자리(35%)에 두고 이름표를 오른쪽으로 뻗게(side:'r') 한다. 쿤스트카메라는 가운데 탑, 시장은 얼음 위 천막,
  // 얼어붙은 강가는 앞쪽 눈길(성 밖으로 나가는 길).
  places: [
    { id: 'house', name: '오일러의 집', x: 40, y: 41 },
    { id: 'market', name: '네바 강 시장', x: 59, y: 57 },
    { id: 'kunst', name: '쿤스트카메라', x: 66, y: 30, up: true },
    { id: 'inn', name: '여관', x: 35, y: 67, side: 'r' },
    { id: 'ice', name: '얼어붙은 강가', x: 50, y: 80 },
  ],
  main: ['eul-1', 'ice-intro', 'pet-boss'],
  // 맞는 장면이 없을 때 그 장소에서 보이는 한 줄. 오일러의 집 말고 네 곳은 eul-end를 본 뒤에 이야기가 열린다.
  idle: {
    house: '난롯불 옆 책상 위에 셈 종이가 수북이 쌓여 있다.',
    market: '언 강 위 천막 사이로 김이 피어오른다. 오일러의 집을 먼저 들러 보자.',
    kunst: '눈 덮인 탑 아래, 높은 창마다 책장이 빼곡하다.',
    inn: '여관 굴뚝에서 연기가 오른다. 오일러의 집을 먼저 들러 보자.',
    ice: '얼어붙은 강 위로 눈바람이 지나간다. 오일러의 집을 먼저 들러 보자.',
  },
  // 마지막 장면을 마치면 시간 지도로 나가 이 칸을 비춘다(6장 괴팅겐 — 빛나기만, 들를 수는 없다).
  finale: { scene: 'pet-ending', focus: 'gottingen' },
  giftLine: '오일러의 공책 낱장을 얻었다!', // 다섯째 얼어붙은 강가 만남의 첫 승리(대본 '공책 낱장 설명' 메모)
  // 오일러는 손님으로 들어올 때 주인공 레벨에서 2 낮은 레벨(최소 1)로 들어온다(rules/story.js joinLevelOf, 4장 규칙).
  // 대본-자료 일치 시험 때문에 장면 줄({join:'euler', guest:true})에는 레벨을 적지 않고 여기 둔다.
  joinLevel: { euler: -2 },
  // 열림 조건은 대본 각 장면의 '> 언제'를 옮긴 것. 문법은 elea.js 참고.
  triggers: [
    { scene: 'pet-arrive', on: 'enter', once: true },
    // ── 오일러의 집: 첫 장면 → (보스 뒤) 네제곱수의 합 → 증명 퍼즐 → 숨은 장면 → 친밀도 이야기 ① → 사인 곡선의 구슬 → 보스 → 퍼즐 다시 열기
    { scene: 'eul-1', on: 'place:house', once: true },
    { scene: 'note-house', on: 'place:house', once: true, after: ['sum-fall'] },
    { scene: 'proof-basel', on: 'place:house', once: true, after: ['sum-fall', 'note-house'], mark: { tiers: ['univ'] }, bonus: true },
    { scene: 'unseen', on: 'place:house', once: true, after: ['proof-basel'], items: ['note-1', 'note-2', 'note-3', 'note-4', 'note-5', 'note-6'], mark: true },
    { scene: 'eul-baby', on: 'place:house', once: true, after: ['eul-end'], bond: { euler: 2 } },
    // eul-3은 sasha-a1 또는 sasha-a2 중 하나를 본 뒤(대본 '> 언제') — 같은 장면의 트리거 둘(once라 한 번만 열린다)
    { scene: 'eul-3', on: 'place:house', once: true, after: ['eul-end', 'ice-after', 'sasha-a1'], mark: true },
    { scene: 'eul-3', on: 'place:house', once: true, after: ['eul-end', 'ice-after', 'sasha-a2'], mark: true },
    // 보스는 eul-c1 또는 eul-c2를 본 뒤(eul-c3은 다시 고르기라 보스를 열지 않는다)
    { scene: 'pet-boss', on: 'place:house', after: ['eul-c1'], until: 'sum-fall' },
    { scene: 'pet-boss', on: 'place:house', after: ['eul-c2'], until: 'sum-fall' },
    { scene: 'proof-basel', on: 'place:house', after: ['proof-basel'], unsolved: 'proof-basel', mark: { tiers: ['univ'] }, bonus: true },
    // 보스는 물러나지 않고 쓰러진다
    { scene: 'sum-fall', on: 'win:boss', once: true, place: 'house' },
    // ── 얼어붙은 강가: (보스 뒤) 제논과 오일러 → 첫 전투 → (첫 승리 뒤) 다시 전투 되풀이
    { scene: 'zeno-euler', on: 'place:ice', once: true, after: ['sum-fall'] },
    { scene: 'ice-intro', on: 'place:ice', once: true, after: ['eul-end'] },
    { scene: 'ice-after', on: 'win:ice', once: true, after: ['ice-intro'], place: 'ice' },
    { scene: null, on: 'place:ice', after: ['ice-intro'], then: 'battle:ice' },
    // ── 네바 강 시장: (보스 뒤) 사샤의 새 꿈 → 처음 인사(사샤의 꿈, eul-end 뒤) → 그 밖에는 상점이 바로 열림
    { scene: 'sasha-later', on: 'place:market', once: true, after: ['sum-fall'] },
    { scene: 'pet-market', on: 'place:market', once: true, after: ['eul-end'], mark: true },
    { scene: null, on: 'place:market', after: ['eul-end'], then: 'shop' },
    // ── 쿤스트카메라: (임무 전투에서 지면 다시) → 곁가지 임무 「일곱 다리 건너기」 → 친밀도 이야기 ②
    { scene: null, on: 'place:kunst', after: ['bridge-2'], until: 'bridge-end', then: 'battle:bridge', mark: true },
    { scene: 'bridge-end', on: 'win:bridge', once: true, after: ['bridge-2'], place: 'kunst' },
    { scene: 'bridge-1', on: 'place:kunst', once: true, after: ['eul-end'], mark: true },
    { scene: 'eul-map', on: 'place:kunst', once: true, after: ['eul-baby'], bond: { euler: 4 } },
    // ── 여관: 처음 인사(낱장 1) → 동료끼리의 대화(라이프니츠) → (임무 전투에서 지면 다시) → 곁가지 임무 「불어나는 이자」
    //    → (보스 뒤) 마다바와 오일러 → 친밀도 이야기 ③ → 쉬기. 이야기 장면 뒤에는 여관에서 쉰다
    { scene: 'pet-inn', on: 'place:inn', once: true, after: ['eul-end'], then: 'inn' },
    { scene: 'leib-euler', on: 'place:inn', once: true, after: ['pet-inn'], then: 'inn' },
    { scene: null, on: 'place:inn', after: ['debt-2'], until: 'debt-end', then: 'battle:debt', mark: true },
    { scene: 'debt-end', on: 'win:debt', once: true, after: ['debt-2'], place: 'inn' },
    { scene: 'debt-1', on: 'place:inn', once: true, after: ['leib-euler'], mark: true },
    { scene: 'mad-euler', on: 'place:inn', once: true, after: ['sum-fall'], then: 'inn' },
    { scene: 'eul-func', on: 'place:inn', once: true, after: ['eul-map'], bond: { euler: 6 }, then: 'inn' },
    { scene: null, on: 'place:inn', after: ['eul-end'], then: 'inn' },
  ],

  quests: [
    {
      id: 'seven-bridges',
      name: '일곱 다리 건너기',
      giver: 'npc:시장 상인',
      place: 'kunst',
      steps: [
        { scene: 'bridge-1', text: '쾨니히스베르크 지도 위로 발자국을 놓아 본다' },
        { scene: 'bridge-q', text: '한 번씩만 건너는 길이 있는지 생각한다' },
        { scene: 'bridge-2', text: '「끝나지 않는 산책」을 물리친다' },
        { scene: 'bridge-end', text: '다리를 다 셌다' },
      ],
      // 대본 제안값(빌더 조정)
      reward: { item: 'amber', exp: 70, money: 40 },
    },
    {
      id: 'growing-interest',
      name: '불어나는 이자',
      giver: 'npc:여관 주인',
      place: 'inn',
      steps: [
        { scene: 'debt-1', text: '저금통의 이자를 점점 잘게 붙여 본다' },
        { scene: 'debt-q', text: '매 순간 붙이면 어떻게 될지 생각한다' },
        { scene: 'debt-2', text: '「끝없는 빚쟁이」를 물리친다' },
        { scene: 'debt-end', text: '2.718…에서 멈춘 빚' },
      ],
      reward: { item: 'ruble', exp: 70, money: 40 },
    },
  ],

  shop: ['bread', 'fig', 'schoty', 'ars-conjectandi'],
  // 얼어붙은 강가는 세트 번호 순서대로 대본 '도시 정보'의 만남과 같다(괴물 자료는 5장 Task 2).
  encounters: {
    ice: [['endless-decimal'], ['ice-crystal'], ['endless-decimal', 'ice-crystal'], ['endless-walk', 'ice-crystal'], ['endless-debt', 'endless-decimal', 'ice-crystal']],
    bridge: [['endless-walk']],
    debt: [['endless-debt']],
  },
  encounterRules: {
    ice: {
      3: { quests: ['seven-bridges'] },
      4: { quests: ['seven-bridges', 'growing-interest'], firstWin: 'note-6' },
    },
  },
  boss: 'nameless-sum',
  // 오일러가 파티에 있어야 이름 없는 합이 쓰러진다 — 대기 자리에 있어도 싸우는 자리로(rules/battle.js startBattle). 남은 두 자리는 플레이어가 고른다
  bossNeeds: 'euler',

  scenes: {
    'pet-arrive': [ // 도착
      { who: 'narration', text: '빛이 걷히자, 하얗게 얼어붙은 넓은 강 위로 눈발이 비스듬히 날린다.' },
      { who: 'narration', text: '1735년 겨울, 러시아 상트페테르부르크. 강가에 뾰족한 탑을 인 건물이 보인다.' },
      { who: 'madhava', text: '으으, 이게 무슨 바람이오! 강물이 돌처럼 굳어 있소.' },
      { who: 'archimedes', text: '강이 통째로 얼다니. 시라쿠사에선 본 적 없는 일이네.' },
      { who: 'newton', text: '울즈소프의 겨울도 이렇게까지 맵지는 않았소.' },
      { who: 'leibniz', text: '춥긴 해도 반가운 곳이오. 요한 베르누이의 제자가 여기 있다더군.' },
      { who: 'zeno', text: '이렇게 추운 곳에도 셈하는 사람이 사는가 보군.' },
      { who: 'hero', text: '(지도를 보니, 하노버에서 온 금실이 이 도시 앞에서 축 늘어져 있어.)' },
      { who: 'narration', text: '학술원은 1725년에 문을 열었다. 오일러는 1727년, 스무 살에 이곳에 왔다.', tiers: ['univ', 'adult'] },
      { who: 'narration', text: '이 도시의 돈은 루블이다. 장소를 눌러 둘러보세요. 금색 인장이 오일러의 집입니다.' },
    ],
    'eul-1': [ // 넘지 않는 벽
      { who: 'narration', text: '난롯불이 타는 작은 방. 젊은 남자가 갓난아기를 무릎에 앉힌 채 셈을 하고 있다.' },
      { who: 'npc:카타리나', text: '레온하르트, 손님이 오셨어요. …또 아기를 안고 셈해요?' },
      { who: 'euler', text: '하하, 이 녀석이 무릎에 있으면 셈이 더 잘되거든. 어서 오게! 나는 오일러일세.' },
      { who: 'leibniz', text: '바젤의 요한 베르누이에게 배웠다는 그 젊은이로군!' },
      { who: 'euler', text: '스승님을 아십니까? 마침 잘 오셨네. 이 덧셈 좀 보게.' },
      { who: 'euler', text: '1 더하기 4분의 1 더하기 9분의 1… 제곱수로 나눈 조각을 끝없이 더하는 걸세.' },
      { art: 'ev-square-wall' },
      { event: 'wall-stack' },
      { who: 'euler', text: '넓이 1인 네모에 4분의 1짜리를 얹으면 1.25.' },
      { who: 'euler', text: '9분의 1짜리를 얹으면 1.3611….' },
      { who: 'euler', text: '16분의 1짜리를 얹어도 1.4236…. 저 금테 두른 2의 틀은 아직 한참 위일세.' },
      { event: null },
      { who: 'euler', text: '아무리 쌓아도 2는 못 넘네. 조각이 너무 빨리 작아지거든.' },
      { who: 'narration', text: '끝없이 쌓아도 넘지 못하는 벽이 있어요. 그런데 정확히 어디서 멈출까요?', tiers: ['middle'] },
      { who: 'narration', text: '부분합은 계속 커지지만 늘 2보다 작다. 그래서 하나의 값에 모인다.', tiers: ['high'] },
      { who: 'narration', text: 'n ≥ 2에서 1/n² < 1/(n−1) − 1/n이므로, 처음 N개의 합은 2 − 1/N보다 작다.', tiers: ['univ'] },
      { art: null },
      { choice: [
        { text: '▸ 곰곰이 생각해 본다', next: 'eul-q1' },
      ] },
    ],
    'eul-q1': [ // 첫 번째 생각
      { who: 'euler', text: '2는 넘지 않네. 그럼 이 끝없는 합은 정확히 얼마일까?' },
      { who: 'narration', text: '넘지 못하는 벽을 안다고, 멈추는 자리까지 아는 걸까요?', tiers: ['middle'] },
      { who: 'narration', text: '위로 막힌 증가수열은 수렴한다. 그 극한값은 어떻게 알아낼까요?', tiers: ['univ'] },
      { choice: [
        { text: '2 아래 어딘가 한 값에 모여요. 그 값을 찾아야 해요.', next: 'eul-a1', bond: { euler: 1 } },
        { text: '끝없이 쌓으니까, 결국엔 2가 되지 않을까요?', next: 'eul-a2' },
        { text: '끝이 없으니, 정확한 값 같은 건 없어요.', next: 'eul-a3' },
      ] },
    ],
    'eul-a1': [ // 한 값에 모인다
      { who: 'euler', text: "바로 그걸세! 값은 있네. 문제는 그게 '어떤' 값이냐는 거지." },
      { who: 'euler', text: '바젤의 내 스승님도, 스승님의 형님도 이 값을 찾지 못하셨네.' },
      { who: 'narration', text: "이 물음은 1650년 이탈리아의 멩골리가 처음 냈다. 오늘날 '바젤 문제'라 부른다.", tiers: ['high', 'univ'] },
      { choice: [
        { text: '▸ 오일러의 셈 종이를 본다', next: 'eul-2' },
      ] },
    ],
    'eul-a2': [ // 결국 2가 될까
      { who: 'euler', text: '그렇게 보이지? 그런데 한참 셈해 봐도 1.64 근처에서 거의 움직이질 않네.' },
      { who: 'euler', text: '2는 넘지 못하는 벽일 뿐이야. 합은 그보다 꽤 아래에서 멈추는 걸세.' },
      { who: 'hero', text: '아, 넘지 않는 것과 거기까지 가는 건 다른 거네요.' },
      { choice: [
        { text: '▸ 오일러의 셈 종이를 본다', next: 'eul-2' },
      ] },
    ],
    'eul-a3': [ // 값이 없다면
      { who: 'zeno', text: '이보게, 그건 내가 엘레아에서 하던 말일세. 그 말 때문에 이천 년을 헤맸지.' },
      { who: 'euler', text: '쌓을수록 조금씩 커지고, 2는 못 넘네. 그럼 어딘가엔 멈추지 않겠나?' },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'eul-q1' },
      ] },
    ],
    'eul-2': [ // 이름 없는 합
      { who: 'narration', text: '오일러가 빼곡한 종이를 펼친다. 숫자가 끝도 없이 이어져 있다.' },
      { who: 'euler', text: '몇 해를 두고 셈했네. 합은 1.64493406684822643647….' },
      { who: 'archimedes', text: '소수 스무 자리라니! 모래알을 세던 나도 두 손 들겠군.' },
      { who: 'euler', text: '그런데 숫자를 아무리 늘어놓아도, 이게 무슨 수인지 이름이 안 나와.' },
      { art: 'ev-endless-digits' },
      { who: 'narration', text: '그때 종이 위 숫자들이 한 줄로 일어나 길게 늘어진다. 끝이 보이지 않는다.' },
      { who: 'narration', text: '"1.6449340668… 계속 불러 줄까? 값을 알아도 이름을 모르면 날 못 이겨."' },
      { who: 'madhava', text: '저 웃음소리… 케랄라에서 꼬리를 흔들던 그 녀석이오.' },
      { who: 'newton', text: '이번엔 끝없는 숫자로 몸을 지었군.' },
      { art: null },
      { who: 'narration', text: '오일러는 1730년대 초, 영리한 셈법으로 이 값을 소수 스무 자리까지 구했다.', tiers: ['univ', 'adult'] },
      { who: 'narration', text: '여든 해 넘게, 유럽의 누구도 이 합의 이름을 부르지 못했다.' },
      { choice: [
        { text: '▸ 숫자 줄을 노려본다', next: 'eul-q2' },
      ] },
    ],
    'eul-q2': [ // 두 번째 생각
      { who: 'euler', text: '숫자는 끝까지 알 수 있어도, 이름을 모르면 정말 진 걸까?' },
      { who: 'narration', text: '얼굴은 아는데 이름을 모르는 친구가 있다면, 그 친구를 모르는 걸까요?', tiers: ['middle'] },
      { who: 'narration', text: '소수로 아는 값과 닫힌 꼴(식)로 아는 값은 무엇이 다를까요?', tiers: ['univ'] },
      { choice: [
        { text: '숫자를 아는 것도 큰 거예요. 이름은 놓지 말고 계속 찾아요.', next: 'eul-b1', bond: { euler: 1 } },
        { text: '그 합, 배운 적 있어요. π²/6이었는데… 왜인지는 몰라요.', next: 'eul-b2' },
        { text: '이름을 모르면 못 이긴대요. 그만둬요.', next: 'eul-b3' },
      ] },
    ],
    'eul-b1': [ // 놓지 않고 찾는다
      { who: 'euler', text: '좋네! 숫자는 내 손에 있으니, 이름은 이제부터 쫓아가면 되지.' },
      { who: 'euler', text: '숫자가 길수록 단서도 많은 법일세. 이 1.6449…가 어떤 수와 닮았는지 보자고.' },
      { who: 'zeno', text: '질문을 들고 가는 사람이 또 하나 생겼군. 이번엔 숫자를 한 아름 안고.' },
      { choice: [
        { text: '▸ 오일러를 본다', next: 'eul-end' },
      ] },
    ],
    'eul-b2': [ // 배웠는데 왜인지는
      { who: 'euler', text: 'π? 원의 둘레에 나오는 그 π가… 제곱수의 합에?' },
      { who: 'euler', text: '(빠르게 셈한다.) π를 제곱해 6으로 나누면 1.6449…. 숫자가 똑같네!' },
      { who: 'euler', text: '그런데 왜지? 이 덧셈 어디에 원이 숨어 있단 말인가.' },
      { who: 'hero', text: '그건… 배웠는데, 왜 그런지는 저도 설명을 못 하겠어요.' },
      { who: 'narration', text: '숫자 줄이 비웃는다. "들은 이름은 이름이 아니야. 네가 부를 수 있어야지."' },
      { who: 'euler', text: "그럼 그 '왜'를 내가 찾아보겠네. 원이 숨은 자리부터." },
      { choice: [
        { text: '▸ 오일러를 본다', next: 'eul-end' },
      ] },
    ],
    'eul-b3': [ // 그만두면
      { who: 'narration', text: '숫자 줄이 낄낄 웃으며 더 길어진다. "그래, 그만둬. 이름 없는 건 다 내 거야."' },
      { who: 'madhava', text: "들었소? '아직 못 찾았다'를 '못 찾는다'로 바꾸는 게 저 녀석 버릇이오." },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'eul-q2' },
      ] },
    ],
    'eul-end': [ // 손님 하나 더
      { who: 'euler', text: '저 숫자 줄이 내 종이만 어지럽히는 게 아니라면, 도시에도 나가 봐야겠네.' },
      { who: 'npc:카타리나', text: '또 나가요? 아기 기저귀는 누가 갈고요.' },
      { who: 'euler', text: '금방 오겠소. …아니, 셈이 끝나면 오겠소.' },
      { who: 'npc:카타리나', text: '(한숨) 그 말이 제일 길어요. 다녀오세요.' },
      { join: 'euler', guest: true },
      { who: 'narration', text: '오일러가 손님으로 함께한다!' },
      { who: 'narration', text: '싸우는 자리는 셋이에요. 동료 배치에서 누구와 함께 싸울지 골라 보세요.' },
      { who: 'narration', text: '얼어붙은 강가, 네바 강 시장, 쿤스트카메라, 여관에 새 표시가 생겼습니다.' },
    ],
    'ice-intro': [ // 얼어붙은 강가
      { who: 'narration', text: '성 밖, 하얗게 언 강 위. 두루마리 하나가 숫자를 줄줄 뱉으며 미끄러져 온다.' },
      { who: 'euler', text: '숫자를 끝없이 뱉는군. 뜻도 모르고 늘어놓기만 하는 녀석이야.' },
      { who: 'zeno', text: '「끝없는 소수」라 부르세. 그런데 오일러, 자네 종이랑 좀 닮았군.' },
      { who: 'euler', text: '하하, 나는 뜻을 찾으려고 늘어놓는 걸세. 그게 다르지.' },
      { who: 'hero', text: '늘어놓기만 해서는 끝이 안 나요. 기술을 골라 싸우세요!' },
      { battle: 'ice' },
    ],
    'ice-after': [ // 첫 승리 뒤
      { who: 'narration', text: '두루마리가 둘둘 말리며 눈밭에 떨어진다. 숫자가 멈췄다.' },
      { who: 'euler', text: '끝없는 숫자도 한 번에 다 읽을 필요는 없네. 무엇의 숫자인지 알면 되지.' },
      { who: 'archimedes', text: '얼음 위라 발이 미끄럽군. 다음엔 신발에 모래라도 뿌려야겠어.' },
      { who: 'narration', text: '얼어붙은 강가에서는 언제든 다시 싸울 수 있습니다. 지치면 여관에서 쉬세요.' },
    ],
    'pet-market': [ // 네바 강 시장과 사샤
      { who: 'narration', text: '얼음 위에 천막을 친 시장. 김이 오르는 찻주전자 옆에 여자아이 하나가 웅크려 있다.' },
      { who: 'npc:시장 상인', text: '어서 오시오, 손님들! 따끈한 빵에 호박 장신구, 셈판도 있다오.' },
      { who: 'npc:사샤', text: '…아저씨들, 학술원 사람이에요? 저 밤마다 무서운 꿈을 꿔요.' },
      { who: 'npc:사샤', text: '끝없이 숫자를 불러 주는 목소리가 와요. 그런데 자기 이름은 절대 말 안 해요.' },
      { who: 'npc:사샤', text: '"이름 없는 건 아무도 못 이겨" 그래요. 이름 없는 것은 무서워요.' },
      { who: 'hero', text: '(그림자가 이번엔 사샤를 붙잡고 있어. 레온, 리코스, 고빈다, 톰처럼.)' },
      { choice: [
        { text: '▸ 사샤에게 말을 건다', next: 'sasha-q' },
      ] },
    ],
    'sasha-q': [ // 이름을 모르면
      { who: 'npc:사샤', text: '이름을 모르는 건, 정말 이길 수 없는 거예요?' },
      { who: 'narration', text: '처음 보는 벌레가 무서운 건, 그게 무엇인지 몰라서일까요?', tiers: ['middle'] },
      { who: 'narration', text: "'아직 모른다'와 '알 수 없다'는 어떻게 다를까요?", tiers: ['univ'] },
      { choice: [
        { text: '이름은 찾으면 돼. 무서운 건 모르는 채로 두는 거야.', next: 'sasha-a1', bond: { euler: 1 } },
        { text: '얼마인지는 이미 알잖아. 숫자만 알아도 괜찮아.', next: 'sasha-a2' },
        { text: '무서우면 안 보면 돼. 숫자 따위 잊어버려.', next: 'sasha-a3' },
      ] },
    ],
    'sasha-a1': [ // 찾으면 돼
      { who: 'npc:사샤', text: '찾으면 된다… 그럼 아저씨가 찾아 줄 거예요?' },
      { who: 'euler', text: '이 아저씨가 요즘 그걸 찾고 있단다. 찾으면 너한테 제일 먼저 알려 주마.' },
      { who: 'npc:사샤', text: '약속이에요! 오늘 밤엔 숫자를 세다가 잘래요.' },
      { who: 'narration', text: '시장 상점이 열렸습니다. 오일러가 생각에 잠긴다.' },
    ],
    'sasha-a2': [ // 숫자만 알아도
      { who: 'npc:사샤', text: '1.6449… 하고 엄청 길게요? 그건 이름이 아니라 끝없는 줄이에요.' },
      { who: 'hero', text: '그렇네. 그럼 그 줄의 이름을 찾아 줄게.' },
      { who: 'euler', text: '그래, 찾아 주마. 줄이 길수록 이름표는 더 반가운 법이지.' },
      { who: 'narration', text: '시장 상점이 열렸습니다.' },
    ],
    'sasha-a3': [ // 안 보면
      { who: 'npc:사샤', text: '안 보면… 꿈에선 눈을 감아도 들려요.' },
      { who: 'archimedes', text: '학생, 그건 그림자가 바라는 말일세. 잊힌 질문이 녀석의 밥이야.' },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'sasha-q' },
      ] },
    ],
    'pet-inn': [ // 여관
      { who: 'narration', text: '커다란 타일 난로가 방 한가운데 선 여관. 창마다 성에가 꽃처럼 피었다.' },
      { who: 'npc:여관 주인', text: '어서 와요, 언 손 녹이고 가요. 학술원 선생들도 여기서 차를 마셔요.' },
      { who: 'npc:여관 주인', text: '아, 이 종이 오일러 선생 거죠? 지난번에 두고 갔잖아요.' },
      { give: 'note-1' },
      { who: 'narration', text: '오일러의 공책 낱장을 얻었다!' },
      { who: 'euler', text: '몇 해 전 처음 어림한 셈일세. 1.644934. 그땐 여섯 자리가 고작이었지.' },
    ],
    'leib-euler': [ // '함수'라는 말
      { who: 'narration', text: '여관 난롯가. 라이프니츠가 오일러의 종이를 들여다보며 연신 고개를 끄덕인다.' },
      { who: 'leibniz', text: '자네 종이엔 내 dx와 ∫가 가득하군. 요한이 잘 가르쳤어.' },
      { who: 'euler', text: '스승님은 선생님 기호로만 가르치셨습니다. 저도 그게 제일 편합니다.' },
      { who: 'leibniz', text: '그런데 이 f라는 글자는 뭔가?' },
      { who: 'euler', text: "어떤 양이 x에 따라 정해지면 f(x)라고 적어 봤습니다. 선생님의 '함수'요." },
      { who: 'leibniz', text: "'함수'라… 내가 붙인 말이 글자 하나가 되었구먼!" },
      { who: 'narration', text: "'함수'라는 말은 라이프니츠가 처음 썼고, f(x)라는 적는 법은 오일러에게서 퍼졌다.", tiers: ['univ', 'adult'] },
      { who: 'narration', text: '라이프니츠는 1716년, 오일러가 아홉 살 때 세상을 떠났다. 이 대화는 게임 속 이야기다.' },
    ],
    'debt-1': [ // 불어나는 이자
      { who: 'narration', text: '여관 주인이 장부를 들고 한숨을 쉰다.' },
      { who: 'npc:여관 주인', text: '손님들, 셈 좀 봐 줘요. 난로를 고치느라 1루블을 빌렸거든요.' },
      { who: 'npc:여관 주인', text: '한 해 뒤에 갑절, 2루블로 갚기로 했어요. 그런데 빚쟁이가 꾀를 부려요.' },
      { who: 'npc:여관 주인', text: '이자를 한 해 한 번 말고 매달, 매일, 매 순간 붙이겠대요. 그럼 끝없이 불어나요?' },
      { who: 'euler', text: '바젤의 야코프 베르누이 선생이 꼭 이 물음을 셈했지. 저금통으로 보세.' },
      { art: 'ev-piggy-bank' },
      { event: 'piggy-bank' },
      { who: 'euler', text: '반년마다 붙이면 2.25루블. 한 해 한 번보다 늘었지.' },
      { who: 'euler', text: '달마다 붙이면 2.613…. 또 늘었지만, 여섯 배로 잘게 나눈 것치곤 조금이네.' },
      { who: 'euler', text: '날마다 붙이면 2.7146…. 동전 더미가 2.718… 금줄 바로 아래서 멈추네.' },
      { event: null },
      { art: null },
      { who: 'narration', text: 'n번 나눠 붙이면 (1 + 1/n)ⁿ루블. n이 커질수록 2.71828…에 다가간다.', tiers: ['high'] },
      { who: 'narration', text: '그때 장부 속 숫자 하나가 욕심스럽게 부풀어 오른다.' },
      { choice: [
        { text: '▸ 생각해 본다', next: 'debt-q' },
      ] },
    ],
    'debt-q': [ // 매 순간 붙이면
      { who: 'npc:여관 주인', text: '매 순간 붙이면요? 순간은 끝도 없이 많잖아요.' },
      { who: 'narration', text: '늘어나는 폭이 점점 줄어든다면, 끝없이 커질까요?', tiers: ['middle'] },
      { who: 'narration', text: '증가하지만 위로 막힌 수열 (1 + 1/n)ⁿ의 극한은 무엇일까요?', tiers: ['univ'] },
      { choice: [
        { text: '늘어나는 폭이 점점 줄어요. 끝없이 나눠도 한 값에서 멈춰요.', next: 'debt-a1', bond: { euler: 1 } },
        { text: '매시간, 매분… 더 잘게 끝까지 셈해 보면 알겠죠.', next: 'debt-a2' },
        { text: '순간이 끝없으니 빚도 끝없이 불어나요.', next: 'debt-a3' },
      ] },
    ],
    'debt-a1': [ // 멈추는 값, e
      { who: 'euler', text: '그렇지! 그 멈추는 값을 나는 e라는 글자로 부르네. 2.71828….' },
      { who: 'euler', text: '끝없는 덧셈으로도 같은 수가 나오지. 1 + 1 + 1/2 + 1/6 + 1/24 + ….' },
      { who: 'npc:여관 주인', text: '그럼 아무리 쪼개도 3루블은 안 된다는 거네요! 휴.' },
      { who: 'narration', text: 'e = Σ 1/k! (k = 0, 1, 2, …). 오일러는 1720년대 말 원고부터 이 수를 e라 적었다.', tiers: ['univ'] },
      { choice: [
        { text: '▸ 부푼 숫자를 본다', next: 'debt-2' },
      ] },
    ],
    'debt-a2': [ // 끝까지 셈하면
      { who: 'euler', text: '해 볼 수야 있지. 매시간이면 2.7181…. 끝이 없지만 더는 거의 안 늘지.' },
      { who: 'euler', text: '끝까지 셈하지 않아도 멈추는 값은 따로 구할 수 있네. 1 + 1 + 1/2 + 1/6 + ….' },
      { who: 'hero', text: '쪼개서 셈하지 않고, 끝없는 덧셈으로 바로 가는 거네요.' },
      { choice: [
        { text: '▸ 부푼 숫자를 본다', next: 'debt-2' },
      ] },
    ],
    'debt-a3': [ // 끝없이 불어난다
      { who: 'narration', text: '장부 속 숫자가 낄낄댄다. "그래, 끝없이! 끝없이 갚아라!"' },
      { who: 'archimedes', text: '끝이 없다고 끝없이 큰 건 아니라네. 내 모래알도 셀 수 있었어.' },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'debt-q' },
      ] },
    ],
    'debt-2': [ // 끝없는 빚쟁이
      { who: 'narration', text: '부푼 숫자가 털모자를 쓴 빚쟁이 모양이 되어 장부를 흔든다.' },
      { who: 'narration', text: '"매 순간! 매 순간! 빚은 끝없이 불어난다!" 「끝없는 빚쟁이」다!' },
      { who: 'npc:여관 주인', text: '3루블도 안 된다고요! 오일러 선생이 그랬어요!' },
      { battle: 'debt' },
    ],
    'debt-end': [ // 2.718…에서 멈춘 빚
      { who: 'narration', text: '빚쟁이가 쪼그라들어 장부 한 줄로 돌아간다. 2.71828….' },
      { who: 'npc:여관 주인', text: '살았어요! 이 루블 은화, 고마운 마음이에요.' },
      { give: 'ruble' },
      { who: 'euler', text: '끝없는 덧셈으로 e를 셈한 종이일세. 이것도 가져가게.' },
      { give: 'note-2' },
      { who: 'narration', text: '루블 은화와 오일러의 공책 낱장을 얻었다! 곁가지 임무를 마쳤다.' },
    ],
    'bridge-1': [ // 일곱 다리 건너기
      { who: 'narration', text: '학술원의 박물관 겸 도서관, 쿤스트카메라. 탑 아래 복도에 진기한 물건이 늘어서 있다.' },
      { who: 'npc:시장 상인', text: '학술원 선생님들께 여쭐 게 있어 왔소. 나는 쾨니히스베르크 호박 장수요.' },
      { who: 'npc:시장 상인', text: '그 도시엔 강 가운데 섬이 있고, 다리가 일곱 개 있소.' },
      { who: 'npc:시장 상인', text: '일곱 다리를 한 번씩만 건너 다 지나 보려는데, 아무도 성공을 못 했소.' },
      { who: 'euler', text: '재미있군! 학술원에도 마침 이 문제가 들어와 있었네. 지도부터 보세.' },
      { art: 'ev-bridge-map' },
      { event: 'bridge-map' },
      { who: 'narration', text: '발자국이 섬에서 출발해 북쪽 강가, 다시 섬, 남쪽 강가, 다시 섬으로 건넌다.' },
      { who: 'narration', text: '동쪽 땅을 지나 북쪽 강가에 닿자 발자국이 멈춘다. 남은 다리로 갈 길이 없다.' },
      { who: 'euler', text: '이번엔 땅마다 다리가 몇 개 닿는지 세어 보지. 섬은 다섯, 나머지 셋은 셋씩.' },
      { event: null },
      { art: null },
      { who: 'narration', text: '길을 다 걸어 보는 대신, 땅마다 닿는 다리 수를 세어 봐요.', tiers: ['middle'] },
      { who: 'narration', text: '그때 지도 위 발자국 하나가 혼자 걸어 나가, 멈추지 않고 빙빙 돈다.' },
      { choice: [
        { text: '▸ 생각해 본다', next: 'bridge-q' },
      ] },
    ],
    'bridge-q': [ // 다리 세기
      { who: 'npc:시장 상인', text: '어느 길로 가든 한 번씩만 건너는 길이, 정말 없는 거요?' },
      { who: 'narration', text: "모든 길을 다 걸어 봐야만 '없다'고 말할 수 있을까요?", tiers: ['middle'] },
      { who: 'narration', text: '한붓그리기가 되려면, 각 점에 닿는 선의 수는 어때야 할까요?', tiers: ['univ'] },
      { choice: [
        { text: '지나가는 땅엔 다리가 둘씩 필요해요. 홀수인 땅을 세 봐요.', next: 'bridge-a1', bond: { euler: 1 } },
        { text: '길을 하나도 빼놓지 말고 다 걸어 보면 알 수 있어요.', next: 'bridge-a2' },
        { text: '될 때까지 계속 걸으면 언젠간 돼요.', next: 'bridge-a3' },
      ] },
    ],
    'bridge-a1': [ // 짝이 안 맞는 땅
      { who: 'euler', text: '바로 그걸세! 지나가는 땅은 들어가는 다리와 나오는 다리가 짝을 이루지.' },
      { who: 'euler', text: '짝이 안 맞는 땅, 곧 다리 수가 홀수인 땅은 출발점이나 도착점뿐이야.' },
      { who: 'euler', text: '그런 땅은 많아야 둘. 그런데 여기는 넷 다 홀수지. 그러니 길은 없네!' },
      { who: 'narration', text: '땅을 점, 다리를 선으로 바꿔 본 이 풀이가 그래프 이론의 시작이 되었다.', tiers: ['high', 'univ'] },
      { choice: [
        { text: '▸ 빙빙 도는 발자국을 쫓는다', next: 'bridge-2' },
      ] },
    ],
    'bridge-a2': [ // 다 걸어 보면
      { who: 'euler', text: '그것도 길일세. 그런데 다리가 늘면 걸어 볼 길이 엄청나게 많아지지.' },
      { who: 'euler', text: '땅마다 다리를 세면 걷지 않고도 답이 나오네. 넷 다 홀수니 길은 없어.' },
      { who: 'npc:시장 상인', text: '걷지 않고도 안다니! 신발값이 굳었소.' },
      { choice: [
        { text: '▸ 빙빙 도는 발자국을 쫓는다', next: 'bridge-2' },
      ] },
    ],
    'bridge-a3': [ // 계속 걸으면
      { who: 'npc:시장 상인', text: '우리 도시 사람들, 일요일마다 그렇게 걸었소. 아직도 걷고 있소.' },
      { who: 'newton', text: '끝없이 걷는 건 셈이 아니오. 왜 안 되는지 알아야 멈출 수 있지.' },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'bridge-q' },
      ] },
    ],
    'bridge-2': [ // 끝나지 않는 산책
      { who: 'narration', text: '빙빙 돌던 발자국이 눈덩이처럼 커지더니, 지도 위를 쿵쿵 걸어 다닌다.' },
      { who: 'narration', text: '"한 바퀴만 더 돌면 돼! 한 바퀴만 더!" 「끝나지 않는 산책」이다!' },
      { who: 'euler', text: '홀수가 넷이면 길은 없네. 이제 그만 쉬게 해 주지!' },
      { battle: 'bridge' },
    ],
    'bridge-end': [ // 다리를 다 셌다
      { who: 'narration', text: '발자국이 멈춰 서더니, 지도 위 제자리로 조용히 내려앉는다.' },
      { who: 'npc:시장 상인', text: '이제 사람들한테 그만 걸으라고 할 수 있겠소. 이 호박 조각, 받아 주시오.' },
      { give: 'amber' },
      { who: 'euler', text: '풀이를 적은 이 종이도 가져가게. 단치히 시의 엘러 시장에게도 편지로 알려야겠군.' },
      { give: 'note-3' },
      { who: 'narration', text: '호박 조각과 오일러의 공책 낱장을 얻었다! 곁가지 임무를 마쳤다.' },
    ],
    'eul-3': [ // 사인 곡선의 구슬
      { who: 'narration', text: '밤의 서재. 오일러가 촛불 아래 물결 모양의 곡선을 그려 놓았다.' },
      { who: 'euler', text: '원이 숨은 자리를 찾았네. 사인 곡선이야. 원을 돌며 높이를 재면 이 물결이 나오지.' },
      { who: 'euler', text: '이 곡선은 0, π, 2π, 3π…에서 바닥줄에 닿네. 음수 쪽도 마찬가지고.' },
      { who: 'euler', text: '다항식은 바닥에 닿는 자리, 곧 근으로 곱해서 쓸 수 있지. 그럼 이 곡선도…?' },
      { art: 'ev-sine-beads' },
      { event: 'sine-beads' },
      { who: 'euler', text: '먼저 0에 구슬 하나. 곡선이 한가운데서 닿는 곳이지.' },
      { who: 'euler', text: '다음은 π와 −π에 한 쌍. 짝을 지어 꿰면 곱이 깔끔해지네.' },
      { who: 'euler', text: '2π와 −2π, 3π와 −3π… 구슬은 끝없이 이어지네. 끝없는 곱이야!' },
      { event: null },
      { art: null },
      { who: 'narration', text: '근이 a, b이고 상수항이 1인 다항식은 (1 − x/a)(1 − x/b)처럼 곱으로 쓴다.', tiers: ['high'] },
      { who: 'narration', text: '오일러의 걸음: sin x = x(1 − x²/π²)(1 − x²/4π²)(1 − x²/9π²)….', tiers: ['univ'] },
      { choice: [
        { text: '▸ 오일러에게 묻는다', next: 'eul-q3' },
      ] },
    ],
    'eul-q3': [ // 세 번째 생각
      { who: 'euler', text: '다항식은 끝이 있지만 이 곡선은 끝이 없네. 그래도 이렇게 곱해 써도 될까?' },
      { who: 'narration', text: '작은 것에서 통하던 방법을, 끝없는 것에도 써도 될까요?', tiers: ['middle'] },
      { who: 'narration', text: '근이 같다고 두 함수가 같을까요? 무엇을 더 확인해야 할까요?', tiers: ['univ'] },
      { choice: [
        { text: '해 봐요! 대신 나온 답을 숫자로 꼭 맞춰 봐요.', next: 'eul-c1', bond: { euler: 1 } },
        { text: '위험해 보여요. 그래도 다른 길이 없으면 가 봐요.', next: 'eul-c2' },
        { text: '끝없는 곱이라니, 말이 안 돼요. 그만둬요.', next: 'eul-c3' },
      ] },
    ],
    'eul-c1': [ // 해 보고 맞춰 본다
      { who: 'euler', text: '좋아! 곱을 펼치면 x² 앞에 붙는 수가 나오고, 그게 1.6449…와 맞으면 되네.' },
      { who: 'euler', text: '숫자를 스무 자리나 알아 둔 게 여기서 쓰이는군. 대담하게, 그러나 맞춰 보면서!' },
      { who: 'narration', text: '오일러는 이 결과를 여러 방법의 수치 셈으로 거듭 확인했다.', tiers: ['adult'] },
      { who: 'narration', text: '오일러의 집에 붉은 표시가 생겼습니다. 오늘 밤, 이름을 부를 때다.' },
    ],
    'eul-c2': [ // 위험해도
      { who: 'euler', text: '위험하지. 그래서 재미있는 걸세! 틀리면 숫자가 알려 줄 거야.' },
      { who: 'newton', text: '나도 끝없는 거듭제곱을 처음 쓸 때 그랬소. 먼저 쓰고, 숫자로 맞춰 봤지.' },
      { who: 'narration', text: '오일러의 집에 붉은 표시가 생겼습니다.' },
    ],
    'eul-c3': [ // 말이 안 된다면
      { who: 'narration', text: '촛불 너머에서 숫자 줄이 웃는다. "그래, 말이 안 되지. 그러니 이름도 없는 거야."' },
      { who: 'leibniz', text: '끝없는 덧셈은 되고 끝없는 곱은 안 된다니, 그건 너무 박하오.' },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'eul-q3' },
      ] },
    ],
    'pet-boss': [ // 이름 부르기
      { who: 'narration', text: '깊은 밤. 서재의 종이가 모두 일어나 숫자 줄 하나로 엮인다.' },
      { who: 'narration', text: '"1.6449340668… 1.6449340668… 내 이름은 끝까지 아무도 몰라!"' },
      { who: 'euler', text: '곱을 펼치면, x² 앞의 수는 제곱수 조각을 π²로 나눈 것들의 합이네.' },
      { who: 'euler', text: '사인을 다른 방법으로 펼치면 같은 자리의 수가 6분의 1. 둘은 같아야 하지!' },
      { art: 'ev-name-gold' },
      { event: 'name-call' },
      { who: 'narration', text: '숫자 줄이 더 길게 풀려 나온다. 1.64493406684822643647….' },
      { who: 'narration', text: '그 위로 금박 글자가 천천히 내려온다. π²/6.' },
      { who: 'euler', text: '네 이름은 π²/6이다!' },
      { event: null },
      { who: 'narration', text: '이름이 불리자 숫자 줄이 휘청인다. 「이름 없는 합」이 처음으로 움찔한다!' },
      { art: null },
      { who: 'narration', text: '오일러는 반드시 함께 나갑니다. 남은 두 자리에 누구를 데려갈지 고르세요.' },
      { battle: 'boss' },
    ],
    'sum-fall': [ // 이름이 불린 합
      { who: 'narration', text: '숫자 줄이 마지막으로 크게 출렁이더니, 금박 이름 아래 조용히 감긴다.' },
      { who: 'narration', text: '「이름 없는 합」이 쓰러졌다!' },
      { who: 'euler', text: '끝없이 이어져도 이름은 하나. 1 + 1/4 + 1/9 + … = π²/6.' },
      { who: 'narration', text: '넘지 않는 벽 2 아래, 정확히 멈추는 자리에 이름이 붙었어요.', tiers: ['middle'] },
      { who: 'narration', text: '오일러는 1735년 12월 학술원에서 이 결과를 발표했다.', tiers: ['high', 'univ'] },
      { who: 'zeno', text: '끝없음에 이름이 붙는 걸 내 눈으로 보다니.' },
      { who: 'euler', text: '자네들과 다니면 셈할 거리가 끝도 없겠군. 나도 함께 가겠네.' },
      { join: 'euler' },
      { who: 'narration', text: '오일러가 정식 동료가 되었다!' },
      { choice: [
        { text: '▸ 신이 난 오일러를 본다', next: 'gap-egg' },
      ] },
    ],
    'gap-egg': [ // 0이기도 1이기도
      { who: 'euler', text: '끝없는 합이란 참 재미있군! 이것도 보게. 1 − 1 + 1 − 1 + ….' },
      { who: 'euler', text: '둘씩 묶으면 0, 하나 떼고 묶으면 1. 그 가운데를 잡아 1/2이라 하면 어떻겠나?' },
      { who: 'leibniz', text: '나도 그 합을 1/2이라 여긴 적이 있소. 반반이니까.' },
      { art: 'ev-coin-egg' },
      { event: 'coin-flip' },
      { who: 'narration', text: '탁자 위 동전이 앞, 뒤, 앞, 뒤… 끝없이 뒤집힌다.' },
      { who: 'narration', text: '그 그림자 속에서 검은 알 하나가 굴러 나와, 어둠 속으로 사라진다.' },
      { art: null },
      { who: 'hero', text: '방금… 그림자가 뭔가 주워 갔어요.' },
      { who: 'narration', text: '그림자는 이 빈틈을 먹고 새 괴물의 알을 낳았다. 「0이기도 1이기도 한 합」.' },
      { who: 'narration', text: '오일러가 이 합을 1/2이라 글로 쓴 것은 뒷날(1760년)이다. 여기서는 앞당겨 보여 준다.' },
      { who: 'narration', text: "이 합은 0에도 1에도 모이지 않는다. '언제 그래도 되는가'가 다음 사람들의 숙제다.", tiers: ['univ'] },
      { choice: [
        { text: '▸ 시간 지도를 꺼낸다', next: 'thread-name' },
      ] },
    ],
    'thread-name': [ // 다음 사람 몫
      { who: 'narration', text: '품속 지도 위, 하노버에서 온 금실이 이 도시 앞에서 아직 늘어져 있다.' },
      { who: 'euler', text: '이름은 불렀네. 그런데 끝없는 곱을 다항식처럼 써도 되는 까닭은, 나도 몰라.' },
      { who: 'euler', text: '왜 맞는지는 다음 사람 몫이지. 이 숙제를 공책 맨 끝에 적어 두겠네.' },
      { who: 'leibniz', text: "(웃으며) '함수'라는 말, 자네가 제일 잘 쓰는군. 그 숙제, 내가 같이 받겠소." },
      { art: 'ev-thread-neva' },
      { who: 'narration', text: '늘어져 있던 금실이 팽팽해지며, 하노버와 상트페테르부르크를 잇는다.' },
      { event: 'thread-join' },
      { who: 'narration', text: '금실이 이어졌다. 오일러의 초상이 환하게 빛난다.' },
      { art: null },
      { who: 'narration', text: '라이프니츠는 오일러가 아홉 살 때 세상을 떠났다. 두 사람의 만남은 게임 속 이야기다.' },
      { who: 'narration', text: '이 끝없는 곱은 140년쯤 뒤, 바이어슈트라스의 곱 정리로 엄밀하게 정당화된다.', tiers: ['univ'] },
      { choice: [
        { text: '▸ 시간 지도를 펼친다', next: 'pet-ending' },
      ] },
    ],
    'pet-ending': [ // 다음 사람에게
      { art: 'ev-map-gottingen' },
      { who: 'euler', text: '계산이 맞는 건 확실하네. 왜 맞는지는… 다음 사람 몫이지.' },
      { who: 'narration', text: '지도 위, 이어진 금실 끝에서 남서쪽의 한 점이 희미하게 빛나기 시작한다. 괴팅겐.' },
      { who: 'narration', text: '다른 점들은 아직 어둡다. 괴팅겐 하나만 빛난다.' },
      { who: 'narration', text: '그리고 백 년쯤 뒤, 바로 이 도시에서 무한의 크기를 잴 아이가 태어난다.' },
      { art: null },
      { who: 'narration', text: '5장 「상트페테르부르크」는 여기까지예요. 6장은 다음 판에서 열려요.' },
    ],
    'sasha-later': [ // 사샤의 새 꿈
      { who: 'npc:사샤', text: '아저씨! 어젯밤 꿈엔 숫자 목소리가 안 왔어요. 금빛 글자만 떠 있었어요.' },
      { who: 'euler', text: '약속대로 알려 주마. 그 녀석 이름은 π²/6이었단다.' },
      { who: 'npc:사샤', text: '파이 제곱 나누기 육! 이름이 생기니까 하나도 안 무서워요.' },
      { who: 'npc:사샤', text: '아, 이 종이 아저씨 거죠? 시장 바닥에 떨어져 있었어요. f가 잔뜩이에요.' },
      { give: 'note-5' },
      { who: 'narration', text: '오일러의 공책 낱장을 얻었다!' },
    ],
    'note-house': [ // 네제곱수의 합
      { who: 'narration', text: '서재 책상 위, 이름을 부른 밤의 종이들이 흩어져 있다.' },
      { who: 'euler', text: '같은 곱으로 더 나가 봤네. 네제곱수로 나눈 조각의 합은 π⁴/90일세.' },
      { who: 'hero', text: '1 + 1/16 + 1/81 + …에도 이름이 있네요!' },
      { who: 'euler', text: '끝없는 곱 하나로 이름이 줄줄이 나오지. 이 종이도 가져가게.' },
      { give: 'note-4' },
      { who: 'narration', text: '오일러의 공책 낱장을 얻었다!' },
    ],
    'mad-euler': [ // 원은 어디에나
      { who: 'narration', text: '여관 창가. 마다바가 손가락으로 성에 낀 유리에 원을 그린다.' },
      { who: 'madhava', text: '나는 홀수로 나눈 조각을 더했다 빼서 π를 만났소. 1 − 1/3 + 1/5 …' },
      { who: 'euler', text: '저는 제곱수로 나눈 조각을 더해서 π를 만났습니다. 그것도 π의 제곱을요.' },
      { who: 'madhava', text: '원과 상관없어 보이는 덧셈에 원이 숨어 있다니. 우리 둘 다 같은 걸 본 게요.' },
      { who: 'euler', text: '선생님의 덧셈도 비슷한 곱으로 다시 나옵니다. 곡선을 조금만 바꾸면요.' },
      { who: 'narration', text: '오일러는 같은 무렵, 비슷한 끝없는 곱으로 1 − 1/3 + 1/5 − … = π/4도 다시 얻었다.', tiers: ['univ'] },
      { who: 'narration', text: '두 사람은 삼백 년 넘게 떨어져 살았다. 이 대화는 게임 속 이야기다.' },
    ],
    'zeno-euler': [ // 끝없음에 붙인 이름
      { who: 'narration', text: '해 질 녘 언 강 위. 제논과 오일러가 나란히 서서 끝없이 이어진 얼음판을 본다.' },
      { who: 'zeno', text: '나는 끝없음을 들고 사람들을 겁주던 사람이네. 반걸음, 또 반걸음.' },
      { who: 'euler', text: '저는 끝없음에 이름을 붙이는 게 좋습니다. π²/6처럼요.' },
      { who: 'zeno', text: '이름을 붙이면 무섭지 않은가?' },
      { who: 'euler', text: '이름이 있으면 부를 수 있지요. 부를 수 있으면, 같이 셈할 수 있습니다.' },
      { who: 'zeno', text: '…내 반걸음도 일찍 이름이 있었다면, 그렇게 오래 헤매지 않았겠군.' },
      { who: 'narration', text: '이천 년 넘게 떨어진 두 사람의 대화는 게임 속 이야기다.' },
    ],
    'eul-baby': [ // 오일러 친밀도 이야기 ①: 무릎 위의 아기
      { who: 'narration', text: '낮, 오일러의 집. 아기가 울자 오일러가 펜을 문 채 아기를 무릎에 올린다.' },
      { who: 'euler', text: '쉬, 쉬. 요한, 아빠 셈하는 소리 들어 볼래? 1, 4분의 1, 9분의 1….' },
      { who: 'npc:카타리나', text: '저 사람은 아기가 울어도 셈하고, 웃어도 셈해요. 그래도 아기는 저 무릎에서 잘 자요.' },
      { who: 'hero', text: '시끄러워도 셈이 돼요?' },
      { who: 'euler', text: '셈은 머릿속에서 하는 거라네. 귀가 바빠도 머리는 조용할 수 있지.' },
      { who: 'npc:카타리나', text: '우리 아버지는 화가예요. 그림 그리는 사람도 저렇게 한 가지만 봐요.' },
      { who: 'narration', text: '오일러는 아이를 무릎에 앉히고, 다른 아이들이 곁에서 노는 가운데 글을 썼다고 전해진다.', tiers: ['adult'] },
    ],
    'eul-map': [ // 오일러 친밀도 이야기 ②: 지도를 그리는 밤
      { who: 'narration', text: '밤의 쿤스트카메라. 커다란 종이 위에 강과 산이 촘촘히 그려진 지도가 펼쳐져 있다.' },
      { who: 'euler', text: '학술원이 러시아 지도를 만들고 있네. 별을 재어 마을의 자리를 셈하는 일이지.' },
      { who: 'euler', text: '나라가 워낙 넓어서 셈할 점이 끝도 없어. 밤마다 촛불 하나로 보네.' },
      { who: 'hero', text: '눈 아프지 않으세요? 촛불이 너무 작아요.' },
      { who: 'euler', text: '좀 침침하긴 하군. 괜찮네, 숫자는 눈을 감아도 보이니까.' },
      { who: 'archimedes', text: '나도 모래판에 코를 박으면 해 지는 줄 몰랐지. 쉬어 가며 하게.' },
      { who: 'narration', text: '학술원 지리부는 1745년 러시아 전체 지도책을 펴냈다. 오일러도 그 일을 도왔다.', tiers: ['high', 'univ'] },
    ],
    'eul-func': [ // 오일러 친밀도 이야기 ③: 모두 함수로
      { who: 'narration', text: '밤의 여관. 오일러가 난로 앞에서 종이에 f, f, f를 늘어놓는다.' },
      { who: 'euler', text: "나는 꿈이 하나 있네. 셈의 모든 것을 '함수'로 다시 써 보는 것." },
      { who: 'euler', text: '사인도, e의 거듭제곱도, 끝없는 덧셈도 모두 x에 따라 정해지는 함수지.' },
      { who: 'hero', text: '그럼 무엇이든 이름을 붙이면 같이 셈할 수 있겠네요.' },
      { who: 'euler', text: '그렇지! 이름을 붙이면 정체가 보이고, 정체가 보이면 약점도 보이네.' },
      { who: 'euler', text: '자네가 정체를 짚으면 내가 이름을 붙이지. 둘이서 해 보세.' },
      { who: 'narration', text: '오일러는 1748년 『무한 해석 입문』에서 함수를 해석학의 한가운데에 놓았다.', tiers: ['univ', 'adult'] },
      { combo: 'name-it' },
      { who: 'narration', text: '합동 기술 「이름 붙이기」를 익혔다! 주인공과 오일러가 함께 씁니다.' },
    ],
    'proof-basel': [ // 증명 퍼즐 「이름을 부르는 곱」
      { who: 'narration', text: '서재 탁자. 사인 곡선 그림과 금빛 카드들이 펼쳐져 있다.' },
      { who: 'euler', text: '이름을 부른 곱이 왜 π²/6을 주는지, 자네 손으로 순서대로 놓아 보게.' },
      { who: 'narration', text: '대학생 난이도의 증명 퍼즐입니다. 카드를 옳은 순서로 놓으세요.', tiers: ['univ'] },
      { who: 'narration', text: '덤 퍼즐입니다. 지금 해도, 나중에 해도 됩니다.', tiers: ['middle', 'high', 'adult'] },
      { choice: [
        { text: '▸ 카드를 놓아 본다', next: 'basel-done' },
        { text: '▸ 다음에 할게요', next: 'basel-later' },
      ] },
    ],
    'basel-done': [ // 이름이 맞물리다
      { puzzle: 'proof-basel', skip: 'basel-skip' },
      { who: 'euler', text: '훌륭하네! 곱으로 펼친 x² 자리와 덧셈으로 펼친 x² 자리가 만났군.' },
      { who: 'hero', text: '그래서 1 + 1/4 + 1/9 + …가 π²/6이 되는 거예요.' },
      { who: 'hero', text: '같은 곡선을 두 가지로 적으면, 같은 자리의 수가 같아야 해요.', tiers: ['middle'] },
      { who: 'hero', text: 'x² 계수를 비교하면 Σ1/(n²π²) = 1/6, 곧 Σ1/n² = π²/6이에요.', tiers: ['univ'] },
      { who: 'narration', text: '증명 퍼즐 「이름을 부르는 곱」을 마쳤다!' },
    ],
    'basel-skip': [ // 카드는 그대로
      { who: 'euler', text: '카드는 여기 그대로 두겠네. 숫자는 도망가지 않으니까.' },
      { who: 'hero', text: '다음엔 끝까지 놓아 볼게요.' },
      { who: 'narration', text: '오일러의 집을 다시 누르면 언제든 증명 퍼즐을 이어 할 수 있습니다.' },
    ],
    'basel-later': [ // 다음에
      { who: 'euler', text: '좋네. 셈은 기다려 주는 법이지. 언제든 오게.' },
    ],
    unseen: [ // 숨은 장면: 보이지 않아도
      { who: 'narration', text: '밤의 서재. 오일러가 낱장 여섯 장을 촛불 아래 나란히 놓고, 웃으며 셈을 이어 간다.' },
      { who: 'narration', text: '1735년의 오일러는 아직 모른다. 이제부터 들려줄 것은 그의 앞날이다.' },
      { who: 'narration', text: '몇 해 뒤, 그는 한쪽 눈의 빛을 잃는다. 그래도 셈을 멈추지 않는다.' },
      { who: 'narration', text: '1771년, 남은 눈마저 거의 보이지 않게 된다.' },
      { who: 'narration', text: '그는 머릿속으로 셈하고, 말로 불러 주어 다른 사람이 받아 적게 했다.' },
      { who: 'narration', text: '『대수학 완전 입문』(1770)도 그렇게 말로 불러 주며 만든 책이다.', tiers: ['high', 'univ', 'adult'] },
      { who: 'narration', text: '그가 남긴 글의 아주 많은 부분이 앞을 거의 못 보게 된 뒤에 나왔다.', tiers: ['adult'] },
      { who: 'narration', text: '1783년 그가 떠난 날을 두고 누군가 적었다. "그는 셈하기를, 그리고 살기를 멈추었다."', tiers: ['adult'] },
      { who: 'euler', text: '(촛불 아래 혼잣말을 한다.) 자, 다음 줄…. 숫자는 눈을 감아도 보이지.' },
      { who: 'madhava', text: '(작게) 우리 마을 사람들은 잎이 없어도 외워서 셈했소. 이 사람도 그럴 게요.' },
      { who: 'zeno', text: '보이지 않아도 계속 묻는 사람. 그림자가 가장 무서워할 사람이군.' },
    ],
  },
};
