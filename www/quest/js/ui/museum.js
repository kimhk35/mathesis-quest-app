// 전시관 화면(설계서 10.18): 열 개의 방 — 별 셋 · 금테 · 최고 기록 · 「보스 다시」「퍼즐 다시」. 규칙은 rules/museum.js.
// 첫 화면(ui/title.js)의 「전시관」 단추로 들어온다. 저장 칸(ctx.slot)과 무관 — 들어오면 ctx.state·ctx.slot을 비운다.
// params.rematch = {city, outcome, turns}: 「보스 다시」에서 돌아옴(전투 화면 battle-view.js의 rematch 모드) — 여기서 기록한다.
import { el, svg } from './dom.js';
import { UI, fill } from '../data/ui-text.js';
import { loadSlot, listSlots } from '../state.js';
import { CITIES } from '../data/cities/index.js';
import { ENEMIES } from '../data/enemies.js';
import { COMPANIONS } from '../data/companions.js';
import { PEOPLE_Q, portrait } from '../data/people.js';
import { museumRooms, rememberStars, loadMuseum, saveMuseum, recordBoss, recordPuzzle, bossWon, normalizeMuseum } from '../rules/museum.js';
import { rematchState } from '../rules/presets.js';
import { tierOf } from '../rules/tier.js';
import { createPuzzle } from './puzzle.js';

const M = UI.museum;

/** 걸린 시간 글: 59초 / 1분 05초 */
export function timeText(ms) {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return fill(M.time.s, { s: sec });
  return fill(M.time.ms, { m: Math.floor(sec / 60), s: String(sec % 60).padStart(2, '0') });
}
const puzzleText = (p) => fill(M.puzzleRec, { w: p.wrong, t: timeText(p.ms) });

