// 「금실 잇기」(설계서 10.13 표 8, 장면 boss-retreat): ev-thread-mend 그림 속 금실(왼쪽 고리 → 메달 아래 매듭 → 오른쪽 끝)을 따라
// 금실 그림(fx-gold-thread)을 짧은 마디들로 잘라 얹는다(마디마다 2D translate·rotate·scale — 그림 속 실의 굽이를 그대로 따라감).
// 실은 매듭에서 끊겨 있다: 두 반쪽이 그림 속 실 위에서 매듭 쪽 끝을 거둬들여(그림 폭 약 11% 틈) 끝이 떨린다.
// 왼쪽 반쪽의 끊긴 끝에 손잡이(button.ev-handle)가 있어, 끌어서 오른쪽 반쪽 끝 가까이(그림 폭 6% 안)에 놓으면 잇는다('잇기' 단추도 같음).
// 이으면 600ms 동안 두 끝이 실을 따라 자라 매듭에서 만나고(join), 실이 한 번 환히 빛났다가 가라앉으며 메달(초상)이 1.2초 빛난 뒤 done.
// 그 뒤 금빛 겹은 옅게 남아 그림 속 실이 은은히 빛나는 모습만 남는다. 움직임은 2D 이동·회전·확대·밝기·잘라 보이기만.
// 그림마다 배치가 다르다(THREAD_LAYOUT[바로 앞 〔그림〕 id]): 1장 ev-thread-mend(제논 메달) · 2장 ev-thread-syracuse(메달 셋, 셋째 시라쿠사에 아르키메데스 초상) · 3장 ev-thread-kerala(메달 넷, 넷째 케랄라에 마다바 초상)
// · 4장 ev-thread-twist(메달 여섯 — 넷째 케랄라와 다섯째 케임브리지 사이에서 해어진 두 가닥이 꼬인 실 그림 fx-twist-thread로 한 실이 되고, 다섯째·여섯째 메달에 뉴턴·라이프니츠 초상이 함께 떠오른다).
// · 5장 ev-thread-neva(메달 일곱 — 여섯째 하노버에서 일곱째 상트페테르부르크로 늘어져 처진 실. 이으면 처진 실이 팽팽하게 당겨져 곧게 펴지고(taut),
//   일곱째 메달에 오일러 초상이 떠오른다. 펴진 뒤 그림 속 처진 실은 바로 위 빈 양피지를 옮겨 덮는다(같은 그림을 처진 실 모양 띠로 잘라 아래로 옮긴 조각)).
// · 6장 ev-thread-gottingen(메달 일곱 + 여덟째 괴팅겐 — 5장과 같은 틀: 처진 실이 팽팽하게 펴지고 여덟째 메달에 가우스 초상).
// · 7장 ev-thread-paris(메달 여덟 + 아홉째 파리 — 같은 틀: 괴팅겐에서 처진 실이 펴지고 아홉째 메달에 코시 초상).
// · 8장 ev-thread-riemann(열째 여름 괴팅겐, 리만) · 9장 ev-thread-berlin(열한째 베를린, 바이어슈트라스) — 같은 틀.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { portrait } from '../../data/people.js';
import { onDrag, animSet } from './drag.js';
import { fitWide } from './fine-strips.js';
import { band } from './thread-snap.js'; // 꺾은선을 따라 부풀린 띠(clip-path, 같은 1536×1024 그림 크기)

