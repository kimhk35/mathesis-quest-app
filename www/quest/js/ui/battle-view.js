// 전투 화면(화면예시-v3 기준): 모눈 배경 · 차례 줄 · 괴물(이름·약점 표·집중력 막대) · 동료 칸 3개 · 기술 창.
// 배치는 세로 flex(위치 고정 top 없음)라 폰에서 동료 칸과 기술 창이 겹치지 않는다.
// params: {enemies, boss?, kind?, gift?, city, then:{screen, params}, rematch?}
//   rematch: 전시관 「보스 다시」(ui/museum.js) — 저장하지 않고 보상·레벨도 없다. 끝나면 결과 창 뒤 전시관으로(차례 수를 넘김), 「그만두기」로 언제든 나간다.
//   kind('gate'|'boss'|'millet'|'place', 없으면 boss 여부로 정함) → 도시 자료 art.battle[kind] 배경 그림.
//   gift: 이기면 받을 물건(다섯째 성문 만남의 시 조각). 처음 이길 때 한 번만 주고 결과 창에 밀랍 서판으로 보인다.
//   이기면/물러나면 then으로(도시 + 'win:gate'·'retreat:boss' 사건), 지면 state.place.inn 도시, 도망치면 그 도시로.
import { el, svg, hud, reducedMotion } from './dom.js';
import { drawMonster, monsterIcon } from './monsters.js';
import { backdrop, waxTablet, artUrl } from './art.js';
import { startBattle, legalActions, act, flee, rewards, applyBattleResult, recordRevealed, upcoming, foresight, blinkAway, tagMultOf, shuffleTable, nextShuffle, shuffleSwap, sawBackOf, pairMult, PAIR_MULT, STRICT_MULT, NAMES, NAME_COST, shadowScale } from '../rules/battle.js';
import { spendPoint } from '../rules/growth.js';
import { hasItem } from '../rules/bag.js';
import { giveItem, wakeCity, restPlaceName } from '../rules/story.js';
import { bondLevel, BOND_MAX, addSharedWin } from '../rules/bond.js';
import { SKILLS, COMPANIONS } from '../data/companions.js';
import { ENEMIES } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';
import { PEOPLE_Q, portrait } from '../data/people.js';
import { CITIES } from '../data/cities/index.js';
import { BATTLE_TEXT, FINALE_NAMES } from '../data/battle-text.js';
import { createTalkBox, speaker } from './talkbox.js';
import { UI, fill } from '../data/ui-text.js';
import { saveSlot } from '../state.js';
import { tierOf, tierText, showsLine } from '../rules/tier.js';
import { audio } from '../audio.js';

const T = UI.battle;
const FIGURE = '<circle cx="14" cy="10" r="5"/><path d="M5 27c1-7 5-10 9-10s8 3 9 10"/>';
const STATS = ['curiosity', 'insight', 'grit', 'rigor'];
const alive = (u) => u.focus > 0;
const LONG_NAME = 6; // 이 글자 수부터 동료 칸의 이름을 두 줄로(아르키메데스·바이어슈트라스 — CSS .pm.long)
// 긴 이름은 앞 세 글자 뒤에서만 줄을 바꾼다('바이어 / 슈트라스'·'아르키 / 메데스' — CSS .pm.long b가 keep-all).
// 칸이 넓으면 한 줄 그대로, 좁으면 글씨가 먼저 줄고(.party.four) 그래도 모자라면 이 자리에서 두 줄
const nameText = (name) => {
  const c = [...name];
  return c.length >= LONG_NAME ? el('b', {}, c.slice(0, 3).join(''), el('wbr'), c.slice(3).join('')) : el('b', { text: name });
};
const pct = (a, b) => `${Math.max(0, Math.min(100, (a / Math.max(1, b)) * 100)).toFixed(1)}%`;

function face(u, size) {
  if (PEOPLE_Q[u.id]) return el('img', { src: portrait(u.id, 320), alt: '', width: String(size), height: String(size), decoding: 'async' });
  return el('span', { class: 'me', 'aria-hidden': 'true' }, svg(FIGURE, { viewBox: '0 0 28 28', width: String(size * 0.72), height: String(size * 0.72) }));
}

