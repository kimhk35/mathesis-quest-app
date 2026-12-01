// 화면 모듈들이 같이 쓰는 작은 DOM 도우미와 공통 머리줄(HUD)·아이콘
import { expToNext, MAX_LEVEL } from '../rules/growth.js';
import { UI, fill } from '../data/ui-text.js';
import { newBenchOf } from '../rules/story.js';

export const SVG_NS = 'http://www.w3.org/2000/svg';

export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  const { class: cls, text, style, ...rest } = props;
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  if (style) e.setAttribute('style', style);
  for (const [k, v] of Object.entries(rest)) if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.filter((k) => k != null));
  return e;
}

/** 코드에 고정된 SVG 조각(자료 글 없음)을 만든다. */
export function svg(markup, attrs = {}) {
  const s = document.createElementNS(SVG_NS, 'svg');
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
  s.innerHTML = markup;
  return s;
}

export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// 선 아이콘(24×24). 도시 인장과 아래 메뉴에 쓴다.
export const ICON = {
  school: '<path d="M3 9 12 4l9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18"/>',
  market: '<path d="M4 10h16l-1.5 9h-13zM8 10l2-5M16 10l-2-5"/>',
  agora: '<path d="M5 7h14v9H9l-4 3z"/>',
  inn: '<path d="M4 18V9l8-5 8 5v9M9 18v-5h6v5"/>',
  gate: '<path d="M6 20v-8a6 6 0 0 1 12 0v8M3 20h18M12 12v3"/>',
  // 시라쿠사 장소
  sandboard: '<path d="M4 6h16v12H4z"/><circle cx="12" cy="12" r="3.5"/>',
  workshop: '<path d="M4 9h13l3 3h-3v2H8v3H5v-3H4zM9 20h8"/>',
  harbour: '<circle cx="12" cy="6" r="2"/><path d="M12 8v12M7 12h10M5 15c0 3 3 5 7 5s7-2 7-5"/>',
  wall: '<path d="M4 20V9h3v2h2V9h3v2h2V9h3v2h2V9h1v11zM10 20v-5h4v5"/>',
  // 케랄라 장소
  illam: '<path d="M3 10 12 4l9 6M5 10h14M6 10v8M10 10v8M14 10v8M18 10v8M4 20h16"/>',
  ghat: '<path d="M4 6h5v4h5v4h6M3 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  grove: '<path d="M12 21V10M12 10c-1-3-4-4-7-3 2 0 4 1 5 3M12 10c1-3 4-4 7-3-2 0-4 1-5 3M12 10c0-3 1-5 3-6M12 10c0-3-1-5-3-6"/>',
  // 케임브리지·하노버 장소(장터·역참은 market·inn 아이콘을 그대로 쓴다)
  farm: '<path d="M3 11 9 6l6 5M5 10v9h8v-9M8 19v-4h2v4M15 19h6M17 19v-6a2 2 0 0 1 4 0v6"/>',
  study: '<path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11M9 8h5M9 11h5"/>',
  field: '<path d="M3 20h18M5 20v-8M10 20v-8M15 20v-8M20 20v-8M3 14h18M3 17h18M12 4v4M10 6h4"/>',
  // 상트페테르부르크 장소(시장·여관은 market·inn 아이콘을 그대로 쓴다)
  house: '<path d="M4 11 12 5l8 6M6 10v10h12V10M10 20v-5h4v5M16 7V4h2v4.5"/>',
  kunst: '<path d="M12 2v3M10 5h4v4h-4zM8 9h8v3H8zM3 12h18M5 12v8M9 12v8M15 12v8M19 12v8M3 20h18"/>',
  ice: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M10 4.5l2 2 2-2M10 19.5l2-2 2 2"/>',
  // 괴팅겐 장소(장터·여관은 market·inn 아이콘을 그대로 쓴다): 망원경 · 책장 · 숲
  observatory: '<path d="M4 14l12-6 2 4-12 6zM16 8l2-1 2 4-2 1M9 16l-2 5M11 15l2 6M3 21h12"/>',
  library: '<path d="M4 4h3v16H4zM8 6h3v14H8zM12 4h3v16h-3zM16.5 6.5l2.6-.7 3 13.6-2.6.7zM3 20h18"/>',
  forest: '<path d="M8 21v-4M16 21v-3M8 3 3.5 10H6l-3 5h10l-3-5h2.5zM16 7l-3.5 5H14l-2.5 4h9L18 12h1.5z"/>',
  // 파리 장소(레알 시장은 market 아이콘을 그대로 쓴다): 계단식 강의실 · 둥근 지붕 학술원 · 커피잔 · 강 위 돌다리
  polytechnique: '<path d="M4 4h10v6H4zM3 20h18M21 20v-9h-4v3h-4v3H9v3"/>',
  institut: '<path d="M5 11a7 7 0 0 1 14 0M12 4V2M4 11h16M6 11v8M10 11v8M14 11v8M18 11v8M3 20h18"/>',
  cafe: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3c0 2 2 2 2 4M12 3c0 2 2 2 2 4M4 21h14"/>',
  seine: '<path d="M2 9h20M4 9v4a4 4 0 0 1 8 0 4 4 0 0 1 8 0V9M3 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  // 8장 괴팅겐 장소(장터·여관·하인베르크 숲은 market·inn·forest 아이콘을 그대로 쓴다): 박공 다락의 촛불 창 · 기둥 강당
  lodging: '<path d="M4 21V10l8-7 8 7v11zM2 21h20M10 9h4v4h-4zM12 9v4M10 11h4M9 21v-5h6v5"/>',
  aula: '<path d="M3 9h18L12 4zM5 9v9M9.5 9v9M14.5 9v9M19 9v9M3 18h18M2 21h20"/>',
  // 9장 베를린 장소(광장 시장·서재는 market·study 아이콘): 계단식 의자와 칠판의 강의실 · 수프 그릇의 하숙 식당 · 나무와 가스등의 숲
  auditorium: '<path d="M6 3h12v6H6zM9 6h6M4 13h16M6 13v3M18 13v3M3 17h18M5 17v4M19 17v4M3 21h18"/>',
  diner: '<path d="M4 12h16a8 8 0 0 1-5 7H9a8 8 0 0 1-5-7zM9 21h6M9 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4"/>',
  tiergarten: '<path d="M8 21v-5M8 4l5 7h-3l4 5H2l4-5H3zM18 21V9M16 5h4l-.5 4h-3zM16 21h4"/>',
  // 10장 할레 장소(서재·마르크트 광장·강가 여관은 study·market·inn 아이콘): 돌사자 둘이 지키는 기둥 강당 · 언덕 위 성터와 강물
  hall: '<path d="M3 9h18L12 4zM7 9v8M10.5 9v8M13.5 9v8M17 9v8M5 17h14M2 21h20M2 21v-2h3v2M19 21v-2h3v2"/>',
  riverbank: '<path d="M9 11V5h1.5V4H12v1h1.5V4H15v1h1.5v6M4 15l4-4h9l3 4M2 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14M15 6v14"/>',
  bag: '<path d="M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2"/>',
  party: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c0-3.5 2.7-6 6-6s6 2.5 6 6M15 14c3 0 6 2 6 5"/>',
  codex: '<path d="M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z M20 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z"/>',
};
/** 쉼터 화면 인장의 아이콘 이름: 그 도시 쉼터 장소(city.rest — 9장 하숙 식당 'diner'). 없거나 모르는 이름이면 여관 */
export const restIcon = (city) => (Object.hasOwn(ICON, city?.rest ?? '') ? city.rest : 'inn');
export const icon = (name) => svg(ICON[name] ?? '', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });

