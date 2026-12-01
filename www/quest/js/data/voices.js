// 더빙(목소리) 자료: 인물 → Supertonic 3 목소리 이름, 대사 → 파일 이름 규칙.
// 브라우저와 도구(tools/make-voices.py ← tools/list-voice-lines.mjs)가 같은 규칙을 쓴다.
import { VOICE_MANIFEST } from './voice-manifest.js';
import { VOICE_STAMPS } from './voice-stamps.js';
import { voiceStamp } from './stamp.js';

// 목소리는 M1~M5(남)·F1~F5(여). narration·zeno·레온은 사용자가 견본을 듣고 고른 값.
export const VOICE_OF = {
  narration: 'M2',
  zeno: 'M2',
  hero: 'F2',
  'npc:레온': 'M3',
  'npc:어부': 'M4',
  'npc:상인': 'M5',
  'npc:여관 주인': 'F1',
  'npc:목소리': 'F3', // 인트로의 낯선 목소리
  // 2장 시라쿠사(사용자 '추천대로' 2026-10-28, docs/확인/목소리-2장.html)
  archimedes: 'M1',
  eudoxus: 'M5',
  'npc:리코스': 'M3',
  'npc:니코': 'F4',
  'npc:장인': 'M4',
  'npc:병사': 'M5',
  // 3장 케랄라(사용자 선택 2026-10-29, docs/확인/목소리-3장.html — 고빈다는 F4)
  madhava: 'M5',
  'npc:고빈다': 'F4',
  'npc:파라메슈바라': 'M4',
  'npc:후추 상인': 'M4',
  'npc:아누': 'F5',
  'npc:쉼터 주인': 'F1',
  // 4장 케임브리지·하노버(사용자 '추천대로' 2026-11-10, docs/확인/목소리-4장.html)
  newton: 'M3',
  leibniz: 'M4',
  cavalieri: 'M4',
  fermat: 'M3',
  barrow: 'M5',
  'npc:톰': 'F4',
  'npc:역참 주인': 'F1',
  'npc:양철장이': 'F5',
  'npc:해나': 'F3',
  'npc:올덴부르크': 'M5',
  // 5장 상트페테르부르크(사용자 '추천대로' 2026-11-17) — npc:여관 주인은 1장과 공유(F1 그대로)
  euler: 'M1',
  'npc:사샤': 'F5',
  'npc:시장 상인': 'M4',
  'npc:카타리나': 'F3',
  // 6장 괴팅겐(사용자 '추천대로' 2026-11-19, docs/확인/목소리-6장.html) — npc:여관 주인은 F1 그대로
  gauss: 'M3',
  'npc:프리츠': 'F4',
  'npc:장터 상인': 'M4',
  'npc:민나': 'F3',
  // 7장 파리(사용자 '추천대로' 2026-11-20, docs/확인/목소리-7장.html) — npc:시장 상인은 5장 M4 공유
  cauchy: 'M5',
  fourier: 'M4',
  dirichlet: 'M1',
  germain: 'F3',
  'npc:마르그리트': 'F4',
  'npc:카페 주인': 'F1',
  'npc:학생': 'M4',
  // 8장 괴팅겐·리만(사용자 '추천대로' 2026-11-21, docs/확인/목소리-8장.html) — npc:여관 주인 F1 공유
  riemann: 'M4',
  dedekind: 'M1',
  'npc:늙은 프리츠': 'M5',
  'npc:늙은 가우스': 'M2',
  // 9장 베를린(사용자 '추천대로' 2026-11-25, docs/확인/목소리-9장.html) — 데데킨트 M1·레온 M3 그대로
  weierstrass: 'M3',
  kovalevskaya: 'F3',
  'npc:책 장수': 'F4',
  'npc:식당 주인': 'F1',
  'npc:칠판 학생': 'M4',
  // 10장 할레(사용자 '추천대로' 2026-11-26, docs/확인/목소리-10장.html) — npc:목소리 F3(인트로) 그대로
  cantor: 'M5',
  lebesgue: 'M4',
  'npc:소금 장수': 'F5',
  'npc:여관 안주인': 'F1',
  'npc:대학 사환': 'M1',
};

/**
 * 파일 이름 열쇠.
 *  - 대사 줄: `<장면>-<줄 번호>` (번호 = 그 장면 lines 배열에서의 위치, 0부터)
 *  - 고르기 글(선택지가 둘 이상): `<장면>-<줄 번호>c<n>` (n = 선택지 순서, 0부터)
 *  - 장소 한 줄(idle): `idle-<장소 id>`
 */
