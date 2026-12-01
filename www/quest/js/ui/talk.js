// 대화 장면 화면. params: {scene, then:{screen, params}, city, place?}
// 대사 줄은 스페이스/엔터/누르기로 넘기고, 선택지는 단추나 숫자 키(1~4)로 고른다.
// 무대(ui/stage.js): place 장소 그림 위에 큰 인물이 서고, {art}·{race} 줄은 사건 그림·경주를 보여 준다.
// {combo} 줄은 applyLine이 기술을 익힌다.
// {event} 줄(설계서 10.13): 단계형은 '하기'를 누를 때마다 다음 공통 줄이 열리고(막힌 줄에서 Space는 '하기' 단추로 초점),
// 한 번형은 사건이 끝나거나 건너뛸 때까지 기다린다. {event:null}은 단계형 구간을 닫는다.
// {puzzle} 줄(설계서 10.5·10.13): 증명 퍼즐을 띄우고 기다린다(Space·누르기는 퍼즐이 받는다). 풀면 solveProof(처음 한 번만 경험치·도감), 건너뛰면 보상 없이 다음 줄(skip이 있으면 그 장면으로).
import { el } from './dom.js';
import { createTalkBox, heartPop } from './talkbox.js';
import { createStage } from './stage.js';
import { CITIES } from '../data/cities/index.js';
import { UI } from '../data/ui-text.js';
import { markSeen, applyChoice, applyLine, completeQuest, questDone, questEndingAt } from '../rules/story.js';
import { saveSlot } from '../state.js';
import { voice } from '../voice.js';
import { voiceFile } from '../data/voices.js';
import { showsLine, tierOf } from '../rules/tier.js';
import { pickEncounter } from '../rules/encounter.js';
import { stepLines, gated, stepToOpened } from '../rules/event-flow.js';
import { EVENT_DEFS } from '../data/events.js';
import { PROOFS } from '../data/proofs.js';
import { solveProof } from '../rules/proof.js';

/**
 * 전투 줄 → 전투 화면 인자. 이기면(보스는 물러나면) 도시로 돌아가 사건 장면을 튼다.
 * 괴물 세트는 rules/encounter.js가 지금 상태(마친 임무·가진 물건)로 고른다. gift = 이기면 받을 물건(없으면 null).
 */
export function battleParams(city, kind, state) {
  const boss = kind === 'boss';
  const { enemies, gift } = pickEncounter(state ?? {}, city, kind);
  const event = boss ? 'retreat:boss' : `win:${kind}`;
  // 10장 마지막 싸움(〔전투〕 finale): 이름 붙이기 · 지지 않는 싸움 — 전투 화면이 startBattle(…, {finale:true})로 연다. 이기면 win:finale
  const finale = kind === 'finale' ? { finale: true } : {};
  return { enemies, boss, kind, ...finale, gift, city: city.id, then: { screen: 'city', params: { city: city.id, event } } };
}

