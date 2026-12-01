// 도시 화면(화면예시-v3 기준): 머리줄 · 도시 그림(3:2 유화) · 그림 위 인장 단추 · 아래 4칸 메뉴.
// params: {city, event?}  event는 전투 뒤 돌아올 때의 사건('win:gate' 등).
import { el, icon, hud, toast, dockButton } from './dom.js';
import { cityPano } from './pano.js';
import { fitPlaces } from './place-fit.js';
import { createTalkBox } from './talkbox.js';
import { voice } from '../voice.js';
import { voiceFile } from '../data/voices.js';
import { battleParams } from './talk.js';
import { CITIES } from '../data/cities/index.js';
import { UI, fill } from '../data/ui-text.js';
import { ITEMS } from '../data/items.js';
import { COMPANIONS } from '../data/companions.js';
import { pickTrigger, matchTriggers, markOf } from '../rules/triggers.js';
import { tierOf } from '../rules/tier.js';
import { syncItems } from '../rules/codex.js';
import { saveSlot } from '../state.js';
import { audio } from '../audio.js';

// 장면 뒤에 이어질 화면: 트리거의 then이 'shop'·'inn'이면 상점·여관, 아니면 도시로 돌아온다.
const sceneThen = (city, t) => (t?.then === 'shop' || t?.then === 'inn'
  ? { screen: t.then, params: { city: city.id } }
  : { screen: 'city', params: { city: city.id } });

