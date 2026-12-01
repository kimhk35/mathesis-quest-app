// 경주 장면(설계서 10.12 ③): 경주 길 그림 위를 레온·느림보가 달린다. 대사·목소리는 장면 줄 그대로(talk.js가 띄움).
// 〔경주〕 뒤 '공통' 대사 줄(난이도 줄은 세지 않음)의 차례가 움직임과 짝이다:
//   #0 출발 자리 · #1 준비 · #2~#4 둘 사이가 반씩 줄고 그림자가 속삭임 · #5 '달려!' 단추가 열림(누를 때까지 대사는 기다림)
//   '달려!' → 곧바로 onRun()(다음 줄 '따라붙었다!'가 달리기와 함께 나옴) → 레온이 따라붙지만 느림보가 코 차이로 결승선에 먼저.
//   달리는 동안에는 대사를 넘기지 않는다(결승에 닿으면 다음 줄로 넘길 수 있음).
// 두 줄로 달린다: 느림보는 앞 줄(아래), 레온은 뒤 줄(위, 조금 작게) — 결승선에서도 겹치지 않는다(CSS .runner).
// 자리 값은 경주 길 그림(3:2)의 폭에 대한 % — 레온은 앞(주먹·발) 끝, 느림보는 코 끝 자리다.
// 움직임은 Web Animations로 해서 탭이 가려지면 멈추고(pause) 다시 보이면 이어 간다. 움직임 줄임이면 바로 그 자리로.
// 설계서 10.13 ④: 움직이는 동안 레온은 달리기 그림 3장(①→③→②→③, 110ms), 느림보는 2장(380ms)을 번갈아 다리가 움직인다.
//   멈춰 있으면 첫 그림. 번갈기 타이머도 탭 가림(pause)·움직임 줄임에 묶인다.
//   구경꾼 줄(race-crowd)은 경주 길 뒤에 고정(흐르지 않음, 사용자 요청) — 달리는 동안 CSS로 2px 안쪽만 들썩인다.
//   결승 직전(남은 거리 15%)부터 느린 화면: 달리기·번갈기가 1/3 빠르기, .race-slowmo(가장자리 어둡게·살짝 확대).
import { el, svg, reducedMotion } from './dom.js';
import { backdrop, artUrl } from './art.js';
import { UI } from '../data/ui-text.js';

const T = UI.stage.race;
const LEON = { w: 16.5, front: 0.86 }; // 그림 폭 %, 그림 안에서 앞 끝의 자리(0~1)
const TORT = { w: 11, front: 0.93 };
const START = { L: 16, T: 42 };
const FINISH = { L: 92.2, T: 93.6 }; // 결승 기둥(그림 x 93~95%) — 느림보 코가 먼저
const STEP_MS = 1100;
const RUN_MS = 2350; // 느린 화면 전까지(거리 85%)
const SLOW_AT = 0.85; // 남은 거리 15% 안쪽이 느린 화면
const SLOW = 3; // 느린 화면은 1/3 빠르기
const SLOW_MS = Math.round(RUN_MS * ((1 - SLOW_AT) / SLOW_AT) * SLOW); // ≈1244ms — '달려!' 뒤 결승까지 ≈3.6초
const FRAMES = {
  leon: { ids: ['leon-run', 'leon-run-2', 'leon-run-3'], order: [0, 2, 1, 2], ms: 110 },
  tortoise: { ids: ['tortoise', 'tortoise-2'], order: [0, 1], ms: 380 },
};
const LOCK = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';