export function mount(root, ctx) {
  const { go } = ctx;
  if (!ctx.state) { go('title'); return null; }
  const p = ctx.params;
  const city = CITIES[p.city ?? ctx.state.place?.city ?? 'elea']; // 모르는 도시 id는 엘레아로 열지 않고 지도로
  if (!city) { go('map'); return null; }
  const then = p.then ?? { screen: 'city', params: { city: city.id } };
  const enemies = (p.enemies ?? []).filter((id) => ENEMIES[id]);
  if (!enemies.length) { go(then.screen, then.params); return null; }

  // 보스전엔 bossNeeds 동료를 싸우는 자리로(전투 안에서만). 10장 마지막 싸움(p.finale — 〔전투〕 finale)은 이름 붙이기 · 지지 않는 싸움
  let b = startBattle(ctx.state, enemies, p.finale ? { finale: true } : p.boss && city.bossNeeds ? { need: city.bossNeeds } : {});
  let pending = null; // 대상 고르는 중: {action, side, cands}
  let menu = null; // 'items' = 물건 고르는 중
  let over = false;
  let veil = null;
  let lastLegal = [];
  let lastActor = null;
  let noBackHelp = false; // '오차 정함' 배지를 눌러 뜻 한 줄을 기록 위에 보이는 중
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };
  const save = () => { if (ctx.slot != null && !p.rematch) saveSlot(ctx.slot, ctx.state, ctx.storage); };
  const cur = () => b.units.find((u) => u.id === b.order[b.cur]);
  const known = (enemyId) => b.revealed.includes(enemyId) || (ctx.state.codex?.enemies ?? []).includes(enemyId);

  // ── 뼈대
  const turns = el('div', { class: 'turns' });
  const foesBox = el('div', { class: `foes${enemies.length > 1 ? ' many' : ''}` });
  const log = el('p', { class: 'log', 'aria-live': 'polite' });
  const arena = el('div', { class: 'arena' }, foesBox, log);
  const party = el('div', { class: 'party' });
  const skills = el('div', { class: 'skills' });
  const artId = city.art?.battle?.[p.kind ?? (p.boss ? 'boss' : 'gate')] ?? null;
  const stage = el('section', { class: `stage battle${artId ? ' has-art' : ''}`, 'aria-label': b.units.filter((u) => u.side === 'foe').map((u) => u.name).join(' · ') },
    artId ? backdrop(artId, 'b-art') : null,
    hud(ctx.state, city.currency),
    // 휴대폰에선 display:contents(배치 그대로), PC 가로에선 왼쪽 열(괴물)·오른쪽 열(동료·기술)
    el('div', { class: 'b-left' }, turns, arena), el('div', { class: 'b-right' }, party, skills));
  root.append(stage);

  // 괴물 칸은 한 번만 만들고(움직임이 끊기지 않게) 수치만 고친다.
  const foeNodes = new Map();
  for (const u of b.units.filter((x) => x.side === 'foe')) {
    const e = ENEMIES[u.enemyId];
    // 10장 마지막 싸움의 그림자: 약점·집중력 막대 대신 이름 막대(금빛 낱말)와 대사 한 줄
    const shadow = !!u.shadow && !!b.finale;
    const bossMark = (p.boss && u.enemyId === city.boss) || shadow;
    const weak = el('span', { class: 'weak' });
    // 상태 표(부풂·회복·믿음) — 글자만, 있을 때만 보인다
    const states = el('span', { class: 'foe-states' });
    // 8장 뒤섞기 표가 있는 보스: 그림 아래 그린 카드 조각(fx-number-card) 셋 — 글('순서 ×1.5')은 게임이 얹는다. 폰에서는 CSS로 빼고 상태 표 글만 둔다
    // 10장 그림자 조각의 작은 판(table = 꼬리표 배열)은 보통 괴물이라 카드 그림 없이 상태 표 글만
    const cards = u.shuffle?.table === true ? el('span', { class: 'shuf-cards', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => el('span', { class: 'shuf-card' },
      el('img', { src: artUrl('fx-number-card'), alt: '', decoding: 'async', draggable: 'false' }), el('span', { class: 'sc-text' }, el('b'), el('small'))))) : null;
    const bar = el('i');
    const hp = el('span', { class: 'hp', role: 'meter', 'aria-label': fill(T.foeHp, { n: u.name }), 'aria-valuemin': '0', 'aria-valuemax': String(u.maxFocus) }, bar);
    const nb = shadow ? { count: el('span', { class: 'nb-count' }), words: el('span', { class: 'nb-words' }), say: el('p', { class: 'name-say' }) } : null;
    const node = el('button', { class: `foe${shadow ? ' finale' : ''}`, type: 'button', 'data-id': u.id, tabindex: '-1' },
      el('span', { class: 'art' }, drawMonster(u.enemyId)),
      cards,
      el('span', { class: 'foe-name', text: u.name }),
      el('span', { class: 'foe-meta' }, el('span', { class: 'sub', text: bossMark ? `${e.sub} · ${T.boss}` : e.sub }), shadow ? null : weak),
      states, shadow ? el('span', { class: 'name-bar', role: 'group', 'aria-label': T.nameBarLabel }, nb.count, nb.words) : hp, nb?.say);
    node.addEventListener('click', () => pickTarget(u.id));
    foesBox.append(node);
    foeNodes.set(u.id, { node, weak, states, bar, hp, cards, nb });
  }

  // ── 그리기
  function renderTurns() {
    if (over) return; // 끝난 뒤에는 마지막 차례 줄을 그대로 둔다
    const ids = upcoming(b, 6);
    const names = [];
    turns.replaceChildren(el('span', { class: 'lbl', text: T.turns }));
    ids.forEach((id, i) => {
      const u = b.units.find((x) => x.id === id);
      names.push(u.name);
      const t = el('span', { class: `t${i === 0 ? ' now' : ''}${u.side === 'foe' ? ' enemy' : ''}` },
        u.side === 'foe' ? monsterIcon(u.enemyId) : face(u, 34));
      turns.append(t);
    });
    turns.setAttribute('aria-label', `${T.turns}: ${names.join(', ')}`);
  }

  function renderFoes() {
    for (const u of b.units.filter((x) => x.side === 'foe')) {
      const n = foeNodes.get(u.id);
      if (!n) continue;
      if (n.nb) { renderNames(n); aim(u, n); continue; } // 10장 그림자: 이름 막대만(약점·집중력·상태 표 없음)
      n.bar.style.width = pct(u.focus, u.maxFocus);
      n.hp.setAttribute('aria-valuenow', String(u.focus));
      // 8장 뒤섞기 표가 있는 적: 표가 늘 보이므로 알려진 것으로 치고, 지금 표(엔진 shuffleTable)의 ×1.5 꼬리표를 약점으로 보인다 — 고정이면 멈춘 표의 꼭대기. 도감은 그대로
      const table = u.shuffle?.table ? shuffleTable(u.status.shufK ?? 0, u.shuffle.table) : null;
      const open = !!table || known(u.enemyId);
      const weakNames = table ? [BATTLE_TEXT.shuffleTag[table[0][0]]] : u.weak.map((w) => T.tags[w] ?? w);
      n.weak.textContent = open ? fill(T.weak, { w: weakNames.join(' · ') }) : T.weakUnknown;
      n.weak.classList.toggle('unknown', !open);
      // 판정이 걷어 낼 것들을 카드에 글로 — 부풂 n(쌓인 겹)·회복·굳은 방어(믿음/이름 없음)
      const marks = [];
      if (u.status.swell > 0) marks.push(['swell', fill(T.swellBadge, { n: u.status.swell })]);
      if (u.status.mend) marks.push(['mend', T.mendBadge]);
      if (u.nameGuard && !u.nameCalled) marks.push(['guard', T.guardBadge[u.guardSay ?? 'nameCalled']]);
      // 9장 톱니: 겹과 되튐 비율(엔진 sawBackOf에 피해 100을 넣은 값 — 막혔으면 0이라 겹만) · 되튐 막음의 남은 차례(모든 적)
      const saw = u.status.saw ?? 0;
      if (saw > 0) {
        const p100 = sawBackOf(u, null, 100, saw);
        marks.push(['saw', p100 ? fill(T.sawBadge, { n: saw, p: p100 }) : fill(T.sawBadgeStill, { n: saw })]);
      }
      if (u.status.noBack > 0) marks.push(['noback', fill(T.noBackBadge, { n: u.status.noBack })]);
      // 7장 깜빡임: 있음/없음 · 붙잡기로 묶임. '없음'이면 카드에 blink-off(괴물 그림 밝기만 낮춤 — CSS)
      const away = !!blinkAway(u); // 엔진의 피해 ×0.25 판정과 같은 함수(따로 셈하지 않는다)
      if (u.blink) marks.push(['blink', away ? T.blinkBadge.off : T.blinkBadge.on]);
      if (u.status.blinkLock) marks.push(['lock', T.lockBadge]);
      // 8장 뒤섞기: 지금 표(꼭대기 굵게 — 엔진 shuffleTable 그대로) · 순서 고정 n / 제타의 문 고정 · 생각 조각이 있으면 다음 표(nextShuffle). 일반 괴물은 '뒤섞기'만
      const cells = table ? table.map(([k, m]) => fill(T.shufCell, { k: BATTLE_TEXT.shuffleTag[k], m })) : null;
      if (cells) marks.push(['shuf', cells]);
      else if (u.shuffle) marks.push(['shuf', T.shufBadge]);
      // 고정 표시는 순서를 섞는 적(표·뒤섞기가 있는 적)에게만 — 깜빡임의 '붙잡힘'(lock)과 다른 칸(olock)
      if (u.shuffle && u.status.orderFixed) marks.push(['olock', T.orderFixedBadge]);
      else if (u.shuffle && u.status.orderLock > 0) marks.push(['olock', fill(T.orderLockBadge, { n: u.status.orderLock })]);
      const next = b.peek ? nextShuffle(u) : null;
      if (next) {
        const w = next.fixed ? T.orderFixedBadge : next.lock > 0 ? fill(T.orderLockBadge, { n: next.lock })
          : fill(T.shufCell, { k: BATTLE_TEXT.shuffleTag[next.table[0][0]], m: next.table[0][1] });
        marks.push(['peek', fill(T.peekBadge, { w })]);
      }
      n.states.replaceChildren(...(alive(u) ? marks : []).map(([k, text]) => (Array.isArray(text)
        ? el('span', { class: 'fstat', 'data-stat': k }, el('b', { text: text[0] }), ...text.slice(1).flatMap((c) => [T.shufSep, c]))
        : k === 'noback' ? noBackBadge(u, text) : el('span', { class: 'fstat', 'data-stat': k, text }))));
      // 카드 글은 두 줄(꼬리표 / 배율) — 세로 카드 그림 안에 들게
      if (n.cards && table) {
        table.forEach(([k, m], i) => {
          const c = n.cards.children[i];
          c.querySelector('b').textContent = BATTLE_TEXT.shuffleTag[k];
          c.querySelector('small').textContent = `×${m}`;
          c.classList.toggle('top', i === 0);
        });
      }
      n.node.classList.toggle('blink-off', away && alive(u));
      aim(u, n);
    }
  }

  // '오차 정함 n' 배지: 누르면 뜻 한 줄(noBackHelp)이 기록 위에 뜨고 다시 누르면 접힌다. 적을 고르는 중이면 카드 누름(대상 고르기) 그대로.
  // 적 카드가 단추라 배지는 단추 안의 글(span) — 마우스를 올리면 같은 뜻이 title로 보인다
  // 키보드: 적 카드는 대상을 고르지 않을 때 탭 순서 밖(tabindex −1)이라, 배지 자신이 탭 순서에 들고(tabindex 0) Enter·Space로 펼치고 접는다.
  // 대상을 고르는 중에는 배지가 탭 순서에서 빠지고 카드가 들어온다(카드 누름 = 대상 고르기 그대로). 펼친 뜻은 기록(aria-live)으로 읽힌다
  function noBackBadge(u, text) {
    const help = fill(T.noBackHelp, { n: u.status.noBack, m: STRICT_MULT });
    const picking = pending?.side === 'foe';
    const s = el('span', { class: 'fstat tap', 'data-stat': 'noback', title: help, 'aria-expanded': String(noBackHelp), text,
      role: 'button', tabindex: picking ? '-1' : '0', 'aria-label': `${text} — ${T.noBackHelpLabel}` });
    const toggle = (e) => {
      if (pending?.side === 'foe') return;
      e.stopPropagation();
      e.preventDefault();
      const refocus = document.activeElement === s;
      noBackHelp = !noBackHelp;
      renderFoes();
      renderLog();
      if (refocus) foeNodes.get(u.id)?.states.querySelector('[data-stat="noback"]')?.focus({ preventScroll: true });
    };
    s.addEventListener('click', toggle);
    s.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) toggle(e); else { e.preventDefault(); e.stopPropagation(); } }
    });
    // Space는 손을 뗄 때 바깥 카드(단추)의 누름이 되지 않게 막는다
    s.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); } });
    return s;
  }

  // 쓰러짐 표시 · 대상 고르기(고를 수 있는 적만 누를 수 있다)
  function aim(u, n) {
    n.node.classList.toggle('down', !alive(u));
    const can = !!pending && pending.side === 'foe' && pending.cands.includes(u.id);
    n.node.classList.toggle('target', can);
    n.node.tabIndex = can ? 0 : -1;
    n.node.setAttribute('aria-disabled', can ? 'false' : 'true');
  }

  // 10장 이름 막대: '이름 n / 11'과 붙은 이름의 금빛 낱말(붙은 차례대로), 그림자는 붙은 이름마다 2D scale로 작아진다(엔진 shadowScale)
  function renderNames(n) {
    const named = b.finale.named;
    n.nb.count.textContent = fill(T.nameBar, { n: named.length });
    if (n.nb.words.children.length !== named.length) n.nb.words.replaceChildren(...named.map((id) => el('span', { class: 'nb-word', text: FINALE_NAMES[id].name })));
    n.node.querySelector('.art').style.setProperty('--shrink', String(shadowScale(named.length)));
  }

  // 이름이 붙으면: 그 이름의 대사(대본 표)를 막대 아래 한 줄로, 그 장 보스 그림이 0.8초 비쳤다 사라진다(움직임 줄임·가려진 탭이면 그림은 생략)
  function nameShown(id) {
    const n = [...foeNodes.values()].find((x) => x.nb);
    if (!n) return;
    n.nb.say.replaceChildren(...FINALE_NAMES[id].say.flatMap((l, i) => {
      const who = speaker(ctx.state, l.who).name;
      return [i ? ' ' : null, who ? el('b', { text: `${who}: ` }) : null, el('span', { text: l.text })].filter(Boolean);
    }));
    audio.sfx('join');
    if (reducedMotion() || document.hidden) return;
    const img = el('img', { class: 'name-flash', src: artUrl(NAMES.find((x) => x.id === id).art), alt: '', 'aria-hidden': 'true', decoding: 'async', draggable: 'false' });
    n.node.querySelector('.art').append(img);
    later(() => img.remove(), 800);
  }

  function renderParty() {
    party.replaceChildren();
    const now = cur();
    const members = b.units.filter((u) => u.side === 'party');
    for (const u of members) {
      const can = !!pending && pending.side === 'party' && pending.cands.includes(u.id);
      const tag = u.id === 'hero'
        ? el('span', { class: 'heart lvl', text: fill(T.level, { n: ctx.state.level }) })
        : (() => { const n = bondLevel(ctx.state, u.id); return el('span', { class: 'heart', 'aria-label': fill(T.bond, { n }), text: '♥'.repeat(n) + '♡'.repeat(BOND_MAX - n) }); })();
      const card = el(can ? 'button' : 'div', {
        class: ['pm', now?.id === u.id && !over && 'act', !alive(u) && 'down', can && 'target', [...u.name].length >= LONG_NAME && 'long'].filter(Boolean).join(' '),
        'data-id': u.id, type: can ? 'button' : null,
      },
      el('span', { class: 'pm-head' }, face(u, 30), el('span', { class: 'pm-id' }, nameText(u.name), tag)),
      el('span', { class: 'bar' }, el('i', { class: 'life', style: `width:${pct(u.focus, u.maxFocus)}` })),
      el('span', { class: 'bar' }, el('i', { class: 'insp', style: `width:${pct(u.insp, u.maxInsp)}` })),
      el('small', {}, el('span', { text: fill(T.focus, { n: u.focus }) }), el('span', { text: fill(T.insp, { n: u.insp }) })),
      // 7장 수렴 판정의 남은 차례(적 카드 상태 표와 같은 fstat 모양)
      // 8장 뒤섞임(다음 자기 기술 하나가 바뀜) — 같은 fstat 모양
      (u.status.conv > 0 || u.status.shuffle) && alive(u) ? el('span', { class: 'pm-states' },
        u.status.conv > 0 ? el('span', { class: 'fstat', 'data-stat': 'conv', text: fill(T.convBadge, { n: u.status.conv }) }) : null,
        u.status.shuffle ? el('span', { class: 'fstat', 'data-stat': 'shuffle', text: T.shuffledBadge }) : null) : null);
      if (can) card.addEventListener('click', () => pickTarget(u.id));
      party.append(card);
    }
    for (let i = members.length; i < 3; i++) party.append(el('div', { class: 'pm empty', 'aria-hidden': 'true' }, el('span', { text: T.empty })));
    // 넷이 싸우면 휴대폰에선 카드를 한 줄 네 칸으로 줄인다(CSS .party.four — 기술 목록이 두 줄 넘게 보이게)
    party.classList.toggle('four', members.length >= 4);
    stage.classList.toggle('four', members.length >= 4);
  }

  function renderSkills() {
    // 전투가 끝나면 마지막 기술 창을 흐리게 남겨 둔다(창 높이가 출렁이지 않게).
    const u = over ? lastActor : cur();
    const legal = over ? lastLegal : legalActions(b);
    if (!over) { lastLegal = legal; lastActor = u; }
    const head = el('div', { class: 'sk-head' });
    const title = pending ? (pending.side === 'foe' ? T.pickFoe : T.pickAlly) : menu === 'items' ? T.itemsTitle : fill(T.skillsOf, { n: u?.name ?? '' });
    head.append(el('h3', { text: title }));
    if (pending || menu) {
      const c = el('button', { class: 'cancel', type: 'button', text: T.cancel });
      c.addEventListener('click', cancel);
      head.append(c);
    }
    const list = el('div', { class: 'sk-list' });
    if (menu === 'items') {
      legal.filter((a) => a.type === 'item').forEach((a, i) => {
        const it = ITEMS[a.itemId];
        const btn = el('button', { class: 'sk item', type: 'button', 'data-key': String(i + 1) },
          el('span', { class: 'sk-top' }, el('b', { text: it.name }), el('span', { class: 'cost count', text: `×${b.bag[a.itemId]}` })),
          el('span', { class: 'note', text: tierText(it.note, tierOf(ctx.state)) }));
        btn.addEventListener('click', () => choose(a));
        list.append(btn);
      });
    } else {
      // 10장 이름 붙이기(명령 칸 맨 앞): '이름 붙이기 · 영감 2 · 「이름」' — 생각 조각은 '생각 조각', 칸토어는 '대각선 논법 · 열한 번째 이름'
      legal.filter((a) => a.type === 'name').forEach((a) => {
        const def = NAMES.find((x) => x.id === a.nameId);
        const cost = def.skill ? SKILLS[def.skill].cost : NAME_COST;
        const btn = el('button', { class: `sk name${def.skill ? ' last' : ''}`, type: 'button', disabled: a.disabled || over, title: a.disabled ? T.short : null, 'data-name': a.nameId, 'data-skill': def.skill ?? null },
          el('span', { class: 'sk-top' },
            el('b', { text: def.skill ? SKILLS[def.skill].name : T.nameCmd }, def.skill ? el('span', { class: 'tag name-tag', text: T.nameLast }) : null),
            el('span', { class: 'sk-right' }, el('span', { class: `cost${a.disabled ? ' short' : ''}`, text: def.via ? T.nameVia : fill(T.cost, { n: cost }) }))),
          el('span', { class: 'note', text: fill(T.nameOf, { n: FINALE_NAMES[a.nameId].name }) }));
        btn.addEventListener('click', () => choose(a));
        list.append(btn);
      });
      let comboKey = 4; // 합동 기술은 5번부터 차례로 — 글쇠는 9까지만 듣고 표시도 9까지(그 뒤는 Tab·Enter와 누르기)
      legal.filter((a) => a.type === 'skill').forEach((a) => {
        const sk = SKILLS[a.skillId];
        const key = a.combo ? ++comboKey : null;
        // 약점 표시는 엔진의 피해 배율 판정(tagMultOf) 그대로 — 뒤섞기 표가 있는 적은 표가 늘 보이므로 알려진 것으로 친다
        const weakOn = (f) => f.side === 'foe' && alive(f) && (f.shuffle?.table || known(f.enemyId)) && tagMultOf(f, sk.tag) > 1;
        const hitsWeak = sk.kind === 'attack' && sk.tag && b.units.some(weakOn);
        const picked = pending?.action.skillId === a.skillId;
        // 합동 기술의 짝이 쓰러졌는지, 대기 자리에 있는지 가려 말한다(엔진 reason은 둘 다 'partner')
        // 10장: 칸토어의 대각선 논법은 다른 이름 열 개가 붙기 전엔 흐리고 까닭을 보인다(같은 '까닭' 칸)
        const noPartner = a.reason === 'partner' ? (b.bench.some((x) => sk.combo.includes(x.id)) ? T.benchPartner : T.noPartner) : a.reason === 'names' ? T.namesFirst : null;
        const hitsWeakCombo = a.combo && sk.tag && b.units.some(weakOn);
        // 10장 짝짓기: 짝이 남으면(엔진 pairMult 그대로) '짝 ×1.5'
        const pairOn = !over && pairMult(b, sk) > 1;
        // 8장 뒤섞인 사람: 자기 기술 단추마다 실제로 나갈 기술(엔진 shuffleSwap 그대로)
        const to = !over && u && !a.combo ? shuffleSwap(b, u, a.skillId) : a.skillId;
        const btn = el('button', { class: `sk${picked ? ' pick' : ''}${a.combo ? ' combo' : ''}`, type: 'button', disabled: a.disabled || over, title: a.disabled ? noPartner ?? T.short : null, 'data-skill': a.skillId },
          el('span', { class: 'sk-top' },
            el('b', { text: sk.name },
              a.combo ? el('span', { class: 'tag combo-tag', text: T.comboTag }) : null,
              hitsWeak || hitsWeakCombo ? el('span', { class: 'tag', text: T.weakTag }) : null,
              pairOn ? el('span', { class: 'tag pair-tag', text: fill(T.pairTag, { m: PAIR_MULT }) }) : null,
              to !== a.skillId ? el('span', { class: 'sk-swap', text: fill(T.swapTo, { s: SKILLS[to].name }) }) : null),
            el('span', { class: 'sk-right' },
              el('span', { class: `cost${a.disabled && !noPartner ? ' short' : ''}${noPartner ? ' why' : ''}`, text: noPartner ?? fill(T.cost, { n: sk.cost }) }),
              a.combo && key <= 9 ? el('kbd', { class: 'keycap', 'aria-hidden': 'true', text: String(key) }) : null)),
          el('span', { class: 'note', text: tierText(sk.note, tierOf(ctx.state)) }));
        btn.addEventListener('click', () => choose(a));
        list.append(btn);
      });
    }
    const has = (type) => legal.find((a) => a.type === type);
    const swap = has('swap');
    const cmds = [
      ['item', !over && legal.some((a) => a.type === 'item'), T.noItems, () => { menu = 'items'; pending = null; render(); }],
      ['guard', !over && !!has('guard'), null, () => choose({ type: 'guard' })],
      ['swap', !over && !!swap && !swap.disabled, swap?.reason === 'swapped' ? T.swappedOnce : T.noBench, () => choose({ type: 'swap' })],
      ['flee', !over && (p.rematch || (!p.boss && !b.finale)), T.noFlee, runAway],
    ];
    const back = el('div', { class: 'back' });
    for (const [key, ok, why, fn] of cmds) {
      const btn = el('button', { type: 'button', disabled: !ok, title: ok ? null : why, 'data-cmd': key, text: key === 'swap' && b.finale ? T.cmd.swapFree : key === 'flee' && p.rematch ? UI.museum.quit : T.cmd[key] });
      btn.addEventListener('click', fn);
      back.append(btn);
    }
    skills.replaceChildren(head, list, back);
  }

  function renderLog() {
    // 유율법·흐름 읽기로 미리 본 적의 다음 행동(4장) — 움직임 없이 글 한 줄로, 기록 위에
    // 기록은 마지막 세 줄 — 보스 차례(회복·공격·부풂)에 판정 결과 줄이 밀려 사라지지 않게
    const seen = foresight(b).map((f) => el('span', { class: 'foresee', text: fill(T.foresee, f) }));
    // '오차 정함' 배지의 뜻 한 줄 — 되튐 막음이 남은 적이 없어지면 저절로 접힌다
    const nb = b.units.find((u) => u.side === 'foe' && alive(u) && u.status.noBack > 0);
    if (!nb) noBackHelp = false;
    if (noBackHelp) seen.push(el('span', { class: 'bhelp', text: fill(T.noBackHelp, { n: nb.status.noBack, m: STRICT_MULT }) }));
    log.replaceChildren(...seen, ...b.log.slice(-3).map((l, i, a) => el('span', { class: i === a.length - 1 ? 'last' : null, text: l })));
  }

  function render() {
    renderTurns();
    renderFoes();
    renderParty();
    renderSkills();
    renderLog();
  }

  // ── 연출: 피해 숫자(STIX)가 떠올랐다 사라진다
  function floatOn(parent, cls, text, sub) {
    const n = el('span', { class: cls, 'aria-hidden': 'true', text }, sub ? el('small', { text: sub }) : null);
    parent.append(n);
    later(() => n.remove(), 1700);
  }
  function shake(node) {
    if (reducedMotion()) return;
    node.classList.remove('hit');
    void node.offsetWidth; // 움직임을 처음부터 다시
    node.classList.add('hit');
  }

  // 합동 기술: 피해 숫자 셋이 0/180/360ms에 큰 것 → 반 → 또 반 크기로 뜨고, 맞을 때마다 괴물이 번쩍인다.
  // 움직임 줄임·가려진 탭이면 셋을 한꺼번에(흔들림 없이) 보인다. 짝 카드 둘은 잠깐 빛난다.
  const COMBO_GAP = 180;
  function comboEffects(before, after, action) {
    const info = after.lastHits;
    const n = info && foeNodes.get(info.target);
    if (!n) return;
    const calm = reducedMotion() || document.hidden;
    const sk = SKILLS[action.skillId];
    info.hits.forEach((d, i) => {
      const show = () => {
        floatOn(n.node, `dmg combo c${i + 1}${info.weak && i === 0 ? ' crit' : ''}`, `−${d}`, info.weak && i === 0 ? T.weakHit : null);
        audio.sfx(info.weak ? 'weak' : 'hit');
        if (!calm) shake(n.node.querySelector('.art'));
      };
      if (calm || i === 0) show(); else later(show, i * COMBO_GAP);
    });
    for (const id of sk.combo) {
      const card = party.querySelector(`.pm[data-id="${id}"]`);
      if (!card) continue;
      card.classList.add('combo-glow');
      later(() => card.classList.remove('combo-glow'), 1100);
    }
  }

  function effects(before, after, action) {
    const sk = action.type === 'skill' ? SKILLS[action.skillId] : null;
    const isCombo = sk?.kind === 'combo';
    if (isCombo) comboEffects(before, after, action);
    for (const u of after.units) {
      const old = before.units.find((x) => x.id === u.id);
      if (!old) continue;
      const d = old.focus - u.focus;
      if (u.side === 'foe') {
        const n = foeNodes.get(u.id);
        if (d > 0 && n && !isCombo) {
          // 약점 여부는 엔진 판정(lastHits.weak — 최소제곱의 '반드시 약점' 포함)을 따른다
          const hit = after.lastHits?.target === u.id ? after.lastHits : null;
          const weak = hit ? !!hit.weak : !!sk?.tag && tagMultOf(u, sk.tag) > 1;
          floatOn(n.node, `dmg${weak ? ' crit' : ''}`, `−${d}`, weak ? T.weakHit : null);
          audio.sfx(weak ? 'weak' : 'hit');
          shake(n.node.querySelector('.art'));
        }
        continue;
      }
      const card = party.querySelector(`.pm[data-id="${u.id}"]`);
      if (!card) continue;
      if (d > 0) { floatOn(card, 'pop hurt', `−${d}`); shake(card); audio.sfx('hit'); }
      if (d < 0) floatOn(card, 'pop heal', `+${-d}`);
      if (u.insp > old.insp) floatOn(card, 'pop insp', `+${u.insp - old.insp}`);
    }
  }

  // ── 행동
  function doAction(action, target) {
    if (over) return;
    const before = b;
    const next = act(b, action, target);
    if (next === b) return;
    b = next;
    pending = null;
    menu = null;
    if (b.outcome) over = true;
    render();
    effects(before, b, action);
    if (b.lastName) nameShown(b.lastName);
    if (b.outcome) later(finish, reducedMotion() ? 450 : 1100);
    else if (b.finale?.risePending) showRise();
  }

  // 10장 지지 않는 싸움: 모두 쓰러지면(엔진이 이미 50%로 일으킴) name-rise 대사(도시 자료 scenes)를 전투 위 대화 상자로 보인 뒤 같은 싸움을 잇는다
  function showRise() {
    const lines = (city.scenes?.['name-rise'] ?? []).filter((l) => l.text != null && showsLine(l, tierOf(ctx.state)));
    const box = createTalkBox(() => ctx.state);
    const btn = el('button', { class: 'btn primary', type: 'button', text: T.next });
    let i = 0;
    const end = () => {
      box.destroy();
      veil?.remove();
      veil = null;
      b = { ...b, finale: { ...b.finale, risePending: false } };
      render();
    };
    if (!lines.length) { end(); return; }
    veil = el('div', { class: 'result-veil rise-veil' },
      el('div', { class: 'rise', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.riseLabel }, box.node, el('div', { class: 'actions' }, btn)));
    const next = () => {
      if (!box.done()) { box.finish(); return; }
      i += 1;
      if (i >= lines.length) end(); else box.say(lines[i]);
    };
    btn.addEventListener('click', next);
    box.node.addEventListener('click', next);
    stage.append(veil);
    box.say(lines[0]);
    btn.focus({ preventScroll: true });
  }

  function choose(action) {
    if (over || veil) return;
    const legal = legalActions(b).find((a) => a.type === action.type && a.skillId === action.skillId && a.itemId === action.itemId && a.nameId === action.nameId);
    if (!legal || legal.disabled) return;
    let side = null; // 이름 붙이기(10장)는 대상을 고르지 않는다
    if (action.type === 'item') side = 'party';
    // target 'party'(dx의 기호)는 파티 전체에 걸려 대상을 고르지 않는다
    // 8장 뒤섞인 사람의 자기 기술은 바뀐 기술의 대상 꼴을 따른다(엔진: 아군 하나·파티 → 쓰는 사람이라 고르지 않음)
    if (action.type === 'skill') {
      const to = shuffleSwap(b, cur(), action.skillId);
      // 파티 전체 기술(target 'party')은 고르지 않는다 — 예전 `{…, party: null}[t] ?? 'foe'`는 null을 'foe'로 바꿔, 적이 둘 이상이면 적을 고르게 했다
      const tg = SKILLS[action.skillId].target;
      side = to !== action.skillId ? (SKILLS[to].target === 'foe' ? 'foe' : null) : tg === 'ally' ? 'party' : tg === 'party' ? null : 'foe';
    }
    if (!side) return doAction(action);
    const cands = b.units.filter((u) => u.side === side && alive(u)).map((u) => u.id);
    if (cands.length === 1) return doAction(action, cands[0]);
    pending = { action, side, cands };
    menu = null;
    render();
    return undefined;
  }

  function pickTarget(id) {
    if (!pending || !pending.cands.includes(id)) return;
    doAction(pending.action, id);
  }

  function cancel() {
    pending = null;
    menu = null;
    render();
  }

  function runAway() {
    if (p.rematch) { if (!over) { over = true; ctx.state = null; go('museum', {}); } return; }
    if (over || p.boss || b.finale) return;
    b = flee(b);
    over = true;
    pending = null;
    menu = null;
    render();
    finish();
  }

  // ── 결과
  function panel({ title, cls = '', body = [], button = T.next, buttonClass = 'primary', onNext }) {
    veil?.remove();
    const id = `res-${Math.random().toString(36).slice(2, 8)}`;
    const btn = el('button', { class: `btn ${buttonClass}`, type: 'button', text: button });
    const box = el('div', { class: `result ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
      el('h2', { id, text: title }), ...body, el('div', { class: 'actions' }, btn));
    veil = el('div', { class: 'result-veil' }, box);
    // 창이 뜰 때 이미 눌려 있던 키(꾹 누른 엔터·스페이스)로는 이 창의 단추를 누르지 않는다.
    // 그 키를 한 번 뗀 뒤의 새 누름부터 받는다.
    let fresh = held.size > 0;
    const release = () => { fresh = false; };
    veil.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && (e.repeat || fresh)) e.preventDefault();
    }, true);
    document.addEventListener('keyup', release, { once: true });
    offs.add(() => document.removeEventListener('keyup', release));
    stage.append(veil);
    btn.addEventListener('click', (e) => { if (e.detail === 0 && fresh) return; onNext(e); });
    btn.focus({ preventScroll: true });
    return { box, btn };
  }

  // 결과를 반영한 뒤 머리줄(레벨·돈)을 새 상태로 바꿔 그린다.
  function refreshHud() {
    stage.querySelector('.hud')?.replaceWith(hud(ctx.state, city.currency));
  }

  function leave(screen, params) {
    save();
    go(screen, params);
  }

  // 보스를 이기면 'win:boss'(물러나면 기존 'retreat:boss' 그대로)
  const eventNow = () => (p.boss && b.outcome === 'win' ? 'win:boss' : then.params?.event);

  // 전시관 「보스 다시」의 끝: 상태에는 아무것도 반영하지 않는다. 이긴 차례 수를 전시관에 넘긴다(기록은 전시관이 적음).
  function finishRematch() {
    const M = UI.museum;
    const out = b.outcome;
    const turns = b.turn;
    const won = out === 'win' || out === 'retreat';
    if (won) audio.sfx('coin');
    const lead = out === 'retreat' ? b.log[b.log.length - 1] : won ? BATTLE_TEXT.win : BATTLE_TEXT.defeat;
    panel({
      title: won ? fill(out === 'retreat' ? M.rematchRetreat : M.rematchWin, { n: turns }) : M.rematchLose, cls: `${out} rematch`,
      body: [el('p', { class: 'lead', text: lead }), el('p', { text: M.rematchNote })],
      button: M.rematchBack,
      onNext: () => { ctx.state = null; go('museum', { rematch: { city: city.id, outcome: out, turns } }); },
    });
  }

  function finish() {
    if (p.rematch) { finishRematch(); return; }
    const before = ctx.state;
    let s = recordRevealed(applyBattleResult(before, b), b);
    const out = b.outcome;
    if (out === 'defeat') {
      const inn = wakeCity(city, s.place);
      s = { ...s, place: { ...s.place, city: inn } };
      ctx.state = s;
      save();
      panel({
        title: fill(T.defeatTitle, { place: restPlaceName(CITIES[inn]) }), cls: 'defeat',
        body: [el('p', { class: 'lead', text: BATTLE_TEXT.defeat }), el('p', { text: T.defeatBody })],
        onNext: () => leave('inn', { city: inn, woke: true }),
      });
      return;
    }
    if (out === 'fled') { const { pendingEvent, pendingCity, ...rest } = s.flags ?? {}; s = { ...s, flags: rest }; } // 도망치면 사건 장면은 없다
    // 사건 장면을 보기 전에 닫아도 이어지게. 어느 도시의 사건인지도 적는다 — 다른 도시에 들어갈 때 남은 신호가
    // 그 도시의 같은 이름 사건(예: 5장 win:boss → 6장 보스 승리 장면)을 열지 않게(점검 F0)
    else if (eventNow()) s = { ...s, flags: { ...s.flags, pendingEvent: eventNow(), pendingCity: city.id } };
    // 이긴 만남의 선물(다섯째 성문 만남의 시 조각): 아직 없을 때 한 번만. 같은 저장 한 번에 함께 담긴다.
    const gift = out === 'win' && p.gift && ITEMS[p.gift] && !hasItem(s, p.gift) ? p.gift : null;
    if (gift) s = giveItem(s, gift);
    // 쓰러지지 않고 함께 이긴 동료: 3·6번째 승리에 친밀도 +1(rules/bond.js)
    let bonded = [];
    if (out !== 'fled') ({ state: s, bonded } = addSharedWin(s, b.units.filter((u) => u.side === 'party' && alive(u)).map((u) => u.id)));
    ctx.state = s;
    save();
    refreshHud();
    if (out !== 'fled') audio.sfx('coin');
    if (gift) later(() => audio.sfx('join'), 380);
    if (out === 'fled') {
      panel({ title: BATTLE_TEXT.fled, cls: 'fled', body: [el('p', { text: T.fledBody })], onNext: () => leave('city', { city: city.id }) });
      return;
    }
    const r = rewards(b);
    const gone = b.units.find((u) => u.side === 'foe' && u.retreat && alive(u));
    const title = out === 'retreat' ? (ENEMIES[gone?.enemyId]?.retreatText ?? b.log[b.log.length - 1]) : BATTLE_TEXT.win;
    const rows = el('ul', { class: 'gains' },
      el('li', { class: 'exp' }, el('span', { text: fill(T.gain.exp, { n: r.exp }) })),
      el('li', { class: 'money' }, el('i', { 'aria-hidden': 'true' }), el('span', { text: `${fill(T.gain.money, { n: r.money })} ` }), el('small', { text: city.currency })));
    if (r.drops.length) rows.append(el('li', { class: 'drops' }, el('span', { text: `${T.gain.drops} · ${r.drops.map((d) => ITEMS[d]?.name ?? d).join(', ')}` })));
    const giftCard = gift ? waxTablet(el('div', { class: 'gift', role: 'status' },
      el('p', { class: 'gift-line', text: city.giftLine ?? T.giftLine }),
      el('b', { class: 'gift-name', text: ITEMS[gift].name }))) : null;
    // 친밀도 줄은 창 설명(aria-describedby)으로 단다 — 창이 뜨며 초점이 단추로 가도 화면낭독기가 함께 읽는다
    const bondLines = bonded.map((id, n) => el('p', { class: 'bond-up', id: `bond-up-${n}` },
      el('span', { text: fill(T.bondUp, { n: b.units.find((u) => u.id === id)?.name ?? id }) }),
      el('span', { 'aria-hidden': 'true', text: ' ♥' })));
    const { box: resBox } = panel({ title, cls: out, body: [out === 'retreat' ? el('p', { class: 'lead', text: b.log[b.log.length - 1] }) : null, giftCard, rows, ...bondLines].filter(Boolean), onNext: () => levelStep(before, s) });
    if (bondLines.length) resBox.setAttribute('aria-describedby', bondLines.map((p) => p.id).join(' '));
  }

  function levelStep(before, after) {
    const ups = [];
    if (after.level > before.level) ups.push(fill(T.levelLine, { n: after.name, a: before.level, b: after.level }));
    // 싸운 동료 먼저, 그다음 대기 자리 동료(대기 동료도 경험치를 함께 받는다 — rules/story.js giveExp)
    const ids = [...new Set([...before.party, ...Object.keys(after.roster ?? {})])];
    for (const id of ids) {
      const a = before.roster?.[id]?.level;
      const z = after.roster?.[id]?.level;
      if (id !== 'hero' && a != null && z > a) ups.push(fill(T.levelLine, { n: b.units.find((u) => u.id === id)?.name ?? COMPANIONS[id]?.name ?? id, a, b: z }));
    }
    const gotPoints = (after.points ?? 0) - (before.points ?? 0);
    if (!ups.length) return done();
    audio.sfx('level');
    const body = [el('ul', { class: 'ups' }, ...ups.map((t) => el('li', { text: t })))];
    if (gotPoints > 0) body.push(el('p', { class: 'lead', text: fill(T.pointsGot, { n: gotPoints }) }));
    panel({ title: T.levelUp, cls: 'level', body, onNext: () => (gotPoints > 0 ? pointsStep() : done()) });
    return undefined;
  }

  function pointsStep() {
    const left = el('p', { class: 'lead' });
    const grid = el('div', { class: 'stats' });
    // 점검 F7: 처음 포인트를 나눌 때만 한 줄 안내(무엇을 올리면 좋은지). 본 것은 flags.pointsHintSeen으로 저장한다
    const firstTime = !ctx.state.flags?.pointsHintSeen;
    const hint = firstTime ? el('p', { class: 'points-hint', text: T.points.firstHint }) : null;
    if (firstTime) { ctx.state = { ...ctx.state, flags: { ...ctx.state.flags, pointsHintSeen: true } }; save(); }
    const { btn } = panel({ title: T.points.title, cls: 'points', body: [left, hint, grid].filter(Boolean), button: T.points.later, buttonClass: 'ghost later', onNext: done });
    const draw = () => {
      const s = ctx.state;
      left.textContent = fill(T.points.left, { n: s.points });
      grid.replaceChildren();
      for (const k of STATS) {
        const b2 = el('button', { class: 'stat', type: 'button', disabled: s.points <= 0 },
          el('span', { class: 'st-name' }, el('b', { text: T.points.stats[k] }), el('small', { text: T.points.hints[k] })),
          el('span', { class: 'st-val', text: String(s.stats[k]) }),
          el('span', { class: 'st-plus', 'aria-hidden': 'true', text: '+' }));
        b2.addEventListener('click', () => { ctx.state = spendPoint(ctx.state, k); save(); draw(); });
        grid.append(b2);
      }
      const finished = s.points <= 0;
      btn.textContent = finished ? T.points.done : T.points.later;
      btn.className = `btn ${finished ? 'primary' : 'ghost later'}`;
      if (finished) btn.focus({ preventScroll: true });
    };
    draw();
  }

  function done() {
    const ev = eventNow();
    leave(then.screen, ev && then.params ? { ...then.params, event: ev } : then.params);
  }

  // ── 키보드: 숫자 1~3 기술, 4 방어, 5 합동 기술 / 대상 고를 때는 1~n / Esc 취소
  const onKey = (e) => {
    if (veil || over || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape' && (pending || menu)) { e.preventDefault(); cancel(); return; }
    const n = Number(e.key);
    if (!Number.isInteger(n) || n < 1 || n > 9) return;
    if (pending) {
      const id = pending.cands[n - 1];
      if (id) { e.preventDefault(); pickTarget(id); }
      return;
    }
    const legal = legalActions(b);
    if (menu === 'items') {
      const a = legal.filter((x) => x.type === 'item')[n - 1];
      if (a) { e.preventDefault(); choose(a); }
      return;
    }
    const sk = legal.filter((x) => x.type === 'skill' && !x.combo);
    if (n <= Math.min(3, sk.length)) { e.preventDefault(); choose(sk[n - 1]); return; }
    if (n === 4) { e.preventDefault(); choose({ type: 'guard' }); return; }
    const combo = legal.filter((x) => x.type === 'skill' && x.combo)[n - 5];
    if (n >= 5 && combo) { e.preventDefault(); choose(combo); }
  };
  document.addEventListener('keydown', onKey);
  // 지금 눌려 있는 키(결과 창이 꾹 누른 키를 무시하는 데 쓴다)
  const held = new Set();
  const offs = new Set();
  const onDown = (e) => held.add(e.key);
  const onUp = (e) => held.delete(e.key);
  document.addEventListener('keydown', onDown, true);
  document.addEventListener('keyup', onUp, true);

  render();

  return () => {
    for (const t of timers) clearTimeout(t);
    timers.clear();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('keydown', onDown, true);
    document.removeEventListener('keyup', onUp, true);
    for (const off of offs) off();
    stage.remove();
  };
}
