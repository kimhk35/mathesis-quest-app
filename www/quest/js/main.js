// 시작과 화면 전환(router). 화면 모듈: export function mount(root, ctx) -> 정리 함수
import { createStorage, newGame, saveSettings } from './state.js';
import { audio, THEMES, CITY_THEME } from './audio.js';
import { voice } from './voice.js';
import { el, svg } from './ui/dom.js';
import { UI, fill } from './data/ui-text.js';
import { TIERS, tierOf } from './rules/tier.js';
import { startSW } from './pwa.js';

// MATHESIS 와 같은 테마 키를 읽어 맞춘다.
try {
  const t = localStorage.getItem('mathesis-theme');
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
} catch { /* 저장소가 막혀 있으면 기본(어두운) 테마 */ }

// 홈 화면 앱: 서비스 워커는 첫 화면이 다 뜬 뒤에 등록한다(js/pwa.js — 내 컴퓨터에서는 주소에 ?sw=1 이 있을 때만).
if (document.readyState === 'complete') startSW(); else addEventListener('load', () => startSW(), { once: true });

const screens = {
  title: () => import('./ui/title.js'),
  intro: () => import('./ui/intro.js'),
  map: () => import('./ui/map.js'),
  city: () => import('./ui/city.js'),
  talk: () => import('./ui/talk.js'),
  battle: () => import('./ui/battle-view.js'),
  ending: () => import('./ui/ending.js'),
  museum: () => import('./ui/museum.js'), // 전시관(첫 화면 단추 — 설계서 10.18) // 10장 끝 화면(dawn-library 끝 · 지도 메뉴 '끝 화면 다시 보기')
  // 가방·동료·도감·상점·여관은 한 모듈(ui/menus.js)에 있다.
  bag: () => menu('mountBag'),
  party: () => menu('mountParty'),
  codex: () => menu('mountCodex'),
  shop: () => menu('mountShop'),
  inn: () => menu('mountInn'),
};
function menu(name) {
  return import('./ui/menus.js').then((m) => ({ mount: m[name] }));
}

const root = document.getElementById('app');
// 모든 화면이 같은 ctx 객체를 받는다(ctx.state를 바꾸면 다음 화면도 그 상태를 본다).
export const ctx = { storage: createStorage(), state: null, slot: null, params: {}, go };

let cleanup = null;
let token = 0;

// ── 소리: 화면마다 곡을 고르고, 스피커 단추·M 키로 켜고 끈다.
const themeFor = (screen, params) => {
  if (screen === 'title' || screen === 'museum') return 'title';
  if (screen === 'intro') return 'intro';
  if (screen === 'ending') return 'title'; // 끝 화면: 해설 목소리 없이 배경 음악만(첫 화면의 곡으로 맺는다)
  if (screen === 'battle') return params.boss ? 'boss' : 'battle';
  if (screen === 'map') return 'map';
  const city = params.city ?? ctx.state?.place?.city;
  const theme = CITY_THEME[city] ?? city;
  return THEMES[theme] ? theme : 'map';
};

const SPEAKER = '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
const speaker = el('button', { class: 'snd', type: 'button' });
function drawSpeaker(on) {
  speaker.replaceChildren(svg(`${SPEAKER}${on ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5"/>'}`, { viewBox: '0 0 24 24', 'aria-hidden': 'true' }));
  speaker.setAttribute('aria-label', on ? UI.sound.on : UI.sound.off);
  speaker.setAttribute('aria-pressed', String(on));
}
drawSpeaker(audio.isOn());
speaker.addEventListener('click', () => audio.toggle());
document.body.append(speaker);

// ── 설정 창: 난이도 · 쉬움 · 소리(스피커와 같은 값) · 목소리. 지도·도시·대화에서 톱니 단추로 연다.
const gear = el('button', { class: 'snd gear', type: 'button', 'aria-label': UI.settings.open, 'aria-haspopup': 'dialog', hidden: true },
  svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }));
