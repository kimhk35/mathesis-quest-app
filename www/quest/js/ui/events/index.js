// 사건 화면 모음(설계서 10.13). kind는 data/events.js(EVENT_DEFS)에서 온다.
// 사건 모듈 공통 모양: make({ stage, T, clock, sfx, def, done, say }) →
//   { node, label(k, last), act(k, last), end?(), finish(), drag?(onUnit), pause(), resume(), destroy() }
//   stage = 지금 사건 그림의 .art-stage(그 안의 % 좌표 = 그림의 % 좌표), T = UI.events[id],
//   k = 지금까지 누른 수, last = 이 누름이 구간의 마지막 공통 줄을 연다. done() = 한 번형 사건이 끝남.
//   say(text) = 바뀐 이름표를 화면 읽기 프로그램에 알린다(사건 그림은 role="img"라 그 안의 글은 읽히지 않는다).
//   drag(onUnit): 끌기·문지르기·긋기 한 마디를 채우면 onUnit() — '하기' 단추 한 번과 같다.
import { EVENT_DEFS } from '../../data/events.js';
import { make as halving } from './halving.js';
import { make as arrowStop } from './arrow-stop.js';
import { make as shadowRub } from './shadow-rub.js';
import { make as shadowRise } from './shadow-rise.js';
import { make as threadJoin } from './thread-join.js';
import { make as roadTrace } from './road-trace.js';
import { make as milletPour } from './millet-pour.js';
import { make as zoomOut } from './zoom-out.js';
import { make as polygonSqueeze } from './polygon-squeeze.js';
import { make as triangleFill } from './triangle-fill.js';
import { make as crownDip } from './crown-dip.js';
import { make as sandZoom } from './sand-zoom.js';
import { make as areaSplit } from './area-split.js';
import { make as threadEscape } from './thread-escape.js';
import { make as altSum } from './alt-sum.js';
import { make as tailFix } from './tail-fix.js';
import { make as verseDecode } from './verse-decode.js';
import { make as eclipse } from './eclipse.js';
import { make as leafBind } from './leaf-bind.js';
import { make as threadSnap } from './thread-snap.js';
import { make as coinSlide } from './coin-slide.js';
import { make as instantSpeed } from './instant-speed.js';
import { make as threadTear } from './thread-tear.js';
import { make as twoPaths } from './two-paths.js';
import { make as letterCount } from './letter-count.js';
import { make as boxFold } from './box-fold.js';
import { make as ghostVanish } from './ghost-vanish.js';
import { make as wallStack } from './wall-stack.js';
import { make as sineBeads } from './sine-beads.js';
import { make as nameCall } from './name-call.js';
import { make as coinFlip } from './coin-flip.js';
import { make as bridgeMap } from './bridge-map.js';
import { make as piggyBank } from './piggy-bank.js';
import { make as harmonicTower } from './harmonic-tower.js';
import { make as ratioScale } from './ratio-scale.js';
import { make as weighSums } from './weigh-sums.js';
import { make as drawerSeep } from './drawer-seep.js';
import { make as eggCrack } from './egg-crack.js';
import { make as pairRope } from './pair-rope.js';
import { make as envelopeName } from './envelope-name.js';
import { make as nearTarget } from './near-target.js';
import { make as promiseTarget } from './promise-target.js';
import { make as blinkSum } from './blink-sum.js';
import { make as waveStack } from './wave-stack.js';
import { make as sumJump } from './sum-jump.js';
import { make as chladniPlate } from './chladni-plate.js';
import { make as rowSwap } from './row-swap.js';
import { make as lineOrder } from './line-order.js';
import { make as twoPouch } from './two-pouch.js';
import { make as threadOrder } from './thread-order.js';
import { make as fineStrips } from './fine-strips.js';
import { make as curvedSpace } from './curved-space.js';
import { make as needleSignal } from './needle-signal.js';
import { make as fillSeats } from './fill-seats.js';
import { make as sawGrow } from './saw-grow.js';
import { make as lensZoom } from './lens-zoom.js';
import { make as tailBind } from './tail-bind.js';
import { make as bandNarrow } from './band-narrow.js';
import { make as edgeClear } from './edge-clear.js';
import { make as lineCut } from './line-cut.js';
import { make as twoRooms } from './two-rooms.js';
import { make as nightLamps } from './night-lamps.js';
import { make as chairPair } from './chair-pair.js';
import { make as evenPair } from './even-pair.js';
import { make as memoryFrames } from './memory-frames.js';
import { make as diagonal } from './diagonal.js';
import { make as lineSquare } from './line-square.js';
import { make as emptyChair } from './empty-chair.js';
import { make as allThreads } from './all-threads.js';
import { make as pointLength } from './point-length.js';

