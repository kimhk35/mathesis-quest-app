// 「좁아지는 폭」(대본 09-베를린 wei-3): 저녁 강의실 — 같은 칠판 그림(ev-saw-board)을 2D filter: brightness로 조금 어둡게 한 사본 위에
// 괴물 함수의 한 자리(x = 2/7 둘레)를 들여다보는 창 하나. 곡선은 금박(fx-gold-leaf)을 셈한 모양(sawEnvelope → envelopePoly)으로 오린 것.
// 단계형 세 번(바이어슈트라스의 대사 한 줄에 누름 하나):
//   1번: 위아래에 금박 띠(±ε, 옅게)가 깔리고 양옆에서 은빛 띠(밝기·채도를 낮춘 금박)가 ±δ까지 조여 온다 — 폭 안의 곡선(밝게)이 모두 띠 안. '오차 1' · '폭 1/400'
//   2번: 그 자리로 2D 확대(앞 창이 커지며 다음 창으로 바뀜) '오차 0.5' · '폭 1/5000'
//   3번: 또 확대 '오차 0.25' · '폭 1/70000'
// 움직임 줄임(정지 그림): 처음엔 첫 창의 곡선만, 누를 때마다 한 창씩 위아래 세 창과 이름표 셋('오차 … → 폭 …').
// 창은 늘 가로 ±3δ · 세로 ±1.6ε(bandWindow)라 띠와 폭의 자리(bandMarks)가 세 창에서 같다. 자리는 rules/shapes.js BAND_NARROW.
// 움직임은 scale·translate·opacity(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet, leafSheet } from './sand-board.js';
import { artUrl } from '../art.js';
import { NARROW, put } from './line-order.js';
import { putBox } from './saw-grow.js';
import { BAND_NARROW as B, CONT_STEPS, bandMarks, bandWindow, bandZoom, envelopePoly, polygonClip, sawEnvelope } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const ZOOM_MS = 900;
const STRIP_MS = 400;
const WALL_MS = 800;
const TAG_MS = 300;
const MARKS = ['top', 'bottom', 'left', 'right'];
let ENV = null; // 창마다의 곡선 범위 — 이 사건을 처음 열 때 한 번만 셈한다
const envelopes = () => (ENV ??= CONT_STEPS.map((S) => sawEnvelope({ a: B.a, half: bandWindow(S).x, cols: B.cols, waves: B.waves })));