export function mount(root, ctx) {
  const { go } = ctx;
  if (!ctx.state) { go('title'); return null; }
  const p = ctx.params;
  const city = CITIES[p.city ?? ctx.state.place?.city ?? 'elea']; // 모르는 도시 id는 엘레아로 열지 않고 지도로
  if (!city) { go('map'); return null; }
  const then = p.then ?? { screen: 'city', params: { city: city.id } };

  const box = createTalkBox(() => ctx.state);
  const choices = el('div', { class: 'choices', role: 'group', 'aria-label': UI.talk.choices });
  const wrap = el('div', { class: 'talk-wrap' }, choices, box.node);
  const stage = el('section', { class: 'stage city talk-screen' });
  // 설정 창이 떠 있으면 초점을 뒤 화면으로 가져가지 않는다(닫을 때 설정 창이 대화 화면으로 돌려준다).
  const modal = () => !!ctx.modalOpen?.();
  const focusTalk = () => { if (!modal()) stage.focus({ preventScroll: true }); };
  // '달려!'를 누르면 다음 줄로 가고 초점을 대화로 돌린다(결승에 닿을 때까지는 race.blocked()가 넘김을 막는다).
  const show = createStage({ screen: stage, city, place: p.place, scene: p.scene, art: p.art, wrap, modalOpen: modal, onRaceDone: () => { if (!busy) { focusTalk(); step(); } } });
  stage.append(...show.layers, el('div', { class: 'veil' }), show.chars, wrap);
  stage.tabIndex = -1; // 설정 창을 닫으면 초점이 여기로 돌아와 Space/Enter로 다시 대사를 넘긴다
  root.append(stage);
  show.fit();

  let lines = [];
  let i = -1;
  let scene = null;
  let busy = false; // 화면을 떠나는 중
  let afterPick = false; // 방금 고른 글이 읽히는 중이면 대답은 그 뒤에 읽는다
  let gate = null; // 단계형 사건: {lines: 막힌 공통 줄 위치, done: 연 수}
  let waiting = null; // 한 번형 사건: 끝나기를 기다리는 사건 손잡이

  // 장면은 끝날 때(또는 전투로 넘어갈 때) 본 것으로 기록한다. 중간에 창을 닫으면 처음부터 다시 본다.
  // 저장은 화면을 떠날 때 한 번 — join·give와 seen이 함께 저장되어 give가 두 번 적용되지 않는다.
  // 곁가지 임무의 마지막 장면이면 보상(경험치·돈)도 함께 준다(한 번만). 도시가 완료 창을 띄운다.
  let questJust = null;
  function finishScene() {
    if (!scene) return;
    ctx.state = markSeen(ctx.state, scene);
    const q = questEndingAt(scene, city.quests ?? []);
    if (q && !questDone(ctx.state, q.id)) {
      ctx.state = completeQuest(ctx.state, q.id, city.quests);
      questJust = q.id;
    }
  }

  function leave(screen, params) {
    busy = true;
    afterPick = false;
    finishScene();
    if (ctx.slot != null) saveSlot(ctx.slot, ctx.state, ctx.storage);
    go(screen, params);
  }

  function dropEvent() { gate = null; waiting = null; }

  function play(id) {
    dropEvent();
    show.endScene(); // 사건 그림·경주는 장면 끝까지
    show.setScene(id); // 이어진 장면의 무대 그림(city.sceneArt — 9장 ded-stone)
    scene = id;
    lines = city.scenes[id] ?? [];
    i = -1;
    step();
  }

  function step() {
    if (busy) return;
    choices.replaceChildren();
    i += 1;
    if (i >= lines.length) return end();
    // 단계형 사건: 아직 '하기'를 누르지 않은 줄이면 되감고 단추로 초점을 옮긴다
    if (gated(gate, i)) { i -= 1; show.event?.nudge(); return undefined; }
    const l = lines[i];
    // 난이도 줄은 보여 줄 때마다 지금 난이도로 거른다(대사 도중 설정에서 바꾸면 다음 줄부터 따른다).
    // i는 거르기 전 위치 그대로 — 목소리 열쇠의 줄 번호와 짝이 맞는다.
    if (!showsLine(l, tierOf(ctx.state))) return step();
    if (l.text != null) {
      show.say(l);
      box.say(l);
      voice.play(voiceFile(city.id, scene, i), { queue: afterPick });
      afterPick = false;
      if (show.race?.ready() && !modal()) show.race.runBtn.focus({ preventScroll: true }); // 속삭임 세 번 뒤 '달려!'가 열림
      return undefined;
    }
    if ('art' in l) { dropEvent(); show.showArt(l.art); return step(); }
    if (l.race) { dropEvent(); show.openRace(); return step(); }
    if ('event' in l) return openEvent(l.event);
    if (l.puzzle) return openPuzzle(l.puzzle, l.skip);
    if (l.choice) return showChoices(l.choice);
    if (l.battle) return leave('battle', battleParams(city, l.battle, ctx.state));
    if (l.ending) return leave('ending', {}); // 〔끝 화면〕(10장 dawn-library 끝) — 장면을 본 표시와 함께 저장하고 끝 화면으로
    const wasIn = l.join ? ctx.state.party.includes(l.join) : true;
    ctx.state = applyLine(ctx.state, l, city);
    // 싸우는 자리가 꽉 차 대기로 들어온 동료: 장면이 끝난 뒤 도시가 한 줄로 알린다(ctx.notice)
    if (l.join && !wasIn && !ctx.state.party.includes(l.join)) ctx.notice = [...(ctx.notice ?? []), l.join];
    return step();
  }

  // 사건 줄을 연다. 화면이 아직 없는 사건(뒤 Task)이나 그림이 없으면 그냥 지나간다.
  function openEvent(id) {
    if (id == null) { gate = null; show.endEvent(); return step(); }
    const at = i;
    const steps = stepLines(lines, at);
    const my = scene;
    const live = () => !busy && scene === my;
    const probe = show.openEvent(id, {
      steps: EVENT_DEFS[id]?.kind === 'steps' ? steps.length : null, // 한 번형은 자료의 presses를 쓴다
      onAct: () => {
        if (!live() || !gate || gate.done >= gate.lines.length) return;
        gate.done += 1;
        choices.replaceChildren();
        if (!box.done()) box.finish();
        stepToOpened(gate, () => i, step); // 열린 줄 앞의 난이도 줄은 함께 지나간다
      },
      onSkip: () => { if (live() && gate) gate.done = gate.lines.length; },
      onDone: () => {
        if (!live() || !waiting) return;
        waiting = null;
        focusTalk();
        step();
      },
    });
    if (!probe) return step();
    if (probe.kind === 'once') { waiting = probe; return undefined; }
    gate = { lines: steps, done: 0 };
    return step();
  }

  // 증명 퍼즐: 끝나면(풀거나 건너뛰면) 닫고 다음 줄. 자료가 없는 퍼즐은 그냥 지나간다.
  function openPuzzle(id, skipTo) {
    if (!PROOFS[id]) return step();
    const my = scene;
    show.openPuzzle(id, {
      tier: tierOf(ctx.state),
      onDone: (result) => {
        if (busy || scene !== my) return;
        show.closePuzzle();
        if (result === 'solved') ctx.state = solveProof(ctx.state, id);
        focusTalk();
        if (result !== 'solved' && skipTo && city.scenes[skipTo]) { finishScene(); return play(skipTo); }
        step();
      },
    });
    return undefined;
  }

  function end() {
    // 장의 마지막 장면: 9장까지는 지도로(다음 칸을 비춤), 10장(finale.ending)은 끝 화면으로
    if (city.finale && scene === city.finale.scene) return city.finale.ending ? leave('ending', {}) : leave('map', { focus: city.finale.focus });
    finishScene(); // 임무 보상 여부를 먼저 정한다(leave 안에서 다시 불려도 같은 결과)
    const params = questJust && then.screen === 'city' ? { ...then.params, quest: questJust } : then.params;
    return leave(then.screen, params);
  }

  function showChoices(opts) {
    afterPick = false;
    box.finish();
    opts.forEach((o, n) => {
      const b = el('button', { class: 'choice', type: 'button' },
        el('span', { class: 'key', 'aria-hidden': 'true', text: String(n + 1) }),
        el('span', { text: o.text }));
      b.addEventListener('click', (e) => { e.stopPropagation(); pick(o); });
      choices.append(b);
    });
  }

  function pick(o) {
    if (busy || !choices.childElementCount) return;
    const r = applyChoice(ctx.state, o);
    ctx.state = r.state;
    if (r.bonded) heartPop(wrap, UI.talk.heart);
    choices.replaceChildren();
    // 둘 이상 중에서 고른 글은 주인공 목소리로 읽는다(하나짜리 ▸ 넘김 단추는 읽지 않는다)
    const opts = lines[i].choice;
    const n = opts.indexOf(o);
    const src = opts.length > 1 ? voiceFile(city.id, scene, i, n) : null;
    voice.play(src);
    afterPick = !!src;
    finishScene();
    play(o.next);
  }

  function advance() {
    if (busy) return;
    if (show.puzzle) { show.puzzle.focus(); return; } // 퍼즐이 떠 있으면 Space·누르기는 퍼즐로
    if (show.race?.blocked()) { // '달려!'를 누를 때까지 경주가 기다린다
      if (!box.done()) box.finish(); else if (show.race.ready()) show.race.nudge();
      return;
    }
    if (waiting) { // 한 번형 사건: 글을 다 보인 뒤에는 '하기' 단추로
      if (!box.done()) box.finish(); else waiting.nudge();
      return;
    }
    const opts = lines[i]?.choice;
    if (opts) { if (opts.length === 1) pick(opts[0]); return; }
    if (!box.done()) box.finish();
    else step();
  }

  stage.addEventListener('click', advance);
  const onKey = (e) => {
    if (modal()) return; // 설정 창이 떠 있는 동안의 키는 뒤의 대사를 넘기지 않는다
    if (e.target.closest?.('.choices, button, input, a, [role="switch"], [role="dialog"], .set-veil')) return; // 단추·설정창에 초점이 있으면 그쪽이 직접 처리
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) advance(); return; }
    const n = Number(e.key);
    const opts = lines[i]?.choice;
    if (opts && n >= 1 && n <= opts.length) { e.preventDefault(); pick(opts[n - 1]); }
  };
  document.addEventListener('keydown', onKey);
  // 탭이 가려지면 무대의 움직임도 멈춘다(목소리는 voice.js가 끊는다)
  const onVis = () => (document.hidden ? show.pause() : show.resume());
  document.addEventListener('visibilitychange', onVis);

  play(p.scene);

  return () => {
    busy = true;
    voice.stop();
    box.destroy();
    show.destroy();
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    stage.remove();
  };
}
