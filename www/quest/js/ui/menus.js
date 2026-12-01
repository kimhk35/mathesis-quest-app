// 가방·동료·도감·상점·여관 화면(화면예시-v3와 같은 카드·금색 테두리 언어).
// main.js 가 화면 이름마다 아래 mount 함수 하나를 고른다. params: {city, woke?}
// 자료 글(PEOPLE_Q.s 등)은 plain()으로 평문으로 바꿔 textContent로만 넣는다.
import { el, svg, icon, restIcon, toast, dockButton } from './dom.js';
import { plain, lifespan } from './plain.js';
import { drawMonster } from './monsters.js';
import { CITIES } from '../data/cities/index.js';
import { COMPANIONS, SKILLS } from '../data/companions.js';
import { ENEMIES } from '../data/enemies.js';
import { ITEMS } from '../data/items.js';
import { PEOPLE_Q, portrait } from '../data/people.js';
import { UI, fill } from '../data/ui-text.js';
import { buy, equip, unequip, equipBonus } from '../rules/bag.js';
import { applyGrowth, derived, spendPoint } from '../rules/growth.js';
import { bondLevel, BOND_MAX } from '../rules/bond.js';
import { codexItems, codexEnemies, codexEnemyTotal, codexPeople, recordItem, COLLECTIONS, collection } from '../rules/codex.js';
import { restAtInn, restPlaceName, benchOf, setFighting, MAX_ACTIVE, clearNewBench, newBenchOf } from '../rules/story.js';
import { saveSlot } from '../state.js';
import { tierOf, tierText } from '../rules/tier.js';
import { waxTablet } from './art.js';
import { mathText } from './puzzle.js';
import { PROOFS } from '../data/proofs.js';
import { proofSolved } from '../rules/proof.js';
import { audio } from '../audio.js';

const T = UI.menus;
const STATS = ['curiosity', 'insight', 'grit', 'rigor'];
const SLOTS = ['tool', 'book', 'charm'];
const FIGURE = '<circle cx="14" cy="10" r="5"/><path d="M5 27c1-7 5-10 9-10s8 3 9 10"/>';
const HEART = '<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2.1 0 3.6 1.2 4.6 2.7C12 6.2 13.5 5 15.6 5 19 5 21.1 8.4 19.6 11.8 17.5 16.4 12 21 12 21z"/>';
/** MATHESIS 인물 페이지. 게임은 mathquest.mathmckay.kr 에 따로 공개하므로 전체 주소로 연다(2026-11-28). MATHESIS 는 person/index.html#<id> 로 사람을 연다. */
export const personHref = (id) => `https://mathesis.mathmckay.kr/person/index.html#${encodeURIComponent(id)}`;

const silhouette = (cls, size) => el('span', { class: `${cls} me`, 'aria-hidden': 'true' }, svg(FIGURE, { viewBox: '0 0 28 28', width: String(size), height: String(size) }));

function bonusText(it) {
  return Object.entries(it?.bonus ?? {}).map(([k, v]) => `${T.stats[k]} +${v}`).join(' · ');
}
// 모아 두는 물건의 종류 이름은 물건 이름의 머리('시 조각 · …', '낱장 · …', '생각 조각 · …')
function kindLine(it) {
  const b = bonusText(it);
  const kind = it.kind === 'collectible' && it.name.includes(' · ') ? it.name.split(' · ')[0] : T.kinds[it.kind];
  return b ? `${kind} · ${b}` : kind;
}

function hearts(n) {
  const box = el('span', { class: 'hearts', role: 'img', 'aria-label': fill(T.bond, { n }) });
  for (let i = 0; i < BOND_MAX; i++) box.append(svg(HEART, { viewBox: '0 0 24 24', width: '15', height: '15', class: i < n ? 'on' : 'off', 'aria-hidden': 'true' }));
  return box;
}

/** 파티 한 명의 이름·레벨·능력치(장비 제외). */
function member(state, id) {
  if (id === 'hero') return { id, name: state.name, level: state.level, stats: state.stats };
  const def = COMPANIONS[id];
  const level = state.roster?.[id]?.level ?? 1;
  return { id, name: PEOPLE_Q[id]?.ko ?? def?.name ?? id, short: def?.name ?? id, level, stats: applyGrowth(def?.base ?? {}, def?.growth, 1, level) };
}
const shortName = (state, id) => (id === 'hero' ? state.name : COMPANIONS[id]?.name ?? id);

