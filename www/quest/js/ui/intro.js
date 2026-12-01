// 인트로 화면: 그림 8컷이 천천히 확대·옆으로 흐르고, 자막과 해설 목소리가 나온다. 언제든 건너뛸 수 있다.
// params: { next: {screen, params} } — 끝나거나 건너뛰면 next로 간다(없으면 지도).
// 줄 길이 = max(목소리 길이, 글자 수 × 90ms, 컷 길이 ÷ 줄 수). 컷 길이보다 짧게 끝나면 남은 시간만큼 그림을 더 보여 준다.
// 시험용: 주소에 ?introSpeed=N(1~50)이면 N배 빠르게 — 이때는 목소리 끝을 기다리지 않는다.
import { el, svg } from './dom.js';
import { artUrl } from './art.js';
import { INTRO } from '../data/intro.js';
import { UI } from '../data/ui-text.js';
import { voiceFile } from '../data/voices.js';
import { voice } from '../voice.js';
import { saveSlot } from '../state.js';
import { prefetchFirstCity } from './prefetch.js';

const FADE = 800; // 컷 사이 겹쳐 사라지는 시간
const CHAR_MS = 90;
const VOICE_WAIT_MAX = 6000; // 목소리(가장 긴 줄 약 4.6초)가 끝났다는 소식이 오지 않을 때의 안전 한도 — 느린 망에서도 자막은 넘어간다
const MOVES = ['in', 'right', 'out', 'left']; // 컷마다 돌아가며 고르는 움직임(확대·오른쪽·축소·왼쪽)

function speedFromUrl() {
  const n = Number(new URLSearchParams(globalThis.location?.search ?? '').get('introSpeed'));
  return Number.isFinite(n) && n >= 1 ? Math.min(50, n) : 1;
}

