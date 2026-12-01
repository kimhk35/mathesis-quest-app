// 저장 파일 내보내기·가져오기(화면과 무관한 순수 규칙).
// 파일 모양: {game:'mathesis-quest', format:1, savedAt, state, check}  — check = 상태 글자(JSON)의 짧은 해시.
// museum(있으면) = 전시관 기록(rules/museum.js) — 저장 칸과 함께 옮기려고 담는다. 해시 밖이고, 가져올 때 기존 기록과 합친다(더 좋은 쪽).
// 가져올 때는 게임 이름·형식·해시를 보고, 상태가 평소 불러오기 길(state.js의 migrate)을 통과하는지까지 확인한다.
import { migrate } from '../state.js';

export const SAVE_GAME = 'mathesis-quest';
export const SAVE_FORMAT = 1;
export const SAVE_EXT = '.mqsave';
const MAX_BYTES = 2 * 1024 * 1024; // 진짜 저장은 수십 KB — 이보다 크면 읽지 않는다

/** 32비트 FNV-1a 해시(UTF-16 글자 단위) → 16진수 8자리. 고의 변조를 막는 용도가 아니라 깨진 파일을 알아보는 용도. */
export function checksum(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** 내보낼 파일 내용(객체). 글자로 만들 때는 JSON.stringify. */
export function makeSaveFile(state, savedAt = Date.now(), museum = null) {
  const f = { game: SAVE_GAME, format: SAVE_FORMAT, savedAt, state, check: checksum(JSON.stringify(state)) };
  if (museum && typeof museum === 'object') f.museum = museum;
  return f;
}

const two = (n) => String(n).padStart(2, '0');
/** 예: 수학사모험-저장-2-20261108.mqsave (그 컴퓨터의 날짜) */
export function saveFileName(slot, date = new Date()) {
  return `수학사모험-저장-${slot}-${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}${SAVE_EXT}`;
}

// 불러오기 길을 통과한 상태가 화면이 쓰는 기본 칸을 갖췄는지(이름·레벨·장소·파티).
function looksLikeState(s) {
  return !!s && typeof s === 'object' && typeof s.name === 'string' && Number.isFinite(s.level)
    && s.place && typeof s.place === 'object' && Array.isArray(s.party);
}

/**
 * 파일 글자를 읽어 확인한다.
 * @returns {{ok:true,state:object,savedAt:number|null,museum:object|null}|{ok:false,reason:'size'|'json'|'game'|'format'|'check'|'state'}}
 */
export function readSaveFile(text) {
  if (typeof text !== 'string' || text.length > MAX_BYTES) return { ok: false, reason: 'size' };
  let obj;
  try { obj = JSON.parse(text); } catch { return { ok: false, reason: 'json' }; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { ok: false, reason: 'json' };
  if (obj.game !== SAVE_GAME) return { ok: false, reason: 'game' };
  if (obj.format !== SAVE_FORMAT) return { ok: false, reason: 'format' };
  if (typeof obj.check !== 'string' || obj.check !== checksum(JSON.stringify(obj.state))) return { ok: false, reason: 'check' };
  const state = migrate(obj.state);
  if (!looksLikeState(state)) return { ok: false, reason: 'state' };
  const museum = obj.museum && typeof obj.museum === 'object' && !Array.isArray(obj.museum) ? obj.museum : null;
  return { ok: true, state, savedAt: typeof obj.savedAt === 'number' ? obj.savedAt : null, museum };
}
