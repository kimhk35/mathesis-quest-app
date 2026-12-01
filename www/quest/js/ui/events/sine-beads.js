// 「사인 곡선의 구슬」(대본 05-상트페테르부르크 eul-3): 밤의 서재 종이(ev-sine-beads)에 그린 물결(사인 곡선)과 바닥줄.
// 누를 때마다 물결이 바닥줄에 닿는 자리(근)에 그린 구슬(bead)을 꿴다 — 1번: 0 / 2번: π와 −π 한 쌍 / 3번: ±2π, ±3π 그리고 양 끝에 '…' 금박.
// 닿는 자리(x%)는 그림에서 잰 값(rules/shapes.js SINE_ZEROS) — 구슬의 가운데가 그린 곡선과 바닥줄이 만나는 점에 온다.
// '…'은 금박 그림(fx-gold-leaf)을 글자 모양으로 잘라 얹는다(background-clip: text — 코드로 그린 점 없음). 이름표(0, ±π …)는 글자.
// 좁은 화면(그림 폭의 약 35%만 보임)은 3번에 '카메라'가 한 걸음 물러난다(그림판을 0 자리를 축으로 2D scale) — ±3π 구슬과 양 끝 '…'까지 한 화면에 든다.
// 움직임은 top·opacity·scale(2D)뿐. 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { SINE, SINE_ZEROS, SINE_STEPS } from '../../rules/shapes.js';

const DROP_MS = 560;
const GAP_MS = 140; // 한 번에 여러 개를 꿸 때 사이
const PULL_MS = 900; // 좁은 화면: 3번에 물러나는 시간
const NARROW = '(max-width:1023px),(orientation:portrait)';
const SPAN = [SINE.ends[0] - 2.4, SINE.ends[1] + 2.4]; // 3번에 한 화면에 들어야 할 가로 범위(그림 %, '…' 글자 폭 포함)
const EDGE = 6; // 화면 가장자리 여백(px)
/** 좁은 화면에서 3번에 물러날 배율과 축: 화면 가운데(view/2)를 축으로 줄였을 때 SPAN 양 끝(화면 px xl·xr)이 여백 안에 들도록(1 이하) */
export function pullScale(view, xl, xr) {
  const c = view / 2;
  const sl = xl < EDGE ? (c - EDGE) / (c - xl) : 1;
  const sr = xr > view - EDGE ? (view - EDGE - c) / (xr - c) : 1;
  return +Math.min(1, sl, sr).toFixed(4);
}

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const [pl, pt, pr, pb] = SINE.paint;
  const beads = SINE_STEPS.map((ns, step) => ns.map((n) => {
    const b = el('img', { class: 'sn-bead', src: artUrl('bead'), alt: '', decoding: 'async', draggable: 'false', 'data-n': String(n), 'data-step': String(step + 1) });
    Object.assign(b.style, { left: `${SINE_ZEROS[n]}%`, top: `${SINE.y}%`, width: `${SINE.bead}%`, translate: `-${((pl + pr) / 2) * 100}% -${((pt + pb) / 2) * 100}%` });
    return b;
  }));
  const more = SINE.ends.map((x, i) => {
    const m = el('span', { class: 'sn-more', 'data-side': i ? 'right' : 'left', text: T.more });
    m.style.backgroundImage = `url("${artUrl('fx-gold-leaf')}")`;
    Object.assign(m.style, { left: `${x}%`, top: `${SINE.y}%` });
    return m;
  });
  const tag = el('p', { class: 'ev-tag on sn-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-sine-beads' }, ...beads.flat(), ...more, tag);
  let k = 0;
  const scale0 = stage?.style.scale ?? '';
  const origin0 = stage?.style.transformOrigin ?? '';
  say(T.start);

  // 좁은 화면: 3번에 그림판을 SPAN 가운데·바닥줄 높이를 축으로 줄여 양 끝까지 보이게
  function pull(animate) {
    if (!stage || !globalThis.matchMedia?.(NARROW).matches) return;
    const box = stage.parentElement?.getBoundingClientRect();
    const r = stage.getBoundingClientRect(); // 아직 줄이지 않은 그림판(scale 1)
    if (!box?.width || !r.width || stage.style.scale) return;
    const at = (p) => r.left - box.left + (p / 100) * r.width; // 그림 % → 화면 px
    const sc = pullScale(box.width, at(SPAN[0]), at(SPAN[1]));
    if (sc >= 1) return;
    const ox = ((box.width / 2 - (r.left - box.left)) / r.width) * 100; // 화면 가운데에 있는 그림 자리(%)
    stage.style.transformOrigin = `${ox.toFixed(3)}% ${SINE.y}%`;
    stage.style.scale = String(sc);
    node.dataset.pull = String(sc);
    if (animate && !reduced) anims.add(stage.animate([{ scale: '1' }, { scale: String(sc) }], { duration: PULL_MS, easing: 'ease-in-out' }));
  }

  function show(n, animate) {
    anims.finishAll();
    const fresh = beads.slice(0, n).flat().filter((b) => !b.classList.contains('on'));
    beads.forEach((row, i) => row.forEach((b) => b.classList.toggle('on', i < n)));
    const ends = n >= SINE_STEPS.length;
    const newEnds = ends && !more[0].classList.contains('on');
    more.forEach((m) => m.classList.toggle('on', ends));
    node.dataset.n = String(n);
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    if (ends) pull(animate && newEnds);
    if (!animate || reduced) return;
    fresh.forEach((b, i) => {
      const y = SINE.y;
      anims.add(b.animate([{ opacity: 0, top: `${y - 7}%`, scale: '0.7' }, { opacity: 1, top: `${y + 0.4}%`, scale: '1', offset: 0.75 }, { opacity: 1, top: `${y}%`, scale: '1' }],
        { duration: DROP_MS, delay: i * GAP_MS, easing: 'ease-out', fill: 'backwards' }));
    });
    if (newEnds) for (const m of more) anims.add(m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: fresh.length * GAP_MS + DROP_MS * 0.6, fill: 'backwards' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, SINE_STEPS.length), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(SINE_STEPS.length, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      anims.cancelAll();
      node.remove();
      if (stage && !stage.closest('.stage-event.off')) { stage.style.scale = scale0; stage.style.transformOrigin = origin0; }
    },
  };
}
