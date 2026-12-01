// 시간 지도: 첫 장 「무한과 극한」(MATHESIS THREADS 'infinity')의 15명 = 칸 15개, 그리고 이야기 줄기 밖의 칸 셋
// — 6장 괴팅겐(가우스)·7장 디리클레 징검다리·8장 괴팅겐(리만) — 모두 18칸(설계서 10.16).
// 도시 10칸(큰 장면) + 징검다리 8칸. 좌표는 1000×1000 판 위의 완만한 나선(안쪽이 옛날). 칸 차례(nodes 순서)가 곧 나선 길이다.
// 라이프니츠는 케임브리지·하노버 장면에서 함께 만나는 사람이라 도시 바로 옆의 징검다리 칸으로 두고 `with`로 그 도시를 가리킨다.
// 옛 '파리·베를린' 칸(바이어슈트라스 징검다리 포함)은 6장 Task 1에서 7장 파리(코시)·베를린(바이어슈트라스) 두 도시로 나눴다(설계서 10.16).
// 7장 Task 1: 8장 괴팅겐(리만) 칸은 옛 괴팅겐(가우스) 칸 곁에 둘 자리가 없어(판 위 끝, 보기 범위 y 130부터) 나선을 따라
// 파리와 베를린 사이에 두고, 디리클레 징검다리는 파리와 그 칸 사이에 둔다('괴팅겐 곁 새 점'은 par-ending의 ev-map-riemann 그림이 보여 준다).
//
// edges: [a, b, kind, 설명, src]
//   kind 't' = 사제, 'i' = 영향 — MATHESIS data.js PEOPLE의 `p`에 적힌 관계와 설명 그대로(src 'p').
//   이야기 줄기 순서로만 이어지고 `p`에 직접 관계가 없는 길은 src 'thread'이며,
//   설명은 THREADS 단계 이름에서 가져온다(실제 사제·영향 관계를 주장하지 않음). THREADS 밖의 사람(디리클레)의 'thread' 길은
//   대본의 이야기 줄기 문구('파리 유학(1822~1825)')를 쓴다 — data.js에 디리클레–코시 관계는 없고 디리클레–푸리에 교류만 있다.

