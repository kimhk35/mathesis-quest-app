// 장 시작 상태(순수 함수): 시험용 주소 ?city=… 와 전시관의 「보스 다시」가 함께 쓴다(원래 main.js의 debugBase).
import { newGame } from '../state.js';
import { joinParty } from './story.js';
import { TIERS } from './tier.js';

// chapterStart(cityId, tier) — 그 장을 막 시작한 상태. 장마다:
// ?city=syracuse 이면 2장을 막 시작한 상태(주인공 8레벨 + 제논 정식 8레벨 친밀도 3 + 아르키메데스 손님, 1장 끝 본 표시)로 시작한다.
// ?city=sangamagrama 이면 3장을 막 시작한 상태(주인공 12레벨 + 제논·아르키메데스 정식 12레벨 친밀도 3, 2장 끝 본 표시)로 시작한다.
// ?city=cambridge-hanover 이면 4장을 막 시작한 상태(주인공 15레벨 + 제논·아르키메데스·마다바 정식 15레벨 친밀도 3,
//   3장 끝과 징검다리 세 점을 본 표시, 생각 조각 셋을 가진 채)로 시작한다.
//   ?debug=battle:infinitesimal-ghost&city=cambridge-hanover 이면 여기에 뉴턴·라이프니츠가 합류해 대기 자리에 있다(주인공 레벨 − 2, debugStart).
// ?city=st-petersburg 이면 5장을 막 시작한 상태(주인공 15레벨 + 제논·아르키메데스·마다바 14레벨, 뉴턴·라이프니츠 12레벨, 모두 정식·친밀도 3,
//   보통 경로로 5장에 닿는 레벨 — 최종 검토 I-1,
//   4장 끝을 본 표시)로 시작한다. 싸우는 자리는 주인공 + 제논·아르키메데스·마다바, 뉴턴·라이프니츠는 대기 자리.
//   ?debug=battle:nameless-sum&city=st-petersburg 이면 여기에 오일러가 합류해 대기 자리에 있다(주인공 레벨 − 2, debugStart).
// ?city=gottingen 이면 6장을 막 시작한 상태 = 5장 끝까지 하기 시험(playthrough-stpete)이 끝났을 때의 실제 저장(2026-11-19에 잼, pc·phone):
//   주인공 17레벨, 제논·아르키메데스·마다바 16, 뉴턴·라이프니츠 15(phone 14), 오일러 15, 모두 정식.
//   친밀도 제논 6 · 아르키메데스 5 · 마다바 4 · 뉴턴 3 · 라이프니츠 3 · 오일러 6, 합동 기술 없음(flags.combos 없음).
//   싸우는 자리 = 주인공 + 제논·아르키메데스·오일러, 마다바·뉴턴·라이프니츠는 대기 자리. 5장 끝 장면들(sum-fall·gap-egg·thread-name·pet-ending)을 본 표시.
//   ?debug=battle:trusted-sum&city=gottingen 이면 여기에 가우스가 합류해 대기 자리에 있다(주인공 레벨 − 2, debugStart).
// ?city=paris 이면 7장을 막 시작한 상태 = 6장 끝까지 하기 시험(playthrough-gottingen)이 끝났을 때의 실제 저장(2026-11-19에 잼, pc·phone 같음):
//   주인공 19레벨(능력치 호기심 14·통찰 14·끈기 13·엄밀 13 — 5장 시작 때 고른 그대로, 아직 쓰지 않은 능력치 점 6),
//   제논·아르키메데스·마다바 18, 뉴턴·라이프니츠·오일러·가우스 17, 모두 정식.
//   친밀도 제논 6 · 아르키메데스 5 · 마다바 4 · 뉴턴 4 · 라이프니츠 3 · 오일러 6 · 가우스 6, 합동 기술 없음(flags.combos 없음 — 가우스 친밀도 6이지만
//   그 시험은 gau-drawer를 들르지 않는다). 싸우는 자리 = 주인공 + 오일러·가우스·뉴턴, 제논·아르키메데스·마다바·라이프니츠는 대기 자리.
//   6장 끝 장면들(trust-fall·drawer-seep·crack-egg·thread-drawer·got-1831·got-ending)을 본 표시.
//   ?debug=battle:near-ghost&city=paris 이면 여기에 코시가 합류해 대기 자리에 있다(주인공 레벨 − 2, debugStart).
// ?city=gottingen-riemann 이면 8장을 막 시작한 상태 = 7장 끝까지 하기 시험(playthrough-paris)이 끝났을 때의 실제 저장(2026-11-20에 잼, pc·phone 같음):
//   주인공 20레벨(능력치 호기심 14·통찰 14·끈기 13·엄밀 13 그대로, 아직 쓰지 않은 능력치 점 9),
//   제논·아르키메데스·마다바 20, 뉴턴·라이프니츠·오일러·가우스·코시 19, 모두 정식.
//   친밀도 제논 6 · 아르키메데스 5 · 마다바 4 · 뉴턴 5 · 라이프니츠 3 · 오일러 6 · 가우스 6 · 코시 6, 합동 기술 hold-fast(코시 + 주인공).
//   싸우는 자리 = 주인공 + 오일러·뉴턴·코시, 제논·아르키메데스·마다바·라이프니츠·가우스는 대기 자리.
//   7장 끝 장면들(cau-1 … cau-end·seine-after·par-market·cau-3·par-boss·near-fall·cau-gap·thread-lecture·dir-stone·par-ending)을 본 표시,
//   가방·도감에 생각 조각 piece-steady(실제 경로에서는 dir-stone이 준다 — 8장 보스의 약점 열쇠).
//   ?debug=battle:swap-sum&city=gottingen-riemann 이면 여기에 리만이 합류해 대기 자리에 있다(주인공 레벨 − 2, debugStart).
// ?city=berlin 이면 9장을 막 시작한 상태 = 8장 끝까지 하기 시험(playthrough-riemann)이 끝났을 때의 실제 저장(옛 규칙 — 상한 20, 2026-11-24에 잼, pc·phone 같음):
//   주인공 20레벨 exp 0(능력치 호기심 14·통찰 14·끈기 13·엄밀 13 그대로, 아직 쓰지 않은 능력치 점 9), 동료 아홉 모두 20, 모두 정식.
//   친밀도 제논 6 · 아르키메데스 5 · 마다바 4 · 뉴턴 6 · 라이프니츠 3 · 오일러 6 · 가우스 6 · 코시 6 · 리만 6, 합동 기술 hold-fast·zeta-gate.
//   싸우는 자리 = 주인공 + 오일러·리만·뉴턴, 제논·아르키메데스·마다바·라이프니츠·가우스·코시는 대기 자리.
//   8장 끝 장면들(rie-1 … rie-end·hein-after·gtr-market·rie-3·rie-boss·swap-fall·strip-1·aula-lecture·zeta-1859·gtr-ending)을 본 표시, piece-steady 그대로.
//   상한 30을 7장부터 이은 새 길이면 8장 끝 = 주인공 24(2026-11-25 어림) — 보스가 더 어려운 옛 저장을 기준으로 둔다.
//   ?debug=battle:monster-function&city=berlin 이면 여기에 바이어슈트라스가 합류해 대기 자리에 있다(주인공 레벨 − 2, debugStart).
// ?city=halle 이면 10장을 막 시작한 상태 = 9장 끝까지 하기 시험(playthrough-berlin)이 끝났을 때의 실제 저장(pc 옛 길, 2026-11-27에 잼 — 10장 Task 1 Step 0):
//   주인공 22레벨 exp 231(능력치 호기심 14·통찰 14·끈기 13·엄밀 13 그대로, 아직 쓰지 않은 능력치 점 15), 돈 2014.
//   제논·아르키메데스·마다바·뉴턴·라이프니츠·오일러·가우스·코시·리만 22, 바이어슈트라스 20, 모두 정식(동료 exp는 시험 기록에 없어 0).
//   친밀도 제논 6 · 아르키메데스 5 · 마다바 4 · 뉴턴 6 · 라이프니츠 3 · 오일러 6 · 가우스 6 · 코시 6 · 리만 6 · 바이어슈트라스 6,
//   합동 기술 hold-fast·zeta-gate·lecture-door. 싸우는 자리 = 주인공 + 오일러·바이어슈트라스·뉴턴, 나머지 일곱은 대기 자리.
//   9장 끝 장면들(wei-1 … saw-fall·sure-word·door-open·ded-stone·ber-ending)을 본 표시, 가방에 piece-steady·piece-gapless·베낀 노트 여섯.
//   새 길(상한 30을 7장부터)이면 9장 끝 = 주인공 26 exp 130(동료 24~25) — 9장처럼 더 어려운 옛 길을 기준으로 둔다.
export function chapterStart(cityId, tier) {
  const t = TIERS.some((x) => x.id === tier) ? tier : 'adult';
  if (cityId === 'halle') {
    let s = chapterStart('berlin', t);
    s = joinParty(s, 'weierstrass'); // 파티가 꽉 차 있어 대기 자리로 — 아래에서 9장 끝 저장처럼 싸우는 자리로 옮긴다
    const lv = 22;
    const LV = { weierstrass: 20 };
    const BOND = { zeno: 6, archimedes: 5, madhava: 4, newton: 6, leibniz: 3, euler: 6, gauss: 6, cauchy: 6, riemann: 6, weierstrass: 6 };
    const roster = Object.fromEntries(Object.entries(s.roster).map(([id, r]) => [id, { ...r, level: LV[id] ?? lv, exp: 0, bond: BOND[id] ?? r.bond }]));
    const done9 = ['ber-arrive', 'wei-1', 'wei-q1', 'wei-a1', 'wei-2', 'wei-q2', 'wei-b1', 'wei-end', 'tier-intro', 'tier-after', 'ber-market', 'ber-diner', 'zeno-weier',
      'sun-1', 'sun-end', 'lamp-1', 'lamp-end', 'wei-3', 'wei-q3', 'wei-c1', 'wei-boss', 'saw-fall', 'sure-word', 'door-open', 'ded-stone', 'ber-ending'];
    const keep = ['piece-gapless', 'copy-1', 'copy-2', 'copy-3', 'copy-4', 'copy-5', 'copy-6'];
    return {
      ...s, level: lv, exp: 231, roster, money: 2014,
      stats: { curiosity: 14, insight: 14, grit: 13, rigor: 13 }, points: 15,
      party: ['hero', 'euler', 'weierstrass', 'newton'],
      bag: { ...s.bag, ...Object.fromEntries(keep.map((id) => [id, 1])) },
      codex: { ...s.codex, items: [...new Set([...(s.codex?.items ?? []), ...keep])] },
      flags: { ...s.flags, weierstrassGuest: false, newBench: [], combos: ['hold-fast', 'zeta-gate', 'lecture-door'], quests: ['sunday-lesson', 'country-lamp'], seen: [...s.flags.seen, ...done9] },
      place: { ...s.place, city: cityId },
    };
  }
  if (cityId === 'berlin') {
    let s = chapterStart('gottingen-riemann', t);
    s = joinParty(s, 'riemann'); // 파티가 꽉 차 있어 대기 자리로 — 아래에서 8장 끝 저장처럼 싸우는 자리로 옮긴다
    const lv = 20;
    const BOND = { zeno: 6, archimedes: 5, madhava: 4, newton: 6, leibniz: 3, euler: 6, gauss: 6, cauchy: 6, riemann: 6 };
    const roster = Object.fromEntries(Object.entries(s.roster).map(([id, r]) => [id, { ...r, level: lv, bond: BOND[id] ?? r.bond }]));
    const done8 = ['gtr-arrive', 'rie-1', 'rie-q1', 'rie-a1', 'rie-2', 'rie-q2', 'rie-b1', 'rie-end', 'hein-intro', 'hein-after', 'gtr-market', 'rie-3', 'rie-q3', 'rie-c1', 'rie-boss',
      'swap-fall', 'strip-1', 'aula-lecture', 'zeta-1859', 'gtr-ending'];
    return {
      ...s, level: lv, roster,
      stats: { curiosity: 14, insight: 14, grit: 13, rigor: 13 }, points: 9,
      party: ['hero', 'euler', 'riemann', 'newton'],
      flags: { ...s.flags, riemannGuest: false, newBench: [], combos: ['hold-fast', 'zeta-gate'], seen: [...s.flags.seen, ...done8] },
      place: { ...s.place, city: cityId },
    };
  }
  if (cityId === 'gottingen-riemann') {
    let s = chapterStart('paris', t);
    s = joinParty(s, 'cauchy'); // 파티가 꽉 차 있어 대기 자리로 — 아래에서 7장 끝 저장처럼 싸우는 자리로 옮긴다
    const lv = 20;
    const LV = { zeno: 20, archimedes: 20, madhava: 20, newton: 19, leibniz: 19, euler: 19, gauss: 19, cauchy: 19 };
    const BOND = { zeno: 6, archimedes: 5, madhava: 4, newton: 5, leibniz: 3, euler: 6, gauss: 6, cauchy: 6 };
    const roster = Object.fromEntries(Object.entries(s.roster).map(([id, r]) => [id, { ...r, level: LV[id] ?? lv, bond: BOND[id] ?? r.bond }]));
    const done7 = ['par-arrive', 'cau-1', 'cau-q1', 'cau-a1', 'cau-2', 'cau-q2', 'cau-b1', 'cau-end', 'seine-after', 'par-market', 'cau-3', 'par-boss',
      'near-fall', 'cau-gap', 'thread-lecture', 'dir-stone', 'par-ending'];
    return {
      ...s, level: lv, roster,
      stats: { curiosity: 14, insight: 14, grit: 13, rigor: 13 }, points: 9,
      party: ['hero', 'euler', 'newton', 'cauchy'],
      bag: { ...s.bag, 'piece-steady': 1 },
      codex: { ...s.codex, items: [...(s.codex?.items ?? []), 'piece-steady'] },
      flags: { ...s.flags, cauchyGuest: false, newBench: [], combos: ['hold-fast'], seen: [...s.flags.seen, ...done7] },
      place: { ...s.place, city: cityId },
    };
  }
  if (cityId === 'paris') {
    let s = chapterStart('gottingen', t);
    s = joinParty(s, 'gauss'); // 파티가 꽉 차 있어 대기 자리로 — 아래에서 6장 끝 저장처럼 싸우는 자리로 옮긴다
    const lv = 19;
    const LV = { zeno: 18, archimedes: 18, madhava: 18, newton: 17, leibniz: 17, euler: 17, gauss: 17 };
    const BOND = { zeno: 6, archimedes: 5, madhava: 4, newton: 4, leibniz: 3, euler: 6, gauss: 6 };
    const roster = Object.fromEntries(Object.entries(s.roster).map(([id, r]) => [id, { ...r, level: LV[id] ?? lv, bond: BOND[id] ?? r.bond }]));
    const done6 = ['got-arrive', 'gau-1', 'gau-end', 'wood-after', 'got-market', 'gau-3', 'got-boss', 'trust-fall', 'drawer-seep', 'crack-egg', 'thread-drawer', 'got-1831', 'got-ending'];
    return {
      ...s, level: lv, roster,
      stats: { curiosity: 14, insight: 14, grit: 13, rigor: 13 }, points: 6,
      party: ['hero', 'euler', 'gauss', 'newton'],
      flags: { ...s.flags, gaussGuest: false, newBench: [], seen: [...s.flags.seen, ...done6] },
      place: { ...s.place, city: cityId },
    };
  }
  if (cityId === 'gottingen') {
    let s = chapterStart('st-petersburg', t);
    s = joinParty(s, 'euler'); // 파티가 꽉 차 있어 대기 자리로 — 아래에서 5장 끝 저장처럼 싸우는 자리로 옮긴다
    const lv = 17;
    const LV = { zeno: 16, archimedes: 16, madhava: 16, newton: 15, leibniz: 15, euler: 15 };
    const BOND = { zeno: 6, archimedes: 5, madhava: 4, newton: 3, leibniz: 3, euler: 6 };
    const roster = Object.fromEntries(Object.entries(s.roster).map(([id, r]) => [id, { ...r, level: LV[id] ?? lv, bond: BOND[id] ?? r.bond }]));
    const done5 = ['pet-arrive', 'eul-1', 'eul-end', 'ice-after', 'eul-3', 'pet-boss', 'sum-fall', 'gap-egg', 'thread-name', 'pet-ending'];
    return {
      ...s, level: lv, roster,
      party: ['hero', 'zeno', 'archimedes', 'euler'],
      flags: { ...s.flags, eulerGuest: false, newBench: [], seen: [...s.flags.seen, ...done5] },
      place: { ...s.place, city: cityId },
    };
  }
  if (cityId === 'st-petersburg') {
    let s = chapterStart('cambridge-hanover', t);
    for (const id of ['newton', 'leibniz']) s = joinParty(s, id); // 파티가 꽉 차 있어 대기 자리로
    const lv = 15;
    const roster = Object.fromEntries(Object.entries(s.roster).map(([id, r]) => [id, { ...r, level: id === 'newton' || id === 'leibniz' ? lv - 3 : lv - 1, bond: 3 }]));
    const done4 = ['cam-arrive', 'wool-end', 'cam-letter', 'han-end', 'han-boss', 'ghost-series', 'ghost-retreat', 'thread-twist', 'cam-ending'];
    return {
      ...s, level: lv, roster,
      flags: { ...s.flags, newBench: [], seen: [...s.flags.seen, ...done4] },
      place: { ...s.place, city: cityId },
    };
  }
  if (cityId === 'cambridge-hanover') {
    const s = chapterStart('sangamagrama', t);
    const lv = 15;
    const roster = Object.fromEntries(Object.entries(s.roster).map(([id, r]) => [id, { ...r, level: lv, bond: 3 }]));
    const pieces = ['piece-thin', 'piece-flat', 'key-inverse'];
    return {
      ...s, level: lv, roster,
      bag: { ...s.bag, ...Object.fromEntries(pieces.map((id) => [id, 1])) },
      codex: { ...s.codex, items: [...(s.codex?.items ?? []), ...pieces] },
      flags: { ...s.flags, seen: [...s.flags.seen, 'ker-ending', 'cavalieri', 'fermat', 'barrow'] },
      place: { ...s.place, city: cityId },
    };
  }
  if (cityId !== 'syracuse' && cityId !== 'sangamagrama') return joinParty(newGame('지우', t), 'zeno', { guest: true });
  const late = cityId === 'sangamagrama';
  const lv = late ? 12 : 8;
  const g = newGame('지우', t);
  let s = joinParty({ ...g, level: lv }, 'zeno');
  s = { ...s, roster: { ...s.roster, zeno: { ...s.roster.zeno, level: lv, bond: 3 } } };
  s = joinParty(s, 'archimedes', { guest: !late });
  if (late) {
    s = { ...s, roster: { ...s.roster, archimedes: { ...s.roster.archimedes, level: lv, bond: 3 } } };
    s = joinParty(s, 'madhava'); // 시험용: 마다바도 이미 합류(?bench=madhava 로 대기 자리에 둘 수 있다)
    s = { ...s, roster: { ...s.roster, madhava: { ...s.roster.madhava, level: lv, bond: 3 } } };
  }
  return { ...s, flags: { ...s.flags, seen: late ? ['ending', 'eudoxus', 'syr-ending'] : ['ending', 'eudoxus'] }, place: { ...s.place, city: cityId } };
}

