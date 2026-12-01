// 「봉투의 이름」(대본 06-괴팅겐 blanc-1): 도서관 창가 탁자(ev-envelope) — 그린 봉투(뒷면, 밀랍 봉인)와 펼친 편지.
// 단계형 세 번(대사 한 줄에 누름 하나 — 대본 사건 표):
//   1번: 봉투가 밝아지고 겉봉 글 '르블랑 씨로부터, 파리' · '1804년'이 봉투 결을 따라 나타난다
//   2번: 펼친 편지 쪽이 밝아지고(『산술 연구』를 읽고 쓴 수론 편지) 편지 끝 서명 자리에 먹 글씨 '르블랑'
//   3번: 금박 띠(fx-gold-name)가 왼쪽부터 펼쳐지며 서명 '르블랑'을 덮고, 그 위에 '소피 제르맹'
// 밝아짐 = 같은 그림을 봉투·편지 모양(그림에서 잰 네 모서리, rules/shapes.js ENVELOPE)으로 잘라 밝게 얹은 것. 글자는 모두 게임이 얹는다.
// 좁은 화면 카메라(--cx)는 처음·첫 누름엔 봉투, 둘째·셋째엔 편지(ENVELOPE.cam).
// 움직임은 opacity·clip-path(inset)·카메라뿐(2D). 움직임 줄임이면 결과만 바로 보인다. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { artUrl } from '../art.js';
import { animSet } from './sand-board.js';
import { ENVELOPE } from '../../rules/shapes.js';

const FADE_MS = 700;
const LEAF_MS = 1000; // 금박 띠가 펼쳐지는 시간
const CAM_MS = 900;
const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const { env, page, sign, gold: G } = ENVELOPE;
  const glow = (shape, cls) => {
    const g = el('img', { class: `en-glow ${cls}`, src: artUrl('ev-envelope'), alt: '', decoding: 'async', draggable: 'false' });
    g.style.clipPath = poly(shape);
    return g;
  };
  const envGlow = glow(env.poly, 'env');
  const pageGlow = glow(page.poly, 'page');
  const from = el('span', { class: 'en-from' }, ...T.from.map((t) => el('span', { class: 'en-line', text: t })));
  Object.assign(from.style, { left: `${env.text[0]}%`, top: `${env.text[1]}%`, rotate: `${env.turn}deg` });
  const ink = el('span', { class: 'en-sign', text: T.sign });
  Object.assign(ink.style, { left: `${sign.at[0]}%`, top: `${sign.at[1]}%`, rotate: `${sign.turn}deg` });
  // 금박 띠: 판 안 몸통 가운데(band)가 서명 자리에 오도록 놓고 그 점을 축으로 turn° 돌린다. '소피 제르맹'은 몸통 위, 글줄(sign.turn)과 같은 기울기.
  const leaf = el('img', { class: 'en-leaf', src: artUrl('fx-gold-name'), alt: '', decoding: 'async', draggable: 'false' });
  const name = el('span', { class: 'en-name', text: T.name });
  Object.assign(name.style, { left: `${G.band[0] * 100}%`, top: `${G.band[1] * 100}%`, rotate: `${sign.turn - G.turn}deg` });
  const gold = el('div', { class: 'en-gold' }, leaf, name);
  Object.assign(gold.style, { left: `${G.x}%`, top: `${G.y}%`, width: `${G.w}%`, height: `${G.w}%`, rotate: `${G.turn}deg`, transformOrigin: `${G.band[0] * 100}% ${G.band[1] * 100}%` });
  const tag = el('p', { class: 'ev-tag on en-tag', 'aria-hidden': 'true', text: T.start });
  const node = el('div', { class: 'ev-layer ev-envelope-name' }, envGlow, pageGlow, from, ink, gold, tag);
  const cx0 = stage?.style.getPropertyValue('--cx') ?? '';
  let k = 0;
  node.dataset.n = '0';
  if (stage) stage.style.setProperty('--cx', String(ENVELOPE.cam[0]));
  say(T.start);

  function cam(n, animate) {
    if (!stage) return;
    const fromCx = Number(stage.style.getPropertyValue('--cx')) || ENVELOPE.cam[0];
    const to = ENVELOPE.cam[n];
    stage.style.setProperty('--cx', String(to));
    if (animate && !reduced && fromCx !== to) anims.add(stage.animate([{ '--cx': fromCx }, { '--cx': to }], { duration: CAM_MS, easing: 'ease-in-out' }));
  }

  // 누름 n의 정지 모습(움직임 줄임이면 이것만): 대사가 말하는 것이 모두 보인다
  const state = (n) => ({ env: n === 1, page: n >= 2, from: n >= 1, ink: n === 2, gold: n >= 3 });
  function show(n, animate) {
    anims.finishAll();
    const was = state(Number(node.dataset.n));
    const s = state(n);
    envGlow.classList.toggle('on', s.env);
    pageGlow.classList.toggle('on', s.page);
    from.classList.toggle('on', s.from);
    ink.classList.toggle('on', s.ink);
    gold.classList.toggle('on', s.gold);
    node.dataset.n = String(n);
    const text = T.tags[n - 1];
    tag.textContent = text;
    say(text);
    cam(n, animate);
    if (!animate || reduced) return;
    const fade = (e, on, delay = 0) => anims.add(e.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], { duration: FADE_MS, delay, easing: 'ease-out', fill: 'backwards' }));
    for (const [key, e] of [['env', envGlow], ['page', pageGlow], ['from', from]]) if (was[key] !== s[key]) fade(e, s[key], s[key] ? 200 : 0);
    if (!was.ink && s.ink) fade(ink, true, FADE_MS);
    if (!was.gold && s.gold) {
      // 금박 띠가 왼쪽부터 펼쳐지며 '르블랑'을 덮는다(띠가 지나가는 동안 먹 글씨가 띠 밑으로 사라짐), 그 뒤 '소피 제르맹'
      anims.add(leaf.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: LEAF_MS, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'backwards' }));
      anims.add(ink.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: LEAF_MS, easing: 'linear' }));
      anims.add(name.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, delay: LEAF_MS * 0.8, easing: 'ease-out', fill: 'backwards' }));
    }
  }

  return {
    node,
    label: (n) => T.acts[Math.min(n, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'card');
      show(Math.min(k, 3), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(3, false); }
    },
    end() {},
    pause() { anims.pause(); },
    resume() { anims.resume(); },
    destroy() {
      anims.cancelAll();
      node.remove();
      // 카메라를 사건 전 자리로 — 그림이 닫히며 옅어지는 중(.off)이면 그대로 둔다(bridge-map.js와 같음)
      if (stage && !stage.closest('.stage-event.off')) { if (cx0) stage.style.setProperty('--cx', cx0); else stage.style.removeProperty('--cx'); }
    },
  };
}
