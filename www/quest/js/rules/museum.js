// 전시관(설계서 10.18) — 순수 규칙. 화면은 ui/museum.js.
// 열 개의 방(장마다): 별 셋 · 금테 · 「보스 다시」 최고 차례 · 「퍼즐 다시」 최고 기록.
// 기록 칸(localStorage MUSEUM_KEY)은 저장 칸과 따로 있다 — 새 모험을 시작하거나 칸을 덮어써도 지워지지 않는다.
// 별은 저장 칸 셋에서 계산하고 한 번 얻으면 기록 칸에도 적어 둔다(rememberStars).
import { CITIES } from '../data/cities/index.js';
import { collection, COLLECTIONS } from './codex.js';
import { hasSeen } from './story.js';
import { proofSolved } from './proof.js';

export const MUSEUM_KEY = 'mathesis-quest:museum';

/** 장 순서의 방: city = 도시 id, person = 그 장의 수학자(초상화), proof = 그 장의 증명 퍼즐, coll = 그 장의 모음(rules/codex.js COLLECTIONS). */
export const ROOMS = [
  { city: 'elea', person: 'zeno', proof: 'proof-halves', coll: 'poem' },
  { city: 'syracuse', person: 'archimedes', proof: 'proof-parabola', coll: 'method' },
  { city: 'sangamagrama', person: 'madhava', proof: 'proof-tail', coll: 'leaves' },
  { city: 'cambridge-hanover', person: 'newton', proof: 'proof-ftc', coll: 'letters' },
  { city: 'st-petersburg', person: 'euler', proof: 'proof-basel', coll: 'notes' },
  { city: 'gottingen', person: 'gauss', proof: 'proof-harmonic', coll: 'diary' },
  { city: 'paris', person: 'cauchy', proof: 'proof-promise', coll: 'lecture' },
  { city: 'gottingen-riemann', person: 'riemann', proof: 'proof-target', coll: 'slip' },
  { city: 'berlin', person: 'weierstrass', proof: 'proof-continuous', coll: 'copies' },
  { city: 'halle', person: 'cantor', proof: 'proof-diagonal', coll: 'jots' },
].map((r, i) => ({ ...r, no: i + 1 }));
const ROOM = Object.fromEntries(ROOMS.map((r) => [r.city, r]));
const HIDDEN = Object.fromEntries(COLLECTIONS.map((c) => [c.city, c.hidden])); // 모음의 숨은 장면

/**
 * 금테의 「보스 다시」 목표 차례(이 차례 안에 이기면). 2026-11-30 고정 파티(rules/presets.js rematchState)로 장마다 30번씩 모의 전투를 해서 정했다
 * (규칙 rules/battle.js 그대로, 도구 tools/museum-gold.mjs):
 *   잘 고르는 봇(두 수 앞을 봄)의 가장 긴 차례 + 1 과, 조금 서툰 봇(한 수 앞 + 30%는 아무거나)의 중간값 가운데 큰 값.
 *   1장 반걸음은 역사대로 반쯤 다치면 물러나는 것(retreat)이 이긴 것이다. 10장 「끝없음」은 지지 않는 싸움 — 이름 열하나를 붙이는 데 걸린 차례.
 */
export const GOLD_TURNS = {
  elea: 2,
  syracuse: 2,
  sangamagrama: 3,
  'cambridge-hanover': 4,
  'st-petersburg': 4,
  gottingen: 6,
  paris: 4,
  'gottingen-riemann': 4,
  berlin: 4,
  halle: 6,
};

const NO_STARS = () => [false, false, false];
export const emptyMuseum = () => ({ v: 1, rooms: {} });
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

/** 장 끝 장면을 봄 · 모음 여섯 + 숨은 장면 · 증명 퍼즐을 건너뛰지 않고 풂(flags.proofs) + 곁가지 임무 모두 */
export function starsOf(state, cityId) {
  const r = ROOM[cityId];
  if (!r || !isObj(state)) return NO_STARS();
  const city = CITIES[cityId];
  const ending = hasSeen(state, city.finale.scene);
  const c = collection(state, r.coll);
  const hidden = c ? hasSeen(state, HIDDEN[cityId]) : false;
  const quests = Array.isArray(state.flags?.quests) ? state.flags.quests : [];
  const tasks = proofSolved(state, r.proof) && (city.quests ?? []).every((q) => quests.includes(q.id));
  return [ending, !!c?.done && hidden, tasks];
}

export const bossWon = (outcome) => outcome === 'win' || outcome === 'retreat';

const okBoss = (b) => (isObj(b) && Number.isFinite(b.turns) && b.turns >= 1 ? { turns: Math.ceil(b.turns) } : null);
const okPuzzle = (p) => (isObj(p) && Number.isInteger(p.wrong) && p.wrong >= 0 && Number.isFinite(p.ms) && p.ms >= 0 ? { wrong: p.wrong, ms: Math.round(p.ms) } : null);