// ── 전시관 「보스 다시」의 고정 파티(설계서 10.18) ──
// 그 장 끝 무렵 = 다음 장을 막 시작한 상태에서 다음 장에 처음 오는 동료를 뺀 것(1장은 아르키메데스, 2장은 마다바).
// 10장은 10장 시작 상태에 칸토어(주인공 − 2레벨)를 더한다. 난이도는 늘 성인(괴물 배율 1)·쉬움 꺼짐 — 기록을 서로 견줄 수 있게.
// 주인공의 능력치 점은 모두 나눈 상태(통찰·끈기·엄밀·호기심 차례로 고르게). 가방엔 빵 둘을 더한다(시험용 전투 시작과 같음).
const REMATCH_FROM = {
  elea: ['syracuse', ['archimedes']],
  syracuse: ['sangamagrama', ['madhava']],
  sangamagrama: ['cambridge-hanover', []],
  'cambridge-hanover': ['st-petersburg', []],
  'st-petersburg': ['gottingen', []],
  gottingen: ['paris', []],
  paris: ['gottingen-riemann', []],
  'gottingen-riemann': ['berlin', []],
  berlin: ['halle', []],
};
const SPREAD = ['insight', 'grit', 'rigor', 'curiosity'];

/** 레벨 lv 주인공이 점을 모두 고르게 나눈 능력치(처음 3씩 + 레벨마다 3점). */
export function spreadStats(lv) {
  const stats = { curiosity: 3, insight: 3, grit: 3, rigor: 3 };
  for (let i = 0; i < 3 * (lv - 1); i++) stats[SPREAD[i % 4]] += 1;
  return stats;
}