// ── 공통 틀: 머리줄(도시로 · 제목 · 돈) + 내용(세로 스크롤) + 아래 메뉴
function frame(root, ctx, key, { dock = true, title = T.titles[key] } = {}) {
  const { go } = ctx;
  const city = CITIES[ctx.params.city ?? ctx.state.place?.city ?? 'elea']; // 모르는 도시 id는 엘레아로 열지 않고 지도로
  if (!city) { go('map'); return null; }
  const back = el('button', { class: 'm-back', type: 'button', 'aria-label': T.back },
    svg('<path d="M15 5l-7 7 7 7"/>', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }), el('span', { text: T.back }));
  back.addEventListener('click', () => go('city', { city: city.id }));
  const coin = el('div', { class: 'coin' });
  const drawCoin = () => coin.replaceChildren(el('i', { 'aria-hidden': 'true' }), String(ctx.state.money), ' ', el('small', { text: city.currency }));
  drawCoin();
  const head = el('header', { class: 'hud menu-head' }, back, el('h1', { text: title }), coin);
  const body = el('div', { class: 'menu-body', tabindex: '-1' });
  const stage = el('section', { class: `stage menu menu-${key}${dock ? '' : ' no-dock'}`, 'aria-label': title }, head, body);
  if (dock) {
    const nav = el('nav', { class: 'dock' });
    for (const k of ['map', 'bag', 'party', 'codex']) {
      const b = dockButton(k, ctx.state, k === key ? 'page' : false);
      b.addEventListener('click', () => (k === 'map' ? go('map', { focus: city.id }) : k !== key && go(k, { city: city.id })));
      nav.append(b);
    }
    stage.append(nav);
  }
  root.append(stage);
  const save = () => (ctx.slot != null ? saveSlot(ctx.slot, ctx.state, ctx.storage) : false);

  // 고르기 창(장비 칸 바꾸기)이 열려 있으면 Esc는 창을 닫고, 아니면 도시로.
  let sheet = null;
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    if (sheet) sheet.close(); else go('city', { city: city.id });
  };
  document.addEventListener('keydown', onKey);
  // focusSel: 창을 닫을 때 키보드 초점을 돌려줄 단추(화면을 다시 그린 뒤에도 찾을 수 있게 선택자로 받는다).
  function openSheet(title, kids, focusSel) {
    sheet?.close();
    const id = `sh-${Math.random().toString(36).slice(2, 8)}`;
    const closeBtn = el('button', { class: 'btn ghost', type: 'button', text: T.pick.cancel });
    const box = el('div', { class: 'result sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id }, el('h2', { id, text: title }), ...kids, el('div', { class: 'actions' }, closeBtn));
    const veil = el('div', { class: 'result-veil' }, box);
    const close = () => {
      veil.remove();
      sheet = null;
      if (focusSel) stage.querySelector(focusSel)?.focus({ preventScroll: true });
    };
    veil.addEventListener('click', (e) => { if (e.target === veil) close(); });
    // 모달 창 안에서만 Tab이 돈다(뒤의 화면으로 초점이 새지 않게).
    veil.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const items = [...box.querySelectorAll('button:not(:disabled)')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || !box.contains(at))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !box.contains(at))) { e.preventDefault(); first.focus(); }
    });
    closeBtn.addEventListener('click', close);
    stage.append(veil);
    (box.querySelector('.pick-list button') ?? closeBtn).focus({ preventScroll: true });
    sheet = { close };
    return sheet;
  }
  const cleanup = () => { document.removeEventListener('keydown', onKey); stage.remove(); };
  return { city, stage, body, save, drawCoin, openSheet, cleanup };
}

const section = (text, extra) => el('h2', { class: 'm-sec' }, el('span', { text }), extra ?? null);