document.body.append(gear);
let settingsOpen = null;
// 설정 창이 떠 있는지. 화면들은 이것이 참이면 초점을 가져가지 않고 키로 대사를 넘기지 않는다(닫으면 초점이 돌아온다).
ctx.modalOpen = () => !!settingsOpen;
function setSetting(key, value) {
  if (key === 'voice') { voice.enabled = value; if (!value) voice.stop(); }
  ctx.state = { ...ctx.state, settings: { ...ctx.state.settings, [key]: value } };
  // 설정만 저장본에 덮어쓴다 — 대화 도중의 반쯤 끝난 상태는 저장하지 않는다(화면을 떠날 때 저장됨).
  if (ctx.slot != null) saveSettings(ctx.slot, ctx.state.settings, ctx.storage);
}
function openSettings() {
  if (settingsOpen || !ctx.state) return;
  const S = UI.settings;
  const ROWS = [
    { key: 'tier', label: S.tierLabel, hint: S.tierHint, cycle: true,
      get: () => TIERS.find((t) => t.id === tierOf(ctx.state)).name,
      next: () => { const i = TIERS.findIndex((t) => t.id === tierOf(ctx.state)); setSetting('tier', TIERS[(i + 1) % TIERS.length].id); } },
    { key: 'easy', label: S.easy, hint: S.easyHint, get: () => !!ctx.state.settings?.easy, set: (v) => setSetting('easy', v) },
    { key: 'sound', label: S.sound, hint: S.soundHint, get: () => audio.isOn(), set: (v) => audio.setEnabled(v) },
    { key: 'voice', label: S.voice, hint: S.voiceHint, get: () => ctx.state.settings?.voice !== false, set: (v) => setSetting('voice', v) },
  ];
  const live = el('p', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const rows = ROWS.map((r) => {
    const b = el('button', { class: 'stat set-row', type: 'button', ...(r.cycle ? {} : { role: 'switch' }), 'data-key': r.key },
      el('span', { class: 'st-name' }, el('b', { text: r.label }), el('small', { text: r.hint })),
      el('span', { class: 'st-val' }));
    const draw = r.cycle
      ? () => { b.lastChild.textContent = r.get(); b.removeAttribute('aria-checked'); }
      : () => { b.setAttribute('aria-checked', String(r.get())); b.lastChild.textContent = r.get() ? S.on : S.off; };
    draw();
    // 돌림 단추(난이도)는 글자만 바뀌어 화면 읽기 프로그램이 새 값을 읽지 않으므로, 알림 칸으로 알려 준다.
    b.addEventListener('click', () => { if (r.cycle) { r.next(); live.textContent = fill(S.tierNow, { t: r.get() }); } else r.set(!r.get()); draw(); });
    b.redraw = draw;
    return b;
  });
  const closeBtn = el('button', { class: 'btn ghost', type: 'button', text: S.close });
  const box = el('div', { class: 'result sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'set-title' },
    el('h2', { id: 'set-title', text: S.title }), el('div', { class: 'stats' }, ...rows), live, el('p', { class: 'set-credit', text: S.credit }), el('div', { class: 'actions' }, closeBtn));
  const veil = el('div', { class: 'result-veil set-veil' }, box);
  const offSound = audio.onChange(() => rows.forEach((r) => r.redraw()));
  const close = () => {
    offSound();
    veil.remove(); settingsOpen = null;
    document.removeEventListener('keydown', onKey, true);
    // 대화 중이면 초점을 대화 화면으로 돌린다(톱니에 남으면 Space/Enter가 설정을 다시 연다).
    // 설정이 떠 있는 동안 퍼즐이 열렸으면(아래 화면은 inert) 퍼즐 안으로.
    (document.querySelector('body > .puzzle button:not(:disabled)') ?? root.querySelector('.talk-screen') ?? gear).focus({ preventScroll: true });
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const items = [...box.querySelectorAll('button')];
    const first = items[0]; const last = items.at(-1); const at = document.activeElement;
    if (e.shiftKey && (at === first || !box.contains(at))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (at === last || !box.contains(at))) { e.preventDefault(); first.focus(); }
  };
  veil.addEventListener('click', (e) => { if (e.target === veil) close(); });
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  document.body.append(veil);
  settingsOpen = close;
  rows[0].focus({ preventScroll: true });
}
gear.addEventListener('click', openSettings);
// 소리 설정은 저장 칸(state.settings.sound)과 이 브라우저(localStorage)에 모두 남긴다. 입구 화면은 후자를 따른다.
audio.onChange((on) => {
  drawSpeaker(on);
  syncSound(true);
});
function syncSound(save = false) {
  const s = ctx.state;
  if (!s || s.settings?.sound === audio.isOn()) return;
  ctx.state = { ...s, settings: { ...s.settings, sound: audio.isOn() } };
  if (save && ctx.slot != null) saveSettings(ctx.slot, ctx.state.settings, ctx.storage); // 설정만(진행 상태는 그대로)
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (e.target.closest?.('input,textarea,select')) return;
  if (e.code === 'KeyM' || e.key === 'm' || e.key === 'M') audio.toggle();
});
// 탭이 가려지면 모든 화면의 CSS 장식 움직임(인장 부름·괴물 숨쉬기·금실 떨림·손잡이 맥박 등 무한 반복)도 멈춘다.
// 사건·경주의 Web Animations·타이머는 대화 화면(stage.js)이 따로 멈춘다 — 이 class는 CSS 움직임만 묶는다.
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('tab-hidden', document.hidden));
// 모든 단추를 누르면 작은 '톡' 소리(제 소리를 내는 단추 data-own-sfx — 퍼즐 카드 — 는 빼고)
document.addEventListener('click', (e) => {
  if (e.target.closest?.('button:not(:disabled)') && !e.target.closest('.snd,[data-own-sfx]')) audio.sfx('tap');
}, true);