function dropCompanion(s, id) {
  const { [id]: _r, ...roster } = s.roster ?? {};
  const { [id]: _e, ...equip } = s.equip ?? {};
  const joined = (s.flags?.joined ?? []).filter((x) => x !== id);
  return { ...s, party: s.party.filter((x) => x !== id), roster, equip, flags: { ...s.flags, joined, [`${id}Guest`]: false } };
}

/** 「보스 다시」에 쓰는 상태. 전시관 열 개 방 가운데 장을 모르면 null. name = 주인공 이름(없으면 지우). */
export function rematchState(cityId, name = '지우') {
  let s;
  if (cityId === 'halle') {
    s = chapterStart('halle', 'adult');
    s = joinParty(s, 'cantor', { level: s.level - 2 });
  } else if (REMATCH_FROM[cityId]) {
    const [from, drop] = REMATCH_FROM[cityId];
    s = chapterStart(from, 'adult');
    for (const id of drop) s = dropCompanion(s, id);
  } else return null;
  return {
    ...s,
    name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 8) : '지우',
    stats: spreadStats(s.level), points: 0,
    bag: { ...s.bag, bread: (s.bag?.bread ?? 0) + 2 },
    settings: { ...s.settings, tier: 'adult', easy: false },
    place: { ...s.place, city: cityId },
  };
}
