// 도감 목록 만들기 — 순수 함수(입력 상태는 바꾸지 않는다).
import { hasItem } from './bag.js';

const uniq = (a) => a.filter((x, i) => x && a.indexOf(x) === i);
const codexOf = (state) => ({ enemies: [], items: [], people: [], ...state.codex });

/** 한 번이라도 가졌던 물건: 도감 기록 + 지금 가방 + 지금 장비(처음 본 순서). */
export function codexItems(state) {
  const worn = Object.values(state.equip ?? {}).flatMap((slots) => Object.values(slots ?? {}));
  return uniq([...(state.codex?.items ?? []), ...Object.keys(state.bag ?? {}), ...worn]);
}

export function recordItem(state, itemId) {
  const c = codexOf(state);
  if (c.items.includes(itemId)) return state;
  return { ...state, codex: { ...c, items: [...c.items, itemId] } };
}

/** 지금 가진 물건을 도감에 적는다(나중에 다 써도 도감에 남게). */
export function syncItems(state) {
  const all = codexItems(state);
  const c = codexOf(state);
  if (all.length === c.items.length) return state;
  return { ...state, codex: { ...c, items: all } };
}

/** 만난 수학자: 본 장면에서 말한 사람 + 파티 동료. people에 있는 id만(npc·주인공 제외). */
export function codexPeople(state, scenes, known = null) {
  const seen = Array.isArray(state.flags?.seen) ? state.flags.seen : [];
  const out = [];
  for (const id of seen) for (const l of scenes[id] ?? []) if (l.who) out.push(l.who);
  for (const id of state.party ?? []) out.push(id);
  return uniq(out).filter((w) => w !== 'hero' && w !== 'narration' && !w.startsWith('npc:') && (!known || known[w]));
}

/** 파르메니데스의 시 조각(설계서 10.13) — 도감 '기록'에 이 순서로 놓인다. */
export const FRAGS = ['frag-1', 'frag-2', 'frag-3', 'frag-4', 'frag-5', 'frag-6'];

/** 모은 시 조각(가방에 있거나 한 번이라도 얻어 도감에 적힌 것), frag-1..6 순서. */
export function fragments(state) {
  return { have: FRAGS.filter((id) => hasItem(state, id)), total: FRAGS.length };
}

/**
 * 도시별 모음(도감 '기록' 탭의 단락, 이 순서): 엘레아 파르메니데스의 시 조각, 시라쿠사 아르키메데스의 낱장, 케랄라 흩어진 야자잎, 케임브리지·하노버 흩어진 편지, 상트페테르부르크 오일러의 공책, 괴팅겐 가우스의 일기, 파리 코시의 강의록, 괴팅겐·리만 리만의 쪽지, 베를린 베낀 강의 노트, 할레 칸토어의 쪽지.
 * hidden = 다 모으면 열리는 숨은 장면.
 */
export const COLLECTIONS = [
  { id: 'poem', city: 'elea', items: FRAGS, hidden: 'zeno-poem' },
  { id: 'method', city: 'syracuse', items: ['page-1', 'page-2', 'page-3', 'page-4', 'page-5', 'page-6'], hidden: 'palimpsest' },
  { id: 'leaves', city: 'sangamagrama', items: ['leaf-1', 'leaf-2', 'leaf-3', 'leaf-4', 'leaf-5', 'leaf-6'], hidden: 'yukti' },
  { id: 'letters', city: 'cambridge-hanover', items: ['letter-1', 'letter-2', 'letter-3', 'letter-4', 'letter-5', 'letter-6'], hidden: 'letters-war' },
  { id: 'notes', city: 'st-petersburg', items: ['note-1', 'note-2', 'note-3', 'note-4', 'note-5', 'note-6'], hidden: 'unseen' },
  { id: 'diary', city: 'gottingen', items: ['diary-1', 'diary-2', 'diary-3', 'diary-4', 'diary-5', 'diary-6'], hidden: 'ripe' },
  { id: 'lecture', city: 'paris', items: ['lecture-1', 'lecture-2', 'lecture-3', 'lecture-4', 'lecture-5', 'lecture-6'], hidden: 'hard-course' },
  { id: 'slip', city: 'gottingen-riemann', items: ['slip-1', 'slip-2', 'slip-3', 'slip-4', 'slip-5', 'slip-6'], hidden: 'short-life' },
  { id: 'copies', city: 'berlin', items: ['copy-1', 'copy-2', 'copy-3', 'copy-4', 'copy-5', 'copy-6'], hidden: 'note-copiers' },
  { id: 'jots', city: 'halle', items: ['jot-1', 'jot-2', 'jot-3', 'jot-4', 'jot-5', 'jot-6'], hidden: 'jot-paradise' },
];

/** 모음 하나의 진행: have = 모은 것(모음 순서), total, done(다 모음). 없는 모음은 null. */
export function collection(state, id) {
  const c = COLLECTIONS.find((x) => x.id === id);
  if (!c) return null;
  const have = c.items.filter((it) => hasItem(state, it));
  return { have, total: c.items.length, done: have.length === c.items.length };
}

/**
 * 도감 '괴물' 탭에 실릴 괴물 id: 호기심의 눈으로 기록한 것 + 도감에만 싣는 괴물(codexOnly)은 그 괴물의 codexScene을 본 뒤부터
 * (5장 검은 알 both-sum은 gap-egg를 본 뒤 '아직 깨어나지 않음'으로). enemies = ENEMIES 자료.
 */
export function codexEnemies(state, enemies) {
  const seen = Array.isArray(state.flags?.seen) ? state.flags.seen : [];
  const out = [...(state.codex?.enemies ?? [])];
  for (const [id, e] of Object.entries(enemies)) if (e.codexOnly && e.codexScene && seen.includes(e.codexScene) && !out.includes(id)) out.push(id);
  return out.filter((id) => enemies[id]);
}

/** 도감 '괴물' 탭의 분모: 도감에만 싣는 괴물(codexOnly)은 그 codexScene을 본 뒤에만 센다(미리 알의 자리가 보이지 않게). */
export function codexEnemyTotal(state, enemies) {
  const seen = Array.isArray(state.flags?.seen) ? state.flags.seen : [];
  return Object.values(enemies).filter((e) => !e.codexOnly || (e.codexScene && seen.includes(e.codexScene))).length;
}
