// 엘레아(제논의 도시) 자료. 화면 글은 모두 여기에 둔다.
// scenes는 확정 대본 docs/대본/01-엘레아.md(사용자 확인 2026-10-22, 설계서 10.13 덧붙임)와 똑같아야 한다
// — 시험 `elea scenes match approved script`가 지킨다. 대본을 고치면 여기도 같이 고친다.
//
// Line = {who:'zeno'|'hero'|'narration'|'npc:<이름>', text, tiers?:TierId[]}   (tiers 없으면 모든 난이도 공통)
//      | {choice:[{text, next, bond?:{zeno:1}, flag?}]}   (선택지 하나짜리 '▸ …'는 넘김 단추)
//      | {battle:'gate'|'boss'|'millet'|'place'} | {join:'zeno', guest?:true} | {give:itemId}
//      | {art:artId} | {art:null}   (사건 그림: 그 뒤 줄들은 그림 위에서. 장면 끝이나 {art:null}까지)
//      | {race:true}   (경주 장면을 연다 — ui/race.js. {art:null}이나 장면 끝에서 닫힌다)
//      | {event:eventId} | {event:null}   (플레이어가 손대는 사건 — data/events.js. 단계형은 {event:null}까지의
//                                         공통 대사 줄이 '하기' 한 번에 한 줄씩 열린다. 한 번형은 그 줄에서 멈춘다)
//      | {combo:skillId}   (합동 기술을 익힘 — flags.combos)
//      | {puzzle:proofId}   (증명 퍼즐 화면 — 다 맞히거나 건너뛰면 다음 줄)

