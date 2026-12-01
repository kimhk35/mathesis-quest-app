// 합성 배경음악과 효과음 — Web Audio 로만 만든다(소리 파일·외부 서비스 없음).
// MATHESIS 도 브라우저 안에서 소리를 합성하므로 같은 방식이다. M 키로 켜고 끈다.
//   audio.play(theme)  'title'|'intro'|'map'|'elea'|'battle'|'boss'
//   audio.sfx(name)    'tap'|'hit'|'weak'|'level'|'coin' + 사건 효과음(SFX_NAMES, 설계서 10.13)
//   audio.toggle()     소리 켬/끔 (저장됨)
//   audio.duck(on)     목소리가 나오는 동안 음악을 35%로 낮춘다(Task 10 더빙이 쓴다)
// 브라우저 규칙상 첫 소리는 사용자가 누르거나 키를 친 뒤에만 난다.

const PREF_KEY = 'mathesis-quest:sound';
const MASTER = 0.2; // 전체 음량은 얌전하게
const DUCK = 0.35;

// ── 도리아 선법(레 도리아): 레 미 파 솔 라 시 도. degree 0 = 가운데 레(D4).
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
export const DORIAN_PITCH_CLASSES = new Set([2, 4, 5, 7, 9, 11, 0]); // D E F G A B C
export function dorianMidi(deg) {
  const oct = Math.floor(deg / 7);
  const i = ((deg % 7) + 7) % 7;
  return 62 + 12 * oct + DORIAN[i];
}
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

// ── 곡: 8분음표 한 칸(step)마다 소리 목록을 돌려주는 순수 함수. 32칸을 되풀이한다.
// 소리 종류: pluck(리라 뜯기) · bass · drum · pad(길게 깔리는 소리)
const L = null;

const ELEA_MELODY = [0, L, 2, L, 4, L, 2, L, 3, L, 5, L, 4, L, L, L, 0, L, 2, L, 4, L, 6, L, 5, L, 4, L, 2, L, L, L];
const TITLE_MELODY = [4, L, L, L, L, L, 2, L, L, L, L, L, 3, L, L, L, L, L, 0, L, L, L, L, L, 2, L, L, L, L, L, L, L];
// 인트로: 밤의 도서관 — 아주 느리게, 길게 깔린 소리 위에 띄엄띄엄 높은 리라(질문처럼 위로 올라가다 멈춘다).
const INTRO_MELODY = [L, L, L, L, 4, L, L, L, L, L, 5, L, L, L, L, L, L, L, L, L, 7, L, L, L, L, L, 6, L, L, L, L, L];
const MAP_MELODY = [0, L, L, 4, L, L, 2, L, L, 5, L, L, 4, L, L, L, 0, L, L, 4, L, L, 6, L, L, 5, L, L, 3, L, L, L];
const BATTLE_BASS = [-7, L, -7, L, -5, L, -7, L, -7, L, -7, L, -4, L, -5, L, -7, L, -7, L, -5, L, -7, L, -3, L, -4, L, -5, L, -4, L];
const BATTLE_STAB = [L, L, L, L, 4, L, L, L, L, L, L, L, 5, L, L, L, L, L, L, L, 4, L, L, L, L, L, 3, L, 2, L, L, L];
const BOSS_BASS = [-7, -7, L, -7, -5, L, -7, -7, -7, L, -7, -4, -5, L, -4, L, -7, -7, L, -7, -5, L, -3, L, -4, -4, L, -5, -7, L, -5, L];
const BOSS_STAB = [4, L, L, 5, L, L, 6, L, L, 5, L, L, 4, L, 2, L, 4, L, L, 5, L, L, 6, L, 7, L, 6, L, 5, L, 4, L];