/** v3 머리줄: 레벨 고리 · 이름(· 도시의 시대) · 다음 레벨까지(가장 높으면 그 말) · 돈. era는 도시 화면에서만 준다 — 같은 이름의 두 괴팅겐(1812년·1854년)을 가린다(8장) */
export function hud(state, currency, era = null) {
  const top = state.level >= MAX_LEVEL; // 가장 높은 레벨: 경험치를 더 쌓지 않으므로 고리를 꽉 채우고 '다음 레벨까지'를 말하지 않는다
  const need = expToNext(state.level);
  const pct = top ? 100 : Math.max(0, Math.min(100, Math.round((state.exp / need) * 100)));
  const lv = el('div', { class: 'lv', style: `--p:${pct}%`, role: 'img', 'aria-label': `레벨 ${state.level}` }, el('span', { text: String(state.level) }));
  const who = el('div', { class: 'who' }, el('b', { text: state.name }), era ? el('small', { class: 'era', text: era }) : null, el('em', { text: top ? UI.city.maxLevel : fill(UI.city.nextLevel, { n: need - state.exp }) }));
  const coin = el('div', { class: 'coin' }, el('i', { 'aria-hidden': 'true' }), String(state.money), ' ', el('small', { text: currency }));
  return el('header', { class: 'hud' }, lv, who, coin);
}

/** 화면 아래 잠깐 뜨는 알림 */
export function toast(parent, text, ms = 2200) {
  parent.querySelector('.toast')?.remove();
  const t = el('div', { class: 'toast', role: 'status', text });
  parent.append(t);
  setTimeout(() => t.remove(), ms);
}

/** 아래 메뉴 단추 하나. '동료' 단추는 새로 대기 자리에 들어온 동료(flags.newBench)가 있으면 점과 설명(aria-label)을 단다 — 동료 화면을 열면 지워진다. */
export function dockButton(key, state, on) {
  const label = UI.city.dock[key];
  const fresh = key === 'party' && newBenchOf(state).length > 0;
  const b = el('button', { type: 'button', class: [on ? 'on' : '', fresh ? 'has-new' : ''].filter(Boolean).join(' ') || null, 'aria-current': on === 'page' ? 'page' : null, 'aria-label': fresh ? UI.city.dockNew : null }, icon(key), el('span', { text: label }));
  if (fresh) b.append(el('i', { class: 'dock-new', 'aria-hidden': 'true' }));
  return b;
}
