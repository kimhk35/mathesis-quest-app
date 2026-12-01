// 「떨리는 판」(대본 07-파리 sophie-1): 받침대 위 금속판(ev-chladni, 위가 좁은 사다리꼴)과 활, 판 위에 고르게 흩어진 모래.
// 단계형 세 번(대사 한 줄에 누름 하나):
//   1번: 활을 긋는다 — 그림이 떨고(2D 옮김), 판 위 모래를 동그랗게 잘라 낸 조각 몇 개가 튀어 오른다. 이름표 '활을 그으면 모래가 튐'(활 위)
//   2번: 모래가 떨지 않는 선에 모인다 — 그린 모래 무늬 fx-sand-cross, 이름표 '떨지 않는 선에 모래가 모임'
//   3번: 더 높은 소리 — 더 촘촘한 무늬 fx-sand-star, 이름표 '더 높은 소리 = 더 촘촘한 무늬'
// 무늬 그림(1024² 판)은 판 네 귀퉁이(rules/shapes.js PLATE, 그림에서 잼)에 맞춘 2D 아핀(matrix)으로 얹고, 판 모양 clip-path로 잘라 낸다.
// 무늬가 서면 판 위의 고른 모래는 어두워진다(같은 그림을 판 모양으로 잘라 밝기만 낮춤 — 모래가 선으로 옮겨 간 자리).
// 움직임 줄임(정지 그림): 큰 판에 십자, 작은 판(같은 판을 잘라 0.4배) + 별 무늬, 이름표 셋이 함께 남는다.
//   작은 판은 좁은 화면에서는 큰 판 아래, 넓은 화면에서는 큰 판 오른쪽(넓은 화면은 대화 상자가 판 바로 아래를 가린다).
// 폰: 카메라는 판 가운데(EVENT_FOCUS) — 판 전체가 든다. 3D 변환은 쓰지 않는다(2D matrix·translate·scale뿐). 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { PLATE, plateAffine } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const SHAKE_MS = 900;
const JUMP_MS = 420;
const SAND_MS = 900;
const TAG_MS = 380;
const pc = (v, of) => `${((v / of) * 100).toFixed(3)}%`;
const MODES = ['wide', 'narrow'];