export async function go(screen, params = {}) {
  const my = ++token;
  const load = screens[screen];
  if (!load) throw new Error(`알 수 없는 화면: ${screen}`);
  const mod = await load();
  if (my !== token) return;
  if (cleanup) { try { cleanup(); } catch { /* 무시 */ } cleanup = null; }
  root.replaceChildren();
  ctx.params = params;
  syncSound();
  voice.enabled = ctx.state?.settings?.voice !== false; // 저장 칸의 목소리 설정을 따른다(없으면 켬)
  if (screen !== 'talk' && screen !== 'city') voice.stop();
  settingsOpen?.();
  gear.hidden = !(ctx.state && (screen === 'map' || screen === 'city' || screen === 'talk')); // 대화 중에도 난이도를 바꿀 수 있다(다음 줄부터 따름)
  audio.play(themeFor(screen, params));
  cleanup = mod.mount(root, ctx) || null;
}

// 시험용: ?debug=battle:<적 id>[,<적 id>] 이면 새 상태(주인공 + 제논 1레벨, 빵 2개)로 바로 전투.
// 저장 칸이 없으므로 저장하지 않는다. 이 매개변수가 없으면 아무 일도 하지 않는다.
// ?debug=scene:<장면 id>[@<장소>][&tier=<난이도>] 이면 새 상태(주인공 + 제논 손님)로 그 장면을 바로 연다(저장 칸 없음).
// ?city=<도시> 이면 그 장을 막 시작한 상태로 시작한다 — 장마다 어떤 상태인지는 rules/presets.js(chapterStart).
async function debugScene(spec) {
  const m = /^scene:([a-z0-9-]+)(?:@([a-z]+))?$/.exec(spec ?? '');
  if (!m) return false;
  const [{ CITIES }, { chapterStart }] = await Promise.all([import('./data/cities/index.js'), import('./rules/presets.js')]);
  const q = new URLSearchParams(location.search);
  const city = CITIES[q.get('city') ?? 'elea'];
  if (!city || !city.scenes[m[1]]) return false;
  ctx.state = chapterStart(city.id, q.get('tier'));
  go('talk', { scene: m[1], city: city.id, place: m[2] ?? undefined });
  return true;
}