const W = 1536;
const H = 1024;
// 그림(1536×1024 px)마다의 배치 — 사진을 크게 보며 잼.
//   rope: 실의 중심선. left = 왼쪽 반쪽(끊긴 끝까지), right = 오른쪽 반쪽(끊긴 끝부터).
//   apart: 끊긴 모습에서 두 반쪽이 매듭 쪽 끝을 실을 따라 거둬들인 길이(그림 px).
//   medal: 이으면 빛나는 메달 둘레(가운데 x·y, 반지름). face: 메달 안에 떠오르는 초상(없으면 그림 속 초상이 그대로 빛남).
//   thick: 금실 빛 띠의 세로 배율(없으면 THICK).
//   holes: 실이 그림 속에서 메달 뒤로 지나가는 곳 — 금빛 겹을 이 동그라미 안에서는 감춘다(가운데 x·y, 반지름).
//   medal·face는 하나 또는 여럿(배열 — 여럿이 함께 빛난다). plate: 금실 그림 판(없으면 fx-gold-thread의 PLATE) — 실 마디로 잘라 쓰는 그림과 그 안의 가로 범위·가운데 선 높이.
//   tint: 메달 빛에 섞는 2D filter(없으면 밝기만).
//   seam: 이으면 두 반쪽이 매듭을 넘어 겹치는 길이(금실 그림 px, 없으면 0). rest: 이은 뒤 금빛 겹의 남는 밝기(없으면 REST). cam: 좁은 화면에서 이은 뒤 카메라(--cx)가 옮겨 갈 자리(없으면 그대로).
//   taut: 이은 뒤 처진 실이 곧게 펴지는 배치(5장) — { patch: 그림 속 처진 실을 덮을 띠(그림 px 꺾은선), half: 띠의 반 굵기(px), from: 덮을 양피지를 가져올 위쪽 거리(px) }.
//         펴짐 정도 --taut(0 → 1): 마디마다 처진 자리 → 두 끝을 잇는 곧은 줄 위 자리로(2D translate·rotate·scale을 calc로 섞음). 없으면 1~4장과 같다.
//   fit: 넓은 화면에서 대화 상자 위에 들 그림 세로 [y0, y1](9장, fitWide — 그림판을 옮기고 좁으면 줄이는 2D). 없으면 그림판을 건드리지 않는다.
export const THREAD_LAYOUT = {
  // 1장 boss-retreat: 왼쪽 고리 왼쪽 끝 → 위 굽이 → 매듭(제논 메달 아래) → 오른쪽 끝
  'ev-thread-mend': {
    rope: {
      left: [[583, 430], [627, 409], [693, 420], [740, 448], [772, 482]],
      right: [[792, 478], [840, 436], [907, 426], [960, 429], [1027, 449], [1093, 486], [1160, 514], [1227, 527], [1293, 529], [1360, 520], [1427, 505], [1493, 490], [1536, 473]],
    },
    apart: { left: 80, right: 100 },
    medal: { x: 767, y: 417, r: 74 },
  },
  // 2장 method-write: 메달 셋(바닷가 도시 · 숲과 신전 · 둥근 탑의 항구 도시)을 꿰는 금실 — 둘째와 셋째 사이 굽이 꼭대기에서 끊김
  'ev-thread-syracuse': {
    rope: {
      left: [[218, 495], [240, 497], [262, 500], [505, 503], [520, 508], [540, 519], [560, 524], [580, 525], [600, 519], [620, 508], [640, 499], [655, 503],
        [893, 501], [905, 499], [920, 503], [935, 495], [950, 488], [962, 487]],
      right: [[962, 487], [980, 491], [1000, 499], [1015, 503], [1028, 503], [1300, 502], [1310, 501], [1326, 497]],
    },
    apart: { left: 50, right: 50 },
    thick: 0.4, // 그림 속 실이 가늘다(약 14px)
    medal: { x: 1162, y: 486, r: 148 },
    face: { who: 'archimedes', x: 1162, y: 488, r: 132 },
    holes: [[385, 503, 113], [769, 502, 120], [1162, 486, 132]],
  },
  // 3장 leaf-bind: 메달 넷(바닷가 · 숲과 신전 · 둥근 탑의 항구 · 야자 물가)을 꿰는 금실 — 셋째(시라쿠사)와 넷째(케랄라) 사이 굽이에서 끊김.
  // 넷째 메달 안 풍경 위로 마다바의 초상이 떠오른다(가장 희미하던 초상이 빛을 되찾는다)
  'ev-thread-kerala': {
    rope: {
      left: [[50, 496], [70, 503], [90, 511], [115, 516], [135, 507], [150, 500], [269, 500], [392, 500], [395, 501], [417, 511], [440, 516], [457, 510], [472, 501],
        [600, 500], [720, 501], [742, 512], [762, 519], [785, 510], [805, 502], [933, 500], [1055, 500], [1077, 507], [1100, 516]],
      right: [[1100, 516], [1130, 511], [1147, 505], [1160, 501], [1277, 499], [1397, 501], [1415, 502], [1440, 514], [1462, 516], [1480, 507], [1500, 499], [1520, 501], [1536, 509]],
    },
    apart: { left: 45, right: 45 },
    thick: 0.45, // 그림 속 실이 가늘다(약 14px)
    medal: { x: 1280, y: 498, r: 128 },
    face: { who: 'madhava', x: 1280, y: 499, r: 112 },
    holes: [[269, 498, 118], [600, 498, 118], [933, 498, 118], [1280, 498, 118]],
  },
  // 4장 thread-twist: 메달 여섯(…야자 물가 · 케임브리지 · 하노버). 넷째(케랄라)와 다섯째(케임브리지) 사이의 짧은 실이 해어져 둘로 갈라져 있다
  // (그림 속 해어진 끝 x 948 · 965). 금빛 겹은 이 짧은 실에만 얹는다: 꼬인 실 그림(fx-twist-thread)의 가운데 토막(꼬임 결이 고른 x 440~840)을
  // 넷째 메달 오른쪽 가(852)부터 다섯째 메달 왼쪽 가(1048)까지 — 두 가닥이 서로를 찾아 떨다가 꼬이며 붙는다.
  // 이으면 다섯째·여섯째 메달이 함께 빛나고 뉴턴·라이프니츠의 초상이 떠오른다.
  'ev-thread-twist': {
    rope: {
      left: [[852, 455], [878, 457], [904, 459], [930, 461], [956, 463]],
      right: [[956, 463], [978, 462], [1000, 460], [1024, 457], [1048, 453]],
    },
    apart: { left: 40, right: 40 },
    plate: { art: 'fx-twist-thread', x0: 440, x1: 840, y: 478 },
    thick: 0.3, // 꼬인 실 그림의 빛 띠(약 130px)를 그림 속 밧줄 굵기(약 14px)에 살짝 번질 만큼
    seam: 30, // 그림 속 해어진 틈(약 17px) 위에서 이은 실이 끊겨 보이지 않게
    rest: 0.85, // 그림 속 실은 해어진 채 벌어져 있다 — 이은 뒤에도 꼬인 실이 또렷이 남아 틈을 잇는다
    cam: 0.8, // 좁은 화면: 이으면 카메라가 해어진 틈(.7)에서 두 메달(x 68~96%)로 옮겨 간다
    medal: [{ x: 1148, y: 449, r: 104 }, { x: 1362, y: 452, r: 108 }],
    face: [{ who: 'newton', x: 1148, y: 450, r: 90 }, { who: 'leibniz', x: 1362, y: 452, r: 94 }],
  },
  // 5장 thread-name: 메달 일곱(…케임브리지 · 하노버 · 상트페테르부르크). 여섯째(하노버) 오른쪽 가(1140, 480)에서 늘어진 실이 아래로 처졌다가
  // (가장 낮은 곳 1202, 534) 일곱째(상트페테르부르크, 아직 옅은 메달) 왼쪽 가(1269, 493)에 닿는다. 금빛 겹은 이 처진 실에만 얹고, 가장 낮은 곳에서 끊는다.
  // 이으면 실이 팽팽하게 당겨져 두 메달 사이 곧은 줄이 되고, 일곱째 메달이 빛나며 오일러 초상이 떠오른다.
  'ev-thread-neva': {
    rope: {
      left: [[1140, 480], [1152, 494], [1167, 512], [1183, 527], [1202, 534]],
      right: [[1202, 534], [1221, 528], [1240, 515], [1256, 502], [1269, 493]],
    },
    apart: { left: 34, right: 34 },
    thick: 0.7, // 그림 속 꼬인 실(약 14px)에 살짝 번질 만큼 — 이 배치는 금빛을 겹치지 않고 그대로 얹는다(quest.css, 덮인 실 대신 또렷한 금실)
    rest: 0.95, // 펴진 뒤에는 그림 속 실이 덮여 금빛 겹이 곧 실이다 — 또렷이 남는다
    // 처진 실과 그 아래 그림자(약 12px 아래)를 함께 덮는 띠. 가장자리는 넓은 띠부터 옅게 겹쳐 녹인다(feather).
    taut: { patch: [[1148, 496], [1167, 518], [1183, 533], [1202, 541], [1221, 535], [1240, 522], [1259, 506]], half: [30, 25, 20], from: 64 },
    medal: { x: 1359, y: 496, r: 92 },
    face: { who: 'euler', x: 1359, y: 496, r: 84 },
  },
  // 6장 thread-drawer: 펼친 책 위 메달 일곱(…하노버 · 상트페테르부르크)과 아직 옅은 여덟째 괴팅겐 메달(가운데 1213, 367 — 바깥 장식 고리 왼쪽 가 약 1118).
  // 일곱째 메달 오른쪽 가(1002, 328)에서 실이 크게 처졌다가(가장 낮은 곳 1077, 400) 여덟째 메달 안쪽 그림 가(1141, 377)에 닿는다 — 키운 사진에서 잼.
  // 5장과 같은 틀: 처진 실에만 금빛을 얹고 가장 낮은 곳에서 끊는다. 이으면 팽팽하게 펴지고 여덟째 메달이 빛나며 가우스 초상이 떠오른다.
  // 그림 속 처진 실은 바로 위(70px) 빈 양피지로 덮는다 — 덮개는 메달 바깥 고리(x 1118~) 앞에서 멈춘다.
  'ev-thread-gottingen': {
    rope: {
      left: [[1002, 328], [1012, 328], [1023, 332], [1033, 343], [1040, 360], [1050, 383], [1060, 395], [1077, 400]],
      right: [[1077, 400], [1092, 397], [1103, 385], [1117, 377], [1133, 375], [1141, 377]],
    },
    apart: { left: 30, right: 30 },
    thick: 0.55, // 그림 속 꼬인 실(약 10px)에 살짝 번질 만큼
    rest: 0.95,
    taut: { patch: [[1012, 331], [1023, 335], [1033, 346], [1040, 362], [1050, 385], [1060, 398], [1077, 403], [1092, 400], [1103, 389], [1114, 380]], half: [24, 19, 14], from: 70 },
    medal: { x: 1213, y: 367, r: 96 },
    face: { who: 'gauss', x: 1213, y: 367, r: 82 },
  },
  // 7장 thread-lecture: 펼친 책 위 메달 여덟(…상트페테르부르크 · 괴팅겐)과 아직 먹선으로만 그린 아홉째 파리 메달(가운데 1282, 414 — 옅은 테두리 지름 약 211×222px).
  // 여덟째 괴팅겐 메달(가운데 1037, 427, 반지름 약 48) 오른쪽 가(1080, 438)에서 실이 처졌다가(가장 낮은 곳 1133, 488) 아홉째 테두리 안(1203, 460)에서 끝난다 — 세 배로 키운 사진에서 잼.
  // 6장과 같은 틀: 처진 실에만 금빛을 얹고 가장 낮은 곳에서 끊는다. 이으면 팽팽하게 펴지고 아홉째 메달이 빛나며 코시 초상이 떠오른다.
  // 그림 속 처진 실은 바로 위(70px) 빈 양피지로 덮는다.
  'ev-thread-paris': {
    rope: {
      left: [[1080, 438], [1092, 448], [1103, 466], [1117, 481], [1133, 488]],
      right: [[1133, 488], [1150, 487], [1167, 480], [1183, 469], [1203, 460]],
    },
    apart: { left: 28, right: 28 },
    thick: 0.55,
    rest: 0.95,
    taut: { patch: [[1088, 446], [1100, 461], [1114, 479], [1133, 492], [1150, 491], [1167, 484], [1183, 473], [1198, 465]], half: [22, 17, 12], from: 70 },
    medal: { x: 1282, y: 414, r: 108 },
    face: { who: 'cauchy', x: 1282, y: 414, r: 94 },
  },
  // 8장 zeta-1859: 펼친 책 위 메달 아홉(…괴팅겐 · 파리)과 아직 옅은 열째 여름 괴팅겐 메달(가운데 1385, 474 — 옅은 테두리 지름 약 134×126px).
  // 아홉째 파리 메달(가운데 1211, 466, 반지름 약 53) 오른쪽 구슬(1266, 466)에서 실이 크게 처졌다가(가장 낮은 곳 1323~1340, 553) 열째 테두리 왼쪽 아래 구슬(1373, 537)에서 끝난다 — 세 배로 키운 사진에서 잼.
  // 7장과 같은 틀: 처진 실에만 금빛을 얹고 가장 낮은 곳에서 끊는다. 이으면 팽팽하게 펴지고 열째 메달이 빛나며 리만 초상이 떠오른다.
  // 처진 실 아래(60px)는 빈 양피지(책 아래 가장자리 약 640px까지) — 덮개가 그 양피지를 옮겨 그림 속 처진 실을 덮는다.
  'ev-thread-riemann': {
    rope: {
      left: [[1266, 466], [1273, 473], [1277, 490], [1283, 512], [1293, 533], [1307, 547], [1323, 553]],
      right: [[1323, 553], [1340, 553], [1357, 545], [1373, 537]],
    },
    apart: { left: 28, right: 28 },
    thick: 0.55,
    rest: 0.95,
    taut: { patch: [[1274, 478], [1278, 492], [1284, 513], [1294, 534], [1307, 548], [1323, 555], [1340, 555], [1357, 547], [1366, 541]], half: [20, 15, 11], from: 60 },
    medal: { x: 1385, y: 474, r: 66 },
    face: { who: 'riemann', x: 1385, y: 474, r: 56 },
  },
  // 9장 door-open: 펼친 책 위 메달 열(…파리 · 여름 괴팅겐)과 아직 옅은 열한째 베를린 메달(가운데 1075, 648 — 옅은 테두리 반지름 약 109).
  // 열째 메달(가운데 764, 636) 오른쪽 가(806, 637)에서 실이 크게 처졌다가(가장 낮은 곳 902, 714) 열한째 테두리 왼쪽(967, 657)에서 끝난다 — 세 배로 키운 사진에서 잼.
  // 8장과 같은 틀. 처진 실 아래(64px)는 빈 양피지 — 덮개가 그 양피지를 옮겨 그림 속 처진 실을 덮는다(책 가운데 골 x 815~822는 건드리지 않게 그 오른쪽부터).
  'ev-thread-berlin': {
    rope: {
      left: [[806, 637], [823, 639], [833, 645], [843, 654], [853, 670], [863, 684], [873, 698], [883, 708], [893, 713], [902, 714]],
      right: [[902, 714], [913, 712], [923, 705], [933, 694], [942, 682], [950, 669], [960, 661], [967, 657]],
    },
    apart: { left: 28, right: 28 },
    thick: 0.5,
    rest: 0.95,
    // 넓은 화면: 메달(세로 .525~.74)이 그림 아래쪽이라 '잇기' 단추(대화 상자 위 약 70px)에 가렸다 — 이 세로 가운데(.545)를 빈 곳 가운데로 올려 메달 아래 끝·손잡이가 단추 위에 선다
    fit: [0.3, 0.79],
    taut: { patch: [[826, 643], [835, 650], [844, 660], [853, 673], [863, 688], [873, 701], [883, 711], [893, 716], [902, 717], [913, 715], [923, 708], [933, 697], [942, 685], [950, 673], [960, 665]], half: [20, 15, 11], from: 64 },
    medal: { x: 1075, y: 648, r: 110 },
    face: { who: 'weierstrass', x: 1075, y: 648, r: 98 },
    tint: 'brightness(.76) sepia(1) saturate(1.5) hue-rotate(-8deg)', // 옅은 잿빛 메달을 그대로 밝히면 연둣빛이 돈다 — 먼저 낮추고 갈색으로 데운 뒤 밝힌다(밝은 채로 sepia를 걸면 빨강·초록이 함께 넘쳐 누른빛이 된다)
  },
  // 10장 all-glow: 펼친 책 위 작은 메달 열하나(…베를린)와 연필 밑그림 같은 열두째 할레 메달(가운데 1050, 621 — 반지름 약 65, 가로 약 68%).
  // 열한째 베를린 메달(가운데 850, 625 · 반지름 약 40) 오른쪽 아래(890, 630)에서 실이 처졌다가(가장 낮은 곳 948, 677) 할레 메달 왼쪽(993, 641)에서 끝난다 — 세 배로 키운 사진에서 잼(docs/확인/10장-그림-잰값.md).
  // 9장과 같은 틀(처진 실이 펴지고 메달이 빛나며 칸토어 초상이 떠오른다). 처진 실 위 64px는 빈 양피지 — 덮개가 그것을 옮겨 그림 속 처진 실을 덮는다.
  // 판단 11: 할레 메달이 오른쪽이라 폰에서만 카메라(index.js EVENT_FOCUS 'ev-thread-halle')를 오른쪽으로 옮긴다(그림은 옮기지 않음).
  'ev-thread-halle': {
    rope: {
      left: [[890, 630], [900, 637], [910, 647], [920, 661], [930, 671], [940, 676], [948, 677]],
      right: [[948, 677], [960, 675], [970, 670], [980, 662], [988, 651], [993, 641]],
    },
    apart: { left: 28, right: 28 },
    thick: 0.5,
    rest: 0.95,
    fit: [0.3, 0.79], // 넓은 화면: 메달(세로 .54~.67)이 '잇기' 단추 위에 들게(9장 ev-thread-berlin과 같은 맞춤)
    taut: { patch: [[898, 637], [908, 646], [918, 659], [928, 670], [938, 676], [948, 679], [960, 677], [970, 672], [980, 664], [986, 655]], half: [20, 15, 11], from: 64 },
    medal: { x: 1050, y: 621, r: 66 },
    face: { who: 'cantor', x: 1050, y: 621, r: 58 },
    tint: 'brightness(.76) sepia(1) saturate(1.5) hue-rotate(-8deg)', // 연필 밑그림(옅은 잿빛) 메달 — 9장 베를린 메달과 같은 데움
  },
};
// 1장 값(예전 이름 그대로)
export const ROPE = THREAD_LAYOUT['ev-thread-mend'].rope;
// 금실 그림 판: 실은 가로 34~1468px, 가운데 선 높이 471px(굵은 빛 약 26px). 왼쪽 끝의 가늘어지는 부분(~120px)은 쓰지 않는다
// (왼쪽 반쪽이 고리 위에서 또렷하게) — 오른쪽 끝의 가늘어짐은 그림 오른쪽 가장자리 밖으로 나간다.
const PLATE = { art: 'fx-gold-thread', x0: 120, x1: 1468, y: 471 };
const PLATE_GOLD = PLATE;
const THICK = 0.55; // 세로 배율 — 빛 띠가 그림 속 밧줄 굵기(약 22px)에 살짝 번질 만큼
// 끊긴 모습: 두 반쪽이 매듭 쪽 끝을 실을 따라 거둬들인 길이(그림 px) — 1장은 틈 약 그림 폭 11%
export const APART = THREAD_LAYOUT['ev-thread-mend'].apart;
export const SNAP = 6; // 놓으면 잇는 거리(그림 폭 %)
// 메달 둘레(그림 %): 1장은 제논 초상 — 가운데 (767,417), 반지름 약 74px
const medalPct = (m) => ({ x: m.x / 15.36, y: m.y / 10.24, rx: m.r / 15.36, ry: m.r / 10.24 });
export const MEDAL = medalPct(THREAD_LAYOUT['ev-thread-mend'].medal);
const list = (v) => (v == null ? [] : [].concat(v));
const JOIN_MS = 600;
const GLOW_MS = 1200;
const TAUT_MS = 900; // 5장: 이은 뒤 처진 실이 팽팽하게 펴지는 시간
const REST_DIM = 0.3; // 이은 뒤 금빛 겹의 남는 밝기(그림 속 실이 은은히 빛남)
const DIM = 'brightness(.7) saturate(.85)'; // 실이 끊긴 동안 지도는 식어 있다

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const pct = (v, of) => `${((v / of) * 100).toFixed(3)}%`;
const pathLen = (pts) => pts.slice(1).reduce((m, p, i) => m + len(pts[i], p), 0);
// 꺾은선 위, 시작에서 d만큼 간 점(그림 px)
function along(pts, d) {
  for (let i = 0; i < pts.length - 1; i++) {
    const l = len(pts[i], pts[i + 1]);
    if (d <= l || i === pts.length - 2) {
      const t = Math.max(0, Math.min(1, d / (l || 1)));
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
    }
    d -= l;
  }
  return pts[0];
}