/** 더 좋은 보스 기록(차례가 적은 쪽). 둘 다 없으면 null. */
export function betterBoss(a, b) {
  const x = okBoss(a); const y = okBoss(b);
  if (!x || !y) return x ?? y;
  return y.turns < x.turns ? y : x;
}
/** 더 좋은 퍼즐 기록: 틀린 횟수가 적은 쪽, 같으면 빠른 쪽. */
export function betterPuzzle(a, b) {
  const x = okPuzzle(a); const y = okPuzzle(b);
  if (!x || !y) return x ?? y;
  if (y.wrong !== x.wrong) return y.wrong < x.wrong ? y : x;
  return y.ms < x.ms ? y : x;
}

function okRoom(r) {
  const s = Array.isArray(r?.stars) ? r.stars : [];
  return { stars: [0, 1, 2].map((i) => s[i] === true), boss: okBoss(r?.boss), puzzle: okPuzzle(r?.puzzle) };
}

/** 읽은 값을 전시관 기록 모양으로 다듬는다(모르는 방·깨진 기록은 버린다). */
export function normalizeMuseum(x) {
  const out = emptyMuseum();
  if (!isObj(x) || !isObj(x.rooms)) return out;
  for (const [id, r] of Object.entries(x.rooms)) if (ROOM[id] && isObj(r)) out.rooms[id] = okRoom(r);
  return out;
}

const roomOf = (m, id) => m.rooms[id] ?? { stars: NO_STARS(), boss: null, puzzle: null };
const sameRoom = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function withRoom(m, id, room) {
  if (m.rooms[id] && sameRoom(m.rooms[id], room)) return m;
  return { ...m, rooms: { ...m.rooms, [id]: room } };
}

/** 두 기록을 합친다(가져오기): 별은 OR, 보스·퍼즐은 더 좋은 쪽. */
export function mergeMuseum(a, b) {
  const x = normalizeMuseum(a); const y = normalizeMuseum(b);
  let m = x;
  for (const [id, r] of Object.entries(y.rooms)) {
    const o = roomOf(m, id);
    m = withRoom(m, id, { stars: o.stars.map((v, i) => v || r.stars[i]), boss: betterBoss(o.boss, r.boss), puzzle: betterPuzzle(o.puzzle, r.puzzle) });
  }
  return m;
}

/** 저장 칸들(null 허용)에서 얻은 별을 기록 칸에 기억한다. 바뀐 것이 없으면 같은 객체. */
export function rememberStars(museum, states) {
  let m = museum;
  for (const r of ROOMS) {
    const o = roomOf(m, r.city);
    const got = (states ?? []).reduce((acc, s) => starsOf(s, r.city).map((v, i) => v || acc[i]), o.stars);
    if (got.some((v, i) => v !== o.stars[i])) m = withRoom(m, r.city, { ...o, stars: got });
  }
  return m;
}

/** 「보스 다시」 결과를 적는다 — 이긴 때(1·4장은 물러남도)만, 더 적은 차례면. */
export function recordBoss(museum, cityId, { outcome, turns }) {
  if (!ROOM[cityId] || !bossWon(outcome) || !okBoss({ turns })) return museum;
  const o = roomOf(museum, cityId);
  return withRoom(museum, cityId, { ...o, boss: betterBoss(o.boss, { turns }) });
}

/** 「퍼즐 다시」 결과(풀었을 때만 부른다): 틀린 「맞춰 보기」 횟수와 걸린 시간(ms). */
export function recordPuzzle(museum, cityId, { wrong, ms }) {
  if (!ROOM[cityId] || !okPuzzle({ wrong, ms })) return museum;
  const o = roomOf(museum, cityId);
  return withRoom(museum, cityId, { ...o, puzzle: betterPuzzle(o.puzzle, { wrong, ms }) });
}

/** 화면에 그릴 열 개의 방. 별은 저장 칸들과 기록 칸 가운데 가장 좋은 것. 방은 장 끝 장면(★첫째)을 본 뒤 열린다. */
export function museumRooms(museum, states) {
  const m = rememberStars(normalizeMuseum(museum), states);
  return ROOMS.map((r) => {
    const o = roomOf(m, r.city);
    const count = o.stars.filter(Boolean).length;
    const target = GOLD_TURNS[r.city];
    return {
      ...r, name: CITIES[r.city].name, open: o.stars[0], stars: o.stars, count, boss: o.boss, puzzle: o.puzzle, target,
      gold: count === 3 && !!o.boss && o.boss.turns <= target,
    };
  });
}

/** 첫 화면에 「전시관」 단추를 보일지: 어느 칸에서든 장을 하나라도 끝냈거나 기록 칸이 기억하면. */
export const museumOpen = (museum, states) => museumRooms(museum, states).some((r) => r.open);

export function loadMuseum(storage) {
  try {
    const raw = storage.get(MUSEUM_KEY);
    return raw ? normalizeMuseum(JSON.parse(raw)) : emptyMuseum();
  } catch {
    return emptyMuseum();
  }
}

export function saveMuseum(storage, museum) {
  try {
    storage.set(MUSEUM_KEY, JSON.stringify(normalizeMuseum(museum)));
    return true;
  } catch {
    return false;
  }
}