async function debugStart(spec) {
  if (spec?.startsWith('scene:')) return debugScene(spec);
  const m = /^battle:([a-z0-9,-]+)$/.exec(spec ?? '');
  if (!m) return false;
  const [{ ENEMIES }, { CITIES }, { joinParty }, { chapterStart }] = await Promise.all([
    import('./data/enemies.js'), import('./data/cities/index.js'), import('./rules/story.js'), import('./rules/presets.js'),
  ]);
  const enemies = m[1].split(',').filter((id) => ENEMIES[id]);
  if (!enemies.length) return false;
  const city = CITIES[new URLSearchParams(location.search).get('city') ?? 'elea'];
  if (!city) return false;
  // 10장 마지막 싸움(finale 적, ?debug=battle:boundless&city=halle): 보스전이 아니라 마지막 싸움으로 연다 — 칸토어가 없으면 합류(주인공 − 2), 이기면 win:finale
  const finale = enemies.some((id) => ENEMIES[id].finale);
  const boss = !finale && enemies.includes(city.boss);
  const d = city.id === 'elea' ? joinParty(newGame('지우'), 'zeno') : chapterStart(city.id, new URLSearchParams(location.search).get('tier'));
  const base = { ...d, bag: { ...d.bag, bread: 2 } }; // 4장 시작 상태의 생각 조각은 남긴다
  // ?combos=half-cubed 이면 합동 기술을 이미 익힌 상태로 시작한다(시험용).
  const combos = (new URLSearchParams(location.search).get('combos') ?? '').split(',').filter((id) => /^[a-z-]+$/.test(id));
  ctx.state = combos.length ? { ...base, flags: { ...base.flags, combos } } : base;
  // ?bench=archimedes 이면 그 동료를 파티에서 빼 대기 자리에 둔다(보스 출전 규칙 시험용). ?tier=middle 이면 그 난이도(2장 시작 상태에만 적용).
  // 쉼표로 여럿(?bench=zeno,archimedes)도 된다.
  // ?drop=piece-steady 이면 그 물건을 가방과 도감에서 뺀다(8장 생각 조각을 얻지 않은 저장 시험용 — 쉼표로 여럿. hasItem은 도감도 본다).
  const drop = (new URLSearchParams(location.search).get('drop') ?? '').split(',').filter(Boolean);
  if (drop.length) {
    ctx.state = {
      ...ctx.state,
      bag: Object.fromEntries(Object.entries(ctx.state.bag ?? {}).filter(([id]) => !drop.includes(id))),
      codex: { ...ctx.state.codex, items: (ctx.state.codex?.items ?? []).filter((id) => !drop.includes(id)) },
    };
  }
  const bench = (new URLSearchParams(location.search).get('bench') ?? '').split(',').filter(Boolean);
  if (bench.length) ctx.state = { ...ctx.state, party: ctx.state.party.filter((id) => !bench.includes(id)) };
  // 4장·5장·6장·7장·8장·9장 보스: 꼭 필요한 동료(뉴턴·라이프니츠 / 오일러 / 가우스 / 코시 / 리만 / 바이어슈트라스) 가운데 아직 명단에 없는 사람을 합류시켜 대기 자리에 둔다(주인공 레벨 − 2).
  // 파티는 그대로 — 전투가 그 동료를 싸우는 자리로 데려오는지 시험한다. 이미 명단에 있는 동료(3장 마다바)는 건드리지 않는다(?bench 시험 그대로).
  if (boss && city.bossNeeds) {
    for (const id of [].concat(city.bossNeeds)) if (!ctx.state.roster?.[id]) ctx.state = joinParty(ctx.state, id, { level: ctx.state.level - 2 });
  }
  if (finale && !ctx.state.roster?.cantor) ctx.state = joinParty(ctx.state, 'cantor', { level: ctx.state.level - 2 });
  if (finale) {
    go('battle', { enemies, boss: false, kind: 'finale', finale: true, city: city.id, then: { screen: 'city', params: { city: city.id, event: 'win:finale' } } });
    return true;
  }
  const event = boss ? 'retreat:boss' : 'win:gate';
  go('battle', { enemies, boss, kind: boss ? 'boss' : 'gate', city: city.id, then: { screen: 'city', params: { city: city.id, event } } });
  return true;
}

const debug = new URLSearchParams(location.search).get('debug');
if (!debug || !(await debugStart(debug))) go('title');