export function make({ stage, artId = 'ev-thread-mend', T, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const pic = THREAD_LAYOUT[artId] ? artId : 'ev-thread-mend';
  const { rope: ROPE, apart: APART, holes, thick = THICK, plate: PLATE = PLATE_GOLD, rest: REST = REST_DIM, cam, seam = 0, taut, tint = '', fit } = THREAD_LAYOUT[pic];
  const wide = fit ? fitWide(stage, fit) : null;
  const medals = list(THREAD_LAYOUT[pic].medal).map(medalPct);
  const faces = list(THREAD_LAYOUT[pic].face);
  const lenL = pathLen(ROPE.left);
  const s = (lenL + pathLen(ROPE.right)) / (PLATE.x1 - PLATE.x0); // 금실 그림 px → 그림 px
  const uKnot = PLATE.x0 + lenL / s; // 매듭 자리(금실 그림 가로 px)
  // 끊긴 끝(금실 그림 가로 %, --j에 따라 움직임): 왼쪽 반쪽은 이 앞까지, 오른쪽 반쪽은 이 뒤부터 보인다
  // seam(금실 그림 px): 이어지면(--j = 1) 두 반쪽이 매듭을 이만큼 넘어 겹친다 — 끊긴 끝의 부드러운 끝이 매듭에서 옅어지지 않게(그림 속 실에 틈이 있는 배치)
  const over = seam ? ` + ${pct(seam, W)} * var(--j)` : '';
  const cutL = `calc(${pct(uKnot, W)} - ${pct(APART.left / s, W)} * (1 - var(--j))${over})`;
  const cutR = `calc(${pct(uKnot, W)} + ${pct(APART.right / s, W)} * (1 - var(--j))${over.replace('+', '-')})`;
  const fade = '1.4%'; // 끊긴 끝의 부드러운 끝(금실 그림 폭 %)
  let u = PLATE.x0; // 지금까지 쓴 금실 그림 가로 자리(px)
  // 5장(taut): 실 위 점마다 팽팽해졌을 때의 자리 = 두 끝을 잇는 곧은 줄 위, 실을 따라 간 길이의 비율대로
  const tautOf = (() => {
    if (!taut) return null;
    const all = [...ROPE.left, ...ROPE.right.slice(1)];
    const total = pathLen(all);
    const [a, b] = [all[0], all.at(-1)];
    let acc = 0;
    const at = all.map((p, i) => { if (i) acc += len(all[i - 1], p); const f = acc / total; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; });
    return { left: at.slice(0, ROPE.left.length), right: at.slice(ROPE.left.length - 1) };
  })();
  const mix = (v0, v1, unit = '') => (Math.abs(v1 - v0) < 1e-4 ? `${v0.toFixed(4)}${unit}` : `calc(${v0.toFixed(4)}${unit} + ${(v1 - v0).toFixed(4)}${unit} * var(--taut))`);

  // 한 반쪽 = 마디 img들. 마디 i는 금실 그림의 [u, u + 길이/s] 조각을 점 i → i+1 위에 놓는다(이웃 마디와 조금 겹쳐 이음매를 녹임).
  // 마디의 잘라 보이기(mask)는 금실 그림의 가로 자리 = 실을 따라 간 길이라서, 끊긴 끝도 실을 따라 줄었다 자란다.
  function half(pts, side) {
    const g = el('div', { class: `tj-half ${side}` });
    const tp = tautOf?.[side === 'l' ? 'left' : 'right'];
    const cut = side === 'l'
      ? `linear-gradient(90deg, #000 calc(${cutL} - ${fade}), transparent ${cutL})`
      : `linear-gradient(90deg, transparent ${cutR}, #000 calc(${cutR} + ${fade}))`;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const u0 = u;
      const u1 = u + len(a, b) / s;
      u = u1;
      const img = el('img', { class: 'tj-seg', src: artUrl(PLATE.art), alt: '', decoding: 'async', draggable: 'false' });
      const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
      if (tp) {
        // 처진 자리(--taut 0) → 곧은 줄 위 자리(--taut 1): 시작점·각도·가로 배율을 섞는다(이웃 마디와 겹침이 이음매를 덮는다)
        const [ta, tb] = [tp[i], tp[i + 1]];
        const tang = (Math.atan2(tb[1] - ta[1], tb[0] - ta[0]) * 180) / Math.PI;
        const ts = len(ta, tb) / (u1 - u0);
        img.style.transform = `translate(${mix((a[0] / W) * 100, (ta[0] / W) * 100, '%')}, ${mix((a[1] / H) * 100, (ta[1] / H) * 100, '%')}) rotate(${mix(ang, tang, 'deg')}) scale(${mix(s, ts)}, ${(s * thick).toFixed(4)}) translate(${pct(-u0, W)}, ${pct(-PLATE.y, H)})`;
      } else img.style.transform = `translate(${pct(a[0], W)}, ${pct(a[1], H)}) rotate(${ang.toFixed(2)}deg) scale(${s.toFixed(4)}, ${(s * thick).toFixed(4)}) translate(${pct(-u0, W)}, ${pct(-PLATE.y, H)})`;
      const ov = 8; // 이음매 겹침(금실 그림 px)
      // 매듭 쪽 끝 마디(왼쪽 반쪽의 마지막·오른쪽 반쪽의 첫 마디)는 seam만큼 매듭 너머까지 보일 수 있다
      const p0 = (((u0 - (i ? ov : side === 'r' ? seam : 0)) / W) * 100).toFixed(2);
      const p1 = (((u1 + (i < pts.length - 2 ? ov : side === 'l' ? seam : 0)) / W) * 100).toFixed(2);
      const m = `linear-gradient(90deg, transparent ${p0}%, #000 calc(${p0}% + .5%), #000 calc(${p1}% - .5%), transparent ${p1}%), ${cut}`;
      img.style.webkitMaskImage = m;
      img.style.maskImage = m;
      img.style.webkitMaskComposite = 'source-in';
      img.style.maskComposite = 'intersect';
      g.append(img);
    }
    return g;
  }
  const strand = el('div', { class: 'tj-strand' }, half(ROPE.left, 'l'), half(ROPE.right, 'r'));
  // 실이 메달 뒤로 지나가는 곳: 동그라미 안의 금빛 겹을 감춘다(가장자리는 부드럽게)
  if (holes) {
    const m = holes.map(([x, y, r]) => `radial-gradient(${pct(r, W)} ${pct(r, H)} at ${pct(x, W)} ${pct(y, H)}, transparent 94%, #000 100%)`).join(', ');
    strand.style.webkitMaskImage = m;
    strand.style.maskImage = m;
    strand.style.webkitMaskComposite = 'source-in';
    strand.style.maskComposite = 'intersect';
  }
  // 메달의 빛 = 같은 그림을 밝게 해 메달 둘레대로 잘라 보인 것(메달마다 하나)
  const glows = medals.map((M) => {
    const g = el('img', { class: 'tj-glow', src: artUrl(pic), alt: '', decoding: 'async', draggable: 'false' });
    g.style.clipPath = `ellipse(${M.rx.toFixed(2)}% ${M.ry.toFixed(2)}% at ${M.x.toFixed(2)}% ${M.y.toFixed(2)}%)`;
    return g;
  });
  // 메달 안에 떠오르는 초상(그린 초상화를 동그랗게 잘라 보임)
  const faceImgs = faces.map((f) => {
    const img = el('img', { class: 'tj-face', src: portrait(f.who, 320), alt: '', decoding: 'async', draggable: 'false', 'data-who': f.who });
    Object.assign(img.style, { left: pct(f.x - f.r, W), top: pct(f.y - f.r, H), width: pct(2 * f.r, W), height: pct(2 * f.r, H) });
    return img;
  });
  const handle = el('button', { class: 'ev-handle tj-handle', type: 'button', tabindex: '-1', 'aria-label': T.hint });
  // 5장(taut): 펴진 뒤 그림 속 처진 실을 덮는 조각 — 같은 그림을 처진 실 모양 띠로 자르고, 그 안에는 바로 위(from px) 빈 양피지가 보이게 아래로 옮긴다
  const patches = taut ? list(taut.half).map((h, i, all) => {
    const p = el('div', { class: 'tj-patch' }, el('img', { src: artUrl(pic), alt: '', decoding: 'async', draggable: 'false' }));
    p.style.clipPath = `polygon(${band(taut.patch, h)})`;
    p.style.setProperty('--o', String(((i + 1) / all.length) ** 0.8));
    p.firstChild.style.translate = `0 ${pct(-taut.from, H)}`;
    return p;
  }) : [];
  const node = el('div', { class: 'ev-layer ev-thread', 'data-art': pic }, ...patches, strand, ...glows, ...faceImgs, handle);
  node.style.setProperty('--j', '0');
  if (tint) node.style.setProperty('--tint', tint);
  if (taut) { node.style.setProperty('--taut', '0'); node.dataset.taut = '0'; }
  const art = stage.querySelector(':scope > .art');
  const cx0 = stage.style.getPropertyValue('--cx'); // 사건 전의 카메라(그림이 남으면 destroy가 되돌린다)
  // 좁은 화면 카메라를 이은 뒤의 자리로(cam이 있는 배치만)
  function moveCam(animate) {
    if (cam == null) return;
    const from = Number(cx0 || getComputedStyle(stage).getPropertyValue('--cx')) || cam;
    stage.style.setProperty('--cx', String(cam));
    if (animate && !reduced && from !== cam) anims.add(stage.animate([{ '--cx': from }, { '--cx': cam }], { duration: JOIN_MS + GLOW_MS, easing: 'cubic-bezier(.4,0,.2,1)' }));
  }
  const anims = animSet();
  let j = 0; // 0 = 끊김, 1 = 이어짐
  let joined = false;

  const toPct = (p) => ({ x: (p[0] / W) * 100, y: (p[1] / H) * 100 });
  // 끊긴 끝이 j만큼 자랐을 때의 그림 % 자리(실 위)
  const leftEnd = (jj) => toPct(along(ROPE.left, lenL - APART.left * (1 - jj)));
  const target = toPct(along(ROPE.right, APART.right));
  node.dataset.target = `${target.x.toFixed(2)},${target.y.toFixed(2)}`;

  function setJ(v) {
    j = Math.max(0, Math.min(1, v));
    node.style.setProperty('--j', j.toFixed(4));
    const p = leftEnd(j);
    handle.style.left = `${p.x}%`;
    handle.style.top = `${p.y}%`;
  }
  setJ(0);

  function brighten() {
    if (!art) return;
    art.style.filter = '';
    if (!reduced) anims.add(art.animate([{ filter: DIM }, { filter: 'brightness(1) saturate(1)' }], { duration: JOIN_MS + 400, easing: 'ease-out' }));
  }
  // 5장: 실이 팽팽하게 펴진 모습(--taut 1)
  function pull() {
    if (!taut) return;
    node.style.setProperty('--taut', '1');
    node.dataset.taut = '1';
  }
  function rest() {
    strand.style.opacity = String(REST);
    node.classList.add('glowing');
  }

  function join() {
    if (joined) return;
    joined = true;
    wide?.calm(false);
    node.classList.add('joined');
    handle.hidden = true;
    sfx('join');
    const fromJ = j;
    setJ(1);
    brighten();
    moveCam(true);
    if (reduced) { pull(); rest(); done(); return; }
    const a = anims.add(node.animate([{ '--j': fromJ }, { '--j': 1 }], { duration: JOIN_MS * (1 - fromJ * 0.5), easing: 'cubic-bezier(.3,.8,.3,1)' }));
    // 5장: 두 끝이 만난 뒤 처진 실이 팽팽하게 펴진다(--taut 0 → 1)
    const joinedThen = taut ? a.finished.then(() => {
      if (!node.isConnected) return undefined;
      pull();
      return anims.add(node.animate([{ '--taut': 0 }, { '--taut': 1 }], { duration: TAUT_MS, easing: 'cubic-bezier(.5,0,.2,1.15)' })).finished;
    }) : a.finished;
    joinedThen.then(() => {
      if (!node.isConnected) return;
      rest();
      // 이어진 실이 한 번 환히 빛났다가 그림 속 실 위로 가라앉고, 메달이 빛난다
      anims.add(strand.animate([{ opacity: 1, filter: 'brightness(1.25)' }, { opacity: REST, filter: 'brightness(1)' }], { duration: GLOW_MS + 600, easing: 'ease-out' }));
      const gs = glows.map((glow) => anims.add(glow.animate([
        { opacity: 0, filter: `${tint} brightness(1)`.trim() },
        { opacity: 1, filter: `${tint} brightness(1.7)`.trim(), offset: 0.4 },
        { opacity: 0.85, filter: `${tint} brightness(1.35)`.trim() },
      ], { duration: GLOW_MS, easing: 'ease-in-out' })));
      for (const f of faceImgs) anims.add(f.animate([{ opacity: 0 }, { opacity: 0.9 }], { duration: GLOW_MS, easing: 'ease-out' }));
      gs[0].finished.then(() => { if (node.isConnected) done(); }, () => {});
    }, () => {});
  }

  if (art) art.style.filter = DIM;
  say(T.hint);

  return {
    node,
    label: () => T.act,
    act() { join(); },
    // 끌기: 손잡이를 끌면 두 반쪽이 다가오고(--j), 다른 반쪽 끝 6% 안에 놓으면 잇는다. 아니면 제자리로 돌아간다.
    drag(onUnit) {
      let start = null;
      let moved = false;
      handle.addEventListener('click', (e) => { e.stopPropagation(); if (!moved && !joined) onUnit(); moved = false; });
      onDrag(handle, stage, {
        start(p) { start = p; moved = false; handle.classList.add('held'); },
        move(p) {
          if (!start || joined) return;
          const a = leftEnd(0);
          const vx = target.x - a.x;
          const vy = ((target.y - a.y) * H) / W;
          const px = p.x - a.x;
          const py = ((p.y - a.y) * H) / W;
          if (Math.hypot(p.cx - start.cx, p.cy - start.cy) > 4) moved = true;
          setJ((px * vx + py * vy) / (vx * vx + vy * vy || 1));
        },
        end(p, cancelled) {
          handle.classList.remove('held');
          if (!start || joined) return;
          start = null;
          const dist = Math.hypot(p.x - target.x, ((p.y - target.y) * H) / W);
          if (!cancelled && moved && dist <= SNAP && j >= 0.5) { onUnit(); return; }
          const back = j;
          setJ(0);
          if (!reduced && back > 0) anims.add(node.animate([{ '--j': back }, { '--j': 0 }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
        },
      });
    },
    finish() { anims.cancel(); wide?.calm(true); joined = true; node.classList.add('joined'); handle.hidden = true; setJ(1); pull(); rest(); moveCam(false); if (art) art.style.filter = ''; },
    pause() { anims.pause(); wide?.calm(true); },
    resume() { anims.resume(); wide?.calm(false); },
    destroy() {
      anims.cancel();
      if (art) art.style.filter = '';
      node.remove();
      wide?.undo();
      // 카메라를 사건 전 자리로 — 단, 그림이 닫히며 옅어지는 중(.off)이면 그대로 둔다(thread-snap.js와 같음)
      if (cam != null && !stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
    },
  };
}
