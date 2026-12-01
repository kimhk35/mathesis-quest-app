// 「코시의 빈틈」(대본 07-파리 cau-gap): 보고만 넘기는 사건. 강의실 칠판(ev-sum-jump)에 옅게 그린 톱니 위로
// 그린 금빛 물결 조각 셋(fx-wave-1 → fx-wave-5 → fx-wave-20)이 차례로 그려져 겹치고, 곡선이 뚝 떨어지는 자리(x = π, 그림 가운데)에
// 둥글게 자른 금박 점(fx-gold-leaf)이 빛난다. 이름표 둘: '물결 하나하나는 이어져 있다'(물결 위) · '합은 여기서 끊어진다'(점 곁).
// 끝 모습(움직임 줄임이면 바로) = 물결 20개 한 장 + 금박 점 + 이름표 둘 — 이어지는 해설 두 줄 동안 그림과 함께 남는다(〔그림〕 끝까지).
// 물결 조각은 1536×1024 좌표틀을 따르는데, 이 칠판의 분필 톱니는 좌표틀의 0.94·0.92배 — 재서 맞춘 SUM_FIT(rules/shapes.js)으로 얹는다.
// 좁은 화면(그림 가로 약 40%): 톱니가 그림 폭의 71%라 칠판 칸을 끊긴 곳 둘레로 0.44배 줄여 보인다. 넓은 화면은 0.84배로 위로 올린다(떨어진 아래 끝이 대화 상자 위).
// 두 경우 모두 그림 속 큰 분필 톱니는 옆 칠판 결로 덮는다(wave-stack.js와 같음).
// 움직임은 clip-path 쓸기·opacity·scale(2D)뿐. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { regionView, placeTag, wavePiece, chalkPatch } from './wave-stack.js';
import { WAVE_IDS, SUM_FIT, SUM_JUMP } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const START_MS = 400;
const SWEEP_MS = 1000; // 물결 하나가 왼쪽에서 오른쪽으로 그려지는 시간
const GAP_MS = 250;
const DOT_MS = 900;
const TAG_MS = 450;
const HOLD_MS = 600;
const DOT_R = 18; // 금박 점 반지름(그림 px)
// 칠판 분필 톱니(그림 px): 왼쪽 끝 → 위 끝 → 아래 끝 → 오른쪽 끝
const CHALK = [[214, 498], [773, 193], [773, 778], [1322, 489]]; // 선 가운데(굵기 약 8px)
// 분필 톱니의 왼쪽 꼬리(물결들이 시작하는 x 약 284보다 왼쪽) — 보기 칸 안에서 칠판 결로 덮는다
const TAIL = [[206, 502], [292, 456]];
const pc = (v, of) => `${((v / of) * 100).toFixed(3)}%`;

