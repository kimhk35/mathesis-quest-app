// 「넓이를 쪼개는 그림자」(대본 02-시라쿠사 syr-boss): 보고만 넘기는 사건(1장 「그림자가 일어선다」 shadow-rise.js와 같은 방식).
// ev-shadow-area 그림이 어둠(밝기 .4)에서 깨어나는 동안, 그림 속 그림자 몸(가운데 위)에서 그림자(fx-shadow, 곱하기)가
// 금빛 활꼴(모래판 가운데 아래)로 흘러내려 덮고, 그림자 조각(fx-shadow 결을 정확한 삼각형으로 자른 것)이 1 → 2 → 4 → 8 → 16개로
// 점점 작게 쪼개지며 활꼴 위로 퍼진다. 그동안 그린 금빛 줄(그림 사본 + 밝기)이 버티듯 깜박이다 꺼진다. 끝나면 done → 다음 줄.
// 움직임 줄임이면 끝 모습을 바로 보이고 끝낸다. 움직임은 2D scale·translate·rotate·opacity·filter만, 코드로 그린 선·도형 없음.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './drag.js';

// 그림자 판(정사각, 폭 w = 그림 폭 %): 그림자 몸(그림 x 52%, y 40%)을 축으로 내려와 활꼴(x 29~70%, y 52~77%)을 덮는다
export const SPREAD = { left: 31, top: 27, w: 42, ox: 50, oy: 22, from: 0.3, to: 1, opacity: 0.82, ms: 2800 };
// 조각: 세대마다 개수 ×2, 크기 ×0.62. 첫 조각은 그림자 몸 바로 아래(활꼴 꼭대기), 아이들은 부모 양옆 아래로 —
// 세대마다 한 줄씩 내려가며(y +4.4) 부채꼴로 넓게 퍼져 활꼴을 덮는다. 위아래를 번갈아 뒤집어 '쪼개진' 삼각형처럼 보인다.
const ROOT = { x: 50, y: 49.5, w: 7.5 };
const GENS = 5;
const SHRINK = 0.62;
const FADE_IN_MS = 700;
const DIM = 'brightness(.42) saturate(.8)';
const LIT = 'brightness(1) saturate(1)';
// 활꼴 위 금빛 줄(그림 사본에 밝기, 모래판 둘레만 남김)
const GOLD = 'radial-gradient(ellipse 25% 15% at 49% 64%, #000 75%, transparent 100%)';

/** 세대별 조각 자리: [{x, y, w, rot, gen, parent}] — 정해진 규칙이라 늘 같은 모양 */
export function shardLayout() {
  const out = [{ ...ROOT, rot: 0, gen: 0, parent: -1 }];
  let prev = [0];
  for (let g = 1; g < GENS; g++) {
    const next = [];
    const dx = 12 * 0.55 ** (g - 1);
    for (const p of prev) {
      const P = out[p];
      for (const side of [-1, 1]) {
        const k = out.length;
        out.push({ x: P.x + side * dx, y: ROOT.y + g * 4.4 + (((k * 7) % 5) - 2) * 0.45, w: P.w * SHRINK, rot: (g % 2 ? 180 : 0) + side * (6 + ((k * 13) % 9)), gen: g, parent: p });
        next.push(out.length - 1);
      }
    }
    prev = next;
  }
  return out;
}
// 조각 판 안의 삼각형(판 %): 판 가운데의 정삼각형에 가까운 모양 — fx-shadow 결의 가장 짙은 가운데를 쓴다
const TRI = 'polygon(50% 12%, 92% 84%, 8% 84%)';