export const THEMES = {
  title: {
    bpm: 56,
    step: (i) => {
      const out = [];
      if (i % 16 === 0) out.push({ k: 'pad', deg: -7, dur: 4.5, vel: 0.5 }, { k: 'pad', deg: -3, dur: 4.5, vel: 0.35 });
      if (TITLE_MELODY[i % 32] != null) out.push({ k: 'pluck', deg: TITLE_MELODY[i % 32], dur: 1.6, vel: 0.5 });
      return out;
    },
  },
  intro: {
    bpm: 48,
    step: (i) => {
      const out = [];
      if (i % 32 === 0) out.push({ k: 'pad', deg: -7, dur: 9, vel: 0.5 }, { k: 'pad', deg: -3, dur: 9, vel: 0.3 });
      if (i % 32 === 16) out.push({ k: 'pad', deg: -9, dur: 9, vel: 0.45 }, { k: 'pad', deg: -5, dur: 9, vel: 0.28 });
      const m = INTRO_MELODY[i % 32];
      if (m != null) out.push({ k: 'pluck', deg: m, dur: 2.4, vel: 0.4 });
      return out;
    },
  },
  map: {
    bpm: 70,
    step: (i) => {
      const out = [];
      if (i % 16 === 0) out.push({ k: 'pad', deg: -7, dur: 3.6, vel: 0.45 }, { k: 'pad', deg: -2, dur: 3.6, vel: 0.3 });
      if (MAP_MELODY[i % 32] != null) out.push({ k: 'pluck', deg: MAP_MELODY[i % 32], dur: 1.2, vel: 0.5 });
      return out;
    },
  },
  elea: {
    bpm: 86,
    step: (i) => {
      const out = [];
      const m = ELEA_MELODY[i % 32];
      if (m != null) out.push({ k: 'pluck', deg: m, dur: 1.0, vel: 0.65 });
      if (i % 16 === 0) out.push({ k: 'bass', deg: -7, dur: 1.4, vel: 0.5 });
      if (i % 16 === 8) out.push({ k: 'bass', deg: -3, dur: 1.2, vel: 0.4 });
      if (i % 32 === 0) out.push({ k: 'pad', deg: -7, dur: 6, vel: 0.25 });
      return out;
    },
  },
  battle: {
    bpm: 112,
    step: (i) => {
      const out = [];
      if (i % 8 === 0 || i % 8 === 5) out.push({ k: 'drum', vel: 0.9 });
      else if (i % 4 === 2) out.push({ k: 'drum', vel: 0.45 });
      const b = BATTLE_BASS[i % 32];
      if (b != null) out.push({ k: 'bass', deg: b, dur: 0.35, vel: 0.55 });
      const s = BATTLE_STAB[i % 32];
      if (s != null) out.push({ k: 'pluck', deg: s, dur: 0.5, vel: 0.5 });
      return out;
    },
  },
  boss: {
    bpm: 148,
    step: (i) => {
      const out = [];
      if (i % 4 === 0) out.push({ k: 'drum', vel: 1 });
      else if (i % 2 === 0) out.push({ k: 'drum', vel: 0.5 });
      const b = BOSS_BASS[i % 32];
      if (b != null) out.push({ k: 'bass', deg: b, dur: 0.25, vel: 0.6 });
      const s = BOSS_STAB[i % 32];
      if (s != null) out.push({ k: 'pluck', deg: s, dur: 0.4, vel: 0.55 });
      return out;
    },
  },
};
// 새 곡이 없는 도시가 쓰는 곡: 시라쿠사·케랄라는 엘레아 곡을 함께 쓴다(main.js themeFor)
export const CITY_THEME = { syracuse: 'elea', sangamagrama: 'elea', 'cambridge-hanover': 'elea', 'st-petersburg': 'elea', gottingen: 'elea', paris: 'elea', 'gottingen-riemann': 'elea', berlin: 'elea', halle: 'elea' };

// ── 소리 켬/끔 저장(시험하기 쉽게 저장소를 받는다)
export function loadPref(storage = globalThis.localStorage) {
  try { return storage.getItem(PREF_KEY) !== 'off'; } catch { return true; }
}
export function savePref(on, storage = globalThis.localStorage) {
  try { storage.setItem(PREF_KEY, on ? 'on' : 'off'); return true; } catch { return false; }
}