// ── 동료
export function mountParty(root, ctx) {
  if (!ctx.state) { ctx.go('title'); return null; }
  // 동료 화면을 열면 '새 대기 동료' 표시를 지운다(아래 메뉴 '동료' 단추의 점)
  if (newBenchOf(ctx.state).length) {
    ctx.state = clearNewBench(ctx.state);
    if (ctx.slot != null) saveSlot(ctx.slot, ctx.state, ctx.storage);
  }
  const f = frame(root, ctx, 'party');
  if (!f) return null;

  function pickSlot(who, slot) {
    const cur = ctx.state.equip?.[who]?.[slot] ?? null;
    const list = el('div', { class: 'pick-list' });
    const have = Object.keys(ctx.state.bag ?? {}).filter((id) => ITEMS[id]?.kind === slot);
    for (const id of have) {
      const it = ITEMS[id];
      const b = el('button', { class: 'stat', type: 'button', 'data-id': id },
        el('span', { class: 'st-name' }, el('b', { text: it.name }), el('small', { text: bonusText(it) })),
        el('span', { class: 'st-val', text: fill(T.bag.count, { n: ctx.state.bag[id] }) }));
      b.addEventListener('click', () => {
        const r = equip(ctx.state, who, id);
        if (r.ok) { ctx.state = r.state; f.save(); }
        render();
        sheet.close();
      });
      list.append(b);
    }
    const kids = [];
    if (cur) {
      const worn = el('button', { class: 'stat worn-now', type: 'button', 'data-remove': slot },
        el('span', { class: 'st-name' }, el('b', { text: ITEMS[cur].name }), el('small', { text: T.pick.worn })),
        el('span', { class: 'st-val remove', text: T.pick.remove }));
      worn.addEventListener('click', () => {
        const r = unequip(ctx.state, who, slot);
        if (r.ok) { ctx.state = r.state; f.save(); }
        render();
        sheet.close();
      });
      kids.push(el('div', { class: 'pick-list' }, worn));
    }
    if (have.length) kids.push(list);
    else kids.push(el('p', { text: fill(T.pick.none, { s: T.slots[slot] }) }));
    const sheet = f.openSheet(`${shortName(ctx.state, who)} · ${fill(T.pick.title, { s: T.slots[slot] })}`, kids, `.pc[data-id="${who}"] .slot[data-slot="${slot}"]`);
  }

  function card(id) {
    const s = ctx.state;
    const m = member(s, id);
    const p = PEOPLE_Q[id];
    const bonus = equipBonus(s, id);
    const d = derived(m.stats, m.level, bonus);

    const face = p
      ? el('img', { class: 'pc-face', src: portrait(id, 720), alt: fill(T.portraitAlt, { n: m.name }), width: '720', height: '960', decoding: 'async', loading: 'lazy' })
      : silhouette('pc-face', 54);
    const tags = el('div', { class: 'pc-tags' }, el('span', { class: 'lvl', text: fill(T.level, { n: m.level }) }));
    if (id !== 'hero') tags.prepend(hearts(bondLevel(s, id)));
    if (id !== 'hero' && s.flags?.[`${id}Guest`]) tags.append(el('span', { class: 'chip', text: T.guest }));
    const idBox = el('div', { class: 'pc-id' },
      el('b', { class: 'pc-name', text: m.name }),
      p ? el('em', { class: 'pc-life', text: lifespan(p) }) : null,
      el('p', { class: 'pc-s', text: p ? plain(p.s) : T.heroLine }),
      tags);
    if (id !== 'hero') {
      const fighting = s.party.includes(id);
      const full = !fighting && s.party.length >= MAX_ACTIVE;
      const mv = el('button', { class: 'm-mini pc-move', type: 'button', 'data-move': fighting ? 'bench' : 'fight', disabled: full, 'aria-label': fill(fighting ? T.party.toBenchLabel : T.party.toFightLabel, { n: m.short ?? m.name }), text: fighting ? T.party.toBench : T.party.toFight });
      mv.addEventListener('click', () => {
        ctx.state = setFighting(ctx.state, id, !fighting);
        f.save();
        render();
        f.body.querySelector(`.pc[data-id="${id}"] .pc-move`)?.focus({ preventScroll: true });
      });
      idBox.append(mv);
      if (full) idBox.append(el('p', { class: 'pc-full', text: T.party.full }));
    }
    const top = el('div', { class: 'pc-top' }, face, idBox);

    // 능력치(장비 보너스 포함 값, 보너스는 작게). 주인공에게 남은 포인트가 있으면 + 단추.
    const canSpend = id === 'hero' && (s.points ?? 0) > 0;
    const stats = el('div', { class: 'pc-stats' });
    for (const k of STATS) {
      const row = el('div', { class: 'pc-stat', 'data-stat': k },
        el('span', { class: 'k', text: T.stats[k] }),
        bonus[k] ? el('span', { class: 'bonus', text: `+${bonus[k]}` }) : null,
        el('span', { class: 'v', text: String((m.stats[k] ?? 0) + (bonus[k] ?? 0)) }));
      if (canSpend) {
        const plus = el('button', { class: 'plus', type: 'button', 'aria-label': fill(T.plus, { s: T.stats[k] }), text: '+' });
        plus.addEventListener('click', () => {
          ctx.state = spendPoint(ctx.state, k);
          f.save();
          render();
          // 다시 그린 뒤에도 같은 + 단추에 초점을 두고, 포인트를 다 썼으면 장비 칸으로 옮긴다.
          (f.body.querySelector(`.pc[data-id="hero"] .pc-stat[data-stat="${k}"] .plus`) ?? f.body.querySelector('.pc[data-id="hero"] .slot'))?.focus({ preventScroll: true });
        });
        row.append(plus);
      }
      stats.append(row);
    }
    const der = el('div', { class: 'pc-derived' },
      el('span', { class: 'focus' }, el('i', { 'aria-hidden': 'true' }), fill(T.focus, { n: d.maxFocus })),
      el('span', { class: 'insp' }, el('i', { 'aria-hidden': 'true' }), fill(T.insp, { n: d.maxInsp })));
    const pts = canSpend ? el('div', { class: 'pc-points' }, el('b', { text: fill(T.pointsLeft, { n: s.points }) }), el('span', { text: T.pointsHint })) : null;

    const eq = el('div', { class: 'pc-equip' });
    for (const slot of SLOTS) {
      const it = ITEMS[s.equip?.[id]?.[slot]];
      const b = el('button', { class: `slot${it ? '' : ' empty'}`, type: 'button', 'data-slot': slot, 'aria-label': `${T.slots[slot]}: ${it?.name ?? T.emptySlot}` },
        el('small', { text: T.slots[slot] }), el('span', { text: it?.name ?? T.emptySlot }));
      b.addEventListener('click', () => pickSlot(id, slot));
      eq.append(b);
    }

    const sk = el('ul', { class: 'pc-skills' });
    const learned = Array.isArray(ctx.state.flags?.combos) ? ctx.state.flags.combos : [];
    const combos = learned.filter((cid) => SKILLS[cid]?.combo?.includes(id));
    for (const sid of [...(COMPANIONS[id]?.skills ?? []), ...combos]) {
      const x = SKILLS[sid];
      sk.append(el('li', { class: x.combo ? 'combo' : null, 'data-skill': sid },
        el('div', { class: 'sk-top' }, el('b', { text: x.name }, x.combo ? el('span', { class: 'tag combo-tag', text: UI.battle.comboTag }) : null), el('span', { class: 'cost', text: fill(T.cost, { n: x.cost }) })),
        el('p', { class: 'desc', text: x.desc }),
        el('p', { class: 'note', text: tierText(x.note, tierOf(ctx.state)) })));
    }

    const art = el('article', { class: 'm-card pc', 'data-id': id, 'aria-label': m.name },
      top,
      p ? el('p', { class: 'pc-note', text: T.portraitNote }) : null,
      section(T.statsTitle), pts, stats, der,
      section(T.equipTitle), eq,
      section(T.skillsTitle), sk);
    if (p) {
      art.append(el('a', { class: 'pc-link', href: personHref(id), target: '_blank', rel: 'noopener' },
        el('span', { text: T.readMore }), svg('<path d="M7 17 17 7M9 7h8v8"/>', { viewBox: '0 0 24 24', 'aria-hidden': 'true' })));
    }
    return art;
  }

  function render() {
    const bench = benchOf(ctx.state);
    f.body.replaceChildren(
      section(T.party.fighting), ...ctx.state.party.map(card),
      section(T.party.bench), ...(bench.length ? bench.map(card) : [el('p', { class: 'm-note', text: T.party.benchNone })]));
  }
  render();
  return f.cleanup;
}