const MAKERS = { halving, 'arrow-stop': arrowStop, 'shadow-rub': shadowRub, 'shadow-rise': shadowRise, 'thread-join': threadJoin, 'road-trace': roadTrace, 'millet-pour': milletPour, 'zoom-out': zoomOut,
  'polygon-squeeze': polygonSqueeze, 'triangle-fill': triangleFill, 'crown-dip': crownDip, 'sand-zoom': sandZoom, 'area-split': areaSplit, 'thread-escape': threadEscape,
  'alt-sum': altSum, 'tail-fix': tailFix, 'verse-decode': verseDecode, eclipse, 'leaf-bind': leafBind, 'thread-snap': threadSnap,
  'coin-slide': coinSlide, 'instant-speed': instantSpeed, 'thread-tear': threadTear,
  'two-paths': twoPaths, 'letter-count': letterCount, 'box-fold': boxFold, 'ghost-vanish': ghostVanish,
  'wall-stack': wallStack, 'sine-beads': sineBeads, 'name-call': nameCall,
  'coin-flip': coinFlip, 'bridge-map': bridgeMap, 'piggy-bank': piggyBank,
  'harmonic-tower': harmonicTower, 'ratio-scale': ratioScale, 'weigh-sums': weighSums,
  'drawer-seep': drawerSeep, 'egg-crack': eggCrack, 'pair-rope': pairRope, 'envelope-name': envelopeName,
  'near-target': nearTarget, 'promise-target': promiseTarget, 'blink-sum': blinkSum,
  'wave-stack': waveStack, 'sum-jump': sumJump, 'chladni-plate': chladniPlate, 'row-swap': rowSwap,
  'line-order': lineOrder, 'two-pouch': twoPouch, 'thread-order': threadOrder,
  'fine-strips': fineStrips, 'curved-space': curvedSpace, 'needle-signal': needleSignal, 'fill-seats': fillSeats,
  'saw-grow': sawGrow, 'lens-zoom': lensZoom, 'tail-bind': tailBind,
  'band-narrow': bandNarrow, 'edge-clear': edgeClear, 'line-cut': lineCut,
  'two-rooms': twoRooms, 'night-lamps': nightLamps,
  'chair-pair': chairPair, 'even-pair': evenPair, 'memory-frames': memoryFrames, diagonal,
  'line-square': lineSquare, 'empty-chair': emptyChair, 'all-threads': allThreads, 'point-length': pointLength };

export const EVENTS = Object.fromEntries(Object.entries(MAKERS).map(([id, make]) => [id, { kind: EVENT_DEFS[id].kind, make }]));

