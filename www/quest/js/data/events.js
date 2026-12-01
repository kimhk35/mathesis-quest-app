// 사건(설계서 10.13): 대본의 〔사건〕 줄({event:id})이 여는, 플레이어가 직접 손대는 장면의 자료.
// 화면은 ui/events/<id>.js(2부 Task 2~4)가 그리고, 여기에는 모양만 둔다.
//   kind 'steps': 단계형 — {event:id}부터 {event:null}까지의 공통 대사 줄 수(lines)만큼 '하기'를 누른다.
//                 한 번 누를 때마다 다음 공통 줄이 열린다. extra: 줄이 끝난 뒤에도 더 눌러 볼 수 있다.
//   kind 'once':  한 번형 — 그 줄에서 멈추고, presses번 하면(또는 건너뛰면) 다음 줄로 간다. 0이면 보고만 넘긴다.
//   art: 사건 화면에서 움직이는 그림(game/assets/art/<id>.webp, 주소는 artUrl). 앞의 〔그림〕 위에 얹는다.
//   on:  여러 그림에 쓰는 사건이 얹힐 수 있는 〔그림〕 id — 그림마다 배치표가 따로 있다(ui/events/<id>.js).
export const EVENT_DEFS = {
  halving: { kind: 'steps', lines: 3, extra: true, art: ['fx-sand-groove'] }, // school-2 「반, 또 반」
  'arrow-stop': { kind: 'steps', lines: 5, art: ['arrow-fly'] }, // gate-intro 「멈춘 화살」
  'millet-pour': { kind: 'steps', lines: 3, art: ['millet-sack', 'fx-sound-ripple'] }, // millet-1 「좁쌀 자루」
  'zoom-out': { kind: 'steps', lines: 3, art: ['ev-harbour', 'elea-city', 'ev-road'] }, // harbour-1 「더 넓은 자리로」
  'shadow-rub': { kind: 'once', presses: 3, art: ['fx-shadow'] }, // school-end 「그림자 걷기」
  'shadow-rise': { kind: 'once', presses: 0, art: ['fx-shadow'] }, // boss 「그림자가 일어선다」
  // 1장 boss-retreat · 2장 method-write 「금실 잇기」(2장은 셋째 메달에 아르키메데스 초상)
  'thread-join': { kind: 'once', presses: 1, art: ['fx-gold-thread'], on: ['ev-thread-mend', 'ev-thread-syracuse', 'ev-thread-kerala', 'ev-thread-twist', 'ev-thread-neva', 'ev-thread-gottingen', 'ev-thread-paris', 'ev-thread-riemann', 'ev-thread-berlin', 'ev-thread-halle'] }, // 4장 thread-twist: 찢어진 두 가닥을 꼬아 잇는다 · 5장 thread-name·6장 thread-drawer·7장 thread-lecture·8장 zeta-1859: 늘어진 실이 팽팽하게 당겨지며 붙는다(7장 배치는 7장 Task 5, 8장 배치는 8장 Task 5 — 열째 메달에 리만 초상, 9장 door-open 배치는 9장 Task 5)
  // 1장 ending 「시라쿠사로 가는 길」 · 2장 syr-ending 「케랄라로 가는 길」
  'road-trace': { kind: 'once', presses: 3, art: ['fx-gold-road'], on: ['ev-road', 'ev-road-kerala'] },
  // 2장 시라쿠사: 금박 그림(fx-gold-leaf)을 rules/shapes.js의 정확한 꼭짓점으로 잘라 모래판(ev-sand-circle) 위에 얹는다
  'polygon-squeeze': { kind: 'steps', lines: 5, art: ['ev-sand-circle', 'fx-gold-leaf'] }, // sand-1 「원 조이기」 6·12·24·48·96각형
  'triangle-fill': { kind: 'steps', lines: 4, art: ['ev-sand-circle', 'fx-gold-leaf'] }, // sand-2 「삼각형 채우기」 1·2·4·8개
  'crown-dip': { kind: 'steps', lines: 2, art: ['ev-crown-water', 'gold-bar', 'gold-crown', 'fx-sound-ripple'] }, // crown-1 「금관 물에 넣기」 금덩이 / 금관
  'sand-zoom': { kind: 'steps', lines: 3, art: ['ev-sand-handful', 'ev-beach', 'ev-sicily', 'ev-cosmos'] }, // sandkid-1 「더 넓게」 한 줌 → 바닷가 → 시칠리아 → 우주
  'area-split': { kind: 'once', presses: 0, art: ['ev-shadow-area'] }, // syr-boss 「넓이를 쪼개는 그림자」 보기만
  'thread-escape': { kind: 'once', presses: 0, art: ['ev-black-thread', 'fx-black-thread'] }, // boss-fall 「검은 실」 보기만
  // 3장 케랄라(화면 모듈은 3장 Task 4~6). 놋쇠 눈금판의 금빛 추 / 야자잎 노래판 / 일식 하늘 / 흩어진 잎 / 바다 위 금실
  'alt-sum': { kind: 'steps', lines: 5, art: ['ev-alt-scale', 'gold-bob'] }, // illam-1 「더했다 뺐다」 +1, −1/3, +1/5, −1/7, +1/9
  'tail-fix': { kind: 'once', presses: 1, art: ['ev-alt-scale', 'gold-bob'] }, // ker-boss 「꼬리 보정」
  'verse-decode': { kind: 'steps', lines: 3, art: ['ev-verse-leaf', 'palm-leaf'] }, // song-1 「노래로 외운 수」 낱말 → 수 → 원주율
  eclipse: { kind: 'steps', lines: 3, art: ['ev-eclipse-sky', 'moon-disc'] }, // eclipse-1 「일식」 조금 → 반 → 거의 다
  'leaf-bind': { kind: 'once', presses: 3, art: ['ev-leaf-bundle', 'palm-leaf'] }, // leaf-bind 「잎을 엮다」
  'thread-snap': { kind: 'once', presses: 0, art: ['ev-thread-sea', 'fx-snap-thread'] }, // ker-ending 「바다 위에서 끊긴 실」 보기만
  // 4장 케임브리지·하노버(화면 모듈은 4장 Task 4~6). 그린 동전·공·카드·양철판을 움직이고, 빈 카드 위 글자는 게임이 얹는다.
  'coin-slide': { kind: 'steps', lines: 2, art: ['ev-coin-table', 'coin-side'] }, // cavalieri 「동전 더미 밀기」 밀기 / 단면 맞추기
  'instant-speed': { kind: 'steps', lines: 3, art: ['ev-speed-board', 'brass-ball'] }, // wool-1 「한순간의 빠르기」 1초 → 0.1초 → 0.01초
  'thread-tear': { kind: 'once', presses: 0, art: ['ev-thread-torn', 'fx-snap-thread'] }, // wool-2 「찢어진 실」 보기만
  'two-paths': { kind: 'steps', lines: 2, art: ['ev-two-paths', 'card-blank'] }, // han-1 「같은 산의 두 길」 o·dx 카드 → 꼭대기 2x
  'letter-count': { kind: 'steps', lines: 3, art: ['ev-letter-cards', 'card-blank'] }, // post-1 「글자 세기」 a 묶음 / e·u 묶음 / 전체
  'box-fold': { kind: 'steps', lines: 3, art: ['ev-tin-box', 'tin-sheet', 'tin-box-1', 'tin-box-2', 'tin-box-3'] }, // box-1 「상자 접기」 1치·2치·3치
  'ghost-vanish': { kind: 'steps', lines: 3, art: ['ev-ghost-calc', 'card-blank', 'mon-infinitesimal-ghost'] }, // han-boss 「유령이 사라지는 순간」 카드 / o로 나누기 / o 지우기
  // 5장 상트페테르부르크(화면 모듈은 5장 Task 4~5). 그린 네모·구슬·두루마리·동전·발자국을 움직이고, 빈 판 위 숫자는 게임이 얹는다.
  'wall-stack': { kind: 'steps', lines: 3, art: ['ev-square-wall', 'square-tile'] }, // eul-1 「넘지 않는 벽」 1/4 → 1/9 → 1/16
  'sine-beads': { kind: 'steps', lines: 3, art: ['ev-sine-beads', 'bead', 'fx-gold-leaf'] }, // eul-3 「사인 곡선의 구슬」 0 → ±π → ±2π, ±3π…(양 끝 '…' 금박)
  'name-call': { kind: 'steps', lines: 3, art: ['ev-name-gold', 'scroll-strip', 'mon-nameless-sum', 'fx-gold-leaf'] }, // pet-boss 「이름 부르기」 띠 / 금박 π²/6 / 내려앉음
  'coin-flip': { kind: 'once', presses: 0, art: ['ev-coin-egg', 'coin-front', 'coin-back', 'mon-both-egg'] }, // gap-egg 「뒤집히는 동전」 보기만
  'bridge-map': { kind: 'steps', lines: 3, art: ['ev-bridge-map', 'footprint', 'fx-gold-leaf'] }, // bridge-1 「다리 지도」 섬·북·남 / 동·북 / 5·3·3·3
  'piggy-bank': { kind: 'steps', lines: 3, art: ['ev-piggy-bank', 'coin-side', 'fx-gold-leaf'] }, // debt-1 「불어나는 저금통」 반년 / 달 / 날
  // 6장 괴팅겐(화면 모듈은 6장 Task 4~5). 그린 벽돌·숫자 카드·봉투·알을 움직이고, 금박을 정확한 모양으로 잘라 얹는다. 글자(이름표·값표)는 게임이 얹는다.
  'harmonic-tower': { kind: 'steps', lines: 3, art: ['ev-harmonic-tower', 'fx-brick', 'fx-gold-leaf'] }, // gau-1 「끝없이 자라는 탑」 1/3·1/4 → 1/5~1/8 → 1/9~1/16('1/2보다 큼' 금박 띠)
  'ratio-scale': { kind: 'steps', lines: 3, art: ['ev-ratio-scale', 'fx-number-card', 'fx-gold-leaf'] }, // gau-3 「비율 저울」 0.5 → 0.9·0.99 → 0.9801(바늘 = 가늘게 자른 금박)
  'weigh-sums': { kind: 'steps', lines: 3, art: ['ev-weigh-sums', 'fx-number-card', 'boss-trusted-sum', 'fx-gold-leaf'] }, // got-boss 「따지기」 값표 석 장, 마지막에 금빛 인장
  'drawer-seep': { kind: 'once', presses: 0, art: ['ev-drawer', 'ev-drawer-seep'] }, // drawer-seep 「서랍」 보기만(닫힌 서랍 / 틈으로 새는 어둠)
  'egg-crack': { kind: 'once', presses: 0, art: ['ev-egg-crack', 'mon-both-egg', 'fx-egg-crack'] }, // crack-egg 「금 가는 알」 보기만(성한 알 / 금 간 알)
  'pair-rope': { kind: 'steps', lines: 3, art: ['ev-pair-rope', 'fx-number-card', 'fx-gold-thread', 'fx-gold-leaf'] }, // pair-1 「1부터 100까지」 1–100 → 2–99·3–98 → 쉰 쌍, 금박 50 × 101 = 5050(fx-gold-leaf를 글자 모양으로)
  'envelope-name': { kind: 'steps', lines: 3, art: ['ev-envelope', 'fx-gold-name'] }, // blanc-1 「르블랑 씨의 편지」 겉봉 → 펼친 편지 → 금박 '소피 제르맹'
  // 7장 파리(화면 모듈은 7장 Task 4~5). 그린 화살·금박 원·숫자 카드·물결·모래 조각을 움직이고, 금박을 정확한 모양으로 잘라 얹는다. 글자(이름표)는 게임이 얹는다.
  'near-target': { kind: 'steps', lines: 3, art: ['ev-near-target', 'fx-arrow'] }, // cau-1 「아주 가까이?」 0.9 → 0.99 → 0.999(1까지 0.1·0.01·0.001)
  'promise-target': { kind: 'steps', lines: 3, art: ['ev-promise-target', 'fx-arrow', 'fx-gold-ring'] }, // cau-3 「약속의 과녁」 거리 0.1 → 0.01 → 0.001(10배씩 확대)
  'blink-sum': { kind: 'steps', lines: 3, art: ['ev-blink-sum', 'fx-gold-ring', 'fx-number-card'] }, // par-boss 「깜빡이는 합」 원이 1/2 → 1 → 0 둘레로
  'sum-jump': { kind: 'once', presses: 0, art: ['ev-sum-jump', 'fx-wave-1', 'fx-wave-5', 'fx-wave-20', 'fx-gold-leaf'] }, // cau-gap 「코시의 빈틈」 보기만(물결 셋이 겹치고 끊긴 자리에 금박 점)
  'wave-stack': { kind: 'steps', lines: 3, art: ['ev-wave-stack', 'fx-wave-1', 'fx-wave-5', 'fx-wave-20'] }, // heat-1 「물결 겹치기」 물결 1 → 5 → 20개
  'chladni-plate': { kind: 'steps', lines: 3, art: ['ev-chladni', 'fx-sand-cross', 'fx-sand-star'] }, // sophie-1 「떨리는 판」 활 → 십자 무늬 → 촘촘한 무늬
  // dir-stone 「줄 바꾸기」 윗줄 2 그대로 / 아랫줄 약 0.69 → 약 0.35. 대본 표는 '한 번형'이었으나 대본 줄에 〔사건〕 끝과 해설 두 줄이 있어 단계형 2로 둔다(대본 표도 고침, 7장 Task 1)
  'row-swap': { kind: 'steps', lines: 2, art: ['ev-row-swap', 'fx-number-card'] },
  // 8장 괴팅겐 · 리만(화면 모듈은 8장 Task 4~5). 그린 카드·주머니·띠·바늘·학생·공 위 삼각형 조각을 움직이고, 금박을 정확한 모양으로 잘라 얹는다.
  // 글자(카드의 수·이름표)는 게임이 얹는다. 코드로 그린 막대·도형·선은 쓰지 않는다.
  'line-order': { kind: 'steps', lines: 3, art: ['ev-line-order', 'fx-number-card'] }, // rie-1 「줄 서는 순서」 차례대로(0.785 쪽으로) → 양수 둘·음수 하나 첫 묶음(0.867) → 약 0.96 쪽으로
  'two-pouch': { kind: 'steps', lines: 3, art: ['ev-two-pouch', 'fx-pouch-pos', 'fx-pouch-neg', 'fx-number-card'] }, // rie-3 「두 주머니」 양수 1.63·2.21·2.78 → 음수 −0.85·−1.42·−2.00 → 금박 표 1.5를 넘나듦
  'thread-order': { kind: 'steps', lines: 3, art: ['ev-line-order', 'fx-number-card', 'fx-gold-thread', 'fx-gold-leaf'] }, // rie-boss 「순서 고정」(밤 밝기 = 2D filter: brightness) 금실로 꿰기 → 부호 떼기 → 조각의 줄
  'fine-strips': { kind: 'steps', lines: 3, art: ['ev-fine-strips', 'fx-strips-4', 'fx-strips-16', 'fx-strips-64', 'fx-gold-leaf'] }, // strip-1 「잘게 자르기」 띠 4 → 16 → 64, 금박 점 1/3
  'curved-space': { kind: 'steps', lines: 2, art: ['ev-curved-space', 'fx-sphere-triangle'] }, // aula-lecture 「휘어진 공간」 보기만 — 평평한 판 180° → 공 위 270°(대본 표 '단계형 2')
  'needle-signal': { kind: 'steps', lines: 3, art: ['ev-needle', 'fx-needle'] }, // wire-1 「바늘 신호」 2가지 → 4가지 → 8·16가지(모두 30가지)
  'fill-seats': { kind: 'steps', lines: 3, art: ['ev-seats', 'fx-student-a', 'fx-student-b', 'fx-student-c'] }, // eight-1 「빈자리 채우기」 3 → 6 → 8
  // 9장 베를린(화면 모듈은 9장 Task 4~6). 그린 물결·확대경·쪽지·등불·칼 조각을 움직이고, 금박을 셈한 모양으로 잘라 얹는다.
  // 글자(이름표)는 게임이 얹는다. 코드로 그린 막대·도형·선은 쓰지 않는다.
  'saw-grow': { kind: 'steps', lines: 3, art: ['ev-saw-board', 'fx-saw-1', 'fx-saw-2', 'fx-saw-3'] }, // wei-1 「쌓이는 물결」 하나 → 둘 → 셋
  'lens-zoom': { kind: 'steps', lines: 4, art: ['ev-lens-desk', 'fx-lens', 'fx-gold-leaf', 'fx-saw-z13', 'fx-saw-z169'] }, // wei-2 「확대경」 동그라미 10배 → 100배 → 괴물 13배 → 169배
  'band-narrow': { kind: 'steps', lines: 3, art: ['ev-saw-board', 'fx-gold-leaf'] }, // wei-3 「좁아지는 폭」(저녁 밝기) 오차 1 → 0.5 → 0.25
  'tail-bind': { kind: 'steps', lines: 3, art: ['ev-saw-board', 'fx-saw-3', 'fx-gold-leaf'] }, // wei-boss 「고르게 묶기」(밤 밝기) 물결 3개 뒤 → 10개 뒤 → 20개 뒤
  'edge-clear': { kind: 'steps', lines: 2, art: ['ev-atlas-portraits'] }, // door-open 「또렷해지는 초상」 안쪽부터 하나씩 → 모두(칸토어 칸만 어둡다)
  'two-rooms': { kind: 'steps', lines: 3, art: ['ev-two-rooms', 'fx-lecture-slip'] }, // sun-1 「같은 강의, 두 방」 6·3 → 베낀 셋이 아래로 → 6·6
  'night-lamps': { kind: 'steps', lines: 3, art: ['ev-country-night', 'fx-lamp'] }, // lamp-1 「꺼지지 않는 등불」 1년 + 6년 → + 7년 → 모두 14년
  'line-cut': { kind: 'steps', lines: 3, art: ['ev-cut-line', 'fx-knife', 'fx-gold-thread', 'fx-gold-leaf'] }, // ded-stone 「한 칼에 자른 선」 빈틈 → 점 하나 → 1
  // 10장 할레(화면 모듈은 10장 Task 5·6). 그린 의자·손님·수 카드·펜·점·초대장·이름 카드·답장 조각을 움직이고, 금실·금박을 셈한 모양으로 잘라 얹는다.
  // 글자·숫자(이름표·장부 숫자·카드 글자)는 게임이 얹는다. 코드로 그린 막대·도형·선은 쓰지 않는다. thread-join(all-glow)은 ev-thread-halle.
  'chair-pair': { kind: 'steps', lines: 3, art: ['ev-chair-room', 'fx-chair', 'fx-guest', 'fx-gold-thread'] }, // can-1 「의자와 사람」 무리와 의자 → 한 사람에 한 의자 → 빈 의자 하나
  'even-pair': { kind: 'steps', lines: 3, art: ['ev-number-cards', 'fx-num-card', 'fx-gold-thread'] }, // can-2 「짝수 짝짓기」 1↔2·2↔4·3↔6 → n ↔ 2n → 남는 것 없음
  'memory-frames': { kind: 'steps', lines: 3, art: ['ev-atlas-portraits'] }, // can-recount 「들고 온 생각들」 안쪽 셋 → 가운데 넷 → 바깥 넷(칸토어 칸만 어둡다)
  diagonal: { kind: 'steps', lines: 4, art: ['ev-ledger', 'fx-gold-leaf', 'fx-pen'] }, // can-3 「대각선」 목록 → 대각선 → 바꾸기 0.545545… → 목록에 없다
  'line-square': { kind: 'steps', lines: 3, art: ['ev-letters-desk', 'fx-gold-thread', 'fx-gold-leaf', 'fx-dot'] }, // seen-1 「선과 정사각형」 자릿수 나누기 → 짝 없는 점 → 고친 짝짓기
  'empty-chair': { kind: 'steps', lines: 3, art: ['ev-hall-rows', 'fx-invite', 'fx-name-card', 'fx-reply'] }, // meet-1 「빈 의자 하나」 초대한 사람들 → 크로네커 → 의자는 그대로
  'all-threads': { kind: 'steps', lines: 2, art: ['ev-map-all', 'fx-gold-thread'] }, // all-glow 「모두 빛나는 지도」 금실이 차례로 → 모든 초상(끝에 빈 쪽)
  'point-length': { kind: 'steps', lines: 3, art: ['ev-measure-rule', 'fx-dot', 'fx-gold-leaf'] }, // leb-stone 「점들의 길이」 다 이어도 1/10 → 1/100 → 0
};