export const MAP = {
  thread: 'infinity',
  nodes: [
    { id: 'elea', kind: 'city', name: '엘레아', person: 'zeno', era: '기원전 5세기', x: 525, y: 435, open: true },
    { id: 'eudoxus', kind: 'stone', person: 'eudoxus', era: '기원전 4세기', x: 581, y: 447, lab: 'u', openWhen: ['ending'], scene: { city: 'syracuse', id: 'eudoxus', place: null, art: 'ev-academy' } },
    { id: 'syracuse', kind: 'city', name: '시라쿠사', person: 'archimedes', era: '기원전 3세기', x: 624, y: 505, openWhen: ['ending', 'eudoxus'] },
    { id: 'sangamagrama', kind: 'city', name: '케랄라(상가마그라마)', person: 'madhava', era: '14세기', x: 619, y: 593, openWhen: ['syr-ending'] },
    // 4장 징검다리 세 점: 3장 끝(ker-ending) → 카발리에리 → 페르마 → 배로를 차례로 보아야 케임브리지·하노버가 열린다(대본 04 '장면 흐름 한눈에' 0)
    { id: 'cavalieri', kind: 'stone', person: 'cavalieri', era: '17세기', x: 551, y: 671, openWhen: ['ker-ending'], scene: { city: 'cambridge-hanover', id: 'cavalieri', place: null, art: 'ev-bologna' } },
    { id: 'fermat', kind: 'stone', person: 'fermat', era: '17세기', x: 434, y: 694, openWhen: ['cavalieri'], scene: { city: 'cambridge-hanover', id: 'fermat', place: null, art: 'ev-toulouse' } },
    { id: 'barrow', kind: 'stone', person: 'barrow', era: '17세기', x: 311, y: 635, openWhen: ['fermat'], scene: { city: 'cambridge-hanover', id: 'barrow', place: null, art: 'ev-lecture-hall' } },
    { id: 'cambridge-hanover', kind: 'city', name: '케임브리지·하노버', person: 'newton', era: '17세기', x: 241, y: 500, openWhen: ['barrow'] },
    // 라이프니츠는 케임브리지·하노버 안에서 만난다 — han-end(합류)를 본 뒤 열린 칸으로 보이고, 누르면 그 도시로 들어간다
    { id: 'leibniz', kind: 'stone', person: 'leibniz', era: '17세기', x: 267, y: 334, with: 'cambridge-hanover', openWhen: ['han-end'] },
    { id: 'st-petersburg', kind: 'city', name: '상트페테르부르크', person: 'euler', era: '18세기', x: 398, y: 204, lab: 'r', openWhen: ['cam-ending'] }, // 이름표는 점 왼쪽으로(폰에서 괴팅겐 이름표와 닿지 않게). 4장을 마치면 열린다(징검다리 없음 — 라이프니츠 → 오일러로 바로)
    // 6장 괴팅겐: 5장 끝(pet-ending)을 보면 열린다(징검다리 없음). 가우스는 THREADS 'infinity' 밖의 사람(people.js EXTRA_IDS)
    { id: 'gottingen', kind: 'city', name: '괴팅겐', person: 'gauss', era: '19세기', x: 497, y: 168, openWhen: ['pet-ending'] },
    // 7장 파리: 6장 끝(got-ending)을 보면 열린다(징검다리 없음). 이름표는 점 오른쪽으로(괴팅겐 이름표와 닿지 않게)
    { id: 'paris', kind: 'city', name: '파리', person: 'cauchy', era: '19세기', x: 596, y: 174, lab: 'l', openWhen: ['got-ending'] },
    // 7장 징검다리 디리클레: 파리 안(dir-stone)에서 만난다 — dir-stone을 본 뒤 열린 칸으로 보이고, 누르면 파리로 들어간다(4장 라이프니츠 칸과 같은 틀)
    { id: 'dirichlet', kind: 'stone', person: 'dirichlet', era: '19세기', x: 660, y: 200, with: 'paris', openWhen: ['dir-stone'] },
    // 8장 괴팅겐(리만): 7장 끝(par-ending)을 보면 열린다(징검다리 없음 — 디리클레는 7장 안에서 지났다). 리만은 THREADS 밖(people.js EXTRA_IDS)
    // 지도 이름표는 label('괴팅겐 · 리만') — 6장 괴팅겐(가우스) 칸과 이름이 같아 사람 이름을 붙여 가린다(카드 제목은 name 그대로).
    { id: 'gottingen-riemann', kind: 'city', name: '괴팅겐', label: '괴팅겐 · 리만', person: 'riemann', era: '19세기 중반', x: 722, y: 222, lab: 'r', openWhen: ['par-ending'] },
    // 9장 베를린: 8장 끝(gtr-ending)을 보면 열린다(징검다리 없음 — 8장 때는 빛나기만 했다).
    // 8장 Task 1: 커진 점(폰 24px)은 789,274 자리에서는 '괴팅겐 · 리만' 이름표(점 왼쪽으로 뻗음)의 오른쪽 끝에 닿았다 — 나선을 따라 조금 옮김
    { id: 'berlin', kind: 'city', name: '베를린', person: 'weierstrass', era: '19세기', x: 812, y: 280, openWhen: ['gtr-ending'] },
    // 9→10장 징검다리 데데킨트: 베를린 안(ded-stone)에서 만난다 — ded-stone을 본 뒤 열린 칸으로 보이고, 누르면 베를린으로 들어간다(7장 디리클레 칸과 같은 틀).
    // 8장에서는 곁가지 임무의 인물로만 나오고 이 칸은 열리지 않는다
    { id: 'dedekind', kind: 'stone', person: 'dedekind', era: '19세기', x: 894, y: 483, with: 'berlin', openWhen: ['ded-stone'] },
    // 10장 할레: 9장 끝(ber-ending)을 보면 열린다(9장 때는 빛나기만 했다 — 10장 Task 1에서 잠금 글 UI.map.teasers.halle를 지움)
    { id: 'halle', kind: 'city', name: '할레', person: 'cantor', era: '19세기', x: 853, y: 730, openWhen: ['ber-ending'] },
    // 에필로그 징검다리 르베그: 할레 안(leb-stone, 결말 사슬)에서 만난다 — leb-stone을 본 뒤 열린 칸으로 보이고, 누르면 할레로 들어간다(9장 데데킨트 칸과 같은 틀)
    { id: 'lebesgue', kind: 'stone', person: 'lebesgue', era: '20세기 초', x: 664, y: 917, with: 'halle', openWhen: ['leb-stone'] },
  ],
  edges: [
    // 이야기 줄기 순서(기본 길)
    ['elea', 'eudoxus', 'i', '이야기 줄기의 다음 걸음: 실진법', 'thread'],
    ['eudoxus', 'syracuse', 'i', '실진법', 'p'],
    ['syracuse', 'sangamagrama', 'i', '이야기 줄기의 다음 걸음: 삼각함수의 무한급수', 'thread'],
    ['sangamagrama', 'cavalieri', 'i', '이야기 줄기의 다음 걸음: 불가분량', 'thread'],
    ['cavalieri', 'fermat', 'i', '이야기 줄기의 다음 걸음: 접선과 극값', 'thread'],
    ['fermat', 'barrow', 'i', '이야기 줄기의 다음 걸음: 미적분 기본정리의 기하적 형태', 'thread'],
    ['barrow', 'cambridge-hanover', 't', '케임브리지의 스승', 'p'],
    ['cambridge-hanover', 'leibniz', 'i', '이야기 줄기의 다음 걸음: 미분·적분 기호', 'thread'],
    ['leibniz', 'st-petersburg', 'i', '미분 기호', 'p'],
    ['st-petersburg', 'gottingen', 'i', '이야기 줄기의 다음 걸음: 급수의 수렴', 'thread'],
    ['gottingen', 'paris', 'i', '이야기 줄기의 다음 걸음: 극한의 엄밀화', 'thread'],
    ['paris', 'dirichlet', 'i', '이야기 줄기의 다음 걸음: 파리 유학(1822~1825)', 'thread'],
    ['dirichlet', 'gottingen-riemann', 't', '베를린과 괴팅겐의 멘토', 'p'],
    ['paris', 'berlin', 'i', '극한', 'p'],
    // 나선 구간 8장 괴팅겐 → 베를린에는 일부러 길 자료가 없다: data.js에 리만–바이어슈트라스 관계가 없어(바이어슈트라스 p = 코시·아벨·볼차노)
    // 이름 없는 점선으로만 잇는다(실제 관계를 주장하지 않음). 파리 → 베를린(극한)은 곁길로 그려진다.
    ['berlin', 'dedekind', 'i', '이야기 줄기의 다음 걸음: 실수의 구성', 'thread'],
    ['dedekind', 'halle', 'i', '서신', 'p'],
    ['halle', 'lebesgue', 'i', '이야기 줄기의 다음 걸음: 측도와 적분', 'thread'],
    // data.js `p`에 있는 그 밖의 관계(곁길)
    ['syracuse', 'cavalieri', 'i', '구적법', 'p'],
    ['cavalieri', 'barrow', 'i', '불가분량', 'p'],
    ['fermat', 'cambridge-hanover', 'i', '접선법', 'p'],
    ['cambridge-hanover', 'st-petersburg', 'i', '유율법', 'p'],
    ['berlin', 'halle', 't', '베를린', 'p'],
    ['gottingen', 'gottingen-riemann', 't', '박사 지도', 'p'], // data.js riemann p의 gauss 칸
  ],
};