export function mount(root, ctx) {
  const { go } = ctx;
  const next = ctx.params?.next ?? { screen: 'map', params: {} };
  const speed = speedFromUrl();
  const T = UI.intro;

  const cutsBox = el('div', { class: 'intro-cuts', 'aria-hidden': 'true' });
  const line = el('p', { class: 'intro-line' });
  const sub = el('div', { class: 'intro-sub', 'aria-hidden': 'true' }, line);
  const live = el('p', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const title = el('div', { class: 'intro-title', hidden: true }, el('h1', { text: T.title }), el('p', { text: T.sub }));
  const skip = el('button', { class: 'intro-skip', type: 'button' },
    el('span', { text: T.skip }),
    svg('<path d="M6 6l6 6-6 6M13 6l6 6-6 6"/>', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }));
  const sec = el('section', { class: 'intro', 'aria-label': T.label }, cutsBox, title, sub, live, skip);
  sec.tabIndex = -1;
  root.append(sec);

  let dead = false;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); };

  // ── 멈출 수 있는 기다리기(탭이 가려지면 시계도 멈춘다)
  let waiting = null; // { resolve, remain, at, t }
  let paused = false;
  function arm() {
    const w = waiting;
    w.at = performance.now();
    w.t = setTimeout(() => { if (waiting === w) { waiting = null; w.resolve(); } }, w.remain);
  }
  const wait = (ms) => new Promise((resolve) => {
    waiting = { resolve, remain: Math.max(0, ms) / speed, at: 0, t: null };
    if (!paused) arm();
  });
  function pause() {
    if (paused) return;
    paused = true;
    sec.classList.add('paused');
    if (waiting?.t) { clearTimeout(waiting.t); waiting.t = null; waiting.remain -= performance.now() - waiting.at; }
  }
  function resume() {
    if (!paused) return;
    paused = false;
    sec.classList.remove('paused');
    if (waiting) arm();
  }
  // ── 지금 줄의 목소리. 탭이 가려지면 voice.js가 목소리를 끊는다 — 끊긴 줄은 다시 보일 때 처음부터 다시 읽고,
  // 가려진 동안에는 다음 줄로 넘어가지도, 새 목소리를 틀지도 않는다.
  const va = document.getElementById('voice-audio');
  let curSrc = null;
  let curEnded = true; // 지금 줄의 목소리가 끝까지 나왔다(또는 소리 파일이 없다)
  let voiceCut = false; // 가려지면서 끊겼다 → 다시 보일 때 다시 읽는다
  const onVoiceEnd = () => { if (curSrc && va?.getAttribute('src') === curSrc) curEnded = true; };
  va?.addEventListener('ended', onVoiceEnd);
  va?.addEventListener('error', onVoiceEnd);
  function sayVoice() {
    if (paused) { voiceCut = !!curSrc; return; }
    curEnded = !curSrc;
    voice.play(curSrc);
  }
  const onVis = () => {
    if (document.hidden) { if (!paused) voiceCut = !!curSrc && !curEnded; pause(); return; }
    resume();
    if (voiceCut && !dead) { voiceCut = false; sayVoice(); }
  };
  document.addEventListener('visibilitychange', onVis);

  // 지금 줄의 목소리가 끝날 때까지(재생 중이 아니면 바로). 배속 시험에서는 기다리지 않는다.
  function voiceDone() {
    const a = document.getElementById('voice-audio');
    if (speed > 1 || !a || !a.getAttribute('src') || a.paused || a.ended) return Promise.resolve(0);
    const t0 = performance.now();
    return new Promise((resolve) => {
      const evs = ['ended', 'error', 'pause', 'emptied'];
      const fin = () => { evs.forEach((e) => a.removeEventListener(e, fin)); clearTimeout(t); resolve(performance.now() - t0); };
      evs.forEach((e) => a.addEventListener(e, fin));
      const t = setTimeout(fin, VOICE_WAIT_MAX);
    });
  }

  // ── 컷 보여 주기: 새 그림을 위에 겹쳐 0.8초 동안 나타나게 하고, 앞 그림은 그 뒤에 치운다.
  function showCut(cut, k) {
    const url = artUrl(cut.art);
    const img = el('img', { src: url, alt: '', decoding: 'async', draggable: 'false' });
    img.addEventListener('error', () => img.classList.add('missing'));
    const fillLayer = el('div', { class: 'intro-fill' });
    fillLayer.style.backgroundImage = `url("${url}")`;
    // 제목 컷(titled)은 세로 화면에서도 옆으로 흐르지 않는다 — 제목이 그림 한가운데(나선 빈 곳)에 얹히기 때문(quest.css)
    const layer = el('div', { class: `intro-cut move-${cut.title ? 'in titled' : MOVES[k % MOVES.length]}`, 'data-cut': cut.id }, fillLayer, img);
    layer.style.setProperty('--dur', `${Math.round((cut.ms + FADE * 2) / speed)}ms`);
    layer.style.setProperty('--fade', `${Math.round(FADE / speed)}ms`);
    const old = [...cutsBox.children];
    cutsBox.append(layer);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!dead) layer.classList.add('on'); }));
    later(() => old.forEach((o) => o.remove()), FADE / speed + 150);
    // 다음 컷 그림을 미리 불러 둔다
    const after = INTRO.cuts[k + 1];
    if (after) { const pre = new Image(); pre.decoding = 'async'; pre.src = artUrl(after.art); }
    title.hidden = !cut.title;
    sub.hidden = !!cut.title;
    if (cut.title) requestAnimationFrame(() => title.classList.add('on'));
  }

  function showLine(cut, i) {
    const l = cut.lines[i];
    line.textContent = l.text;
    line.classList.toggle('voice', l.who !== 'narration');
    line.classList.remove('in');
    void line.offsetWidth; // 줄이 바뀔 때마다 살짝 떠오르는 효과를 다시 건다
    line.classList.add('in');
    live.textContent = l.text;
    curSrc = voiceFile('intro', cut.id, i);
    voiceCut = false;
    sayVoice();
  }

  async function run() {
    for (const [k, cut] of INTRO.cuts.entries()) {
      if (dead) return;
      showCut(cut, k);
      const slot = cut.ms / Math.max(1, cut.lines.length);
      let spent = 0;
      for (let i = 0; i < cut.lines.length; i++) {
        showLine(cut, i);
        const min = Math.max(slot, [...cut.lines[i].text].length * CHAR_MS);
        await wait(min);
        if (dead) return;
        spent += min + (await voiceDone()) * speed;
        if (dead) return;
        // 목소리를 기다리다 탭이 가려졌으면(목소리가 끊겨 기다리기가 바로 끝남) 다시 보일 때까지 멈췄다가, 다시 읽는 목소리를 기다린다
        while (paused) {
          await wait(0);
          if (dead) return;
          spent += (await voiceDone()) * speed;
          if (dead) return;
        }
      }
      if (spent < cut.ms) await wait(cut.ms - spent);
    }
    finish();
  }

  function finish() {
    if (dead) return;
    dead = true;
    voice.stop();
    if (ctx.state) {
      ctx.state = { ...ctx.state, flags: { ...ctx.state.flags, introSeen: true } };
      if (ctx.slot != null) saveSlot(ctx.slot, ctx.state, ctx.storage);
    }
    go(next.screen, next.params ?? {});
  }

  skip.addEventListener('click', finish);
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); finish(); }
  };
  document.addEventListener('keydown', onKey);

  sec.focus({ preventScroll: true });
  run();
  // 점검 F8: 인트로를 보는 동안 1장 엘레아 첫 장면 그림을 낮은 우선순위로 미리 받는다(첫 컷 그림이 먼저 오게 조금 뒤에).
  // 이미 엘레아에 들어가 본 저장(인트로 다시 보기)은 받지 않는다
  if (!(ctx.state?.flags?.seen ?? []).includes('arrive')) later(() => { prefetchFirstCity(); }, 2500 / speed);

  return () => {
    dead = true;
    if (waiting?.t) clearTimeout(waiting.t);
    waiting = null;
    timers.forEach(clearTimeout);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
    va?.removeEventListener('ended', onVoiceEnd);
    va?.removeEventListener('error', onVoiceEnd);
    voice.stop();
    sec.remove();
  };
}