// 좁은 화면(≤1023px)의 '카메라': 사건 그림마다 화면 가운데에 둘 그림 가로 위치(0~1)
export const EVENT_FOCUS = {
  'intro-3': 0.64, // 모래 사다리(그림 x 51~78%)
  'ev-arrow-sky': 0.5,
  'ev-shadow-atlas': 0.5, // 펼친 지도책(그림 x 35~65%)
  'ev-shadow-rise': 0.5, // 일어서는 그림자(가운데)
  'ev-thread-mend': 0.55, // 메달(50%)과 매듭에서 끊긴 금실(고리 38% ~ 오른쪽 끝)
  'ev-market-millet': 0.55, // 계산대 위 자루(x 56~73%)와 쏟은 더미(x 45~53%)
  'ev-boat-close': 0.5, // 「더 넓은 자리로」는 걸음마다 zoom-out.js가 옮긴다
  'ev-sand-circle': 0.5, // 모래판(가운데) — 금박 모양은 보이는 모래 위에 맞춰 얹는다(sand-board.js)
  'ev-crown-water': 0.5, // 물동이(그림 x 32~68%)
  'ev-sand-handful': 0.5, // 「더 넓게」는 걸음마다 sand-zoom이 옮긴다
  'ev-shadow-area': 0.5, // 그림자와 금빛 활꼴(x 29~70%)
  'ev-black-thread': 0.3, // 금빛 활꼴에서 출발 — 실이 날아가면 수평선(.72)으로 따라간다(thread-escape.js)
  'ev-road': 0.3, // 엘레아에서 출발 — 길을 그으면 .5 → .72로 따라간다(road-trace.js)
  'ev-thread-syracuse': 0.7, // 끊긴 금실(63%)과 셋째 메달(66~85%, 초상이 떠오름)
  'ev-alt-scale': 0.5, // 놋쇠 눈금판 — 추를 따라 alt-sum.js·tail-fix.js가 카메라(--cx)를 옮긴다(alt-scale.js camFor)
  'ev-verse-leaf': 0.5, // 야자잎 노래판(가운데) — 수 판은 판 위쪽 빈 자리(x 27~73%)
  'ev-eclipse-sky': 0.5, // 해(x 50%)와 달
  'ev-leaf-bundle': 0.6, // 흩어진 잎(x 4~56%)의 오른쪽 가와 새긴 판(x 57~88%)의 왼쪽 — 잎은 화면 안에서만 끈다(leaf-bind.js)
  'ev-thread-kerala': 0.78, // 끊긴 금실(71%)과 넷째 메달(75~91%, 마다바 초상이 떠오름)
  'ev-thread-sea': 0.72, // 케랄라 메달(81%)에서 출발 — 실이 서쪽으로 뻗으면 끊기는 곳(49%)으로 따라간다(thread-snap.js)
  'ev-road-kerala': 0.27, // 시라쿠사 탑에서 출발 — 길을 그으면 .55 → .8로 따라간다(road-trace.js)
  'ev-coin-table': 0.47, // 두 동전 더미(x 29~66%, 민 더미의 위 끝까지) — 장면에 〔그림〕이 없어 사건이 스스로 띄운다(stage.js)
  'ev-speed-board': 0.37, // 1초 지점의 공(x 36.6%) — 공이 구르면 instant-speed.js가 따라간다(camFor)
  'ev-two-paths': 0.5, // 두 길(카드 x 31~66%)과 꼭대기 금박 판(51%) — 카드는 폰 화면 안에서만 오른다(PATHS)
  'ev-letter-cards': 0.56, // 탁자의 빈 곳 — 흩어진 카드와 두 줄 봉인 칸(x 38~74%), 왼쪽 편지는 비켜 둔다(LETTER)
  'ev-tin-box': 0.5, // 작업대 가운데의 양철판·상자(x 38~62%)
  'ev-thread-torn': 0.5, // 가운데로 올라온 금실(x 49~51%)과 해어진 매듭 — 두 쪽은 양옆 메달 쪽으로 당겨진다
  'ev-ghost-calc': 0.5, // 책상 위 셈 카드 셋(x 36~64%)과 그 사이 뒤의 유령(x 43~57%)
  'ev-square-wall': 0.5, // 금테 '2' 아래 벽에 붙여 쌓는 네모 기둥(x 42.4~57.6%)
  'ev-sine-beads': 0.47, // 0(x 46.9%)을 가운데로 — ±3π(29.7~64.7%)와 양 끝 '…'(23.2·69.7%)까지 폰 화면에 들어온다
  'ev-name-gold': 0.5, // 가운데의 「이름 없는 합」과 그 앞 숫자 띠(x 26~74.5%)
  'ev-coin-egg': 0.5, // 빈 탁자 가운데 위의 동전(x 44~56%) — 알은 왼쪽 어둠으로 굴러 화면 밖으로 사라진다
  'ev-bridge-map': 0.45, // 걸음마다 bridge-map.js가 카메라를 옮긴다(BRIDGE_CAM: 섬 .38 → 동쪽 땅 .6 → 땅 넷 .575)
  'ev-piggy-bank': 0.27, // 저금통(x 10~24%)과 그 오른쪽 동전 더미(x 27.5~34.5%)·그 위 금박 '2.718…'
  'ev-thread-neva': 0.79, // 처진 실(x 74~83%)과 일곱째 메달(상트페테르부르크, x 83~94%, 오일러 초상이 떠오름)
  'ev-harmonic-tower': 0.53, // 벽돌 탑(x 38.3~62.3%)과 그 오른쪽 금박 띠(x 62.7~63.8%) — 폰에서는 '1/2보다 큼' 글자를 묶음 위에 얹는다(quest.css)
  'ev-ratio-scale': 0.515, // 두 접시의 카드(x 34.5~68.4%)와 가운데 바늘(받침점 x 51.1%)
  'ev-weigh-sums': 0.49, // 천칭 왼쪽 접시의 값표(x 33.8~46.8%)와 그 위 보스(x 38~60%)
  'ev-drawer': 0.47, // 닫힌 서랍(손잡이 x 50%)과 왼쪽 아래에서 기어 오는 그림자(x 25~60%) — 사건이 어둠이 스민 그림(ev-drawer-seep)을 겹쳐 번지게 한다(drawer-seep.js)
  'ev-egg-crack': 0.52, // 책상 가운데에 멈추는 알(x 44.6~59.5%) — 알은 오른쪽 책상 끝(그림 밖)에서 굴러 온다
  'ev-pair-rope': 0.515, // 가운데 '…' 카드(x 51.8%)와 그 아래 101 줄 · 위의 금박 5050 — 바깥 쌍의 카드(1·100, x 15·86%)는 폰 화면 밖이고 이름표가 그 수를 말한다
  'ev-envelope': 0.3, // 봉투(x 17.8~40.4%) — 둘째 누름부터 envelope-name.js가 편지(x 40~79%)로 옮긴다(ENVELOPE.cam)
  'ev-thread-gottingen': 0.72, // 일곱째 메달(x 60~66%)·처진 실(x 65~74%)·여덟째 괴팅겐 메달(x 72~85%, 가우스 초상이 떠오름)
  'ev-near-target': 0.5319, // 금박 점 1(x 50.1%)과 은박 점 2(x 56.3%)의 가운데 — 세 화살(꼬리 x 37.6%부터)과 '2까지' 이름표가 다 든다(near-target.js)
  'ev-promise-target': 0.499, // 1 둘레 가운데(PROMISE_CENTER x 49.9%) — 확대해도 가운데 고정, 원과 화살은 그 둘레
  'ev-blink-sum': 0.4896, // 막대의 1/2 자리(x 49%) — 막대 0~1(x 41.8~56.2%)과 원 셋·카드 둘이 다 든다
  'ev-wave-stack': 0.457, // 분필 톱니의 끊긴 곳(x 702px = 45.7%) — 좁은 화면은 톱니 칸을 이 둘레로 줄여 보인다(wave-stack.js)
  'ev-sum-jump': 0.5033, // 끊긴 곳(x 773px = 50.3%, x = π) — 좁은 화면은 칠판 칸을 이 둘레로 줄여 보인다(sum-jump.js)
  'ev-chladni': 0.508, // 사다리꼴 판 가운데(네 귀퉁이 평균 x 780.5px) — 판 전체(x 33.7~68.3%)가 든다
  'ev-row-swap': 0.5, // 책 노점 탁자 가운데 — 카드 묶음(줄 머리 + 앞 네 장)을 가운데로 모은다(row-swap.js)
  'ev-thread-paris': 0.77, // 여덟째 괴팅겐 메달(x 64~71%)·처진 실(x 70~78%)·아홉째 파리 메달(x 77~90%, 코시 초상이 떠오름)
  'ev-line-order': 0.5, // 하숙방 책상 가운데(CARD_ROWS.x) — 폰은 줄 머리와 줄마다 앞 석 장을 이 둘레로 모은다(line-order.js·thread-order.js)
  'ev-two-pouch': 0.5, // 눈금 줄의 0(x 49.7%) 곁 — 두 주머니와 짧게 읽은 눈금 위 두 더미(x 37.8~66.3%)가 다 든다(two-pouch.js)
  'ev-fine-strips': 0.527, // 곡선 가운데(x 0.5 → 그림 x 809px) — 폰은 그림판을 곡선 0~1(x 31~74.3%)이 다 들 만큼 줄인다(fine-strips.js, FINE_STRIPS.need)
  'ev-curved-space': 0.5, // 칠판 가운데 — 좁은 화면은 curved-space.js가 그림판을 키우고 카메라를 오른쪽 빈 칠판(CURVED_SPACE.narrow.focus .625)으로 옮겨 두 삼각형을 위아래로 쌓는다
  'ev-needle': 0.514, // 고리(x 789px)와 그 아래 바늘 — 흔들림 폭(±13°)이 가운데에 든다
  'ev-seats': 0.48, // 의자 여덟(x 19.5~76%)의 가운데 — 폰은 그림판을 의자가 다 들 만큼 줄인다(fill-seats.js, FILL_SEATS.need)
  'ev-thread-riemann': 0.84, // 아홉째 파리 메달(x 75~82%)·처진 실(x 82~89%)·열째 여름 괴팅겐 메달(x 86~94%, 리만 초상이 떠오름)
  'ev-saw-board': 0.5, // 강의실 칠판 가운데 — 폰은 곡선 한 바퀴를 그림 가로의 33%로 줄여 얹는다(SAW_GROW.live)
  'ev-lens-desk': 0.5, // 확대경은 늘 그림 한가운데 — 폰은 처음에 종이 위 동그라미(x 28%)를 비추고 첫 누름에 가운데로 옮긴다(lens-zoom.js)
  'ev-atlas-portraits': 0.5, // 나선 액자 열하나(x 31.2~70.1%)의 가운데 — 폰은 그림판을 다 들 만큼 줄인다(EDGE_CLEAR.fit)
  'ev-cut-line': 0.5, // 서재 책상 위 세로 자(x 50.1%)와 그 오른쪽에서 들어오는 칼
  'ev-two-rooms': 0.5, // 위아래 두 책상의 쪽지 여섯씩(x 33.6~66.4%) — 폰 폭 34.6% 안
  'ev-country-night': 0.5, // 창(x 39.8~61.1%)과 그 아래 책상 위 등불(50%)
  'ev-thread-berlin': 0.622, // 열째 여름 괴팅겐 메달(x 47~52%)·처진 실(x 52~63%)·열한째 베를린 메달(x 63~77%, 바이어슈트라스 초상이 떠오름)
  'ev-map-halle': 0.76, // 끝 지도: 할레(x 71.6%)·데데킨트의 점(76.6%)·베를린(79.8%)
  'ev-thread-twist': 0.7, // 해어진 두 가닥(x 55~68%)과 다섯째 메달(케임브리지) — 이으면 thread-join.js가 두 메달(x 68~96%, 뉴턴·라이프니츠 초상)로 .8까지 옮긴다
  'ev-chair-room': 0.5, // 문가(x 40~57%)의 손님 무리와 세로 두 줄의 의자(x 42.6~57.4%) — 34% 안(chair-pair.js, CHAIR_PAIR)
  'ev-number-cards': 0.5, // 빈 책상 가운데의 두 카드 기둥(x 43.4~56.6%) — 34% 안(even-pair.js, EVEN_PAIR)
  'ev-ledger': 0.5, // 장부의 여섯 칸 표(x 35.1~64.8%, 옮긴 그림) — 폰 화면 폭 안(diagonal.js, LEDGER)
  'ev-letters-desk': 0.5, // 흰 종이(x 36~69%) 위 세로 금실 선과 그 아래 정사각형(x 45.6~62.5%) — 34% 안(line-square.js, LINE_SQUARE)
  'ev-hall-rows': 0.5, // 강당 앞줄 의자 두 줄 넷씩(x 33.5~66.2%) — 34% 안(empty-chair.js, HALL_SEATS)
  'ev-map-all': 0.593, // 나선 액자(x 30.5~68.3%)와 맨 끝 빈 쪽(x 75.3~88.1%)의 가운데 — 폰은 그림판을 줄여 둘 다 든다(all-threads.js, ALL_THREADS.fit.need)
  'ev-measure-rule': 0.5, // 칠판 앞 세로 자(x 50.4%) — 정지 그림의 자 셋(x 38~62.8%)도 34% 안(point-length.js, POINT_LENGTH)
  'ev-thread-halle': 0.63, // 판단 11: 할레 메달이 가로 약 68%(x 64~73%)라 폰에서만 가운데를 오른쪽으로 — 열한째 베를린 메달(x 53~58%)·처진 실(x 58~65%)과 함께 든다
};