/** 창 안의 모습 k(0~2): 온 곡선 · 폭 안의 곡선(±δ 사이만) · 위아래 금박 띠 · 양옆 은빛 띠. fit(P) = 띠 두께·곡선 두께를 그 화면의 값으로 */
function view(k) {
  const leaf = (cls, pos) => leafSheet(cls, 'none', { pos });
  const curve = leaf('bdn-curve', '35% 45%');
  const bright = leaf('bdn-bright', '35% 45%');
  const core = el('div', { class: 'bdn-core' }, bright);
  const bars = MARKS.map((m, i) => el('div', { class: i < 2 ? 'bdn-strip' : 'bdn-wall', 'data-m': m }, leaf('', ['20% 30%', '20% 30%', '15% 60%', '85% 20%'][i])));
  const node = el('div', { class: 'bdn-view', 'data-k': String(k + 1) }, curve, core, ...bars);
  return {
    node, curve, core, bars,
    fit(P) {
      const clip = polygonClip(envelopePoly(envelopes()[k], { eps: CONT_STEPS[k].eps, pad: P.pad }));
      curve.style.clipPath = clip;
      bright.style.clipPath = clip;
      const M = bandMarks(CONT_STEPS[k], P);
      core.style.clipPath = `inset(0 ${((1 - M.right[0]) * 100).toFixed(3)}% 0 ${(M.left[1] * 100).toFixed(3)}%)`; // 폭 ±δ 안만
      bars.forEach((b, i) => {
        const [p, q] = M[MARKS[i]].map((v) => v * 100);
        if (i < 2) put(b, 0, p, 100, q - p);
        else put(b, p, 0, q - p, 100);
      });
    },
  };
}

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const dusk = el('img', { class: 'to-night', src: artUrl('ev-saw-board'), alt: '', decoding: 'sync', draggable: 'false' });
  dusk.style.setProperty('--night', String(B.evening));
  // 움직임: 창 하나(모습 셋, 한 번에 하나)와 이름표 둘(창 위 '오차', 창 아래 '폭')
  const views = [0, 1, 2].map(view);
  const win = el('div', { class: 'bdn-win' }, ...views.map((v) => v.node));
  const eps = el('span', { class: 'bdn-label bdn-eps' });
  const del = el('span', { class: 'bdn-label bdn-del' });
  // 정지 그림: 창 셋과 이름표 셋
  const rows = [0, 1, 2].map((k) => {
    const v = view(k);
    v.node.classList.add('on');
    const w = el('div', { class: 'bdn-win' }, v.node);
    return { v, w, node: el('div', { class: 'bdn-row', 'data-k': String(k + 1) }, w) };
  });
  const rowLabels = T.still.map((t, i) => el('span', { class: 'bdn-row-label', 'data-k': String(i + 1), text: t }));
  const tag = el('p', { class: 'ev-tag on bdn-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-band-narrow ${reduced ? 'still' : 'live'}` }, dusk, ...(reduced ? [...rows.map((r) => r.node), ...rowLabels] : [win, eps, del]), tag);
  // 누르기 전: 첫 창의 곡선만
  views[0].node.classList.add('on');
  rows[0].node.classList.add('on');
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  function place() {
    const m = mq?.matches ? 'narrow' : 'wide';
    const V = B.live[m];
    const box = (c, w, h) => ({ left: c[0] - w / 2, top: c[1] - h / 2, w, h });
    putBox(win, box(V.c, V.w, V.h));
    views.forEach((v) => v.fit(V));
    [eps, del].forEach((e, i) => put(e, (V.c[0] / W) * 100, (V.labels[i] / H) * 100));
    const R = B.rows[m];
    rows.forEach(({ v, w }, i) => { putBox(w, box([R.x, R.y[i]], R.w, R.h)); v.fit(R); });
    rowLabels.forEach((l, i) => {
      l.classList.toggle('mid', m === 'narrow');
      put(l, ((R.lx ?? R.x) / W) * 100, ((R.labels?.[i] ?? R.y[i]) / H) * 100);
    });
  }
  place();
  mq?.addEventListener?.('change', place);
  const css = (e, p) => getComputedStyle(e)[p];

  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    const prev = views.findIndex((v) => v.node.classList.contains('on'));
    const bright = css(views[n - 1].curve, 'filter'); // 띠가 깔리기 전의 온 곡선(아직 .band 없음)
    views.forEach((v, i) => { v.node.classList.toggle('on', i === n - 1); v.node.classList.toggle('band', i === n - 1); });
    eps.textContent = T.eps[n - 1];
    del.textContent = T.del[n - 1];
    [eps, del].forEach((e) => e.classList.add('on'));
    rows.forEach((r, i) => { r.node.classList.toggle('on', i < n); r.v.node.classList.toggle('band', i < n); });
    rowLabels.forEach((l, i) => l.classList.toggle('on', i < n));
    tag.textContent = T.heads[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const now = views[n - 1];
    const fade = (e, ms, delay) => anims.add(e.animate([{ opacity: 0 }, { opacity: css(e, 'opacity') }], { duration: ms, delay, easing: 'ease-out', fill: 'backwards' }));
    let t = 0;
    if (prev >= 0 && prev !== n - 1) {
      // 그 자리(한가운데)로 2D 확대: 앞 창과 다음 창이 같은 시각 · 같은 이징으로 함께 커진다(배율의 비는 어느 순간에도 두 창의 실제 비 — bandZoom). 옅기만 엇갈린다.
      const { steps } = bandZoom(CONT_STEPS[prev], CONT_STEPS[n - 1]);
      const old = views[prev].node;
      old.classList.add('band'); // 커지며 사라지는 동안 띠·폭이 함께 커진다(움직임이 끝나면 아래에서 거둔다)
      const ramp = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
      const frames = (key, op) => steps.map((s) => ({ offset: s.at, scale: s[key].map((v) => v.toFixed(6)).join(' '), opacity: op(s.at) }));
      const opt = { duration: ZOOM_MS, easing: 'cubic-bezier(.45,.05,.45,1)' };
      const gone = anims.add(old.animate(frames('old', (u) => 1 - ramp(u, 0.5, 0.9)), opt));
      const clear = () => { if (!old.classList.contains('on')) old.classList.remove('band'); };
      gone.finished.then(clear, clear);
      anims.add(now.node.animate(frames('now', (u) => ramp(u, 0.35, 0.75)), opt));
      t = ZOOM_MS * 0.9;
    }
    // 위아래 금박 띠가 깔리고 — 양옆 은빛 띠가 창 가에서 ±δ까지 조여 오는 동안 폭 밖의 곡선만 천천히 어두워진다(폭 안은 처음부터 밝다)
    now.bars.slice(0, 2).forEach((b) => fade(b, STRIP_MS, t));
    fade(eps, TAG_MS, t);
    t += STRIP_MS * 0.6;
    const M = bandMarks(CONT_STEPS[n - 1], B.live[mq?.matches ? 'narrow' : 'wide']);
    now.bars.slice(2).forEach((b, i) => {
      const [p, q] = M[i ? 'right' : 'left'];
      const far = ((i ? 1 - q : -p) / (q - p)) * 100; // 창 가까지(띠 폭에 견준 %)
      const op = css(b, 'opacity');
      anims.add(b.animate([{ opacity: 0, translate: `${far}% 0` }, { opacity: op, translate: `${far * 0.85}% 0`, offset: 0.15 }, { opacity: op, translate: '0% 0' }], { duration: WALL_MS, delay: t, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' }));
    });
    anims.add(now.curve.animate([{ filter: bright }, { filter: css(now.curve, 'filter') }], { duration: WALL_MS, delay: t, easing: 'ease-in-out', fill: 'backwards' }));
    fade(now.core, STRIP_MS, Math.max(0, t - STRIP_MS * 0.6));
    fade(del, TAG_MS, t + WALL_MS * 0.8);
  }

  return {
    node,
    label: (i) => T.acts[Math.min(i, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); },
  };
}