// ── 가방
export function mountBag(root, ctx) {
  if (!ctx.state) { ctx.go('title'); return null; }
  const f = frame(root, ctx, 'bag');
  if (!f) return null;

  function render() {
    const s = ctx.state;
    const kids = [];
    const worn = [];
    const everyone = [...s.party, ...benchOf(s)]; // 대기 동료도 장비를 끼운다
    for (const who of everyone) {
      for (const slot of SLOTS) {
        const id = s.equip?.[who]?.[slot];
        if (id) worn.push(el('li', {}, el('span', { class: 'who', text: shortName(s, who) }), el('small', { text: T.slots[slot] }), el('b', { text: ITEMS[id]?.name ?? id })));
      }
    }
    if (worn.length) kids.push(section(T.bag.worn), el('ul', { class: 'm-card worn' }, ...worn));

    const ids = Object.keys(s.bag ?? {}).filter((id) => ITEMS[id] && s.bag[id] > 0);
    kids.push(section(T.bag.items));
    if (!ids.length) kids.push(el('p', { class: 'm-empty', text: T.bag.empty }));
    for (const id of ids) {
      const it = ITEMS[id];
      const acts = el('div', { class: 'acts' });
      if (it.kind === 'use') acts.append(el('span', { class: 'chip', text: T.bag.useNote }));
      else if (it.kind === 'collectible') acts.append(el('span', { class: 'chip', text: T.bag.keepNote })); // 시 조각: 끼우지 않고 모아 둔다
      else {
        for (const who of everyone) {
          const b = el('button', { class: 'm-mini', type: 'button', 'data-who': who, text: fill(T.bag.equipTo, { n: shortName(s, who) }) });
          b.addEventListener('click', () => {
            const r = equip(ctx.state, who, id);
            if (r.ok) { ctx.state = r.state; f.save(); }
            render();
            // 물건이 가방에서 사라져도 초점이 사라지지 않게: 같은 단추 → 다른 끼우기 단추 → 본문 순서
            (f.body.querySelector(`.bag-item[data-id="${id}"] .m-mini[data-who="${who}"]`) ?? f.body.querySelector('.m-mini') ?? f.body).focus({ preventScroll: true });
          });
          acts.append(b);
        }
      }
      kids.push(el('article', { class: 'm-card bag-item', 'data-id': id },
        el('div', { class: 'row' }, el('b', { class: 'it-name', text: it.name }), el('span', { class: 'count', text: fill(T.bag.count, { n: s.bag[id] }) })),
        el('small', { class: 'it-kind', text: kindLine(it) }),
        el('p', { class: 'it-note', text: tierText(it.note, tierOf(ctx.state)) }),
        acts));
    }
    f.body.replaceChildren(...kids);
  }
  render();
  return f.cleanup;
}

