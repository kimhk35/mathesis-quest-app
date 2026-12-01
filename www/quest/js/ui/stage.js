// 대화 무대(설계서 10.12): 장소 그림 위에 큰 인물이 서고, 큰 사건은 사건 그림(또는 경주)으로 보여 준다.
//  - 큰 인물: 말하는 사람이 한쪽에 크게(수학자 왼쪽·주민 오른쪽이 기본, 상대가 이미 그쪽이면 반대쪽),
//    장면의 직전 다른 화자는 반대쪽에 어둡게. 해설·주인공 줄에서는 서 있던 인물이 모두 어두워진다(말하는 사람 없음).
//    폰(좁은 화면)에서는 가장 최근 화자 한 명만 대화 상자 위에 선다(CSS).
//  - 사건 그림: 인트로처럼 천천히 확대·흐름. 그림이 떠 있는 동안 인물은 숨는다.
//  - 사건(설계서 10.13, ui/events): openEvent(id)가 사건 겹을 지금 사건 그림의 .art-stage에 붙이고(그동안 그림의 흐름은 멈춤),
//    '하기'(button.ev-act)·'건너뛰기'(button.ev-skip) 단추를 .ev-bar에 담아 대화 상자 묶음 맨 앞에 둔다(경주 '달려!' 자리).
//  - 경주: ui/race.js
//  - 증명 퍼즐(설계서 10.5·10.13): openPuzzle(id)가 ui/puzzle.js의 section.puzzle을 무대 위 화면 전체에 띄운다(그동안 대화 상자·인물은 숨김).
import { el } from './dom.js';
import { backdrop } from './art.js';
import { cityPano } from './pano.js';
import { bigArt } from '../data/cast.js';
import { createRace } from './race.js';
import { createPuzzle } from './puzzle.js';
import { UI } from '../data/ui-text.js';
import { EVENTS, EVENT_FOCUS } from './events/index.js';
import { createClock } from './events/clock.js';
import { EVENT_DEFS } from '../data/events.js';
import { audio } from '../audio.js';

/**
 * @param screen  대화 화면 요소(.talk-screen) — 무대 상태 class를 단다
 * @param city    도시 자료
 * @param place   장면이 열린 장소 id(없으면 도시 그림)
 * @param scene   처음 여는 장면 id — 도시 자료에 그 장면의 무대 그림(city.sceneArt)이 있으면 장소 그림 대신 그것(6장 gau-ceres). 이어지는 장면은 setScene
 * @param wrap    대화 상자 묶음(.talk-wrap) — 경주의 '달려!' 단추가 들어간다
 */