// ── 실제 소리(브라우저에서만)
let enabled = loadPref();
let wanted = null; // 틀려고 하는 곡
let ctxA = null;
let master = null;
let musicBus = null;
let noiseBuf = null;
let unlocked = false;
let current = null; // {name, gain, timer, next, step}
let ducked = false;
const listeners = new Set();
const played = []; // 시험·점검용: 실제로 낸 효과음 이름(최근 40개)

function ensureContext() {
  if (ctxA) return ctxA;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  try {
    ctxA = new AC();
    master = ctxA.createGain();
    master.gain.value = MASTER;
    master.connect(ctxA.destination);
    musicBus = ctxA.createGain();
    musicBus.gain.value = ducked ? DUCK : 1;
    musicBus.connect(master);
    const n = Math.floor(ctxA.sampleRate * 1.6); // 잡음 1.6초(사건 효과음 'pour'가 가장 길다)
    noiseBuf = ctxA.createBuffer(1, n, ctxA.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  } catch { ctxA = null; }
  return ctxA;
}

function env(g, t, peak, attack, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function osc(type, freq, t, dur, dest, peak, attack = 0.006) {
  const o = ctxA.createOscillator();
  const g = ctxA.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  env(g, t, peak, attack, dur);
  o.connect(g).connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
  return o;
}

function voice(ev, t, dest, secPerStep) {
  const hz = ev.deg != null ? midiHz(dorianMidi(ev.deg)) : 0;
  switch (ev.k) {
    case 'pluck': // 리라: 삼각파 + 한 옥타브 위 작은 소리, 짧게 감쇠
      osc('triangle', hz, t, ev.dur, dest, 0.5 * ev.vel);
      osc('sine', hz * 2, t, ev.dur * 0.5, dest, 0.12 * ev.vel);
      break;
    case 'bass':
      osc('triangle', hz, t, ev.dur, dest, 0.6 * ev.vel, 0.01);
      break;
    case 'pad':
      osc('sine', hz, t, ev.dur, dest, 0.3 * ev.vel, Math.min(1.2, ev.dur / 3));
      break;
    case 'drum': { // 낮은 북: 소리가 뚝 떨어지는 사인파
      const o = ctxA.createOscillator();
      const g = ctxA.createGain();
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(48, t + Math.min(0.2, secPerStep * 1.5));
      env(g, t, 0.9 * ev.vel, 0.004, 0.28);
      o.connect(g).connect(dest);
      o.start(t);
      o.stop(t + 0.35);
      break;
    }
    default:
  }
}

function startTheme(name) {
  const theme = THEMES[name];
  if (!theme || !ensureContext()) return;
  stopCurrent(0.5);
  const gain = ctxA.createGain();
  gain.gain.setValueAtTime(0.0001, ctxA.currentTime);
  gain.gain.linearRampToValueAtTime(1, ctxA.currentTime + 0.4);
  gain.connect(musicBus);
  const secPerStep = 60 / theme.bpm / 2;
  const cur = { name, gain, step: 0, next: ctxA.currentTime + 0.08, timer: null };
  const tick = () => {
    while (cur.next < ctxA.currentTime + 0.3) {
      for (const ev of theme.step(cur.step)) voice(ev, cur.next, gain, secPerStep);
      cur.step += 1;
      cur.next += secPerStep;
    }
  };
  tick();
  cur.timer = setInterval(tick, 90);
  current = cur;
}

function stopCurrent(fade = 0.3) {
  if (!current) return;
  const old = current;
  current = null;
  clearInterval(old.timer);
  try {
    old.gain.gain.cancelScheduledValues(ctxA.currentTime);
    old.gain.gain.setValueAtTime(old.gain.gain.value, ctxA.currentTime);
    old.gain.gain.linearRampToValueAtTime(0.0001, ctxA.currentTime + fade);
  } catch { /* 무시 */ }
  setTimeout(() => { try { old.gain.disconnect(); } catch { /* 무시 */ } }, fade * 1000 + 600);
}

function refresh() {
  if (!unlocked || !ctxA) return;
  if (enabled && wanted) {
    if (ctxA.state === 'suspended') ctxA.resume().catch(() => {});
    if (!current || current.name !== wanted) startTheme(wanted);
  } else {
    stopCurrent(0.2);
  }
}

function notify() {
  if (typeof document !== 'undefined') document.documentElement.dataset.sound = enabled ? 'on' : 'off';
  for (const fn of listeners) { try { fn(enabled); } catch { /* 무시 */ } }
}

// 첫 누름/키 입력 뒤에 소리 장치를 연다.
function unlock() {
  if (unlocked) return;
  if (!ensureContext()) return;
  unlocked = true;
  ctxA.resume?.().catch(() => {});
  refresh();
}

// ── 효과음
const SFX = {
  tap: (t, d) => { osc('triangle', 880, t, 0.07, d, 0.35, 0.003); },
  hit: (t, d) => {
    osc('sine', 150, t, 0.16, d, 0.7, 0.004).frequency.exponentialRampToValueAtTime(55, t + 0.14);
    const n = ctxA.createBufferSource();
    const g = ctxA.createGain();
    n.buffer = noiseBuf;
    env(g, t, 0.35, 0.003, 0.1);
    n.connect(g).connect(d);
    n.start(t);
    n.stop(t + 0.15);
  },
  weak: (t, d) => {
    SFX.hit(t, d);
    osc('triangle', midiHz(dorianMidi(4) + 12), t + 0.04, 0.4, d, 0.4, 0.004);
    osc('triangle', midiHz(dorianMidi(7) + 12), t + 0.12, 0.5, d, 0.4, 0.004);
  },
  level: (t, d) => {
    [0, 2, 4, 7].forEach((deg, i) => osc('triangle', midiHz(dorianMidi(deg)), t + i * 0.11, 0.6, d, 0.45, 0.005));
  },
  coin: (t, d) => {
    osc('sine', 1568, t, 0.12, d, 0.35, 0.002);
    osc('sine', 2093, t + 0.07, 0.35, d, 0.35, 0.002);
  },
  // ── 사건 효과음(설계서 10.13): 모두 짧은 합성음
  sand: (t, d) => { noise(t, d, 0.25, 0.32, { type: 'bandpass', f: 2400, q: 0.9 }, 0.03); }, // 모래 긁는 소리
  whoosh: (t, d) => { // 화살이 바람을 가름
    noise(t, d, 0.5, 0.4, { type: 'bandpass', f: 1800, to: 500, q: 1.4 }, 0.12);
    osc('sine', 1400, t, 0.45, d, 0.08, 0.05).frequency.exponentialRampToValueAtTime(520, t + 0.45);
  },
  stop: (t, d) => { // 낮은 '탁'
    osc('sine', 160, t, 0.12, d, 0.75, 0.002).frequency.exponentialRampToValueAtTime(70, t + 0.1);
    noise(t, d, 0.05, 0.25, { type: 'lowpass', f: 1200 }, 0.002);
  },
  grain: (t, d) => { osc('sine', 3200, t, 0.03, d, 0.08, 0.001); }, // 좁쌀 한 알: 아주 작은 tick
  pour: (t, d) => { noise(t, d, 1.4, 0.5, { type: 'bandpass', f: 1500, q: 0.6 }, 0.45); }, // 와르르(커졌다 작아짐)
  splash: (t, d) => { // 물동이에 '첨벙': 떨어지는 맑은 음 + 짧은 물 소리
    osc('sine', 900, t, 0.18, d, 0.22, 0.004).frequency.exponentialRampToValueAtTime(260, t + 0.16);
    noise(t, d, 0.45, 0.28, { type: 'bandpass', f: 900, to: 400, q: 0.8 }, 0.02);
  },
  zoom: (t, d) => { osc('sine', 660, t, 0.8, d, 0.3, 0.1).frequency.exponentialRampToValueAtTime(180, t + 0.8); },
  rub: (t, d) => { noise(t, d, 0.3, 0.3, { type: 'lowpass', f: 600 }, 0.08); },
  seep: (t, d) => { noise(t, d, 0.7, 0.22, { type: 'lowpass', f: 320 }, 0.3); },
  rise: (t, d) => { // 그림자가 일어섬: 올라가는 낮은 소리
    osc('sine', 55, t, 2.4, d, 0.55, 1.2).frequency.exponentialRampToValueAtTime(140, t + 2.4);
    osc('triangle', 82, t, 2.4, d, 0.18, 1.4).frequency.exponentialRampToValueAtTime(210, t + 2.4);
  },
  join: (t, d) => { [0, 2, 4].forEach((deg) => osc('sine', midiHz(dorianMidi(deg) + 12), t, 1.6, d, 0.28, 0.004)); }, // 3화음 종
  road: (t, d) => {
    osc('sine', midiHz(dorianMidi(4) + 12), t, 0.25, d, 0.3, 0.003);
    osc('sine', midiHz(dorianMidi(7) + 12), t + 0.09, 0.4, d, 0.3, 0.003);
  },
  card: (t, d) => { noise(t, d, 0.06, 0.3, { type: 'highpass', f: 1500 }, 0.002); osc('triangle', 520, t, 0.06, d, 0.2, 0.002); },
  wrong: (t, d) => {
    osc('triangle', midiHz(dorianMidi(-3)), t, 0.22, d, 0.4, 0.005);
    osc('triangle', midiHz(dorianMidi(-5)), t + 0.16, 0.32, d, 0.4, 0.005);
  },
  solve: (t, d) => { SFX.level(t, d); },
};
export const SFX_NAMES = Object.keys(SFX);

/** 잡음 한 줄기: filter {type, f, to?, q?}, 길이 dur, 꼭대기 peak(attack초에 닿음) */
function noise(t, d, dur, peak, filter, attack = 0.01) {
  const n = ctxA.createBufferSource();
  const g = ctxA.createGain();
  const f = ctxA.createBiquadFilter();
  n.buffer = noiseBuf;
  n.loop = true;
  f.type = filter.type;
  f.frequency.setValueAtTime(filter.f, t);
  if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, t + dur);
  if (filter.q) f.Q.value = filter.q;
  env(g, t, peak, attack, dur);
  n.connect(f).connect(g).connect(d);
  n.start(t);
  n.stop(t + dur + 0.05);
}

export const audio = {
  play(theme) {
    wanted = THEMES[theme] ? theme : null;
    refresh();
  },
  sfx(name) {
    if (!enabled || !unlocked || !ctxA || !SFX[name]) return;
    if (ctxA.state === 'suspended') ctxA.resume().catch(() => {});
    played.push(name);
    if (played.length > 40) played.shift();
    try { SFX[name](ctxA.currentTime + 0.005, master); } catch { /* 소리 장치 문제로 게임이 멈추지 않게 */ }
  },
  toggle() { return audio.setEnabled(!enabled); },
  setEnabled(on) {
    const next = !!on;
    if (next === enabled) return enabled;
    enabled = next;
    savePref(enabled);
    refresh();
    notify();
    return enabled;
  },
  isOn: () => enabled,
  /** 목소리(더빙)가 나오는 동안 음악을 35%로 낮춘다. */
  duck(on) {
    ducked = !!on;
    if (!musicBus) return;
    const g = musicBus.gain;
    g.cancelScheduledValues(ctxA.currentTime);
    g.setTargetAtTime(ducked ? DUCK : 1, ctxA.currentTime, 0.08);
  },
  /** 소리 상태가 바뀔 때마다 부른다(단추 모양·저장용). */
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  /** 시험·점검용 */
  status: () => ({ enabled, unlocked, theme: current?.name ?? null, wanted, ducked, sfx: [...played] }),
};

if (typeof document !== 'undefined') {
  const once = () => {
    unlock();
    if (unlocked) for (const e of ['pointerdown', 'keydown', 'touchend']) document.removeEventListener(e, once, true);
  };
  for (const e of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(e, once, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctxA) return;
    if (document.hidden) ctxA.suspend?.().catch(() => {});
    else if (enabled) ctxA.resume?.().catch(() => {});
  });
  document.documentElement.dataset.sound = enabled ? 'on' : 'off';
}
