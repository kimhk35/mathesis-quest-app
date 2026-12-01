// 게임 상태 만들기·저장·불러오기 (화면과 무관한 순수 모듈)
const KEY = (slot) => `mathesis-quest:slot${slot}`;

export function newGame(name, tier = 'adult') {
  return {
    v: 2,
    name,
    level: 1,
    exp: 0,
    stats: { curiosity: 3, insight: 3, grit: 3, rigor: 3 },
    points: 0,
    party: ['hero'],
    roster: {},
    bag: {},
    equip: { hero: { tool: null, book: null, charm: null } },
    money: 20,
    flags: {},
    codex: { enemies: [], items: [], people: [] },
    place: { city: 'elea', inn: 'elea' },
    settings: { easy: false, sound: true, voice: true, tier },
  };
}

// localStorage가 막혀 있으면 메모리 저장소로 대체한다(persistent:false).
export function createStorage() {
  try {
    const ls = globalThis.localStorage;
    const probe = 'mathesis-quest:probe';
    ls.setItem(probe, '1');
    ls.getItem(probe);
    ls.removeItem(probe);
    return {
      persistent: true,
      get: (k) => ls.getItem(k),
      set: (k, v) => ls.setItem(k, v),
      remove: (k) => ls.removeItem(k),
    };
  } catch {
    const m = new Map();
    return {
      persistent: false,
      get: (k) => (m.has(k) ? m.get(k) : null),
      set: (k, v) => { m.set(k, String(v)); },
      remove: (k) => { m.delete(k); },
    };
  }
}

let defaultStorage = null;
function st(storage) {
  return storage || (defaultStorage ||= createStorage());
}

// savedAt: 저장 파일을 가져올 때처럼 원래 저장 시각을 지키고 싶으면 넘긴다(없으면 지금).
export function saveSlot(slot, state, storage, savedAt = Date.now()) {
  try {
    st(storage).set(KEY(slot), JSON.stringify({ state, savedAt }));
    return true;
  } catch {
    return false;
  }
}

// 저장 형식 옮기기: v1(시험판) → v2(난이도 추가). 모르는 형식은 null.
export function migrate(state) {
  if (!state || typeof state !== 'object') return null;
  if (state.v === 2) return state;
  if (state.v === 1) return { ...state, v: 2, settings: { ...state.settings, tier: 'adult' } };
  return null;
}

function readSlot(slot, storage) {
  try {
    const raw = st(storage).get(KEY(slot));
    if (!raw) return null;
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object') return null;
    // 저장 형식: {state, savedAt}. 상태만 직접 저장된 경우도 읽는다.
    const state = migrate(obj.state && typeof obj.state === 'object' ? obj.state : obj);
    if (!state) return null;
    return { state, savedAt: typeof obj.savedAt === 'number' ? obj.savedAt : null };
  } catch {
    return null;
  }
}

export function loadSlot(slot, storage) {
  return readSlot(slot, storage)?.state ?? null;
}

// 설정만 저장: 칸에 이미 저장된 상태를 읽어 settings만 바꿔 쓴다.
// 대화 도중의 상태(지금 장면은 아직 '본 것'이 아님)를 저장하면 이어진 장면들에 다시 들어갈 수 없게 되므로,
// 설정 변경은 진행 상태를 절대 함께 저장하지 않는다. 저장본이 없으면 아무것도 하지 않는다(false).
export function saveSettings(slot, settings, storage) {
  const r = readSlot(slot, storage);
  if (!r) return false;
  return saveSlot(slot, { ...r.state, settings: { ...settings } }, storage);
}

export function listSlots(storage) {
  return [1, 2, 3].map((slot) => {
    const r = readSlot(slot, storage);
    if (!r) return null;
    return { slot, name: r.state.name, level: r.state.level, city: r.state.place?.city ?? 'elea', savedAt: r.savedAt };
  });
}