// 판 칸: 판의 둘레 사각형을 상자로 갖고, 그 안을 판 모양(clip-path 사다리꼴)으로 잘라 같은 그림과 무늬를 담는다.
// modes = { wide: [가운데 x, y], narrow: … }에 s배로 옮긴다(없으면 제자리).
function plateBox(cls, patterns, s = 1, modes = null) {
  const xs = PLATE.quad.map((q) => q[0]);
  const ys = PLATE.quad.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const rw = x1 - x0;
  const rh = y1 - y0;
  const pic = el('img', { class: 'cp-pic', src: artUrl('ev-chladni'), alt: '', decoding: 'async', draggable: 'false' });
  const [a, b, c, d, e, f] = plateAffine();
  const pats = patterns.map((id) => {
    const img = el('img', { class: 'cp-pat', 'data-pat': id, src: artUrl(id), alt: '', decoding: 'async', draggable: 'false' });
    // 무늬 판(1024² 그림 px 상자) → 그림 px: translate(e, f)는 상자 크기(1024)의 %로, 선형 부분은 matrix로(단위 없음)
    img.style.transform = `translate(${pc(e, 1024)}, ${pc(f, 1024)}) matrix(${a.toFixed(5)}, ${b.toFixed(5)}, ${c.toFixed(5)}, ${d.toFixed(5)}, 0, 0)`;
    return img;
  });
  const inner = el('div', { class: 'cp-in' }, pic, ...pats);
  Object.assign(inner.style, { left: pc(-x0, rw), top: pc(-y0, rh), width: pc(W, rw), height: pc(H, rh) });
  const box = el('div', { class: `cp-box ${cls}` }, inner);
  Object.assign(box.style, { left: pc(x0, W), top: pc(y0, H), width: pc(rw, W), height: pc(rh, H) });
  box.style.clipPath = `polygon(${PLATE.quad.map(([x, y]) => `${pc(x - x0, rw)} ${pc(y - y0, rh)}`).join(', ')})`;
  if (modes) {
    const o = [(x0 + x1) / 2, (y0 + y1) / 2];
    box.style.transformOrigin = '50% 50%';
    for (const m of MODES) box.style.setProperty(`--t-${m}`, `translate(${pc(modes[m][0] - o[0], rw)}, ${pc(modes[m][1] - o[1], rh)}) scale(${s})`);
  }
  return { box, pic, pats };
}
const label = (cls, text, p) => {
  const t = el('span', { class: `cp-label ${cls}`, text });
  Object.assign(t.style, { left: pc(p[0], W), top: pc(p[1], H) });
  return t;
};

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const big = plateBox('cp-big', ['fx-sand-cross', 'fx-sand-star']);
  const [cross, star] = big.pats;
  // 튀어 오르는 모래 조각: 판 위 모래를 동그랗게 잘라 낸 같은 그림(큰 판 칸 안, 판 모양 밖으로는 나가지 않음)
  const grains = PLATE.jump.map(([x, y], i) => {
    const g = el('img', { class: 'cp-grain', src: artUrl('ev-chladni'), alt: '', decoding: 'async', draggable: 'false', 'data-i': String(i) });
    g.style.clipPath = `ellipse(${pc(PLATE.jr, W)} ${pc(PLATE.jr, H)} at ${pc(x, W)} ${pc(y, H)})`;
    return g;
  });
  big.box.firstChild.append(...grains);
  const mini = plateBox('cp-mini', ['fx-sand-star'], PLATE.mini.s, PLATE.mini);
  mini.pic.classList.add('dim');
  mini.pats[0].classList.add('on');
  const bow = label('cp-bow', T.bow, PLATE.bow);
  const lines = label('cp-lines', T.lines, PLATE.lines);
  const high = label('cp-high', T.high, PLATE.high);
  // 작은 판 곁 이름표: 넓은 화면·좁은 화면 자리가 다르다(CSS가 고름)
  const miniTag = el('span', { class: 'cp-label cp-mini-tag', text: T.high });
  for (const m of MODES) { miniTag.style.setProperty(`--x-${m}`, pc(PLATE.miniTag[m][0], W)); miniTag.style.setProperty(`--y-${m}`, pc(PLATE.miniTag[m][1], H)); }
  const tag = el('p', { class: 'ev-tag on cp-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-chladni-plate' }, big.box, mini.box, bow, lines, high, miniTag, tag);
  if (reduced) node.classList.add('still');
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    const was = Number(node.dataset.n);
    node.dataset.n = String(n);
    // 큰 판: 2번부터 고른 모래가 어두워지고 무늬가 선다 — 움직임이 있으면 3번은 별 무늬로 바뀌고, 정지 그림은 큰 판에 십자를 남긴다
    big.pic.classList.toggle('dim', n >= 2);
    cross.classList.toggle('on', n === 2 || (reduced && n >= 2));
    star.classList.toggle('on', !reduced && n >= 3);
    mini.box.classList.toggle('on', reduced && n >= 3);
    // 이름표: 움직임이 있으면 그 누름의 것만, 정지 그림은 쌓인다
    bow.classList.toggle('on', reduced ? n >= 1 : n === 1);
    lines.classList.toggle('on', reduced ? n >= 2 : n === 2);
    high.classList.toggle('on', !reduced && n >= 3);
    miniTag.classList.toggle('on', reduced && n >= 3);
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced || n === was) return;
    if (n === 1) {
      // 활을 그으면 그림이 떨고(2D 옮김), 모래 조각이 차례로 튀어 오른다
      if (stage) anims.add(stage.animate([{ translate: '0 0' }, { translate: '-.22% 0' }, { translate: '.22% .1%' }, { translate: '-.16% 0' }, { translate: '.12% -.1%' }, { translate: '0 0' }],
        { duration: SHAKE_MS, iterations: 2, easing: 'linear' }));
      grains.forEach((g, i) => {
        g.classList.add('on');
        anims.add(g.animate([{ translate: '0 0', opacity: 1 }, { translate: `0 -${(1.4 + (i % 3) * 0.6).toFixed(1)}%`, opacity: 1, offset: 0.45 }, { translate: '0 0', opacity: 1 }],
          { duration: JUMP_MS, delay: (i * 97) % 380, iterations: 4, easing: 'ease-in-out' }));
      });
    } else {
      grains.forEach((g) => g.classList.remove('on'));
      const now = n === 2 ? cross : star;
      anims.add(now.animate([{ opacity: 0, scale: '1.02' }, { opacity: 1, scale: '1' }], { duration: SAND_MS, easing: 'ease-out', fill: 'backwards' }));
      if (n === 3) anims.add(cross.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SAND_MS * 0.6, easing: 'ease-in' }));
      if (n === 2) anims.add(big.pic.animate([{ filter: 'none' }, { filter: 'brightness(.6) saturate(.75)' }], { duration: SAND_MS, easing: 'ease-out' }));
    }
    const t = [bow, lines, high][n - 1];
    anims.add(t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: n === 1 ? 250 : SAND_MS * 0.7, fill: 'backwards' }));
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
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
    destroy() { anims.cancelAll(); node.remove(); },
  };
}