// ── 도감
export function mountCodex(root, ctx) {
  if (!ctx.state) { ctx.go('title'); return null; }
  const f = frame(root, ctx, 'codex');
  if (!f) return null;
  const s = ctx.state;
  const enemies = codexEnemies(s, ENEMIES);
  // 물건 탭: 모아 두는 물건(시 조각·낱장)은 '기록' 탭에서 따로 본다 — 목록과 개수에서 뺀다. codex:true(생각 조각)는 물건 탭에 둔다.
  const plainItem = (id) => ITEMS[id] && (ITEMS[id].kind !== 'collectible' || ITEMS[id].codex === true);
  const items = codexItems(s).filter(plainItem);
  const people = codexPeople(s, Object.assign({}, ...Object.values(CITIES).map((c) => c.scenes)), PEOPLE_Q); // 어느 도시에서 만났든 보이게
  // 기록 탭의 모음: 첫 모음(시 조각)은 늘, 다른 도시의 모음은 한 장이라도 얻은 뒤에(미리 '0 / 6'이 보이지 않게)
  const colls = COLLECTIONS.map((c) => ({ ...c, ...collection(s, c.id) })).filter((c, i) => i === 0 || c.have.length);
  const totals = { enemies: codexEnemyTotal(s, ENEMIES), items: Object.keys(ITEMS).filter(plainItem).length, people: null, records: colls.reduce((t, c) => t + c.total, 0) };
  const lists = { enemies, items, people, records: colls.flatMap((c) => c.have) };
  let tab = ctx.params.tab && lists[ctx.params.tab] ? ctx.params.tab : 'enemies';

  const tabs = el('div', { class: 'tabs', role: 'tablist' });
  const panel = el('div', { class: 'tab-panel', role: 'tabpanel' });
  const btns = {};
  for (const k of ['enemies', 'items', 'people', 'records']) {
    const n = lists[k].length;
    const b = el('button', { class: 'tab', type: 'button', role: 'tab', id: `tab-${k}`, 'aria-controls': 'codex-panel' },
      el('span', { text: T.codex.tabs[k] }), el('small', { text: totals[k] ? fill(T.codex.count, { a: n, b: totals[k] }) : String(n) }));
    b.addEventListener('click', () => { tab = k; draw(); });
    btns[k] = b;
    tabs.append(b);
  }
  panel.id = 'codex-panel';
  tabs.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const keys = Object.keys(btns);
    tab = keys[(keys.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : keys.length - 1)) % keys.length];
    draw();
    btns[tab].focus();
  });

  // 도감 글: 지금 난이도의 글. 성인 난이도에는 대학 글을 '더 깊이' 접힌 칸으로 붙인다(설계서 10.5).
  const codexNote = (note) => {
    const tier = tierOf(ctx.state);
    const out = [el('p', { class: 'c-note', text: tierText(note, tier) })];
    const deep = tier === 'adult' ? tierText(note, 'univ') : '';
    if (deep && deep !== tierText(note, 'adult')) {
      out.push(el('details', { class: 'c-deeper' }, el('summary', { text: T.codex.deeper }), el('p', { class: 'c-note', text: deep })));
    }
    return out;
  };
  const enemyCard = (id) => {
    const e = ENEMIES[id];
    const weak = (e.weak ?? []).map((w) => UI.battle.tags[w] ?? w).join(' · ');
    // 도감에만 싣는 알: 깨어나는 장면(hatchScene — 7장 cau-2)을 본 저장에서는 '아직 깨어나지 않음' 꼬리표를 숨긴다
    const unhatched = e.codexOnly && !(e.hatchScene && (ctx.state.flags?.seen ?? []).includes(e.hatchScene));
    return el('article', { class: `m-card codex-card enemy${unhatched ? ' unhatched' : ''}`, 'data-id': id },
      el('div', { class: 'c-thumb' }, drawMonster(id)),
      el('div', { class: 'c-body' },
        el('b', { class: 'c-name', text: e.name }),
        el('div', { class: 'c-meta' }, el('span', { text: e.sub }), unhatched ? el('span', { class: 'unhatched-tag', text: T.codex.unhatched }) : null, weak ? el('span', { class: 'weak', text: fill(T.codex.weak, { w: weak }) }) : null),
        ...codexNote(e.note)));
  };
  const itemCard = (id) => {
    const it = ITEMS[id];
    return el('article', { class: 'm-card codex-card item', 'data-id': id },
      el('div', { class: 'c-body' },
        el('b', { class: 'c-name', text: it.name }),
        el('div', { class: 'c-meta' }, el('span', { text: kindLine(it) })),
        ...codexNote(it.note)));
  };
  const personCard = (id) => {
    const p = PEOPLE_Q[id];
    return el('article', { class: 'm-card codex-card person', 'data-id': id },
      el('img', { class: 'c-face', src: portrait(id, 320), alt: fill(T.portraitAlt, { n: p.ko }), width: '320', height: '427', decoding: 'async', loading: 'lazy' }),
      el('div', { class: 'c-body' },
        el('b', { class: 'c-name', text: p.ko }),
        el('div', { class: 'c-meta' }, el('span', { text: lifespan(p) })),
        el('p', { class: 'c-note', text: plain(p.s) }),
        el('a', { class: 'c-link', href: personHref(id), target: '_blank', rel: 'noopener', text: `${T.readMore} →` })));
  };
  // 기록 탭: 도시별 모음 한 단락씩(설계서 10.13) — 자리를 늘 다 보여 주고, 얻은 것만 밀랍 서판에 글이 새겨진다.
  const seen = Array.isArray(s.flags?.seen) ? s.flags.seen : [];
  const fragCard = (c, id, i) => {
    const TC = T.codex.collections[c.id];
    const no = el('span', { class: 'frag-no', text: fill(TC.no, { n: i + 1 }) });
    if (!c.have.includes(id)) {
      return waxTablet(el('li', { class: 'frag missing', 'data-id': id },
        no, el('span', { class: 'frag-q', 'aria-hidden': 'true', text: '?' }), el('p', { class: 'frag-miss', text: TC.missing })));
    }
    const it = ITEMS[id];
    const [head, tail] = it.name.includes(' · ') ? it.name.split(' · ') : [null, it.name];
    return waxTablet(el('li', { class: 'frag found', 'data-id': id },
      no,
      el('b', { class: 'c-name' }, head ? el('small', { text: `${head} · ` }) : null, tail),
      ...codexNote(it.note)));
  };
  const collSection = (c) => {
    const TC = T.codex.collections[c.id];
    const headId = c.id === 'poem' ? 'poem-head' : `coll-${c.id}-head`;
    const sec = el('section', { class: `poem coll coll-${c.id}`, 'aria-labelledby': headId, 'data-coll': c.id },
      el('h2', { class: 'm-sec poem-head', id: headId }, el('span', { text: TC.title }), el('span', { class: 'poem-count', text: fill(T.codex.count, { a: c.have.length, b: c.total }) })));
    if (c.done && !seen.includes(c.hidden)) sec.append(el('p', { class: 'banner poem-all', role: 'note' }, icon(TC.icon), el('span', { text: TC.all })));
    sec.append(el('ol', { class: 'frags' }, ...c.items.map((id, i) => fragCard(c, id, i))));
    return sec;
  };
  const records = () => {
    const out = colls.map(collSection);
    // 증명 칸(설계서 10.5·10.13): 푼 증명은 이름 + 지금 난이도의 카드 순서, 안 풀었지만 퍼즐 장면을 봤으면 '(place)에서 풀 수 있어요'.
    // 개수는 퍼즐 장면을 봤거나 푼 증명만 센다(아직 못 간 도시의 증명이 미리 보이지 않게).
    const ids = Object.keys(PROOFS).filter((id) => proofSolved(s, id) || seen.includes(id));
    const solved = ids.filter((id) => proofSolved(s, id));
    const proofHead = 'proofs-head';
    const proofs = el('section', { class: 'proofs', 'aria-labelledby': proofHead },
      el('h2', { class: 'm-sec proofs-head', id: proofHead }, el('span', { text: T.codex.proofs }), el('span', { class: 'poem-count', text: fill(T.codex.count, { a: solved.length, b: ids.length }) })));
    const tier = tierOf(s);
    for (const id of ids) {
      const P = PROOFS[id];
      const name = el('b', { class: 'c-name', text: `「${P.name}」` });
      if (solved.includes(id)) {
        const cards = P.cards[tier] ?? P.cards.adult;
        proofs.append(waxTablet(el('article', { class: 'proof found', 'data-id': id }, name,
          el('ol', { class: 'proof-steps' }, ...cards.map((c) => el('li', {}, ...(typeof c === 'string' ? mathText(c, P.keepBars) : [...mathText(c.pic), ' ', el('span', { class: 'pz-eq' }, ...mathText(c.eq))])))))));
      } else if (seen.includes(id)) {
        proofs.append(waxTablet(el('article', { class: 'proof open', 'data-id': id }, name,
          el('p', { class: 'proof-open' }, icon(T.codex.placeIcon[P.place] ?? 'school'), el('span', { text: fill(T.codex.proofOpen, { p: P.place }) })))));
      }
    }
    // 퍼즐 장면을 아직 못 봤고 푼 증명도 없으면 증명 칸은 감춘다('증명 0 / 1'이 미리 보이지 않게)
    if (ids.length) out.push(proofs);
    return out;
  };

  const empty = { enemies: T.codex.emptyEnemies, items: T.codex.emptyItems, people: T.codex.emptyPeople };
  const make = { enemies: enemyCard, items: itemCard, people: personCard };

  function draw() {
    for (const [k, b] of Object.entries(btns)) {
      b.setAttribute('aria-selected', String(k === tab));
      b.tabIndex = k === tab ? 0 : -1;
    }
    panel.setAttribute('aria-labelledby', `tab-${tab}`);
    panel.classList.toggle('records', tab === 'records');
    if (tab === 'records') { panel.replaceChildren(...records()); return; }
    const list = lists[tab];
    const kids = list.length ? list.map(make[tab]) : [el('p', { class: 'm-empty', text: empty[tab] })];
    if (tab === 'people' && list.length) kids.push(el('p', { class: 'pc-note center', text: T.portraitNote }));
    panel.replaceChildren(...kids);
  }
  f.body.append(tabs, panel);
  draw();
  return f.cleanup;
}