export function mount(root, ctx) {
  const { go, storage } = ctx;
  ctx.state = null; // 다시 도전의 고정 상태가 남지 않게(저장 칸과 무관한 화면)
  ctx.slot = null;
  // 저장 칸 셋 — 별은 이것들과 기록 칸의 OR
  const states = [1, 2, 3].map((n) => loadSlot(n, storage));
  const stored = loadMuseum(storage);
  let museum = rememberStars(stored, states); // 저장 칸에서 얻은 별을 기록 칸에 기억(칸을 지워도 남게)
  let msg = '';

  // 「보스 다시」에서 돌아옴
  const rm = ctx.params?.rematch;
  if (rm && CITIES[rm.city]) {
    const room = museumRooms(museum, states).find((r) => r.city === rm.city);
    if (bossWon(rm.outcome)) {
      const next = recordBoss(museum, rm.city, { outcome: rm.outcome, turns: rm.turns });
      const r = fill(M.bossRec, { n: rm.turns });
      msg = next !== museum ? fill(M.newBest, { city: room.name, r }) : fill(M.noBest, { city: room.name, r });
      const wasGold = room.gold;
      museum = next;
      if (!wasGold && museumRooms(museum, states).find((x) => x.city === rm.city).gold) msg += ` ${M.goldNow}`;
    } else msg = M.lost;
  }
  if (JSON.stringify(normalizeMuseum(museum)) !== JSON.stringify(stored)) saveMuseum(storage, museum);

  // 다시 도전에 쓰는 주인공 이름·퍼즐 눈높이: 가장 최근에 저장한 칸을 따른다(없으면 지우·성인)
  const latest = () => {
    const infos = listSlots(storage);
    let best = null; let at = -1;
    infos.forEach((info, i) => { if (info && states[i] && (info.savedAt ?? 0) >= at) { at = info.savedAt ?? 0; best = states[i]; } });
    return best;
  };

  const back = el('button', { class: 'm-back', type: 'button', 'aria-label': M.backLabel },
    svg('<path d="M15 5l-7 7 7 7"/>', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }), el('span', { text: M.back }));
  back.addEventListener('click', () => go('title'));
  const head = el('header', { class: 'hud menu-head' }, back, el('h1', { text: M.title }));
  const body = el('div', { class: 'menu-body museum-body', tabindex: '-1' });
  const stage = el('section', { class: 'stage menu museum no-dock', 'aria-label': M.title }, head, body);
  root.append(stage);

  const live = el('p', { class: `museum-msg${msg ? ' on' : ''}`, role: 'status', 'aria-live': 'polite', text: msg });

  function roomCard(r) {
    if (!r.open) {
      return el('li', { class: 'room locked', 'data-city': r.city, 'aria-label': fill(M.lockedLabel, { n: r.no }) },
        el('span', { class: 'r-no', text: fill(M.chapter, { n: r.no }) }),
        el('span', { class: 'r-face r-q', 'aria-hidden': 'true', text: '?' }),
        el('b', { class: 'r-city', text: M.locked }),
        el('span', { class: 'r-stars', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => el('i', { text: '★' }))));
    }
    const name = COMPANIONS[r.person]?.name ?? PEOPLE_Q[r.person]?.ko ?? '';
    const stars = el('span', { class: 'r-stars', role: 'img', 'aria-label': fill(M.starsLabel, { n: r.count }) },
      ...r.stars.map((on) => el(on ? 'b' : 'i', { text: '★' })));
    const recs = el('ul', { class: 'r-recs' },
      el('li', { class: 'r-boss', text: r.boss ? fill(M.bossRec, { n: r.boss.turns }) : M.bossNone }),
      el('li', { class: 'r-target', text: fill(M.bossTarget, { n: r.target }) }),
      el('li', { class: 'r-puzzle', text: r.puzzle ? puzzleText(r.puzzle) : M.puzzleNone }));
    const bossBtn = el('button', { class: 'btn ghost r-btn', type: 'button', 'data-act': 'boss', 'aria-label': fill(M.bossLabel, { n: r.no }), text: M.boss });
    bossBtn.addEventListener('click', () => startBoss(r));
    const pzBtn = el('button', { class: 'btn ghost r-btn', type: 'button', 'data-act': 'puzzle', 'aria-label': fill(M.puzzleLabel, { n: r.no }), text: M.puzzle });
    pzBtn.addEventListener('click', () => startPuzzle(r));
    const title = fill(M.roomLabel, { n: r.no, city: r.name, s: r.count, gold: r.gold ? M.goldSuffix : '' });
    return el('li', { class: `room${r.gold ? ' gold' : ''}`, 'data-city': r.city, 'data-stars': String(r.count), 'aria-label': title },
      el('span', { class: 'r-no', text: fill(M.chapter, { n: r.no }) }),
      r.gold ? el('span', { class: 'r-gold', text: M.goldTag }) : null,
      el('img', { class: 'r-face', src: portrait(r.person, 320), alt: '', width: '64', height: '64', decoding: 'async', loading: 'lazy' }),
      el('b', { class: 'r-city', text: r.name }),
      el('span', { class: 'r-who', text: name }),
      stars, recs,
      el('div', { class: 'r-btns' }, bossBtn, pzBtn));
  }

  function draw(focusSel = null) {
    const rooms = museumRooms(museum, states);
    const total = rooms.reduce((t, r) => t + r.count, 0);
    const gold = rooms.filter((r) => r.gold).length;
    const how = el('details', { class: 'museum-how' }, el('summary', { text: M.howTitle }),
      el('ul', {}, ...M.how.map((t) => el('li', { text: t }))));
    body.replaceChildren(
      el('p', { class: 'museum-lead', text: M.lead }),
      el('p', { class: 'museum-sum', text: fill(M.summary, { s: total, t: rooms.length * 3, g: gold }) }),
      live, how,
      el('ol', { class: 'rooms' }, ...rooms.map(roomCard)));
    if (focusSel) body.querySelector(focusSel)?.focus({ preventScroll: false });
  }

  // ── 보스 다시: 그 장 끝 무렵의 고정 파티(rules/presets.js rematchState)로. 저장 칸은 건드리지 않는다.
  function startBoss(r) {
    const city = CITIES[r.city];
    const s = rematchState(r.city, latest()?.name);
    if (!city || !s) return;
    const finale = !!ENEMIES[city.boss]?.finale;
    ctx.state = s;
    ctx.slot = null;
    go('battle', { enemies: [city.boss], boss: !finale, finale, kind: finale ? 'finale' : 'boss', city: r.city, rematch: true, then: { screen: 'museum', params: {} } });
  }

  // ── 퍼즐 다시: 그 장의 증명 퍼즐. 틀린 「맞춰 보기」 수와 처음 연 때부터 푼 때까지의 시간.
  let puzzle = null;
  let inerted = [];
  const speaker = () => document.querySelector('body > .snd:not(.gear)');
  function closePuzzle(focusSel) {
    if (!puzzle) return;
    inerted.forEach((e) => { e.inert = false; });
    inerted = [];
    puzzle.destroy();
    puzzle = null;
    draw(focusSel);
  }
  function startPuzzle(r) {
    if (puzzle) return;
    const tier = tierOf(latest());
    let wrong = 0;
    const t0 = performance.now();
    let took = 0;
    const sel = `.room[data-city="${r.city}"] [data-act="puzzle"]`;
    puzzle = createPuzzle({
      id: r.proof, tier,
      skipText: M.quit,
      onCheck: (ok) => { if (ok) took = performance.now() - t0; else wrong += 1; },
      okLine: () => fill(M.puzzleDone, { w: wrong, t: timeText(took) }),
      alsoFocus: () => [speaker()],
      onDone: (res) => {
        if (res === 'solved') {
          const next = recordPuzzle(museum, r.city, { wrong, ms: took });
          const rec = fill(M.puzzleDone, { w: wrong, t: timeText(took) });
          live.textContent = next !== museum ? fill(M.newBest, { city: r.name, r: rec }) : fill(M.noBest, { city: r.name, r: rec });
          museum = next;
          saveMuseum(storage, museum);
        } else live.textContent = M.puzzleQuit;
        live.classList.add('on');
        closePuzzle(sel);
      },
    });
    document.body.append(puzzle.node);
    inerted = [document.getElementById('app')].filter((e) => e && !e.inert);
    inerted.forEach((e) => { e.inert = true; });
    puzzle.focus();
  }

  const onKey = (e) => {
    if (e.key !== 'Escape' || puzzle || e.defaultPrevented) return; // 퍼즐의 Esc(그만두기)가 같은 누름으로 첫 화면까지 가지 않게
    e.preventDefault();
    go('title');
  };
  document.addEventListener('keydown', onKey);

  draw();
  // 다시 도전에서 돌아오면 그 방의 단추로, 처음이면 뒤로 단추로 초점
  if (rm && CITIES[rm.city]) body.querySelector(`.room[data-city="${rm.city}"] [data-act="boss"]`)?.focus({ preventScroll: false });
  else back.focus({ preventScroll: true });

  return () => {
    document.removeEventListener('keydown', onKey);
    if (puzzle) { inerted.forEach((e) => { e.inert = false; }); puzzle.destroy(); puzzle = null; }
    stage.remove();
  };
}