export function make({ stage, T, clock, sfx, done, say = () => {} }) {
  const reduced = reducedMotion();
  const art = stage.querySelector(':scope > .art');
  const anims = animSet();
  const img = (src, cls) => el('img', { class: cls, src: artUrl(src), alt: '', decoding: 'async', draggable: 'false' });

  const gold = img('ev-shadow-area', 'as-gold');
  gold.style.setProperty('--m', GOLD);
  const shadow = img('fx-shadow', 'as-shadow');
  Object.assign(shadow.style, { left: `${SPREAD.left}%`, top: `${SPREAD.top}%`, width: `${SPREAD.w}%`, transformOrigin: `${SPREAD.ox}% ${SPREAD.oy}%` });
  const layout = shardLayout();
  const shards = layout.map((s, i) => {
    // 조각마다 결의 다른 곳: 그림자 그림을 2.6배로 키워 짙은 가운데 부분(그림 40~79%)의 서로 다른 자리를 삼각형으로 잘라 보인다
    const im = img('fx-shadow', 'as-shard');
    Object.assign(im.style, { left: `${-(104 + ((i * 37) % 22))}%`, top: `${-(104 + ((i * 53) % 22))}%` });
    const cut = el('div', { class: 'as-cut' }, im);
    cut.style.clipPath = TRI;
    const wrap = el('div', { class: `as-piece g${s.gen}` }, cut);
    Object.assign(wrap.style, { left: `${s.x - s.w / 2}%`, top: `${s.y - (s.w * 1.5) / 2}%`, width: `${s.w}%`, rotate: `${s.rot}deg` });
    return wrap;
  });
  const node = el('div', { class: 'ev-layer ev-area-split' }, gold, shadow, ...shards);
  let ended = false;

  function endLook() {
    shadow.style.opacity = String(SPREAD.opacity);
    shadow.style.scale = String(SPREAD.to);
    gold.style.opacity = '0';
    for (const s of shards) { s.style.opacity = '1'; s.style.translate = '0 0'; s.style.scale = '1'; }
    if (art) art.style.filter = LIT;
  }
  function finishNow() {
    if (ended) return;
    ended = true;
    anims.cancel();
    endLook();
    done();
  }

  say(T.label);
  if (reduced) {
    sfx('rise');
    endLook();
    queueMicrotask(() => { if (node.isConnected) finishNow(); });
  } else {
    if (art) art.style.filter = DIM;
    shadow.style.opacity = '0';
    gold.style.opacity = '0';
    for (const s of shards) s.style.opacity = '0';
    clock.after(FADE_IN_MS, () => {
      if (ended) return;
      sfx('rise');
      const ms = SPREAD.ms;
      if (art) anims.add(art.animate([{ filter: DIM }, { filter: LIT }], { duration: ms * 0.6, easing: 'ease-out' }));
      // 금빛 줄이 버티듯 깜박이다 그림자에 덮여 꺼진다
      anims.add(gold.animate([{ opacity: 0 }, { opacity: 0.75, offset: 0.12 }, { opacity: 0.25, offset: 0.3 }, { opacity: 0.6, offset: 0.42 }, { opacity: 0.12, offset: 0.62 }, { opacity: 0.35, offset: 0.72 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out' }));
      const a = anims.add(shadow.animate([
        { opacity: 0, scale: SPREAD.from },
        { opacity: SPREAD.opacity * 0.75, scale: SPREAD.from + (SPREAD.to - SPREAD.from) * 0.5, offset: 0.5 },
        { opacity: SPREAD.opacity, scale: SPREAD.to },
      ], { duration: ms, easing: 'cubic-bezier(.45,0,.3,1)' }));
      // 조각: 세대마다 부모 자리에서 튀어나와 제자리로(쪼개지는 간격이 점점 빨라진다)
      const at = [250, 820, 1260, 1600, 1860];
      layout.forEach((s, i) => {
        const p = layout[s.parent] ?? { x: s.x, y: s.y - 4 };
        const dx = ((p.x - s.x) / s.w) * 100;
        const dy = ((p.y - s.y) / (s.w * 1.5)) * 100;
        const timing = { duration: 620, delay: at[s.gen], easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' };
        anims.add(shards[i].animate([
          { opacity: 0, translate: `${dx}% ${dy}%`, scale: 0.4 },
          { opacity: 1, translate: '0 0', scale: 1.08, offset: 0.7 },
          { opacity: 1, translate: '0 0', scale: 1 },
        ], timing));
        // 갓 쪼개진 조각은 잠깐 밝다(조각 그림 자체의 밝기)
        anims.add(shards[i].firstChild.firstChild.animate([{ filter: 'brightness(2.4)' }, { filter: 'brightness(.85)' }], { ...timing, duration: 900 }));
      });
      endLook();
      a.finished.then(() => { if (node.isConnected) finishNow(); }, () => {});
    });
  }

  return {
    node,
    label: () => T.label ?? '',
    act() {},
    finish() { ended = true; anims.cancel(); endLook(); },
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() { ended = true; anims.cancel(); if (art) art.style.filter = ''; node.remove(); },
  };
}