// ── 상점(시장)
export function mountShop(root, ctx) {
  if (!ctx.state) { ctx.go('title'); return null; }
  const f = frame(root, ctx, 'shop', { dock: false });
  if (!f) return null;
  // 값이 정해진(유한한 수) 물건만 진열한다. 은화처럼 price:null 인 것은 팔지 않는다.
  const wares = (f.city.shop ?? []).filter((id) => Number.isFinite(ITEMS[id]?.price));

  function render() {
    const s = ctx.state;
    const kids = [];
    for (const id of wares) {
      const it = ITEMS[id];
      const n = s.bag?.[id] ?? 0;
      const short = s.money < it.price;
      const b = el('button', { class: `buy${short ? ' short' : ''}`, type: 'button', 'aria-label': `${fill(T.shop.buy, { n: it.name })} (${it.price} ${f.city.currency})` },
        el('i', { 'aria-hidden': 'true' }), String(it.price), ' ', el('small', { text: f.city.currency }));
      b.addEventListener('click', () => {
        const r = buy(ctx.state, id, it.price);
        if (!r.ok) { toast(f.stage, r.reason === 'money' ? fill(T.shop.short, { c: f.city.currency }) : T.shop.cantSell); return; }
        ctx.state = recordItem(r.state, id);
        f.save();
        f.drawCoin();
        render();
        audio.sfx('coin');
        toast(f.stage, fill(T.shop.bought, { n: it.name }));
      });
      kids.push(el('article', { class: 'm-card shop-item', 'data-id': id },
        el('div', { class: 'row' }, el('b', { class: 'it-name', text: it.name }), n ? el('span', { class: 'owned', text: fill(T.shop.owned, { n }) }) : null),
        el('small', { class: 'it-kind', text: kindLine(it) }),
        el('p', { class: 'it-note', text: tierText(it.note, tierOf(ctx.state)) }),
        el('div', { class: 'acts' }, b)));
    }
    f.body.replaceChildren(...kids);
  }
  render();
  return f.cleanup;
}