export function createRace({ onRun }) {
  const bd = backdrop('race-track', 'pano race-bd');
  const stageEl = bd.querySelector('.art-stage');
  // 구경꾼 줄: 경주 길 그림 위(길 뒤쪽)에 고정. 그림판 안이라 좁은 화면의 카메라와 함께 움직일 뿐 따로 흐르지 않는다.
  const crowd = el('img', { class: 'race-crowd', src: artUrl('race-crowd'), alt: '', decoding: 'async', draggable: 'false', 'aria-hidden': 'true' });
  // 주자: 같은 칸(1:1) 그림 여러 장을 겹쳐 두고 보이는(.on) 한 장만 바꾼다(모두 미리 불러 깜빡임 없음)
  const runner = (cls, name, size) => {
    const imgs = FRAMES[cls].ids.map((id, i) => el('img', { src: artUrl(id), alt: '', decoding: 'async', draggable: 'false', class: i ? '' : 'on' }));
    const r = el('div', { class: `runner ${cls}`, 'aria-hidden': 'true' }, ...imgs);
    r.style.width = `${size.w}%`;
    r.dataset.name = name;
    return r;
  };
  const leon = runner('leon', T.leon, LEON);
  const tort = runner('tortoise', T.tortoise, TORT);
  const gapLabel = el('span', { text: T.gaps[0] });
  const gap = el('div', { class: 'race-gap', 'aria-hidden': 'true' }, gapLabel);
  const whisper = el('p', { class: 'race-whisper', hidden: true, 'aria-hidden': 'true' });
  // 속삭임은 보이는 글(움직임 효과)과 별도로 알림 칸에 새 한 마디만 넣어 화면 읽기 프로그램이 읽게 한다.
  const whisperLive = el('p', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  stageEl.append(crowd, gap, tort, leon);
  const node = el('section', { class: 'stage-race', 'aria-label': T.label }, bd, whisper, whisperLive);

  const hint = el('span', { class: 'sr-only', id: 'race-run-hint', text: T.locked });
  const runBtn = el('button', { class: 'race-run', type: 'button', disabled: true, 'aria-describedby': 'race-run-hint' },
    svg(LOCK, { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'lock' }),
    el('span', { text: T.run }), hint);

  let L = START.L;
  let Tp = START.T;
  let count = 0; // 지금까지 띄운 공통 줄 수
  let state = 'wait'; // wait → ready('달려!' 열림) → running → done
  let dead = false;
  let paused = false; // 탭이 가려짐
  let turn = 0; // 움직임 차례 번호 — 앞 움직임의 끝 처리가 새 움직임(빨리 넘김·'달려!')을 멈추지 않게
  const anims = new Set();

  // 번갈기: 움직이는 동안만 setTimeout으로 다음 그림. 탭이 가려지면 그 그림에서 멈추고, 움직임 줄임이면 돌지 않는다.
  function flipper(r, { order, ms }) {
    const imgs = [...r.querySelectorAll('img')];
    let i = 0;
    let timer = 0;
    let on = false;
    let rate = 1;
    const show = () => imgs.forEach((im, j) => im.classList.toggle('on', j === order[i]));
    const halt = () => { clearTimeout(timer); timer = 0; };
    const tick = () => { i = (i + 1) % order.length; show(); timer = setTimeout(tick, ms * rate); };
    const go = () => { if (on && !timer && !paused && !dead && !reducedMotion()) timer = setTimeout(tick, ms * rate); };
    return {
      start(k = 1) { rate = k; on = true; go(); },
      slow(k) { rate = k; }, // 다음 장부터 적용
      stop() { on = false; halt(); i = 0; show(); },
      hold: halt,
      go,
    };
  }
  const flips = [flipper(leon, FRAMES.leon), flipper(tort, FRAMES.tortoise)];

  const leonLeft = (x) => `${x - LEON.w * LEON.front}%`;
  const tortLeft = (x) => `${x - TORT.w * TORT.front}%`;
  // 좁은 화면의 '카메라': 두 주자 한가운데를 화면 가운데로(CSS --cx, 0~1. @property로 등록돼 움직일 수 있다)
  const cx = (l, t) => ((l + t) / 200).toFixed(3);
  const aim = (l, t) => stageEl.style.setProperty('--cx', cx(l, t));
  function place() {
    leon.style.left = leonLeft(L);
    tort.style.left = tortLeft(Tp);
    gap.style.left = `${L}%`;
    gap.style.width = `${Math.max(0, Tp - L)}%`;
    aim(L - 8, Tp);
  }
  place();

  // 요소를 frames대로 움직이고 끝나면 마지막 값을 style에 남긴다(움직임 줄임이면 바로).
  const keep = (elm, last) => { for (const [k, v] of Object.entries(last)) if (k !== 'offset') elm.style.setProperty(k.startsWith('--') ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`), v); };
  function move(elm, frames, ms, easing = 'ease-in-out') {
    const last = frames[frames.length - 1];
    if (reducedMotion() || dead) { keep(elm, last); return Promise.resolve(); }
    const a = elm.animate(frames, { duration: ms, easing, fill: 'forwards' });
    anims.add(a);
    return a.finished.then(() => {
      anims.delete(a);
      if (dead) return;
      keep(elm, last);
      a.cancel();
    }, () => { anims.delete(a); });
  }
  // 앞 움직임이 아직 진행 중이면(빨리 넘김) 끝자리로 보내고 새 움직임을 시작한다 — 순간 이동 없음
  const settle = () => [...anims].forEach((a) => a.finish());
  // 움직임 + 번갈기. k: 번갈기를 몇 배 느리게(반걸음이 짧아질수록 다리도 느려진다)
  function moving(on, k = 1) {
    leon.classList.toggle('moving', on);
    tort.classList.toggle('moving', on);
    flips.forEach((f) => (on ? f.start(k) : f.stop()));
  }

  function halve(k) {
    const g = Tp - L;
    const nl = Tp;
    const nt = Tp + g / 2;
    settle();
    const from = { L, Tp };
    L = nl; Tp = nt;
    gapLabel.textContent = T.gaps[k];
    whisper.textContent = T.whispers.slice(0, k).join(' ');
    whisper.hidden = false;
    whisperLive.textContent = T.whispers[k - 1] ?? '';
    node.dataset.w = String(k); // 속삭일수록 그림자가 화면 가장자리에 짙어진다
    whisper.classList.remove('say');
    void whisper.offsetWidth;
    whisper.classList.add('say');
    const my = ++turn;
    moving(true, Math.min(k, SLOW));
    Promise.all([
      move(stageEl, [{ '--cx': cx(from.L - 8, from.Tp) }, { '--cx': cx(L - 8, Tp) }], STEP_MS),
      move(leon, [{ left: leonLeft(from.L) }, { left: leonLeft(L) }], STEP_MS),
      move(tort, [{ left: tortLeft(from.Tp) }, { left: tortLeft(Tp) }], STEP_MS),
      move(gap, [{ left: `${from.L}%`, width: `${from.Tp - from.L}%` }, { left: `${L}%`, width: `${Tp - L}%` }], STEP_MS),
    ]).then(() => { if (!dead && my === turn) moving(false); });
  }

  function unlock() {
    state = 'ready';
    runBtn.disabled = false;
    runBtn.classList.add('open');
    hint.textContent = '';
  }

  async function run() {
    if (state !== 'ready') return;
    settle();
    turn++;
    state = 'running';
    runBtn.disabled = true;
    runBtn.classList.remove('open');
    runBtn.classList.add('gone');
    gap.hidden = true;
    node.classList.add('running');
    node.dataset.w = '0';
    // 그림자의 말이 깨진다
    const w = move(whisper, [{ opacity: 1, filter: 'blur(0)', transform: 'translateX(-50%) scale(1)' },
      { opacity: 0, filter: 'blur(6px)', transform: 'translateX(-50%) scale(1.25)' }], 700, 'ease-out');
    w.then(() => { whisper.hidden = true; });
    if (reducedMotion()) whisper.hidden = true;
    moving(true);
    const from = { L, Tp };
    L = FINISH.L; Tp = FINISH.T;
    onRun?.(); // '따라붙었다!' 줄이 달리기와 함께 나온다
    // ① 레온은 서 있다가 힘껏 가속해 거리를 좁힌다(끝 빠르기 = 평균). 느림보는 한결같이.
    const at = (a, b) => a + (b - a) * SLOW_AT;
    const sl = at(from.L, L);
    const st = at(from.Tp, Tp);
    await Promise.all([
      move(stageEl, [{ '--cx': cx(from.L - 8, from.Tp) }, { '--cx': cx(sl - 8, st) }], RUN_MS, 'linear'),
      move(leon, [{ left: leonLeft(from.L) }, { left: leonLeft(sl) }], RUN_MS, 'cubic-bezier(.4,0,.6,.6)'),
      move(tort, [{ left: tortLeft(from.Tp) }, { left: tortLeft(st) }], RUN_MS, 'linear'),
    ]);
    if (dead) return;
    // ② 결승 직전 느린 화면: 둘 다 1/3 빠르기(다리도 1/3), 느림보 코가 먼저 닿는다
    node.classList.add('race-slowmo');
    flips.forEach((f) => f.slow(SLOW));
    await Promise.all([
      move(stageEl, [{ '--cx': cx(sl - 8, st) }, { '--cx': cx(L - 8, Tp) }], SLOW_MS, 'linear'),
      move(leon, [{ left: leonLeft(sl) }, { left: leonLeft(L) }], SLOW_MS, 'linear'),
      move(tort, [{ left: tortLeft(st) }, { left: tortLeft(Tp) }], SLOW_MS, 'linear'),
    ]);
    if (dead) return;
    moving(false);
    // 결승 번쩍임: 코드로 그린 빛 동그라미 없이 그린 그림판 전체를 잠깐 밝힌다(2D 필터만, 움직임 줄임이면 생략)
    node.classList.add('race-finish');
    move(stageEl, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.45)', offset: 0.3 }, { filter: 'brightness(1)' }], 1200, 'ease-out');
    state = 'done';
  }
  runBtn.addEventListener('click', (e) => { e.stopPropagation(); run(); });

  return {
    node,
    runBtn,
    /** talk.js가 대사 한 줄을 띄울 때마다 부른다(경주가 열려 있는 동안). 난이도 줄은 세지 않는다. */
    line(l) {
      if (l.tiers || state !== 'wait') return;
      const k = count++;
      if (k === 1) leon.classList.add('set');
      else if (k >= 2 && k <= 4) halve(k - 1);
      else if (k === 5) unlock();
    },
    /** '달려!'를 기다리거나 달리는 중이면 대사를 넘기지 않는다 */
    blocked: () => state === 'ready' || state === 'running',
    ready: () => state === 'ready',
    nudge() {
      runBtn.classList.remove('nudge');
      void runBtn.offsetWidth;
      runBtn.classList.add('nudge');
      runBtn.focus({ preventScroll: true });
    },
    pause() { paused = true; anims.forEach((a) => a.pause()); flips.forEach((f) => f.hold()); },
    resume() { paused = false; anims.forEach((a) => a.play()); flips.forEach((f) => f.go()); },
    destroy() {
      dead = true;
      flips.forEach((f) => f.hold());
      anims.forEach((a) => a.cancel());
      anims.clear();
      node.remove();
      runBtn.remove();
    },
  };
}