export const ELEA = {
  id: 'elea',
  name: '엘레아',
  era: '기원전 450년경',
  currency: '드라크마',
  // 배경 그림(game/assets/art/<id>.webp). 전투는 성문 밖(gate)·학당 보스(boss) 그림을 쓰고,
  // 곁가지 임무 전투는 그 임무가 열린 곳(시장의 좁쌀 millet · 바닷가 포구의 자리 place) 그림을 쓴다.
  art: { city: 'elea-city', battle: { gate: 'battle-gate', boss: 'battle-boss', millet: 'place-market', place: 'ev-harbour' } },
  // 큰 인물 대화의 무대(장소마다 다른 그림, 3:2). 장면의 무대 = 그 장면이 열린 장소의 그림(설계서 10.12).
  // 장소가 없는 장면(도착)은 도시 그림을 쓴다.
  placeArt: { school: 'place-school', agora: 'place-agora', market: 'place-market', inn: 'place-inn', gate: 'place-gate' },
  // 도시 그림 위 인장 단추 위치(엘레아 그림 3:2의 폭·높이에 대한 %, 그림 속 실제 건물 자리)
  places: [
    { id: 'school', name: '제논의 학당', x: 65, y: 27 },
    { id: 'market', name: '시장', x: 33, y: 55 },
    { id: 'agora', name: '아고라', x: 55, y: 56, up: true }, // up: 이름표를 인장 위에(아래 성문 인장과 겹치지 않게)
    { id: 'inn', name: '여관', x: 75, y: 52 },
    { id: 'gate', name: '성문 밖', x: 51, y: 69 },
  ],
  // 본 이야기 장면: 이 장면이 열린 장소의 인장을 금색으로 크게 보인다.
  main: ['school', 'gate-intro', 'boss'],
  // 맞는 장면이 없을 때 장소를 누르면 보이는 한 줄(성문 밖은 학당 전의 잠김 안내).
  idle: {
    school: '학당 기둥 아래가 조용하다. 제자들이 제논 선생의 다음 이야기를 기다린다.',
    market: '상인이 올리브 바구니를 정리하고 있다.',
    agora: '레온이 느림보 옆에서 달리기 연습 중이다.',
    inn: '여관 주인이 등잔에 기름을 붓고 있다.',
    gate: '성문 밖은 아직 낯설다. 제논 선생을 먼저 만나 보자.',
  },
  // 마지막 장면을 마치면 시간 지도로 나가 이 칸을 비춘다.
  finale: { scene: 'ending', focus: 'eudoxus' },
  // 어떤 장면이 언제 열리는지(대본의 '언제'를 옮김).
  // 장소를 누르면 위에서부터 조건이 맞는 첫 줄의 장면을 튼다.
  //   on: 'enter'(도시에 들어올 때) | 'place:<id>' | 'win:<전투 종류>' | 'retreat:boss'
  //   once: 한 번 본 뒤에는 다시 안 열림
  //   after: 이 장면(들)을 본 뒤에만 / until: 이 장면을 보기 전까지만 / bond: 친밀도 하한
  //   items: 이 물건(들)을 모두 가졌을 때만(가방이나 도감 기록 — rules/bag.js hasItem)
  //   unsolved: 이 증명 퍼즐을 아직 안 풀었을 때만(flags.proofs 기준)
  //   then: 'shop' | 'inn' | 'battle:<전투 종류>' — 장면 뒤 이어지는 기능(scene이 null이면 대사 없이 바로)
  //   mark: true면 곁가지 임무 단계가 아니어도 그 장소 인장에 '!'(놓치기 쉬운 장면 안내),
  //         {tiers:[…]}면 그 난이도에서만 '!'
  //   bonus: '!'가 없는 난이도에서는 인장 이름표에 '덤'(해도 되고 안 해도 되는 장면) — rules/triggers.js markOf
  //   place: 사건(win·retreat)으로 열리는 장면의 무대 장소(장소를 눌러 열리는 장면은 그 장소)
  //   party: [id…] 지금 싸우는 자리(state.party)에 모두 있을 때만(4장)
  //   fought / notFought: '<id>' 방금 끝난 전투(flags.lastFought)에서 그 동료가 싸웠을 때만 / 싸우지 않았을 때만(4장)
  triggers: [
    { scene: 'arrive', on: 'enter', once: true },
    // ── 학당
    { scene: 'school', on: 'place:school', once: true },
    // 보스가 물러난 뒤 엘레아에 다시 오면: 시 조각 → 증명 퍼즐(처음 한 번) → 숨은 장면(조각 6개)
    { scene: 'frag-school', on: 'place:school', once: true, after: ['boss-retreat'] },
    { scene: 'proof-halves', on: 'place:school', once: true, after: ['boss-retreat', 'frag-school'], mark: { tiers: ['univ'] }, bonus: true },
    { scene: 'zeno-poem', on: 'place:school', once: true, items: ['frag-1', 'frag-2', 'frag-3', 'frag-4', 'frag-5', 'frag-6'], mark: true },
    // 친밀도 이야기 ①(친밀도 2) — 보스보다 먼저(보스는 학당을 한 번 더 누르면)
    { scene: 'zeno-youth', on: 'place:school', once: true, after: ['school-end'], bond: { zeno: 2 } },
    { scene: 'boss', on: 'place:school', after: ['gate-after'], until: 'boss-retreat' },
    // 증명 퍼즐 다시 열기: 풀기 전까지(맨 아래 — 덤 난이도에서도 위의 장면을 막지 않게)
    { scene: 'proof-halves', on: 'place:school', after: ['proof-halves'], unsolved: 'proof-halves', mark: { tiers: ['univ'] }, bonus: true },
    // ── 시장: 손님 제논과 함께 처음 오면 곁가지 임무 「상인의 좁쌀 자루」, 임무 전투에서 졌으면 대사 없이 다시 싸움
    { scene: 'millet-1', on: 'place:market', once: true, after: ['school-end'] },
    { scene: null, on: 'place:market', after: ['millet-2'], until: 'millet-end', then: 'battle:millet', mark: true },
    { scene: 'millet-end', on: 'win:millet', once: true, after: ['millet-2'], place: 'market' },
    { scene: 'market', on: 'place:market', then: 'shop' },
    // ── 성문 밖: 첫 전투 → (첫 승리 뒤 한 번) 곁가지 임무 「어부의 배는 어디에」 → 다시 전투 되풀이
    { scene: 'gate-intro', on: 'place:gate', once: true, after: ['school-end'] },
    { scene: 'gate-after', on: 'win:gate', once: true, after: ['gate-intro'], place: 'gate' },
    { scene: 'harbour-1', on: 'place:gate', once: true, after: ['gate-after'] },
    { scene: null, on: 'place:gate', after: ['harbour-2'], until: 'harbour-end', then: 'battle:place', mark: true },
    { scene: 'harbour-end', on: 'win:place', once: true, after: ['harbour-2'], place: 'gate' },
    { scene: null, on: 'place:gate', after: ['gate-intro'], then: 'battle:gate' },
    { scene: 'boss-retreat', on: 'retreat:boss', once: true, place: 'school' },
    // ── 아고라: 축제 날 경주(곁가지 임무 뒤, 보스 뒤에 처음 와도 이것이 먼저) → 결승선 옆의 시 조각 → 경주 다음 날
    { scene: 'race-day', on: 'place:agora', once: true, after: ['agora-end'], until: 'agora-later', mark: true },
    { scene: 'frag-agora', on: 'place:agora', once: true, after: ['race-day'] },
    { scene: 'agora-later', on: 'place:agora', once: true, after: ['race-day', 'boss-retreat'] },
    { scene: 'agora-1', on: 'place:agora', once: true },
    // ── 여관: 친밀도 이야기 ③(6) → ②(4) → 마당의 시 조각 → 쉬기. 모두 장면 뒤에 여관에서 쉰다
    { scene: 'zeno-confess', on: 'place:inn', once: true, after: ['zeno-athens'], bond: { zeno: 6 }, then: 'inn' },
    { scene: 'zeno-athens', on: 'place:inn', once: true, bond: { zeno: 4 }, then: 'inn' },
    { scene: 'frag-inn', on: 'place:inn', once: true, after: ['school-end'], then: 'inn' },
    { scene: 'inn', on: 'place:inn', then: 'inn' },
  ],

  quests: [
    {
      id: 'tortoise-race',
      name: '느림보와의 경주',
      giver: 'npc:레온',
      place: 'agora',
      steps: [
        { scene: 'agora-1', text: '경주를 앞둔 레온의 걱정을 듣는다' },
        { scene: 'agora-2', text: '거북을 얼마나 앞에 세울지 함께 생각한다' },
        { scene: 'agora-end', text: '레온에게 행운의 은화를 받는다' },
      ],
      // 수치는 임시값(빌더 조정)
      reward: { item: 'coin', exp: 30, money: 20 },
    },
    {
      id: 'millet-sack',
      name: '상인의 좁쌀 자루',
      giver: 'npc:상인',
      place: 'market',
      steps: [
        { scene: 'millet-1', text: '상인의 걱정을 듣고 좁쌀을 떨어뜨려 본다' },
        { scene: 'millet-q', text: '한 알과 한 자루를 함께 생각한다' },
        { scene: 'millet-2', text: '「소리 없는 좁쌀」을 물리친다' },
        { scene: 'millet-end', text: '상인의 인사' },
      ],
      reward: { item: 'frag-3', exp: 30, money: 20 },
    },
    {
      id: 'fisher-boat',
      name: '어부의 배는 어디에',
      giver: 'npc:어부',
      place: 'gate',
      steps: [
        { scene: 'harbour-1', text: '어부의 배를 찾아 넓은 자리로 물러나 본다' },
        { scene: 'harbour-q', text: '자리의 자리를 생각한다' },
        { scene: 'harbour-2', text: '「끝없는 자리」를 물리친다' },
        { scene: 'harbour-end', text: '배를 찾는다' },
      ],
      reward: { item: 'frag-4', exp: 30, money: 20 },
    },
  ],

  shop: ['bread', 'fig', 'tablet', 'poem'],
  // 전투 종류마다 나올 수 있는 괴물 묶음(세트). 성문 밖은 세트 번호 순서대로 대본 '도시 정보'의 만남과 같다.
  encounters: {
    gate: [['stopped-arrow'], ['endless-gap'], ['stopped-arrow', 'endless-gap'], ['millet', 'stopped-arrow'], ['place', 'millet']],
    millet: [['millet']],
    place: [['place']],
  },
  // 세트가 열리는 조건(rules/encounter.js pickEncounter). 여기 없는 세트는 처음부터 열려 있다.
  //   quests: 이 곁가지 임무를 모두 마친 뒤부터
  //   firstWin: 이 물건이 아직 없으면 이 세트가 꼭 나오고, 이기면 그 물건을 받는다(gift)
  encounterRules: {
    gate: {
      3: { quests: ['millet-sack'] },
      4: { quests: ['millet-sack', 'fisher-boat'], firstWin: 'frag-6' },
    },
  },
  boss: 'half-step',

  scenes: {
    arrive: [ // 도착
      { who: 'narration', text: '빛이 걷히자, 도서관 냄새 대신 짠 바닷바람이 불어온다.' },
      { who: 'narration', text: '기원전 450년경, 이탈리아 남쪽 바닷가의 그리스 도시 엘레아.' },
      { who: 'hero', text: '(품속 지도가 따뜻해. 엘레아 칸만 희미하게 빛나고 있어.)' },
      { who: 'npc:어부', text: '어이, 처음 보는 옷차림이네. 배 타고 왔나?' },
      { who: 'hero', text: '음… 문을 하나 지나왔어요. 여기가 엘레아죠?' },
      { who: 'npc:어부', text: '그래, 파르메니데스 선생과 그 제자 제논의 도시지.' },
      { who: 'npc:어부', text: '제논 선생 학당은 저 언덕 위야. 요즘 이상한 소리를 하고 다녀.' },
      { who: 'hero', text: '이상한 소리요?' },
      { who: 'npc:어부', text: '아킬레우스가 거북을 영영 못 따라잡는다나. 허허.' },
      { who: 'npc:어부', text: '근데 그 소리가 돈 뒤로, 밤길이 자꾸 길어진다는 사람들이 있어.' },
      { who: 'hero', text: '(길이 길어진다… 지도의 금실을 갉아먹던 그 그림자일까?)' },
      { who: 'narration', text: '도시의 장소를 눌러 둘러보세요. 금색 인장이 제논의 학당입니다.' },
    ],
    school: [ // 제논의 학당
      { who: 'narration', text: '언덕 위 그늘진 기둥 아래, 사람들이 한 남자를 둘러싸고 있다.' },
      { who: 'zeno', text: '어서 오게, 낯선 옷의 손님. 나는 제논일세.' },
      { who: 'zeno', text: '파르메니데스 선생님께 배우고 있지.' },
      { who: 'zeno', text: "선생님은 '있는 것은 하나이고, 움직이지 않는다'고 가르치시네." },
      { who: 'hero', text: '움직이지 않는다고요? 저 방금 언덕을 걸어 올라왔는데요.' },
      { who: 'zeno', text: '하하, 다들 그렇게 웃지. 그래서 나는 반대쪽으로 가 보기로 했네.' },
      { who: 'zeno', text: "'움직임이 있다'고 해 보세. 그러면 얼마나 이상해지는지 보여 주지." },
      { who: 'zeno', text: '세상에서 제일 빠른 아킬레우스가 느림보 거북과 경주를 하네.' },
      { who: 'zeno', text: '공평하게, 거북이 조금 앞에서 먼저 출발하지.' },
      { who: 'zeno', text: '아킬레우스가 거북이 있던 자리에 닿으면, 거북은 그새 조금 앞에 있네.' },
      { who: 'zeno', text: '그 자리에 또 닿으면, 거북은 또 조금 앞에. 이 일이 끝나는 날이 올까?' },
      { choice: [
        { text: '▸ 곰곰이 생각해 본다', next: 'school-q1' },
      ] },
    ],
    'school-q1': [ // 첫 번째 생각
      { who: 'zeno', text: '자, 자네 생각은 어떤가? 아킬레우스는 거북을 따라잡을까?' },
      { who: 'narration', text: '술래잡기에서 친구를 쫓던 때를 떠올려 보세요. 정말 끝이 없었나요?', tiers: ['middle'] },
      { who: 'narration', text: '단계가 무한히 많다는 것과, 걸리는 시간이 무한하다는 것은 같은 말일까요?', tiers: ['univ'] },
      { choice: [
        { text: '그래도 몇 걸음이면 따라잡겠죠. 눈으로 보면 뻔한걸요.', next: 'school-a1' },
        { text: "따라잡기 전에 '거북이 있던 자리'를 끝없이 지나야 하네요.", next: 'school-a2', bond: { zeno: 1 } },
        { text: '거북이 뭔가 반칙한 거 아니에요?', next: 'school-a3' },
      ] },
    ],
    'school-a1': [ // 눈과 말
      { who: 'zeno', text: '그렇지, 눈은 따라잡는다고 말하지. 나도 그건 안 믿는 게 아닐세.' },
      { who: 'zeno', text: '그럼 말로 설명해 보게. 따라잡기 바로 전에는 무엇이 있었나?' },
      { who: 'hero', text: '음… 거북이 있던 자리요. 그 전에도, 또 그 전에도…' },
      { who: 'hero', text: '열 배 빠르면 열 걸음, 한 걸음, 십분의 일 걸음… 자리가 끝없이 나와요.', tiers: ['high'] },
      { who: 'zeno', text: "눈은 '된다'고 하고, 말은 '끝이 안 난다'고 하지." },
      { who: 'zeno', text: '사람들이 막힌 곳이 바로 여기일세. 둘 중 무엇이 틀렸을까?' },
      { choice: [
        { text: '▸ 제논의 다음 이야기를 듣는다', next: 'school-2' },
      ] },
    ],
    'school-a2': [ // 끝없는 자리들
      { who: 'zeno', text: '바로 그걸세! 그런 자리는 셀 수 없을 만큼 많지.' },
      { who: 'hero', text: '첫째 자리, 둘째 자리… 번호를 붙일 수 있는 무한이네요.', tiers: ['univ'] },
      { who: 'zeno', text: '끝없이 많은 일을 다 마쳐야 하는데, 대체 어떻게 끝을 낸단 말인가?' },
      { who: 'hero', text: '듣다 보니 정말 못 따라잡을 것 같아요.' },
      { who: 'zeno', text: '후후, 내 말을 끝까지 따라와 준 사람은 오랜만이군.' },
      { choice: [
        { text: '▸ 제논의 다음 이야기를 듣는다', next: 'school-2' },
      ] },
    ],
    'school-a3': [ // 정직한 거북
      { who: 'zeno', text: '하하! 거북은 정직하게 기었을 뿐일세. 반칙은 없네.' },
      { who: 'zeno', text: "문제는 거북이 아니라 '끝없이 나눌 수 있는 길'이지. 다시 생각해 보게." },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'school-q1' },
      ] },
    ],
    'school-2': [ // 이분법
      { who: 'zeno', text: '더 짧은 이야기도 있네. 자네가 저 학당 문까지 걸어간다고 하세.' },
      { art: 'intro-3' },
      { event: 'halving' },
      { who: 'zeno', text: '문에 닿으려면 먼저 절반을 가야 하지.' },
      { who: 'zeno', text: '남은 길의 또 절반, 그 남은 길의 또 절반… 반은 끝없이 남네.' },
      { who: 'narration', text: '남은 길: 1/2 → 1/4 → 1/8… 아무리 나눠도 조금은 남는다.' },
      { event: null },
      { who: 'hero', text: '그럼 저는 문에 영영 못 닿는 거예요? 바로 앞인데요?' },
      { who: 'hero', text: "그런데 '반, 또 반'이 끝나는 바로 그 자리에, 점이 정말 하나 있긴 할까요?", tiers: ['univ'] },
      { art: null },
      { who: 'zeno', text: '그게 내가 묻는 걸세. 자, 자네라면 내 말에 어떻게 맞서겠나?' },
      { choice: [
        { text: '▸ 생각해 본다', next: 'school-q2' },
      ] },
    ],
    'school-q2': [ // 두 번째 생각
      { who: 'zeno', text: '어디가 이상한지 하나만 짚어 보게.' },
      { who: 'narration', text: '피자 한 판을 반, 또 반으로 자르는 모습을 떠올려 보세요.', tiers: ['middle'] },
      { choice: [
        { text: '조각이 끝없이 많아도, 점점 작아지잖아요.', next: 'school-b1', bond: { zeno: 1 } },
        { text: '걷는 시간도 똑같이 반씩 쪼개지지 않을까요?', next: 'school-b2', bond: { zeno: 1 } },
        { text: '그냥 일어나서 걸어가 보면 되잖아요!', next: 'school-b3' },
      ] },
    ],
    'school-b1': [ // 작아지는 조각
      { who: 'zeno', text: '작아진다… 좋은 눈이군. 그런데 끝없이 많은 것을 모으면 얼마인가?' },
      { who: 'zeno', text: '아주 작은 것도 끝없이 쌓으면 끝없이 커지지 않겠나?' },
      { who: 'hero', text: '초콜릿을 반씩, 또 반씩 먹어도 한 판보다 많이 먹진 못하잖아요.', tiers: ['middle'] },
      { who: 'hero', text: '1/2 + 1/4 + 1/8 + … 은 1이라고 배웠어요. 끝없이 더해도 1이요!', tiers: ['high'] },
      { who: 'hero', text: '부분합이 1에 한없이 가까워지니까, 그 극한을 합이라고 해요.', tiers: ['univ'] },
      { who: 'zeno', text: '그 말은 무슨 뜻인가? 끝까지 더해 본 사람은 아무도 없을 텐데.', tiers: ['high', 'univ'] },
      { who: 'hero', text: '끝없이 커지진 않아요. 그런데… 왜 그런지 설명하라면 막혀요.' },
      { who: 'zeno', text: '그걸 말로 붙잡는 사람이 나온다면, 내 질문도 쉴 수 있겠지.' },
      { choice: [
        { text: '▸ 고개를 끄덕인다', next: 'school-end' },
      ] },
    ],
    'school-b2': [ // 시간도 쪼개진다
      { who: 'zeno', text: '흠, 날카롭군. 길만 쪼개고 시간은 그대로 두었다는 말이지?' },
      { who: 'zeno', text: '길의 조각마다 시간의 조각이 붙어 다닌다면… 이야기가 달라지겠군.' },
      { who: 'hero', text: '첫 절반에 한 박자면 다음은 반 박자, 또 그 반… 다 더해도 두 박자예요.', tiers: ['high'] },
      { who: 'zeno', text: '훗날 누군가 꼭 그렇게 따지고 들 걸세. 기대되는군.' },
      { who: 'narration', text: "훗날 아리스토텔레스는 '끝없이 나눌 수 있음'은 가능적 무한일 뿐이라고 답한다.", tiers: ['univ'] },
      { who: 'narration', text: '무한히 많은 조각이 실제로 한꺼번에 다 나뉘어 있는 것은 아니라는 뜻이다.', tiers: ['univ'] },
      { choice: [
        { text: '▸ 고개를 끄덕인다', next: 'school-end' },
      ] },
    ],
    'school-b3': [ // 걸어서 보이기
      { who: 'zeno', text: '그래, 걸을 수 있지. 나도 매일 걷는다네.' },
      { who: 'zeno', text: "내가 묻는 건 걷느냐가 아니라, 그게 어떻게 '말이 되느냐'일세." },
      { who: 'narration', text: '훗날 한 철학자가 제논의 이야기를 듣고 말없이 걸어 보였다는 일화가 전해진다.' },
      { who: 'narration', text: "하지만 걸어 보이는 것만으로는 제논의 '왜?'에 답하지 못했다." },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'school-q2' },
      ] },
    ],
    'school-end': [ // 지도 위의 그림자
      { who: 'zeno', text: '자네, 마음에 드는군. 그런데 그 품에서 새어 나오는 금빛은 뭔가?' },
      { who: 'hero', text: '도서관에서 찾은 지도예요. 수학자들이 금실로 이어져 있었는데…' },
      { who: 'hero', text: '검은 그림자가 실을 갉아먹더니, 문이 열리고 여기로 왔어요.' },
      { art: 'ev-shadow-atlas' },
      { who: 'narration', text: '지도 위 엘레아 칸 둘레에서, 검은 얼룩이 반으로, 또 반으로 쪼개지고 있다.' },
      { event: 'shadow-rub' },
      { who: 'hero', text: '문질러 지웠는데… 또 스며 나와요!' },
      { who: 'zeno', text: '…저 쪼개지는 모양. 내 이분법이로군.' },
      { art: null },
      { who: 'zeno', text: '그러고 보니 요즘 성문 밖에 이상한 것들이 어슬렁거린다네.' },
      { who: 'zeno', text: '공중에 멈춘 화살, 아무리 걸어도 줄지 않는 거리…' },
      { who: 'zeno', text: '답 없이 던져 둔 내 질문들이, 몸을 얻어 빠져나온 게야.' },
      { who: 'hero', text: '역설이… 괴물이 됐다고요?' },
      { who: 'zeno', text: '같이 가 보세. 내 역설은 내가 제일 잘 아니까.' },
      { join: 'zeno', guest: true },
      { who: 'narration', text: '제논이 잠시 함께합니다. 성문 밖으로 나가 보세요.' },
    ],
    'gate-intro': [ // 성문 밖
      { who: 'narration', text: '성문 밖 올리브 밭. 하늘을 가르며 화살 하나가 날아온다.' },
      { art: 'ev-arrow-sky' },
      { who: 'zeno', text: "저게 내 화살 이야기일세. '멈춰!' 하고 외쳐 보게." },
      { event: 'arrow-stop' },
      { who: 'narration', text: '멈췄다! 화살이 제 몸 길이만 한 자리에 꼭 맞게 서 있다.' },
      { who: 'zeno', text: '어느 한순간을 보면 화살은 제자리에 있지.' },
      { who: 'hero', text: '또 멈췄어요. 언제 멈춰 봐도 제자리예요.' },
      { who: 'zeno', text: '순간마다 멈춰 있는데, 대체 언제 날아간단 말인가?' },
      { who: 'narration', text: '손을 놓자, 화살은 아무 일 없었다는 듯 다시 날아간다.' },
      { event: null },
      { who: 'narration', text: '그런데 그 화살이 공중에서 굳더니, 눈을 번쩍 뜬다!' },
      { art: null },
      { who: 'narration', text: "훗날 미적분은 '한순간의 속도'를 그 순간 근처의 극한으로 정의한다.", tiers: ['univ'] },
      { who: 'hero', text: '멈춰 있는 걸 어떻게 이겨요?' },
      { who: 'zeno', text: "모순을 찔러야지. 내 '귀류법'은 영감이 많이 드니 아껴 쓰게." },
      { who: 'narration', text: "기술을 골라 싸우세요. '호기심의 눈'을 쓰면 약점이 보입니다." },
      { battle: 'gate' },
    ],
    'gate-after': [ // 첫 승리 뒤
      { who: 'zeno', text: '후, 내가 만든 이야기한테 혼쭐이 나다니 기분이 묘하군.' },
      { who: 'hero', text: '그래도 이겼잖아요!' },
      { who: 'zeno', text: '이긴 게 아니라 잠깐 쫓아낸 걸세. 녀석들은 또 올 거야.' },
      { who: 'zeno', text: '답을 못 들은 질문은 배가 고프거든. 그래서 자꾸 돌아오지.' },
      { who: 'narration', text: '성문 밖에서는 언제든 다시 싸울 수 있습니다. 지치면 여관에서 쉬세요.' },
    ],
    'harbour-1': [ // 어부의 배는 어디에
      { who: 'narration', text: '성문 밖 바닷가. 어부가 그물을 든 채 바다만 보고 서 있다.' },
      { who: 'npc:어부', text: '오, 지도 들고 다니는 학생! 내 배 좀 같이 찾아 주게.' },
      { who: 'npc:어부', text: '분명 저기 매어 뒀는데, 어디 있냐고 물으면 말문이 막혀.' },
      { who: 'npc:어부', text: '밤마다 그림자가 속삭여. "배는 어느 자리에? 그 자리는 또 어디에?"' },
      { who: 'zeno', text: '(헛기침) 그것도… 내가 던져 둔 질문일세.' },
      { art: 'ev-boat-close' },
      { event: 'zoom-out' },
      { who: 'npc:어부', text: '배는 포구에 있지. 그럼 포구는 어디에 있나?' },
      { who: 'hero', text: '포구는 엘레아에 있어요. 그럼 엘레아는…?' },
      { who: 'narration', text: '시간 지도 위, 엘레아는 작은 칸 하나. 그럼 이 지도는 어디에?' },
      { event: null },
      { art: null },
      { who: 'zeno', text: '있는 것이 모두 어떤 자리에 있다면, 자리도 어떤 자리에 있어야 하네.' },
      { who: 'zeno', text: "자리의 자리, 또 그 자리… 끝이 없지. 그럼 '자리'란 게 있긴 한가?" },
      { choice: [
        { text: '▸ 생각해 본다', next: 'harbour-q' },
      ] },
    ],
    'harbour-q': [ // 자리의 자리
      { who: 'npc:어부', text: '그래서, 내 배는 대체 어디 있는 건가?' },
      { who: 'narration', text: '상자 안의 상자 안의 상자… 가장 바깥 상자도 어딘가에 넣어야 할까요?', tiers: ['middle'] },
      { who: 'narration', text: "끝없이 거슬러 오르는 설명을 '무한 후퇴'라 해요. 늘 잘못된 걸까요?", tiers: ['univ'] },
      { choice: [
        { text: '자리도 어딘가에 있지만, 배가 놓인 것과는 다른 뜻이에요.', next: 'harbour-a1', bond: { zeno: 1 } },
        { text: '온 세상 전체는 더 큰 자리가 없으니, 거기서 끝나요.', next: 'harbour-a2' },
        { text: '아저씨 배가 그냥 떠내려간 거 아니에요?', next: 'harbour-a3' },
      ] },
    ],
    'harbour-a1': [ // 다른 뜻의 '있다'
      { who: 'zeno', text: "오호, '있다'에도 여러 뜻이 있다는 말인가?" },
      { who: 'hero', text: '배는 포구 안에 놓여 있어요. 자리는 물건처럼 놓인 게 아니잖아요.' },
      { who: 'hero', text: '자리는 배를 감싼 둘레의 경계 같은 거예요. 경계를 또 담을 그릇은 필요 없죠.', tiers: ['high'] },
      { who: 'narration', text: "훗날 한 철학자는, 자리가 다른 것 안에 있어도 '자리 속에' 있을 필요는 없다고 답했다." },
      { who: 'narration', text: "아리스토텔레스다. 그는 자리를 '감싸는 것의 가장 안쪽 경계'라 정의했다.", tiers: ['univ'] },
      { who: 'zeno', text: '훗날 누가 그렇게 따지면, 나도 꽤 진땀을 빼겠군. 하하!' },
      { choice: [
        { text: '▸ 바다를 다시 본다', next: 'harbour-2' },
      ] },
    ],
    'harbour-a2': [ // 바깥이 없는 자리
      { who: 'zeno', text: '온 세상 전체라… 그럼 온 세상은 어디에도 없다는 말인가?' },
      { who: 'hero', text: "어디에 '들어 있지' 않을 뿐이에요. 바깥이 없으니까요." },
      { who: 'narration', text: '훗날 아리스토텔레스도 우주 전체는 어떤 자리 안에 있지 않다고 보았다.', tiers: ['univ'] },
      { who: 'zeno', text: '하하, 선생님이 들으시면 좋아하시겠군. 있는 것은 하나라 하셨으니.' },
      { choice: [
        { text: '▸ 바다를 다시 본다', next: 'harbour-2' },
      ] },
    ],
    'harbour-a3': [ // 삼십 년 뱃사람
      { who: 'npc:어부', text: '에이, 이 바다에서 삼십 년이야. 배는 제자리에 있다네.' },
      { who: 'zeno', text: "문제는 배가 아니라 '자리'라는 말일세. 다시 생각해 보게." },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'harbour-q' },
      ] },
    ],
    'harbour-2': [ // 끝없는 자리
      { who: 'narration', text: '그때, 바다 위에 테두리가 떠오른다. 테두리 안에 테두리, 또 테두리.' },
      { who: 'narration', text: '그림자가 질문을 먹고 몸을 얻었다. 「끝없는 자리」다!' },
      { who: 'zeno', text: "저 녀석은 '자리의 자리'를 끝없이 묻지. 논리로 끊게!" },
      { battle: 'place' },
    ],
    'harbour-end': [ // 배는 제자리에
      { who: 'narration', text: '테두리가 하나씩 접히더니, 포구에 낡은 배 한 척이 흔들린다.' },
      { who: 'npc:어부', text: '내 배! 매어 둔 그 자리에 그대로 있었구먼.' },
      { who: 'npc:어부', text: '그물에 이런 것도 걸렸더군. 제논 선생 학당 거 아닌가?' },
      { who: 'narration', text: '「말하고 생각할 수 있는 것은, 있어야 한다.」' },
      { who: 'narration', text: "「아무것도 모르는 '머리 둘 달린' 사람들은 이리저리 헤맨다.」" },
      { who: 'npc:어부', text: '머리가 둘이라니. 설마 내 얘기는 아니겠지?' },
      { give: 'frag-4' },
      { who: 'narration', text: '파르메니데스의 시 조각을 얻었다! 곁가지 임무를 마쳤다.' },
    ],
    'agora-1': [ // 겁먹은 소년
      { who: 'narration', text: '시끌벅적한 아고라. 거북을 꼭 안은 소년의 얼굴이 하얗다.' },
      { who: 'npc:레온', text: '저기요! 제논 선생님이랑 같이 다니는 분 맞죠?' },
      { who: 'npc:레온', text: "저 레온이에요. 내일 축제 날, 우리 집 거북 '느림보'랑 경주해요." },
      { who: 'npc:레온', text: '저는 동네에서 제일 빨라서, 느림보를 앞에서 출발시키려고요.' },
      { who: 'npc:레온', text: '그런데 어젯밤 연습할 때요, 달려도 달려도 길이 늘어났어요.' },
      { who: 'npc:레온', text: '느림보 등은 늘 반걸음 앞에 있고, 검은 그림자가 속삭였어요.' },
      { who: 'npc:레온', text: '"넌 영영 못 따라잡아." 그거, 제논 선생님 말이랑 똑같잖아요!' },
      { who: 'zeno', text: '(낮게) 녀석이 이제 아이까지 겁주는군.' },
      { who: 'zeno', text: '에헴… 레온, 그건, 그러니까, 내 말이 그런 뜻은 아니었네.' },
      { choice: [
        { text: '▸ 레온에게 대답해 준다', next: 'agora-q1' },
      ] },
    ],
    'agora-q1': [ // 레온의 걱정
      { who: 'npc:레온', text: '저 어떡해요? 경주 그만둘까요?' },
      { who: 'narration', text: '레온의 다리가 정말 느려진 걸까요, 아니면 겁을 먹은 걸까요?', tiers: ['middle'] },
      { choice: [
        { text: "선생님 이야기는 '설명이 어렵다'는 거야. 달리면 따라잡아!", next: 'agora-a1', bond: { zeno: 1 } },
        { text: '그럼 느림보를 앞에 세우지 마!', next: 'agora-a2' },
        { text: '제논 선생님께 직접 물어보자.', next: 'agora-a3' },
      ] },
    ],
    'agora-a1': [ // 설명과 달리기
      { who: 'zeno', text: '허, 내가 하려던 말을 먼저 하는군.' },
      { who: 'zeno', text: "레온, 나는 달리기를 말리는 게 아닐세. '어떻게'를 따지는 거지." },
      { who: 'zeno', text: "그림자는 '아직 설명을 못 한다'를 '안 된다'로 바꿔 속삭인 걸세." },
      { who: 'npc:레온', text: '그럼 달려도 되는 거죠? 휴, 다행이다!' },
      { choice: [
        { text: '▸ 계속 이야기한다', next: 'agora-2' },
      ] },
    ],
    'agora-a2': [ // 그건 시시해요
      { who: 'npc:레온', text: '에이, 그건 시시하잖아요. 느림보가 너무 불쌍해요.' },
      { who: 'zeno', text: '하하, 아이 말이 맞네. 공평한 경주가 재미있지.' },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'agora-q1' },
      ] },
    ],
    'agora-a3': [ // 선생님의 대답
      { who: 'zeno', text: '레온, 걱정 말게. 자네는 느림보를 따라잡을 걸세.' },
      { who: 'zeno', text: "다만 그게 '어떻게' 되는지 말로 하기가 어려울 뿐이지." },
      { who: 'zeno', text: "그림자는 그 '어려움'을 '못 한다'로 바꿔 속삭인 걸세." },
      { who: 'npc:레온', text: '어른들 말은 늘 어려워요… 그래도 달려 볼게요!' },
      { choice: [
        { text: '▸ 계속 이야기한다', next: 'agora-2' },
      ] },
    ],
    'agora-2': [ // 결승선은 어디에
      { who: 'hero', text: '둘 사이가 점점 좁아지다가, 어느 순간 나란히 서게 될 거야.', tiers: ['middle'] },
      { who: 'hero', text: '느림보가 열 걸음 앞이고 네가 열 배 빠르면, 열한 걸음쯤에서 따라잡아.', tiers: ['high'] },
      { who: 'hero', text: '단계는 무한히 많아도, 걸리는 시간은 등비급수라 유한한 값으로 수렴해.', tiers: ['univ'] },
      { who: 'hero', text: '거북이 얼마나 앞에 있든, 둘 사이는 줄기만 해. 늘어나는 건 그림자의 말뿐이야.', tiers: ['adult'] },
      { who: 'npc:레온', text: '그럼 느림보를 아주아주 멀리 앞에 세워도 되겠네요?' },
      { choice: [
        { text: '경주 길이 짧으면, 느림보가 결승선에 먼저 닿을 수도 있어.', next: 'agora-b1', bond: { zeno: 1 }, flag: 'race-wise' },
        { text: '얼마나 앞에 세우든 결국 네가 이길 거야.', next: 'agora-b2' },
      ] },
    ],
    'agora-b1': [ // 역설보다 먼저 오는 결승선
      { who: 'zeno', text: '하하! 역설이 끝나기 전에 경주가 먼저 끝나 버리는 셈이군.' },
      { who: 'npc:레온', text: '아하! 그럼 느림보는 딱 조금만 앞에 세울게요.' },
      { choice: [
        { text: '▸ 레온을 응원한다', next: 'agora-end' },
      ] },
    ],
    'agora-b2': [ // 결국은 이긴다?
      { who: 'zeno', text: '결국 따라잡긴 하겠지. 그런데 그 전에 결승선이 오면 어쩌나?' },
      { who: 'npc:레온', text: '앗, 그럼 지겠네요! 느림보는 조금만 앞에 세울게요.' },
      { choice: [
        { text: '▸ 레온을 응원한다', next: 'agora-end' },
      ] },
    ],
    'agora-end': [ // 행운의 은화
      { who: 'npc:레온', text: '고마워요! 이제 그림자가 또 속삭여도 안 무서울 것 같아요.' },
      { who: 'npc:레온', text: '이거, 할아버지가 물려준 은화예요. 행운의 부적이래요.' },
      { who: 'npc:레온', text: '사자가 새겨져 있어요. 멋지죠? 경주엔 제 다리가 있으니 괜찮아요.' },
      { give: 'coin' },
      { who: 'narration', text: '엘레아의 은화를 얻었다! 부적 칸에 끼울 수 있다.' },
      { who: 'npc:레온', text: '축제 날 아침에 아고라에서 경주해요. 꼭 보러 오세요!' },
    ],
    'race-day': [ // 축제 날의 경주 — 〔경주〕 뒤 공통 줄의 차례가 ui/race.js의 움직임과 짝이다
      { who: 'narration', text: '축제 날 아침, 아고라 앞길. 사람들이 길 양쪽에 줄지어 섰다.' },
      { who: 'npc:레온', text: '왔군요! 느림보는 딱 조금만 앞에 세웠어요. 잘 보세요!' },
      { who: 'zeno', text: '내 이야기가 길 위에서는 어떻게 되는지, 나도 궁금하군.' },
      { race: true },
      { who: 'narration', text: '출발! 느림보가 몇 걸음 앞에서 먼저 엉금엉금 기어간다.' },
      { who: 'npc:레온', text: '간다, 느림보! 하나, 둘, 셋!' },
      { who: 'narration', text: '레온이 느림보가 있던 자리에 닿으면, 느림보는 조금 앞에 있다.' },
      { who: 'narration', text: '다시 그 자리에 닿으면, 또 조금 앞에. 둘 사이가 반씩 줄어든다.' },
      { who: 'npc:레온', text: '(숨을 헐떡이며) 또… 또 앞에 있어…!' },
      { who: 'hero', text: '그림자 말은 듣지 마! 줄어들기만 하잖아. 그냥 달려!' },
      { who: 'narration', text: '레온이 단숨에 따라붙었다! …하지만 결승선이 너무 가까웠다.' },
      { who: 'narration', text: '결승선 앞, 모든 것이 느려진다. 한 뼘, 반 뼘, 또 반 뼘…' },
      { who: 'narration', text: '느림보가 코 차이로 먼저 닿았다.' },
      { art: null },
      { who: 'npc:레온', text: '졌다…! 그래도 봤죠? 제가 거의 따라잡았어요!' },
      { who: 'hero', text: '둘 사이는 반, 또 반으로 줄기만 했어. 늘어난 건 하나도 없었지.', tiers: ['middle'] },
      { who: 'hero', text: '간격이 반씩 줄면 걸린 시간도 반씩 줄어. 다 더해도 유한한 시간이야.', tiers: ['univ'] },
      { who: 'zeno', text: '하하, 역설이 끝나기 전에 결승선이 먼저 왔군.' },
      { who: 'zeno', text: "그림자는 '못 따라잡는다'고 속삭였지만, 틀린 건 녀석의 말이었네." },
    ],
    'agora-later': [ // 경주 다음 날
      { who: 'npc:레온', text: '축제 날 경주, 코 차이로 졌죠? 결승선이 생각보다 가까웠거든요.' },
      { who: 'npc:레온', text: '그래도 다음엔 결승선을 멀리 그을 거예요. 따라잡는 건 확실하니까!' },
      { who: 'npc:레온', text: '그리고요, 어젯밤엔 길이 하나도 안 늘어났어요. 그림자가 도망갔나 봐요.' },
    ],
    'frag-agora': [ // 결승선 옆의 조각
      { who: 'npc:레온', text: '저기요! 결승선 옆에서 이걸 주웠어요. 제논 선생님 거죠?' },
      { who: 'narration', text: "「탐구의 길은 둘뿐이다. '있다'의 길과 '없다'의 길.」" },
      { who: 'narration', text: '「없는 것은 알 수도, 말할 수도 없다.」' },
      { who: 'zeno', text: "선생님은 둘째 길을 '아무것도 배울 수 없는 길'이라 하셨지." },
      { who: 'npc:레온', text: '길이 두 개뿐이면, 저는 결승선 가는 길로 갈래요!' },
      { give: 'frag-2' },
      { who: 'narration', text: '파르메니데스의 시 조각을 얻었다!' },
    ],
    market: [ // 시장
      { who: 'npc:상인', text: '어서 와요! 올리브와 빵, 꿀 바른 무화과, 밀랍 서판도 있어요.' },
      { who: 'npc:상인', text: '파르메니데스 선생 시를 베낀 두루마리도 있지. 귀한 거라 좀 비싸요.' },
    ],
    'millet-1': [ // 상인의 좁쌀 자루
      { who: 'narration', text: '시장 한쪽. 상인이 좁쌀 자루 앞에서 머리를 감싸 쥐고 있다.' },
      { who: 'npc:상인', text: '아이고, 제논 선생님! 손님들이 좁쌀값을 못 내겠대요.' },
      { who: 'npc:상인', text: '한 알은 떨어져도 소리 하나 없으니, 아무것도 아니래요.' },
      { who: 'npc:상인', text: '아무것도 아닌 걸 자루째 모아도 아무것도 아니니 공짜로 달래요!' },
      { who: 'zeno', text: '허… 그건 내가 프로타고라스라는 소피스트에게 던진 질문인데.' },
      { who: 'hero', text: '직접 들어 봐요. 한 알부터요.' },
      { art: 'ev-market-millet' },
      { event: 'millet-pour' },
      { who: 'narration', text: '톡. …아무 소리도 없다. 소리 막대가 꿈쩍도 않는다.' },
      { who: 'narration', text: '한 알 더. 톡. 역시 조용하다.' },
      { who: 'narration', text: '와르르르! 자루째 쏟자, 시장 사람들이 모두 돌아본다.' },
      { event: null },
      { art: null },
      { who: 'npc:상인', text: '들었죠? 자루는 소리가 나잖아요! 그런데 한 알은 왜 조용해요?' },
      { choice: [
        { text: '▸ 생각해 본다', next: 'millet-q' },
      ] },
    ],
    'millet-q': [ // 한 알과 한 자루
      { who: 'zeno', text: '자, 한 알은 소리가 없는데 한 자루는 소리가 나네. 어찌 된 일인가?' },
      { who: 'narration', text: '빗방울 한 방울과 쏟아지는 소나기 소리를 떠올려 보세요.', tiers: ['middle'] },
      { who: 'narration', text: '한 알의 소리를 0이라고 볼까요, 0보다 큰 아주 작은 양이라고 볼까요?', tiers: ['univ'] },
      { choice: [
        { text: '한 알도 아주 작은 소리를 내요. 너무 작아 안 들릴 뿐이에요.', next: 'millet-a1', bond: { zeno: 1 } },
        { text: '한 알은 정말 조용하고, 많이 모여야 소리가 생겨요.', next: 'millet-a2' },
        { text: '자루가 마법에 걸린 거예요!', next: 'millet-a3' },
      ] },
    ],
    'millet-a1': [ // 아주 작은 소리
      { who: 'zeno', text: '귀가 못 들을 뿐, 소리는 있다… 그럼 그 작은 소리들을 모으면?' },
      { who: 'hero', text: '작은 소리도 만 개, 십만 개가 모이면 들리는 소리가 돼요.' },
      { who: 'hero', text: '한 알의 소리가 아주 작은 a라도, 10만 알이면 10만a예요. 0만 아니면 커져요.', tiers: ['high'] },
      { who: 'hero', text: '0보다 큰 양은 충분히 많이 더하면 어떤 크기든 넘어요. 아르키메데스 성질이요.', tiers: ['univ'] },
      { who: 'zeno', text: '0인 것과 0이 아닌 것. 그 차이가 자루 하나를 가르는군.' },
      { choice: [
        { text: '▸ 상인에게 말해 준다', next: 'millet-2' },
      ] },
    ],
    'millet-a2': [ // 모여야 생기는 소리
      { who: 'zeno', text: '한 알은 정말 조용한데, 모이면 소리가 생긴다? 소리는 어디서 왔나?' },
      { who: 'hero', text: '혼자서는 못 하는 일을 여럿이 모여서 하는 거예요. 줄다리기처럼요.' },
      { who: 'narration', text: '훗날 아리스토텔레스도, 부분이 전체와 같은 일을 꼭 하지는 않는다고 답했다.', tiers: ['univ'] },
      { who: 'zeno', text: "하하, 그것도 말이 되는군. 어느 쪽이든 '아무것도 아니다'는 아니로군." },
      { choice: [
        { text: '▸ 상인에게 말해 준다', next: 'millet-2' },
      ] },
    ],
    'millet-a3': [ // 할머니의 자루
      { who: 'npc:상인', text: '마법이요? 이 자루는 우리 할머니가 짜 주신 건데요!' },
      { who: 'zeno', text: '하하, 자루 탓은 그만하고 소리 탓을 해 보세. 다시 생각해 보게.' },
      { choice: [
        { text: '▸ 다시 생각해 본다', next: 'millet-q' },
      ] },
    ],
    'millet-2': [ // 소리 없는 좁쌀
      { who: 'narration', text: '그때 쏟아진 좁쌀 더미에서 검은 그림자가 스멀스멀 피어오른다.' },
      { who: 'narration', text: '"한 알은 아무것도 아니야… 다 모아도 아무것도 아니야…"' },
      { who: 'narration', text: '좁쌀이 뭉쳐 몸을 얻었다. 「소리 없는 좁쌀」이다!' },
      { who: 'zeno', text: '녀석의 약점은 작은 것을 끝없이 모으는 셈, 급수일세. 버텨 보세!' },
      { battle: 'millet' },
    ],
    'millet-end': [ // 빈 자루 속의 조각
      { who: 'npc:상인', text: '휴, 이제 손님들이 좁쌀값을 내겠네요. 작은 게 모여야 장사지!' },
      { who: 'npc:상인', text: '그런데 빈 자루 바닥에 이런 게 붙어 있었어요. 글씨가 빼곡해요.' },
      { who: 'narration', text: '「생각하는 것과 있는 것은 같은 것이다.」' },
      { who: 'zeno', text: '선생님 시로군. 생각할 수 있는 것만이 정말 있다는 말씀이지.' },
      { give: 'frag-3' },
      { who: 'narration', text: '파르메니데스의 시 조각을 얻었다! 곁가지 임무를 마쳤다.' },
    ],
    inn: [ // 여관
      { who: 'npc:여관 주인', text: '푹 쉬어 가요. 따뜻한 잠자리엔 역설도 그림자도 못 들어온답니다.' },
    ],
    'frag-inn': [ // 마당에 날아든 조각
      { who: 'npc:여관 주인', text: '손님, 잠깐만요. 어젯밤 바람에 이 조각이 마당으로 날아들었어요.' },
      { who: 'zeno', text: '이건 선생님 시가 아닌가! 학당 두루마리가 찢겨 흩어졌다더니…' },
      { who: 'zeno', text: '그림자 짓이로군. 질문을 갉아먹더니, 이제 시까지 찢어 놓았어.' },
      { who: 'narration', text: '「말들이 나를 수레에 태우고, 밤과 낮의 길이 갈리는 문으로 데려갔다.」' },
      { who: 'zeno', text: '시의 첫머리일세. 조각은 모두 여섯이지. 같이 모아 주겠나?' },
      { give: 'frag-1' },
      { who: 'narration', text: '파르메니데스의 시 조각을 얻었다! 엘레아 곳곳에 다섯 조각이 더 있다.' },
    ],
    'zeno-youth': [ // 친밀도 이야기 ①: 선생님을 처음 뵌 날
      { who: 'narration', text: '학당 뒤뜰. 제논이 닳은 돌 의자를 손으로 쓸어 본다.' },
      { who: 'zeno', text: '자네, 내가 어떻게 선생님 제자가 됐는지 궁금하지 않나?' },
      { who: 'hero', text: '궁금해요! 선생님도 처음엔 학생이었어요?' },
      { who: 'zeno', text: '그럼. 나는 말싸움이라면 동네에서 진 적 없는 꼬마였네.' },
      { who: 'zeno', text: '어느 날 이 의자에 앉으신 선생님께 덤볐다가, 질문 하나에 막혔지.' },
      { who: 'zeno', text: "'없는 것'을 생각할 수 있느냐고 물으셨네. 밤새 생각해도 답을 못 했어." },
      { who: 'zeno', text: '그날부터 선생님을 따라다녔지. 선생님은 이 도시에 법도 지어 주신 분일세.' },
      { who: 'zeno', text: '그리고 나를… 아들처럼 아껴 주셨네.' },
      { who: 'narration', text: '디오게네스 라에르티오스는 제논이 파르메니데스의 양아들이었다는 전승도 전한다.', tiers: ['univ'] },
      { who: 'hero', text: '그래서 선생님 이야기를 그렇게 열심히 지키시는구나.' },
      { who: 'zeno', text: '하하, 들켰군. 그 이야기는 다음에 더 해 주지.' },
    ],
    'zeno-athens': [ // 숨은 장면: 아테네의 젊은이
      { who: 'narration', text: '밤, 여관 마당. 제논이 등잔불을 바라보며 입을 연다.' },
      { who: 'zeno', text: '자네에게만 하는 옛이야기일세. 선생님과 아테네에 간 적이 있네.' },
      { who: 'zeno', text: '큰 축제 때였지. 나는 마흔 가까이, 선생님은 예순을 넘기셨고.' },
      { who: 'zeno', text: '내 책을 읽어 주고 있는데, 아주 젊은 청년이 질문을 던지더군.' },
      { who: 'zeno', text: '내 책이 결국 선생님 말씀을 다른 길로 되풀이한 것 아니냐고.' },
      { who: 'zeno', text: '그래서 털어놓았지. 이 책은 선생님을 비웃는 이들에게 돌려주는 답이라고.' },
      { who: 'zeno', text: '젊을 때 쓴 건데, 누가 몰래 베껴 가는 바람에 세상에 나와 버렸다고.' },
      { who: 'zeno', text: '그 청년 이름이 소크라테스였네. 눈빛이 아주 맹랑했지.' },
      { who: 'hero', text: '(그분… 나중에 엄청 유명해지는데.)' },
      { who: 'narration', text: '플라톤은 대화편 『파르메니데스』에서 이 만남을 이렇게 전한다.' },
      { who: 'narration', text: '실제로 있었던 만남인지, 플라톤이 지어낸 장면인지는 지금도 의견이 갈린다.' },
    ],
    'zeno-confess': [ // 친밀도 이야기 ③: 지붕 위의 고백
      { who: 'narration', text: '깊은 밤, 여관 지붕 위. 제논이 별을 보며 앉아 있다.' },
      { who: 'zeno', text: '아테네 이야기 기억하나? 그때 다 털어놓지 못한 게 있네.' },
      { who: 'zeno', text: '내 책은 선생님을 비웃는 이들에게 돌려주는 답이라 했지.' },
      { who: 'zeno', text: "'여럿이 있다'고 하면 더 우스운 일이 생긴다고, 되갚아 준 걸세." },
      { who: 'zeno', text: '그런데 솔직히… 이기고 싶기도 했네. 젊은 날의 승부욕이었지.' },
      { who: 'zeno', text: '그 질문들이 답을 못 얻고 떠돌다, 아이를 겁주는 그림자가 됐으니.' },
      { who: 'hero', text: '질문이 나쁜 게 아니에요. 버려지는 게 문제죠. 지금은 같이 들고 있잖아요.' },
      { who: 'zeno', text: '…자네는 참 이상한 학생이야. 고맙네.' },
      { who: 'narration', text: '훗날 이런 이야기가 전해진다. 제논은 엘레아의 폭군에 맞서다 붙잡혔다.' },
      { who: 'narration', text: '함께한 사람을 대라는 말에, 동료 대신 폭군 곁 사람들의 이름을 댔다고 한다.' },
      { who: 'narration', text: '옳지 않은 힘 앞에서도 생각을 굽히지 않은 사람으로 기억된 것이다.', tiers: ['middle'] },
      { who: 'narration', text: '폭군의 이름도 이야기의 끝도 전하는 책마다 다르다. 전설로 읽으면 된다.', tiers: ['univ'] },
      { who: 'zeno', text: '자, 우리 둘이 함께 쓸 수를 하나 만들어 보세. 반, 그 반, 또 그 반!' },
      { combo: 'half-cubed' },
      { who: 'narration', text: '합동 기술 「반의 반의 반」을 익혔다! 주인공과 제논이 함께 씁니다.' },
    ],
    boss: [ // 끝없는 반걸음
      { who: 'narration', text: '학당으로 돌아가는 길. 금빛 사각형이 길 한가운데를 막고 있다.' },
      { who: 'narration', text: '다가갈수록 사각형은 반으로, 또 반으로 쪼개지며 길을 늘인다.' },
      { who: 'narration', text: '그 한가운데, 지도에서 본 검은 그림자가 웅크리고 있다.' },
      { who: 'zeno', text: '저건… 내 이분법이 아예 몸을 얻었군. 「끝없는 반걸음」일세.' },
      { who: 'hero', text: '선생님 역설이니까, 선생님은 답을 아시죠?' },
      { who: 'zeno', text: '그게 문제일세. 저건 내가 던진 질문이라, 나도 답을 모르네.' },
      { who: 'zeno', text: '그래도 물러서진 말게. 질문을 끝까지 붙드는 것도 싸움이니까.' },
      { art: 'ev-shadow-rise' },
      { event: 'shadow-rise' },
      { who: 'narration', text: '모래 위 금빛 선에서, 그림자가 천천히 일어선다.' },
      { who: 'narration', text: '"반걸음… 너희는 영영 닿지 못해." 그림자가 하늘을 덮는다!' },
      { battle: 'boss' },
    ],
    'boss-retreat': [ // 물러났을 뿐
      { who: 'narration', text: '반걸음이 물러났다… 사각형이 몸을 반으로 접으며 멀어져 간다.' },
      { who: 'narration', text: '물러났을 뿐, 사라지지 않았다.' },
      { who: 'zeno', text: '이겼다고는 못 하겠군. 녀석은 내 질문 그 자체니까.' },
      { who: 'hero', text: '그럼 언젠가 누가 답을 찾아요?' },
      { who: 'zeno', text: '끝없이 작아지는 조각을 다 모아, 하나의 값으로 묶는 사람이겠지.' },
      { who: 'narration', text: "그 '묶기'가 수학의 말로 정확해지는 것은 19세기, 극한의 정의가 나온 뒤다.", tiers: ['high', 'univ'] },
      { who: 'narration', text: '그 바람이 이루어지기까지는 2천 년이 넘게 걸린다. 그동안 질문은 살아남았다.', tiers: ['adult'] },
      { who: 'zeno', text: '그 사람을 만날 때까지, 이 질문은 내가 버리지 않고 들고 가겠네.' },
      { art: 'ev-thread-mend' },
      { who: 'narration', text: '지도 위, 끊어진 금실의 두 끝이 서로를 찾아 떨린다.' },
      { event: 'thread-join' },
      { who: 'narration', text: '그 순간 품속 지도가 따뜻해진다. 남쪽으로 금실 한 가닥이 다시 이어졌다.' },
      { who: 'hero', text: '선생님 초상이… 다시 빛나요!' },
      { art: null },
      { who: 'zeno', text: '허, 질문을 버리지 않겠다고 하니 실이 붙는군. 자네와 더 걸어 보고 싶네.' },
      { join: 'zeno' },
      { who: 'narration', text: '제논이 정식 동료가 되었다!' },
      { choice: [
        { text: '▸ 시간 지도를 펼친다', next: 'ending' },
      ] },
    ],
    ending: [ // 이백 년 뒤
      { art: 'ev-road' },
      { who: 'narration', text: '시간 지도 위, 엘레아 바로 곁의 작은 칸이 먼저 빛나고, 그 너머 바다 건너 남쪽에도 새 칸이 희미하게 빛난다.' },
      { who: 'narration', text: '그 길목에는 에우독소스라는 이름도 작게 반짝인다.' },
      { event: 'road-trace' },
      { who: 'narration', text: '금빛 길이 에우독소스 칸을 지나, 바다 건너 남쪽 칸에 닿았다.' },
      { who: 'narration', text: '이 반걸음을 끝낼 사람은 이백 년 뒤 시라쿠사에 있다.' },
      { who: 'zeno', text: '이백 년이라… 그 사람, 내 질문을 반갑게 맞아 주면 좋겠군.' },
      { who: 'narration', text: '시라쿠사로 가는 길이 열렸습니다. 1장 「엘레아」는 여기까지예요.' },
      { who: 'narration', text: '시라쿠사는 다음 판에서 만나요.' },
    ],
    'frag-school': [ // 반걸음이 남긴 조각
      { who: 'narration', text: '반걸음이 웅크렸던 자리, 모래 속에 두루마리 조각이 반쯤 묻혀 있다.' },
      { who: 'zeno', text: '선생님 시의 한가운데 대목이군. 내가 제일 아끼는 곳일세.' },
      { who: 'narration', text: '「있는 것은 생겨나지도 사라지지도 않는다.」' },
      { who: 'narration', text: '「온전하고, 하나이며, 흔들림 없이 이어져 있다.」' },
      { who: 'hero', text: "'이어져 있다'… 빈틈이 없다는 뜻이면, 수직선 이야기 같아요.", tiers: ['univ'] },
      { give: 'frag-5' },
      { who: 'narration', text: '파르메니데스의 시 조각을 얻었다!' },
    ],
    'proof-halves': [ // 증명 퍼즐 「반걸음을 다 더하면」
      { who: 'narration', text: '학당 모래판. 반걸음이 물러난 자리에 금빛 사각형 조각들이 흩어져 있다.' },
      { who: 'zeno', text: '녀석이 남기고 간 조각들일세. 순서대로 놓으면 뭔가 보일 것 같군.' },
      { who: 'zeno', text: '반, 또 반… 이 조각을 다 더하면 얼마인지, 자네 말로 보여 주게.' },
      { who: 'narration', text: '대학생 난이도의 증명 퍼즐입니다. 카드를 옳은 순서로 놓으세요.', tiers: ['univ'] },
      { who: 'narration', text: '덤 퍼즐입니다. 지금 해도, 나중에 해도 됩니다.', tiers: ['middle', 'high', 'adult'] },
      { choice: [
        { text: '▸ 카드를 놓아 본다', next: 'proof-halves-done' },
        { text: '▸ 다음에 할게요', next: 'proof-later' },
      ] },
    ],
    'proof-halves-done': [ // 다 더한 반걸음
      { puzzle: 'proof-halves', skip: 'proof-skip' },
      { who: 'zeno', text: '…다 놓았군. 끝없이 많은 조각인데, 합은 딱 1이라.' },
      { who: 'hero', text: '끝까지 더한 게 아니에요. 원하는 만큼 1에 가까워진다는 걸 보인 거예요.' },
      { who: 'hero', text: '안 칠한 칸이 아무리 작아져도, 칠한 곳은 사각형 밖으로 안 나가요.', tiers: ['middle'] },
      { who: 'hero', text: "어떤 ε을 줘도 그보다 가까워지는 N이 있다. 그게 '합이 1'의 뜻이에요.", tiers: ['univ'] },
      { who: 'zeno', text: '그 말을 내 시대에 들었다면… 아니, 지금이라도 들어서 다행이네.' },
      { who: 'narration', text: '이 생각이 수학의 말로 완성되는 것은 19세기, 코시와 바이어슈트라스 때다.', tiers: ['high', 'univ'] },
      { who: 'narration', text: '증명 퍼즐 「반걸음을 다 더하면」을 마쳤다!' },
    ],
    'proof-skip': [ // 건너뛴 퍼즐(2026-10-27 사용자 결정)
      { who: 'zeno', text: '조각은 여기 그대로 두겠네. 반걸음은 서두른다고 줄지 않으니까.' },
      { who: 'hero', text: '다음엔 끝까지 놓아 볼게요.' },
      { who: 'narration', text: '학당을 다시 누르면 언제든 증명 퍼즐을 이어 할 수 있습니다.' },
    ],
    'proof-later': [ // 조각은 그대로
      { who: 'zeno', text: '좋아, 조각은 여기 그대로 두겠네. 생각나면 언제든 오게.' },
    ],
    'zeno-poem': [ // 숨은 장면: 스승의 시
      { who: 'narration', text: '학당 기둥 아래. 제논이 시 조각 여섯 장을 모래 위에 나란히 놓는다.' },
      { who: 'zeno', text: '다 모였군… 선생님의 시일세. 소리 내어 읽어 보지.' },
      { who: 'zeno', text: '젊은이가 수레를 타고 밤과 낮의 문을 지나, 여신에게 길을 듣는다네.' },
      { who: 'zeno', text: "여신은 말하지. 길은 둘뿐이다, '있다'의 길과 '없다'의 길." },
      { who: 'zeno', text: '있는 것은 생겨나지도 사라지지도 않고, 하나로 이어져 있다고.' },
      { who: 'hero', text: "그래서 파르메니데스 선생님이 '있는 것은 하나'라고 하셨군요." },
      { who: 'zeno', text: '그런데 사람들은 웃었지. 하나뿐이면 너와 나는 뭐고, 움직임은 뭐냐고.' },
      { who: 'zeno', text: "그래서 나는 거꾸로 물었네. 좋다, '여럿이 있다'고 해 보자고." },
      { who: 'zeno', text: '그러면 여럿은 끝없이 작으면서 끝없이 커야 하네. 더 이상하지 않나?' },
      { who: 'hero', text: '놀리는 사람들한테 "너희 말이 더 이상해!" 하고 돌려준 거네요.', tiers: ['middle'] },
      { who: 'hero', text: '상대 가정에서 모순을 끌어내는 귀류법이네요. 역설이 방패였어요.', tiers: ['univ'] },
      { who: 'zeno', text: '하하, 맞네. 내 역설은 모두 선생님을 지키려던 방패였지.' },
      { who: 'zeno', text: "선생님은 있는 것이 '이어져 있다'고 하셨지. 빈틈이 없다는 말일세.", tiers: ['high', 'univ'] },
      { who: 'narration', text: "빈틈 없는 이어짐은 2천 년도 더 지나 '실수의 연속성'이라는 질문으로 돌아온다.", tiers: ['univ'] },
      { who: 'zeno', text: '방패가 그림자가 될 줄은 몰랐지만… 이 시는 내가 끝까지 지키겠네.' },
    ],
  },
};