// ── 여관: 들어오면 쉬고(진 표시 지움) 저장한다. params.woke = 전투에서 져서 깨어난 경우.
export function mountInn(root, ctx) {
  if (!ctx.state) { ctx.go('title'); return null; }
  // 쉼터 이름은 도시 자료 한 곳(restPlaceName)에서 — 여관이면 옛 글 그대로, 아니면 그 장소 이름
  const spot = restPlaceName(CITIES[ctx.params.city ?? ctx.state.place?.city]);
  const isInn = spot === T.titles.inn;
  const f = frame(root, ctx, 'inn', { dock: false, title: spot });
  if (!f) return null;
  ctx.state = restAtInn({ ...ctx.state, place: { ...ctx.state.place, city: f.city.id, at: 'city' } }, f.city.id);
  const ok = f.save() && ctx.storage?.persistent !== false;

  const rows = el('ul', { class: 'inn-party' });
  for (const id of [...ctx.state.party, ...benchOf(ctx.state)]) {
    const m = member(ctx.state, id);
    const d = derived(m.stats, m.level, equipBonus(ctx.state, id));
    const face = PEOPLE_Q[id] ? el('img', { src: portrait(id, 320), alt: '', width: '40', height: '40', decoding: 'async' }) : silhouette('i-face', 26);
    rows.append(el('li', {}, face,
      el('div', { class: 'i-body' },
        el('b', { text: shortName(ctx.state, id) }),
        el('span', { class: 'bar' }, el('i', { class: 'life', style: 'width:100%' })),
        el('span', { class: 'bar' }, el('i', { class: 'insp', style: 'width:100%' })),
        el('small', {}, el('span', { text: fill(UI.battle.focus, { n: `${d.maxFocus}/${d.maxFocus}` }) }), el('span', { text: fill(UI.battle.insp, { n: `${d.maxInsp}/${d.maxInsp}` }) })))));
  }
  const leave = el('button', { class: 'btn primary', type: 'button', text: UI.menus.innLeave });
  leave.addEventListener('click', () => ctx.go('city', { city: f.city.id }));
  const card = el('article', { class: 'm-card inn-card', tabindex: '-1', 'aria-label': spot },
    el('span', { class: 'seal', 'aria-hidden': 'true' }, icon(restIcon(f.city))),
    ctx.params.woke ? el('p', { class: 'lead woke', text: isInn ? T.inn.wake : fill(T.inn.wakeAt, { place: spot }) }) : null,
    el('p', { class: 'lead', text: T.inn.rest }),
    rows,
    el('p', { class: `saved${ok ? '' : ' warn'}`, role: 'status', text: ok ? fill(T.inn.saved, { n: ctx.slot }) : T.inn.noSave }),
    leave);
  f.body.append(card);
  // 단추가 아니라 카드에 초점: 대화를 끝낸 스페이스를 뗄 때(keyup) 단추가 바로 눌리지 않게.
  card.focus({ preventScroll: true });
  return f.cleanup;
}
