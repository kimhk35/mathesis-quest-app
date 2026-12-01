// 「바늘 신호」(대본 08-괴팅겐-리만 wire-1): 낡은 자기 바늘 틀(ev-needle)의 빈 고리(NEEDLE_HOOK)에 그린 바늘 조각(fx-needle)을 걸고,
// 실 위 끝을 축으로 2D 회전(±NEEDLE.swing°)해 오른쪽·왼쪽으로 흔든다. 단계형 세 번(리만의 대사 한 줄에 누름 하나):
//   1번: 한 번 — 오른쪽, 그리고 왼쪽. 이름표 '오른쪽 / 왼쪽' · '2가지'
//   2번: 두 번씩 네 꼴 — 오오 · 오왼 · 왼오 · 왼왼. '4가지'
//   3번: 세 번, 네 번 — '8가지 · 16가지', 그리고 '네 번까지 섞으면 2 + 4 + 8 + 16 = 30가지'
// 낱말(차례가 다르면 다른 낱말)과 가짓수는 rules/shapes.js swingWords·swingTotal로 셈한다.
// 움직임 줄임(정지 그림): 바늘 하나(가만히)와 흔들림 줄(글 줄) — 누를 때마다 단이 늘어 네 단('2'·'4'·'8'·'16'), 맨 아래 '모두 30가지 — 알파벳을 다 담고도 남는다'.
// 폰: 바늘이 카메라 가운데(EVENT_FOCUS)라 흔들림 폭이 가운데에 들고, 글 줄은 그 위아래 빈 곳. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { NARROW, put } from './line-order.js';
import { NEEDLE, needleBox, swingWords } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const SWING_MS = 340; // 한 번 흔들림(가운데 → 한쪽 → 가운데)
const GAP_MS = 120; // 낱말 사이 쉼
const TAG_MS = 380;
// 이름표 자리(그림 %): 고리 위 틀 안(가로대 아래 ~ 고리 위), 셋째 누름의 '… = 30가지'(sum)는 틀과 안 겹치게 넓은 화면은 틀 왼쪽 창턱 아래 어두운 벽(오른쪽 맞춤)·폰은 코일 아래, 정지 그림의 흔들림 줄(넓은 화면: 틀 왼쪽 창 앞, 오른쪽 맞춤 / 폰: 틀 안 가운데)
const AT = {
  wide: { x: 51.4, words: 36.5, count: 41.5, sum: [38.5, 55], rows: { x: 38.5, y: [37, 42, 47, 52] }, total: { x: 38.5, y: 58 } },
  narrow: { x: 51.4, words: 36, count: 41, sum: [51.4, 76], rows: { x: 51.4, y: [35, 39.5, 44, 48.5] }, total: { x: 51.4, y: 76 } },
};

export function make({ T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const B = needleBox();
  const needle = el('div', { class: 'ns-needle' }, el('img', { src: artUrl('fx-needle'), alt: '', decoding: 'async', draggable: 'false' }));
  put(needle, (B.left / W) * 100, (B.top / H) * 100, (B.size / W) * 100, (B.size / H) * 100);
  needle.style.transformOrigin = `${(NEEDLE.pivot[0] / NEEDLE.size) * 100}% ${(NEEDLE.pivot[1] / NEEDLE.size) * 100}%`;
  const words = el('span', { class: 'ns-label ns-words' });
  const count = el('span', { class: 'ns-label ns-count' });
  const sum = el('span', { class: 'ns-label ns-sum', text: T.sum });
  const rows = T.rows.map((t, i) => el('span', { class: 'ns-label ns-row', 'data-k': String(i + 1), text: t }));
  const totalLabel = el('span', { class: 'ns-label ns-total', text: T.total });
  const tag = el('p', { class: 'ev-tag on ns-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: `ev-layer ev-needle-signal ${reduced ? 'still' : 'live'}` }, needle, ...(reduced ? [...rows, totalLabel] : [words, count, sum]), tag);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const mq = globalThis.matchMedia?.(NARROW);
  function place() {
    const A = AT[mq?.matches ? 'narrow' : 'wide'];
    put(words, A.x, A.words);
    put(count, A.x, A.count);
    put(sum, ...A.sum);
    rows.forEach((r, i) => put(r, A.rows.x, A.rows.y[i]));
    put(totalLabel, A.total.x, A.total.y);
    node.classList.toggle('mid', !!mq?.matches);
  }
  place();
  mq?.addEventListener?.('change', place);

  // 낱말들(예: ['오오', '오왼', …])을 차례로 흔드는 키프레임 — 한 흔들림 = 가운데 → ±각 → 가운데, 낱말 사이 쉼
  function swing(list, speed = 1) {
    const one = SWING_MS * speed;
    const gap = GAP_MS * speed;
    const frames = [];
    let t = 0;
    for (const w of list) {
      for (const ch of w) {
        const a = ch === '오' ? NEEDLE.swing : -NEEDLE.swing;
        frames.push({ t, r: 0 }, { t: t + one / 2, r: a }, { t: t + one, r: 0 });
        t += one;
      }
      t += gap;
    }
    frames.push({ t, r: 0 });
    return anims.add(needle.animate(frames.map((f) => ({ rotate: `${f.r}deg`, offset: f.t / t })), { duration: t, easing: 'ease-in-out' }));
  }

  function show(n, animate) {
    anims.finishAll();
    node.dataset.n = String(n);
    words.textContent = T.words[Math.min(n, 2) - 1] ?? '';
    words.classList.toggle('on', n <= 2);
    count.textContent = n >= 3 ? `${T.counts[2]} · ${T.counts[3]}` : T.counts[n - 1];
    count.classList.add('on');
    sum.classList.toggle('on', n >= 3);
    const shown = n >= 3 ? 4 : n;
    rows.forEach((r, i) => r.classList.toggle('on', i < shown));
    totalLabel.classList.toggle('on', n >= 3);
    tag.textContent = T.tags[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const a = n === 1 ? swing(swingWords(1)) : n === 2 ? swing(swingWords(2), 0.8) : swing([...swingWords(3).slice(0, 3), ...swingWords(4).slice(0, 3)], 0.5);
    const last = a.effect.getTiming().duration;
    for (const e of [count, ...(n >= 3 ? [sum] : [])]) anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay: n >= 3 ? last * 0.6 : 200, fill: 'backwards' }));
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
    destroy() { anims.cancelAll(); mq?.removeEventListener?.('change', place); node.remove(); },
  };
}