export const voiceKey = (sceneId, index, n) => (n == null ? `${sceneId}-${index}` : `${sceneId}-${index}c${n}`);

/** 소리로 읽지 않을 표시(▸, 『』「」, 괄호, 조사 틀)를 걷어낸 읽을 글. */
export function spokenText(text) {
  return String(text)
    .replace(/\{[^}]*\}/g, '')
    .replace(/^\s*▸\s*/, '')
    // 9장 베를린 작은 고침(2026-11-25): 'f(x)'가 'fx'로 넘어가던 9장 세 줄만 좁게 풀어 읽는다(뜻은 그대로, 읽기만).
    // 1~8장 줄(옛 소리 파일이 'fx'·'모든 엡실론 크다 0'으로 읽은 것)은 이 글자 그대로 나오는 줄이 아니라 건드리지 않는다. 아래 일반 규칙보다 먼저.
    .replace('∀ε > 0 ∃δ > 0: |x − a| < δ ⇒ |f(x) − f(a)| < ε',
      '0보다 큰 모든 엡실론에 대해, 0보다 큰 어떤 델타가 있어서, 엑스 빼기 에이의 절댓값이 델타보다 작으면, 에프 엑스 빼기 에프 에이의 절댓값이 엡실론보다 작다')
    .replace('(f(x) − f(a))/(x − a)이 x → a일 때', ' 에프 엑스 빼기 에프 에이를 엑스 빼기 에이로 나눈 것이 엑스가 에이로 갈 때')
    .replace('Σ sin(n²x)/n².', '시그마, 엔 제곱 엑스의 사인을 엔 제곱으로 나눈 것.')
    // 10장 할레(2026-11-27): 합성기가 못 읽는 것만 좁게 풀어 읽는다(이 글자 그대로 나오는 10장 줄에만 걸리고 1~9장 줄은 그대로 — 옛 소리 파일이 옛 글로 만들어졌다).
    // 프랑스어 편지 한 줄은 칸토어가 고쳐 쓴 우리말 그대로 읽는다(합성기는 프랑스어를 못 읽는다).
    .replace('"Je le vois, mais je ne le crois pas."', '보이지만 믿을 수 없네.')
    .replace('1887~88년', '1887년에서 88년')
    .replace('어떤 수 n을 가져와도 짝은 2n.', '어떤 수 엔을 가져와도 짝은 이 엔.')
    .replace('n번 수와 n째 자리', '엔번 수와 엔째 자리')
    .replace('ℕ으로의', ' 자연수 전체로의 ')
    .replace('알레프(ℵ)로', '알레프로')
    .replace('다 이어도 1/100.', '다 이어도 백 분의 일.')
    .replace('다 이어도 1/10이지요', '다 이어도 십 분의 일이지요')
    .replace('1/20, 1/40, 1/80', ' 이십 분의 일, 사십 분의 일, 팔십 분의 일')
    // 소수는 숫자를 하나씩 읽는다(합성기가 큰 수처럼 읽을 수 있다). 10장에 나오는 소수만 — 1~9장의 0.9 같은 줄은 건드리지 않는다.
    .replace(/0[.](142857|5000|4999|314159|550000|141421|545545)/g, (_, d) => ' 영 점 ' + [...d].map((c) => '영일이삼사오육칠팔구'[c]).join(' ') + ' ')
    .replace(/′/g, ' 프라임 ') // 미분 기호(음성 합성이 못 읽는 글자)
    .replace(/∫/g, ' 적분 ')
    // 5장 상트페테르부르크(2026-11-18): 합성기가 못 읽는 글자의 읽기 치환
    .replace(/ⁿ/g, ' 엔 제곱 ')
    .replace(/²/g, ' 제곱 ')
    .replace(/⁴/g, ' 4제곱 ')
    .replace(/π/g, ' 파이 ')
    .replace(/Σ/g, ' 시그마 ')
    .replace(/≥/g, ' 크거나 같다 ')
    .replace(/</g, ' 작다 ')
    .replace(/−/g, ' 빼기 ')
    // 6장 괴팅겐(2026-11-19): 첨자·화살표·부등호·뿌리
    .replace(/2ᵐ/g, ' 2의 엠 제곱 ')
    .replace(/ᵐ/g, ' 엠 ')
    .replace(/ₙ/g, ' 엔 ')
    .replace(/₊/g, ' 플러스 ')
    .replace(/₁/g, ' 1 ')
    .replace(/→/g, ' 화살표 ')
    .replace(/>/g, ' 크다 ')
    .replace(/√/g, ' 루트 ')
    // 9장 베를린(2026-11-25): 괄호 풀이는 한 번만 읽고, sin·cos는 괄호가 지워지기 전에 읽는다(판단 14)
    .replace(/ε\(엡실론\)/g, ' 엡실론 ')
    .replace(/δ\(델타\)/g, ' 델타 ')
    .replace(/sin\(/g, ' 사인 ')
    .replace(/cos\(/g, ' 코사인 ')
    .replace(/δ/g, ' 델타 ')
    .replace(/≈/g, ' 약 ')
    .replace(/×/g, ' 곱하기 ')
    .replace(/≤/g, ' 작거나 같다 ')
    .replace(/∣/g, ' 절댓값 ')
    // 7장 파리(2026-11-20): 극한 정의의 기호(ε–N 꼴의 짧은 줄표는 그냥 띄어 읽는다)
    .replace(/ε/g, ' 엡실론 ')
    .replace(/∀/g, ' 모든 ')
    .replace(/∃/g, ' 어떤 ')
    .replace(/⇒/g, ' 이면 ')
    .replace(/\|/g, ' 절댓값 ')
    .replace(/–/g, ' ')
    // 8장 괴팅겐·리만(2026-11-21): 지수 s(제타 함수)
    .replace(/2ˢ/g, ' 2의 에스 제곱 ')
    .replace(/ˢ/g, ' 에스 ')
    .replace(/[「」『』()（）]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 한 '책'(book = 'elea' 같은 도시 id, 또는 'intro')의 모든 소리 대상 [{book, key, who, text, voice}]
 * — 대사 줄·둘 이상일 때의 고르기 글·idle 한 줄.
 * 난이도 줄(tiers)도 모두 넣는다: 열쇠의 줄 번호는 거르기 전 배열 위치라 난이도로 걸러도 짝이 밀리지 않는다.
 */
export function spokenLines(book, scenes, idle = {}, idleAfter = {}) {
  const out = [];
  for (const [sceneId, lines] of Object.entries(scenes)) {
    lines.forEach((l, i) => {
      if (l.text != null) out.push({ key: voiceKey(sceneId, i), who: l.who, text: l.text });
      else if (l.choice && l.choice.length > 1) l.choice.forEach((o, n) => out.push({ key: voiceKey(sceneId, i, n), who: 'hero', text: o.text }));
    });
  }
  for (const [place, text] of Object.entries(idle ?? {})) out.push({ key: voiceKey('idle', place), who: 'narration', text });
  // 결말 뒤 장소 한 줄(idleAfter, 10장 할레): 열쇠 'idleAfter-<장소>' — ui/city.js 가 결말을 본 뒤 이 열쇠로 소리를 켠다.
  for (const [place, text] of Object.entries(idleAfter ?? {})) out.push({ key: voiceKey('idleAfter', place), who: 'narration', text });
  // 글자·숫자가 하나도 없는 줄('……' 같은 침묵)은 읽을 것이 없다 → 소리 없이 넘어간다.
  return out.filter((s) => /[\p{L}\p{N}]/u.test(spokenText(s.text))).map((s) => ({ book, ...s, voice: VOICE_OF[s.who] ?? null }));
}

/**
 * 그 대사의 소리 파일 주소(없으면 null). 목록(voice-manifest.js)에 있는 것만 돌려준다.
 * index는 거르기 전 장면 배열에서의 위치다(난이도로 거른 뒤의 위치가 아님).
 * ?v= 꼬리표는 mp3 내용 해시(voice-stamps.js) — 같은 대사로 다시 만들어도 새 소리를 받는다.
 */
export function voiceFile(book, sceneId, index, n) {
  const k = voiceKey(sceneId, index, n);
  return Object.hasOwn(VOICE_MANIFEST[book] ?? {}, k) ? `assets/voice/${book}/${k}.mp3` + voiceStamp(Object.hasOwn(VOICE_STAMPS[book] ?? {}, k) ? VOICE_STAMPS[book][k] : '') : null;
}