export function mount(root, ctx) {
  const { go } = ctx;
  if (!ctx.state) { go('title'); return null; }
  // 도시를 정하지 않은 옛 저장만 엘레아로. 모르는 도시 id는 엘레아를 대신 열지 않고 지도로 보낸다.
  const city = CITIES[ctx.params.city ?? ctx.state.place?.city ?? 'elea'];
  if (!city) { go('map'); return null; }

  // 남은 사건 신호는 그 신호가 생긴 도시에서만 쓴다(점검 F0). 도시가 적히지 않은 옛 저장은 '마지막으로 있던 도시'의 것으로 본다.
  {
    const f = ctx.state.flags ?? {};
    const from = f.pendingCity ?? ctx.state.place?.city;
    if (f.pendingEvent && from !== city.id) {
      const { pendingEvent, pendingCity, ...rest } = f;
      ctx.state = { ...ctx.state, flags: rest };
    }
  }

  // 들어올 때 자동 저장
  // 지금 가진 물건은 도감에도 적어 둔다(나중에 다 써도 남게).
  ctx.state = syncItems({ ...ctx.state, place: { ...ctx.state.place, city: city.id, at: 'city' } });
  if (ctx.slot != null) saveSlot(ctx.slot, ctx.state, ctx.storage);

  // 전투 뒤 사건 장면 → 처음 도착 장면 순서로 확인
  // 전투 보상은 저장돼 있으므로, 결과 창에서 탭을 닫아도 사건 장면은 flags.pendingEvent로 다시 이어진다.
  // 사건으로 열리는 장면의 무대 장소는 트리거의 place(예: 보스가 물러난 뒤 = 학당)
  const evName = ctx.params.event ?? ctx.state.flags?.pendingEvent;
  const evTrig = evName ? pickTrigger(ctx.state, evName, city.triggers) : null;
  const ev = evTrig?.scene ?? null;
  if (!ev && ctx.state.flags?.pendingEvent) {
    const { pendingEvent, pendingCity, ...rest } = ctx.state.flags; // 이미 본 사건이면 표시를 지운다
    ctx.state = { ...ctx.state, flags: rest };
  }
  const firstT = ev ? evTrig : pickTrigger(ctx.state, 'enter', city.triggers);
  const first = firstT?.scene ?? null;
  if (first) { go('talk', { scene: first, city: city.id, then: sceneThen(city), place: firstT.place }); return null; }
  const quest = city.quests?.find((q) => q.id === ctx.params.quest) ?? null;

  const stage = el('section', { class: 'stage city', 'aria-label': city.name });
  const pano = cityPano(city.id);
  const box = el('div', { class: 'pano-box' }, pano);
  const places = el('div', { class: 'places', role: 'group', 'aria-label': UI.city.places });
  // 인장은 그림판(.art-stage) 안에 둔다: x·y %가 그림의 %와 같은 상자에서 계산된다.
  pano.querySelector('.art-stage').append(places);

  const tier = tierOf(ctx.state);
  for (const p of city.places) {
    const t = pickTrigger(ctx.state, p.id, city.triggers);
    const main = !!t?.scene && city.main?.includes(t.scene);
    // '!' = 곁가지 임무 단계이거나 트리거의 mark(난이도별일 수 있음). '덤' = 그 난이도에서는 안 해도 되는 장면.
    const flag = markOf(t, tier);
    // 곁가지 임무 단계: 그 장면이 임무 단계이거나, 진 임무 전투를 다시 하는 자리(until = 임무의 마지막 단계)
    const inQuest = (id) => !!id && city.quests.some((q) => q.place === p.id && q.steps.some((s) => s.scene === id));
    const step = inQuest(t?.scene) || (!t?.scene && inQuest(t?.until));
    // 점검(6~9장 걷기, 2026-11-30): 같은 장소에서 표시 없는 덤 이야기(친밀도 등)가 먼저 나올 차례여도, 그 뒤에 본 이야기나 '!' 장면이
    // 기다리고 있으면 '!'를 단다 — 덤 이야기가 표시를 가려 도시 전체에 표시가 하나도 없던 순간(6장 천문대 gau-ceres → gau-3 등)
    const later = !main && flag !== 'mark' && matchTriggers(ctx.state, p.id, city.triggers).slice(1)
      .some((w) => (w.scene && city.main?.includes(w.scene)) || markOf(w, tier) === 'mark');
    const quest = step || flag === 'mark' || later;
    const bonus = !main && !quest && flag === 'bonus';
    const cls = ['place', main && 'main', quest && 'quest', bonus && 'bonus', p.up && 'up', p.side === 'r' && 'side-r', p.side === 'l' && 'side-l'].filter(Boolean).join(' '); // side:'r' = 이름표를 인장 오른쪽으로(그림 왼쪽 가장자리 인장), 'l' = 왼쪽으로(오른쪽 가장자리 인장)
    const seal = el('span', { class: 'seal', 'aria-hidden': 'true' }, icon(p.id));
    if (quest) seal.append(el('i', { class: 'mark', text: '!' }));
    const label = el('span', { class: 'label' }, p.name,
      main ? el('small', { text: ` · ${UI.city.main}` }) : bonus ? el('small', { text: ` · ${UI.city.bonus}` }) : null);
    const b = el('button', {
      class: cls, type: 'button', style: `left:${p.x}%;top:${p.y}%`, 'data-place': p.id,
      // '!'가 곁가지 임무 단계가 아니면(증명 퍼즐·숨은 장면 안내) 소리로는 '새 이야기'라고 읽는다
      'aria-label': p.name + (main ? ` (${UI.city.main})` : quest ? ` (${step ? UI.city.quest : UI.city.fresh})` : bonus ? ` (${UI.city.bonus})` : ''),
    }, seal, label);
    b.addEventListener('click', () => press(p, t));
    places.append(b);
  }

  const dock = el('nav', { class: 'dock' });
  for (const key of ['map', 'bag', 'party', 'codex']) {
    const b = dockButton(key, ctx.state, key === 'map');
    b.addEventListener('click', () => (key === 'map' ? go('map', { focus: city.id }) : go(key, { city: city.id })));
    dock.append(b);
  }

  stage.append(box, hud(ctx.state, city.currency, city.era), dock);
  root.append(stage);
  // 좁은 화면에서 인장·이름표를 화면 안·서로 안 겹치게(점검 F9). 본 이야기 → '!' → 나머지 차례로 좋은 자리를 고른다.
  // 화면 크기가 바뀔 때(돌리기·창 크기)와 이름표 크기가 바뀔 때(글꼴을 늦게 읽으면 폭이 달라진다) 다시 맞춘다.
  const rank = (b) => (b.classList.contains('main') ? 0 : b.classList.contains('quest') ? 1 : 2);
  const fit = () => fitPlaces(stage, [...places.children].sort((a, b) => rank(a) - rank(b)));
  const fitWatch = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  fitWatch?.observe(stage);
  for (const lb of places.querySelectorAll('.label')) fitWatch?.observe(lb);
  fit();
  if (ctx.notice?.length) { // 대기 자리로 들어온 동료 알림(ui/talk.js)
    toast(stage, ctx.notice.map((id) => fill(UI.menus.party.notice, { n: COMPANIONS[id]?.name ?? id })).join(' '), 6000);
    ctx.notice = null;
  }

  // 맞는 장면이 없을 때: 그 장소의 한 줄을 대사 상자로 보인다.
  let idle = null;
  function closeIdle() { if (idle) voice.stop(); idle?.destroy(); idle?.node.remove(); idle = null; }
  function showIdle(text, placeId, key = 'idle') {
    closeIdle();
    idle = createTalkBox(() => ctx.state);
    idle.node.classList.add('idle');
    idle.node.tabIndex = -1;
    stage.append(idle.node);
    idle.say({ who: 'narration', text });
    voice.play(voiceFile(city.id, key, placeId));
    // 초점을 상자로 옮겨, 스페이스가 방금 누른 장소 단추를 다시 누르지 않게 한다.
    idle.node.focus({ preventScroll: true });
    idle.node.addEventListener('click', (e) => { e.stopPropagation(); idleNext(); });
  }
  function idleNext() {
    if (!idle) return;
    if (!idle.done()) idle.finish(); else closeIdle();
  }

  // 결말(마지막 장면 finale.scene)을 본 뒤에는 idleAfter의 줄(10장 할레 — 그림자가 사라진 도시). 없으면 늘 idle.
  // 결말 뒤 줄의 목소리 열쇠는 'idleAfter-<장소>'(list-voice-lines 가 halle.idleAfter 를 이 열쇠로 올려 소리를 만든다).
  function idleOf(p) {
    const after = city.idleAfter?.[p.id] != null && Array.isArray(ctx.state.flags?.seen) && ctx.state.flags.seen.includes(city.finale?.scene);
    return after ? [city.idleAfter[p.id], 'idleAfter'] : [city.idle?.[p.id] ?? '', 'idle'];
  }
  function press(p, t) {
    if (!t) { const [text, key] = idleOf(p); return showIdle(text, p.id, key); }
    closeIdle();
    if (t.scene) return go('talk', { scene: t.scene, city: city.id, then: sceneThen(city, t), place: p.id });
    if (t.then === 'shop' || t.then === 'inn') return go(t.then, { city: city.id });
    const m = /^battle:(.+)$/.exec(t.then ?? '');
    if (m) return go('battle', battleParams(city, m[1], ctx.state));
    return undefined;
  }

  // 곁가지 임무를 막 마치고 돌아왔으면 보상 창(전투 결과 창과 같은 모양)을 띄운다.
  let questVeil = null;
  function showQuestDone(q) {
    const T = UI.menus.quest;
    const btn = el('button', { class: 'btn primary', type: 'button', text: T.next });
    const id = `q-${q.id}`;
    const gains = el('ul', { class: 'gains' },
      el('li', { class: 'exp' }, el('span', { text: fill(T.exp, { n: q.reward?.exp ?? 0 }) })),
      el('li', { class: 'money' }, el('i', { 'aria-hidden': 'true' }), el('span', { text: `${fill(T.money, { n: q.reward?.money ?? 0 })} ` }), el('small', { text: city.currency })));
    if (q.reward?.item && ITEMS[q.reward.item]) gains.append(el('li', { class: 'drops' }, el('span', { text: ITEMS[q.reward.item].name })));
    questVeil = el('div', { class: 'result-veil' },
      el('div', { class: 'result quest', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id, tabindex: '-1' },
        el('p', { class: 'kicker', text: T.done }),
        el('h2', { id, text: q.name }),
        gains,
        el('div', { class: 'actions' }, btn)));
    btn.addEventListener('click', (e) => { e.stopPropagation(); closeQuest(); });
    stage.append(questVeil);
    audio.sfx('coin');
    // 단추가 아니라 창에 초점을 둔다: 대화를 끝낸 스페이스를 떼는 순간(keyup) 단추가 눌리지 않게.
    questVeil.firstChild.focus({ preventScroll: true });
  }
  function closeQuest() { questVeil?.remove(); questVeil = null; }
  if (quest) showQuestDone(quest);

  const onKey = (e) => {
    if (questVeil) {
      if ((e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') && !e.repeat && !e.target.closest?.('button')) { e.preventDefault(); closeQuest(); }
      return;
    }
    if (!idle) return;
    if (e.target.closest?.('button, input, a, [role="switch"], [role="dialog"], .set-veil')) return; // 단추·설정창은 스스로 처리
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); idleNext(); }
  };
  document.addEventListener('keydown', onKey);

  return () => {
    voice.stop();
    closeIdle();
    document.removeEventListener('keydown', onKey);
    fitWatch?.disconnect();
    stage.remove();
  };
}