export function make({ T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const anims = animSet();
  const B = SUM_JUMP;
  const o = [B.brk, (B.top + B.bottom) / 2];
  // 넓은 화면: 칠판 칸을 조금 줄여(0.84배) 위로 올린다 — 제자리면 떨어진 아래 끝(물결 20개 약 825px)이 대화 상자(그림 약 71%) 뒤로 숨는다
  const MODES = { wide: { c: [o[0], B.wide.y], s: B.wide.s }, narrow: { c: o, s: B.narrow.s } };
  const view = regionView('sj-view', 'ev-sum-jump', B.region, o, MODES);
  view.inner.append(chalkPatch('ev-sum-jump', TAIL, 12, [-34, -34], 'wv-tail'));
  const waves = WAVE_IDS.map((id) => view.inner.appendChild(wavePiece(id, SUM_FIT)));
  // 끊긴 곳의 금박 점: 금박 그림을 동그랗게 자른 작은 판(빛은 바깥 칸의 그림자 빛)
  const leaf = el('div', { class: 'sj-leaf' });
  leaf.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
  const dot = el('div', { class: 'sj-dot' }, leaf);
  Object.assign(dot.style, { left: pc(o[0] - DOT_R, W), top: pc(o[1] - DOT_R, H), width: pc(2 * DOT_R, W), height: pc(2 * DOT_R, H) });
  view.inner.append(dot);
  const each = placeTag(el('span', { class: 'sj-label sj-each', text: T.each }), [560, 222], o, MODES);
  // '합은 여기서 끊어진다': 점 오른쪽 — 좁은 화면은 글이 줄인 칸보다 길어 오른쪽 물결에 닿으므로 조금 위로(떨어지는 세로선 오른쪽 빈 칠판)
  const jump = placeTag(el('span', { class: 'sj-label sj-jump', text: T.jump }), { wide: [o[0] + DOT_R + 10, o[1]], narrow: [o[0] + DOT_R + 10, o[1] - 80] }, o, MODES);
  const patch = chalkPatch('ev-sum-jump', CHALK, 13, [-34, -34]);
  const tag = el('p', { class: 'ev-tag on sj-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-sum-jump' }, patch, view.view, each, jump, tag);
  let ended = false;
  say(T.start);

  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancelAll();
    waves.forEach((w, i) => w.classList.toggle('on', i === 2));
    for (const e of [dot, each, jump]) e.classList.add('on');
    node.dataset.at = 'end';
    tag.textContent = T.gone;
    say(T.gone);
    done();
  }

  node.dataset.at = 'start';

  function play() {
    if (ended || !node.isConnected) return;
    node.dataset.at = 'waves';
    // 물결 하나, 다섯, 스물이 차례로 그려져 겹친다(앞의 물결은 옅어지며 남았다가 스물만 남는다)
    waves.forEach((w, i) => {
      w.classList.add('on');
      const at = i * (SWEEP_MS + GAP_MS);
      anims.add(w.animate([{ clipPath: 'inset(-10% 88% -10% -10%)', opacity: 1 }, { clipPath: 'inset(-10% -10% -10% -10%)', opacity: 1 }], { duration: SWEEP_MS, delay: at, easing: 'cubic-bezier(.4,.1,.4,1)', fill: 'backwards' }));
      if (i < 2) {
        const out = 2 * (SWEEP_MS + GAP_MS) + SWEEP_MS;
        // 옅어진 채로 남도록 fill 'both', 다 옅어지면 .on을 떼어 스물만 남긴다(움직임이 끝나도 앞 물결이 되살아나지 않게)
        const fade = anims.add(w.animate([{ opacity: 1 }, { opacity: 0.45, offset: (SWEEP_MS + GAP_MS) / (out - at) }, { opacity: 0 }], { duration: out - at, delay: at, fill: 'both' }));
        fade.finished.then(() => { if (!ended) { w.classList.remove('on'); fade.cancel(); } }, () => {});
      }
    });
    const after = 3 * (SWEEP_MS + GAP_MS);
    anims.add(each.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: after - GAP_MS * 2, fill: 'backwards' }));
    each.classList.add('on');
    // 끊긴 자리에 금박 점이 빛난다
    dot.classList.add('on');
    anims.add(dot.animate([{ opacity: 0, scale: '0.3' }, { opacity: 1, scale: '1.35', offset: 0.6 }, { opacity: 1, scale: '1' }], { duration: DOT_MS, delay: after, easing: 'ease-out', fill: 'backwards' }));
    jump.classList.add('on');
    const last = anims.add(jump.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: after + DOT_MS * 0.6, fill: 'backwards' }));
    clock.after(after, () => { if (!ended) sfx('stop'); });
    last.finished.then(() => new Promise((ok) => clock.after(HOLD_MS, ok))).then(() => { if (node.isConnected) finishNow(); }, () => {});
  }

  if (reduced) queueMicrotask(() => { if (node.isConnected) finishNow(); });
  else clock.after(START_MS, play);

  return {
    node,
    label: () => T.label ?? '',
    act() {},
    finish() { finishNow(); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { ended = true; anims.cancelAll(); node.remove(); },
  };
}