export function createStage({ screen, city, place, scene, art, wrap, onRaceDone, modalOpen = () => false }) {
  const placeId = city.sceneArt?.[scene] ?? city.placeArt?.[place];
  const bgArt = placeId ?? (place ? null : art); // 장소 없이 열리는 장면(지도 징검다리)은 자기 그림을 무대로
  const bg0 = bgArt ? backdrop(bgArt, 'pano place-art') : cityPano(city.id); // 처음 무대
  const bg = el('div', { class: 'pano-box' }, bg0);
  let bgNow = bgArt ?? null; // 지금 무대 그림 id
  const evSlot = el('div', { class: 'stage-events' });
  const chars = el('div', { class: 'stage-chars', 'aria-hidden': 'true' });
  // 사건의 숨은 알림 칸: 대화 화면에 늘 붙어 있다(단추 묶음 안에 두면 마지막 누름 뒤 묶음과 함께 사라져 마지막 알림이 읽히지 않는다).
  // 사건 그림(.stage-event)은 role="img"라 그 안의 글은 읽히지 않으므로 바뀌는 이름표는 여기로 알린다.
  const evLive = el('p', { class: 'sr-only ev-said', 'aria-live': 'polite', 'aria-atomic': 'true' });

  const figs = new Map(); // who → {node, side}
  let last = null; // 가장 최근 화자(큰 그림이 있는 사람)
  let other = null; // 그 직전의 다른 화자
  let event = null;
  let race = null;
  let ev = null; // 떠 있는 사건 {id, view, clock, bar, handle}
  let puzzle = null; // 떠 있는 증명 퍼즐 {node, focus, destroy}
  let evSerial = 0; // 사건을 열 때마다 +1 — 늦게 온 알림(다음 그림 틀)이 다음 사건의 칸을 덮지 않게

  function addFig(who, art, side) {
    const img = el('img', { src: art.src, alt: '', decoding: 'async', draggable: 'false' });
    const node = el('div', { class: `stage-char ${side} kind-${art.kind} enter`, 'data-who': who }, img);
    chars.append(node);
    requestAnimationFrame(() => requestAnimationFrame(() => node.classList.remove('enter')));
    figs.set(who, { node, side });
  }
  function dropFig(who) {
    const f = figs.get(who);
    figs.delete(who);
    f.node.classList.add('leave');
    f.node.classList.remove('speaking', 'current');
    setTimeout(() => f.node.remove(), 320);
  }

  /** 한 줄의 화자를 무대에 반영한다. 큰 인물이 말하고 있으면(사건 그림이 없을 때) true. */
  function say(line) {
    const art = bigArt(line.who, city.id);
    if (art) {
      if (last !== line.who) { if (last) other = last; last = line.who; }
      for (const who of [...figs.keys()]) if (who !== last && who !== other) dropFig(who);
      if (!figs.has(last)) {
        let side = art.kind === 'portrait' ? 'left' : 'right';
        const o = other && figs.get(other);
        if (o && o.side === side) side = side === 'left' ? 'right' : 'left';
        addFig(last, art, side);
      }
    }
    for (const [who, f] of figs) {
      const speaking = !!art && who === last;
      f.node.classList.toggle('speaking', speaking);
      f.node.classList.toggle('dim', !speaking);
      f.node.classList.toggle('current', who === last);
    }
    race?.line(line);
    const big = !!art && !event && !race;
    screen.classList.toggle('big-speaking', big);
    return big;
  }

  /** 사건 단추 묶음을 치운다(사건 겹은 그림이 닫힐 때까지 남는다) */
  function dropBar() {
    screen.classList.remove('ev-wait');
    if (!ev?.bar) return;
    if (ev.bar.contains(document.activeElement)) screen.focus({ preventScroll: true });
    ev.bar.remove();
    ev.bar = null;
  }
  function destroyEvent() {
    if (!ev) return;
    const old = ev;
    dropBar();
    old.clock.clear();
    old.view.destroy();
    event?.classList.remove('ev-live');
    ev = null;
  }

  /**
   * 사건을 연다. steps = 단계형 구간의 공통 줄 수(누를 때마다 한 줄). onAct(k, last) = '하기'를 누름, onDone = 한 번형이 끝남(한 번만).
   * onSkip = 단계형을 건너뜀. 사건 그림이 없거나 아직 화면이 없는 사건이면 null.
   */
  function openEvent(id, { steps = null, onAct, onDone, onSkip } = {}) {
    destroyEvent();
    const entry = EVENTS[id];
    // 장면에 〔그림〕이 없는 사건(4장 cavalieri의 동전 탁자처럼 장소 무대에서 바로 여는 것)은 자기 사건 그림(art의 첫 'ev-' 그림)을 스스로 띄우고,
    // 〔사건〕 끝에서 닫는다(endEvent) — 대본의 무대(장소 그림)는 그대로 둔다
    const own = EVENT_DEFS[id]?.art?.[0];
    const auto = !!entry && !event && !!own?.startsWith('ev-');
    if (auto) showArt(own);
    const artStage = event?.querySelector('.art-stage');
    if (!entry || !artStage) return null;
    const def = EVENT_DEFS[id] ?? {};
    // 사건이 얹힌 그림 id(바로 앞 〔그림〕) — 같은 사건이 그림마다 다른 배치·글을 쓴다(UI.events[id].byArt[artId]가 글을 덮어씀)
    const artId = event.dataset.art;
    const T0 = UI.events[id] ?? {};
    const T = T0.byArt?.[artId] ? { ...T0, ...T0.byArt[artId] } : T0;
    const clock = createClock();
    const once = def.kind === 'once';
    let finished = false;
    // 끝난 사건 겹은 그림이 닫힐 때까지 남지만 더는 포인터를 받지 않는다(그림을 누르면 다시 줄이 넘어간다)
    // (사건 모듈이 make() 안에서 바로 done()을 불러도 되게 view는 let — 아직 없으면 겹 표시는 건너뛴다)
    let view = null;
    const done = () => { if (finished) return; finished = true; view?.node.classList.add('ev-over'); dropBar(); onDone?.(); };
    // 바뀐 이름표 → 늘 붙어 있는 숨은 알림 칸(evLive). 새 사건은 칸을 비우고 시작한다(앞 사건의 글이 남지 않게).
    // 대화 화면이 아직 붙기 전(make() 안의 첫 안내)이면 붙은 뒤 다음 그림 틀에 알린다 — 붙기 전에 바뀐 글은 읽히지 않는다.
    // 같은 글이 이어 오면(예: 다시 연 사건의 첫 안내) 한 번 비웠다가 다음 그림 틀에 넣어 다시 읽히게 한다.
    const my = ++evSerial;
    evLive.textContent = '';
    const say = (text) => {
      const t = text ?? '';
      if (evLive.isConnected && evLive.textContent !== t) { evLive.textContent = t; return; }
      evLive.textContent = '';
      requestAnimationFrame(() => { if (evLive.isConnected && my === evSerial) evLive.textContent = t; });
    };
    view = entry.make({ stage: artStage, artId, T, clock, sfx: (n) => audio.sfx(n), def, done, say });
    if (finished) view.node.classList.add('ev-over'); // make() 안에서 이미 끝남
    // 사건 겹 위의 누르기·끌기가 무대 클릭(줄 넘김)으로 새지 않게
    for (const t of ['click', 'pointerdown']) view.node.addEventListener(t, (e) => e.stopPropagation());
    artStage.append(view.node);
    event.classList.add('ev-live');

    // 한 번형은 언제나 자료의 presses(0이면 보고만), 단계형은 talk.js가 센 공통 줄 수
    const total = once ? (def.presses ?? 0) : (steps ?? def.presses ?? null);
    let k = 0;
    const isLast = (n) => total != null && n === total - 1;
    const actText = el('span', { text: view.label(0, isLast(0)) });
    const act = total === 0 ? null : el('button', { class: 'ev-act', type: 'button' }, actText);
    const skip = el('button', { class: 'ev-skip', type: 'button', text: UI.events.skip });
    const bar = el('div', { class: 'ev-bar', role: 'group', 'aria-label': T.label ?? UI.events.bar }, act, skip);
    // '하기' 한 번(단추·Enter·Space, 또는 끌기·문지르기 한 마디)
    function press() {
      if (finished) return;
      if (once && k >= total) return; // 한 번형: 다 했으면 끝나기를 기다린다
      const last = isLast(k);
      view.act(k, last);
      onAct?.(k, last);
      k += 1;
      actText.textContent = view.label(k, isLast(k));
      if (total != null && k >= total) {
        if (once) {
          // 마지막 움직임이 끝나면 view가 done() — 그동안 단추는 숨기고 Space는 대사 쪽으로
          if (act.contains(document.activeElement)) screen.focus({ preventScroll: true });
          act.hidden = true;
        } else if (def.extra) screen.focus({ preventScroll: true }); // 단추는 남지만 Space는 다시 대사로
        else dropBar();
      }
      syncWait();
    }
    // 점검 F5: '하기' 단추가 눌리기를 기다리는 동안(보이고, 아직 다 누르지 않음)은 대사 상자의 ▼(눌러 넘기기)를 숨긴다 — quest.css .ev-wait
    // (덤 단추처럼 다 누른 뒤에도 남는 단추는 기다리는 것이 아니므로 ▼가 다시 보인다. 키보드 동작은 그대로)
    function syncWait() {
      screen.classList.toggle('ev-wait', !!act && !act.hidden && !finished && !!ev?.bar && !(total != null && k >= total));
    }
    if (act) {
      // 꾹 누르고 있는 키(되풀이)는 한 번만
      act.addEventListener('keydown', (e) => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
      act.addEventListener('click', (e) => { e.stopPropagation(); press(); });
    }
    view.drag?.(press);
    skip.addEventListener('click', (e) => {
      e.stopPropagation();
      if (finished) return;
      view.finish();
      if (once) { done(); return; }
      finished = true;
      view.node.classList.add('ev-over');
      dropBar();
      onSkip?.();
    });
    if (!finished) wrap.prepend(bar);
    const handle = {
      kind: def.kind,
      nudge() {
        if (!ev?.bar || finished) return;
        if (!act) { skip.click(); return; } // 보고만 넘기는 사건: Space = 빨리 감기
        if (act.hidden) return;
        act.classList.remove('nudge');
        void act.offsetWidth;
        act.classList.add('nudge'); // 점검 F5: 크게 흔들고 한 번 밝게 번쩍(quest.css ev-nudge)
        act.focus({ preventScroll: true });
      },
      skip() { skip.click(); },
      pause() { clock.pause(); view.pause(); },
      resume() { clock.resume(); view.resume(); },
      destroy: destroyEvent,
    };
    ev = { id, view, clock, bar, handle, auto };
    syncWait();
    return handle;
  }

  /** 단계형 사건의 〔사건〕 끝: 사건 겹은 그림과 함께 남고, 단추는 덤이 있는 사건(halving)만 남는다(사건이 스스로 띄운 그림이면 닫는다) */
  function endEvent() {
    if (!ev) return;
    ev.view.end?.();
    if (ev.auto) { closeEvent(); return; } // 사건이 스스로 띄운 그림은 〔사건〕 끝에서 닫고 장소 무대로
    if (!EVENT_DEFS[ev.id]?.extra) dropBar();
  }

  function closeEvent() {
    // 옅어지기(.off)를 먼저 단다 — 사건 모듈의 destroy가 '닫히는 그림'인지 알 수 있게(카메라 되돌리기를 건너뜀)
    const old = event;
    if (old) { old.classList.remove('on'); old.classList.add('off'); }
    destroyEvent();
    if (old) {
      setTimeout(() => old.remove(), 650);
      event = null;
    }
    if (race) { race.destroy(); race = null; }
    screen.classList.remove('ev-on', 'race-on');
  }

  /** 사건 그림을 띄운다(id가 null이면 닫고 장소 무대로) */
  function showArt(id) {
    closeEvent();
    if (!id) return;
    const bd = backdrop(id, 'pano ev');
    event = el('div', { class: 'stage-event', 'data-art': id, role: 'img', 'aria-label': UI.stage.event }, bd);
    // 좁은 화면의 '카메라': 사건 그림마다 보여 줄 가운데(EVENT_FOCUS)
    if (EVENT_FOCUS[id] != null) bd.querySelector('.art-stage')?.style.setProperty('--cx', String(EVENT_FOCUS[id]));
    evSlot.append(event);
    const e = event;
    requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('on')));
    screen.classList.add('ev-on');
  }

  /** 증명 퍼즐을 띄운다. onDone('solved'|'skipped')은 한 번만 — 닫기는 closePuzzle(). */
  // 퍼즐이 떠 있는 동안 아래 화면(대화·톱니)은 inert — 누르기·초점·화면 읽기가 닿지 않는다.
  // 소리 단추는 퍼즐 위로 올라와(quest.css) 손가락으로도 끌 수 있고, 퍼즐의 Tab 고리에 든다.
  const speaker = () => document.querySelector('body > .snd:not(.gear)');
  let inerted = [];
  function openPuzzle(id, { tier, onDone }) {
    closePuzzle();
    puzzle = createPuzzle({ id, tier, onDone, alsoFocus: () => [speaker()], modalOpen });
    document.body.append(puzzle.node); // 무대(.stage)는 isolation으로 쌓임 맥락이 갇혀 있다 — 소리·톱니 단추 위로 덮으려면 body에 단다
    inerted = [document.getElementById('app'), document.querySelector('body > .snd.gear')].filter((e) => e && !e.inert);
    inerted.forEach((e) => { e.inert = true; });
    screen.classList.add('pz-on');
    if (!modalOpen()) puzzle.focus(); // 설정 창이 떠 있으면 닫을 때 설정 창이 퍼즐로 초점을 넘긴다
    return puzzle;
  }
  function closePuzzle() {
    if (!puzzle) return;
    const old = puzzle;
    puzzle = null;
    inerted.forEach((e) => { e.inert = false; });
    inerted = [];
    if (old.node.contains(document.activeElement) || document.activeElement === speaker() || document.activeElement === document.body) screen.focus({ preventScroll: true });
    old.destroy();
    screen.classList.remove('pz-on');
  }

  function openRace() {
    closeEvent();
    race = createRace({ onRun: () => onRaceDone?.() });
    evSlot.append(race.node);
    wrap.prepend(race.runBtn);
    screen.classList.add('ev-on', 'race-on');
  }

  // 폰: 인물이 대화 상자(와 선택지) 위에 서도록, 상자 묶음 윗변에서 화면 아래까지의 높이를 CSS에 알려 준다.
  const fit = () => {
    const s = screen.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    if (s.height) screen.style.setProperty('--wrap-space', `${Math.round(s.bottom - w.top)}px`);
    // 대화 상자 윗변에서 화면 아래까지 — 좁은 화면의 사건 그림·경주는 이 위를 모두 채운다(단추 묶음은 그림 위에 뜸)
    const b = wrap.querySelector('.talk-box')?.getBoundingClientRect();
    if (s.height && b?.height) screen.style.setProperty('--box-space', `${Math.round(s.bottom - b.top)}px`);
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  ro?.observe(wrap);
  ro?.observe(screen);

  // 탭이 가려지면 무대의 움직임(사건 그림·경주·인물)도 멈춘다. 목소리는 voice.js가 끊는다.
  let held = [];
  function pause() {
    screen.classList.add('paused');
    race?.pause();
    held = screen.getAnimations?.({ subtree: true }).filter((a) => a.playState === 'running') ?? [];
    held.forEach((a) => a.pause());
    ev?.handle.pause();
  }
  function resume() {
    screen.classList.remove('paused');
    held.forEach((a) => { try { if (a.playState === 'paused') a.play(); } catch { /* 이미 끝난 움직임 */ } });
    held = [];
    ev?.handle.resume();
    race?.resume();
  }

  /**
   * 이어진 장면의 무대(9장 ded-stone): 그 장면에 무대 그림(city.sceneArt)이 있으면 그것으로 바꾸고,
   * 없는 장면으로 넘어가면 앞의 setScene이 바꿔 놓은 무대를 처음 무대로 되돌린다. 둘 다 아니면 그대로(6장 gau-ceres처럼 처음부터 그 그림인 무대는 바뀌지 않는다).
   */
  function setScene(id) {
    const want = city.sceneArt?.[id] ?? bgArt ?? null;
    if (want === bgNow) return;
    bgNow = want;
    bg.replaceChildren(city.sceneArt?.[id] ? backdrop(want, 'pano place-art') : bg0);
  }

  return {
    layers: [bg, evSlot, evLive],
    setScene,
    chars,
    say,
    showArt,
    openRace,
    openEvent,
    endEvent,
    get event() { return ev?.handle ?? null; },
    endScene: closeEvent,
    fit,
    get race() { return race; },
    openPuzzle,
    closePuzzle,
    get puzzle() { return puzzle; },
    pause,
    resume,
    destroy() { ro?.disconnect(); closeEvent(); closePuzzle(); },
  };
}
