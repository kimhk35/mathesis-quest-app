// 「꺼지지 않는 등불」(대본 09-베를린 lamp-1): 밤의 시골 학교(ev-country-night) — 창 하나와 그 아래 책상. 책상 위에 그린 등불(fx-lamp). 단계형 세 번(바이어슈트라스의 대사 한 줄에 누름 하나):
//   처음: 꺼진 등불(같은 조각을 2D filter로 어둡게 — 불꽃도 유리빛에 묻힌다)
//   1번: 등불이 켜진다(옅음 → 진함), 창 둘레와 책상이 밝아진다 — '뮌스터 1년 · 도이치크로네 6년'
//   2번: 창밖의 계절빛이 봄·여름·가을을 지나 눈 온 밤으로, 등불은 그대로 — '브라운스베르크 7년'
//   3번: 등불과 그 둘레가 더 밝아진다 — '모두 14년'
// 움직임 줄임(정지 그림): 누를 때마다 그 결과가 바로, 이름표는 '1년 + 6년' · '+ 7년' · '모두 14년'. 이름표 세 줄은 창·등불 아래 책상 앞면에 쌓인다.
// 등불빛 = 같은 그림을 따뜻하고 밝게 한 사본을 불꽃 둘레만 부드러운 가림막으로. 창밖 = 같은 그림을 유리 네 칸(그림에서 잰 NIGHT_PANES)으로 오린 사본에 2D filter만 —
//   창살·창틀은 사본 밖이라 물들지 않고, 유리 사본은 등불빛보다 위라 방의 빛도 유리에 번지지 않는다.
// 넓은 화면은 창틀 위부터 셋째 이름표까지 대화 상자 위에 다 들게 그림판을 맞춘다(fitWide).
// 움직임은 opacity·filter(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { artUrl } from '../art.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { LAMP_ART as A, LAMP_SPOT, NIGHT_LAMPS as L, NIGHT_PANES, NIGHT_WINDOW, lampBox } from '../../rules/shapes.js';

const ART = 'ev-country-night';
const W = 1536;
const H = 1024;
const LIGHT_MS = 1100;
const SEASON_MS = 2800;
const MORE_MS = 900;
const TAG_MS = 420;
// 지나가는 계절빛(누름 2의 사이 — 끝은 quest.css .nl-pane.season). filter 목록의 꼴이 같아 이어서 변한다
const SEASONS = ['sepia(0) hue-rotate(-24deg) saturate(.75) brightness(1.5)', 'sepia(0) hue-rotate(14deg) saturate(.85) brightness(1.8)', 'sepia(1) hue-rotate(-22deg) saturate(1.5) brightness(1.5)'];

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, L.fit);
  const B = lampBox(LAMP_SPOT);
  const k1 = B.size / A.size;
  const img = (cls, id) => el('img', { class: cls, src: artUrl(id), alt: '', decoding: 'sync', draggable: 'false' });
  const glow = img('nl-glow', ART);
  glow.style.setProperty('--fx', `${((B.left + A.flame[0] * k1) / W) * 100}%`);
  glow.style.setProperty('--fy', `${((B.top + A.flame[1] * k1) / H) * 100}%`);
  const panes = NIGHT_PANES.map(([x0, y0, x1, y1], i) => {
    const p = img('nl-pane', ART);
    p.dataset.k = String(i + 1);
    p.style.clipPath = `inset(${[(y0 / H) * 100, 100 - (x1 / W) * 100, 100 - (y1 / H) * 100, (x0 / W) * 100].map((v) => `${v.toFixed(4)}%`).join(' ')})`;
    return p;
  });
  const win = el('div', { class: 'nl-win' }); // 창틀 바깥 상자(보임 시험이 재는 빈 상자)
  putBox(win, { left: NIGHT_WINDOW[0], top: NIGHT_WINDOW[1], w: NIGHT_WINDOW[2] - NIGHT_WINDOW[0], h: NIGHT_WINDOW[3] - NIGHT_WINDOW[1] });
  // 등불 상자 = 칠해진 범위, 그 안에 온 조각 그림 둘(꺼진 것 위에 켜진 것)
  const [pl, pt, pr, pb] = A.paint;
  const off = img('nl-lamp-off', 'fx-lamp');
  const lit = img('nl-lamp-on', 'fx-lamp');
  for (const e of [off, lit]) put(e, (-pl / (pr - pl)) * 100, (-pt / (pb - pt)) * 100, (A.size / (pr - pl)) * 100, (A.size / (pb - pt)) * 100);
  const lamp = el('div', { class: 'nl-lamp' }, off, lit);
  putBox(lamp, { left: B.left + pl * k1, top: B.top + pt * k1, w: (pr - pl) * k1, h: (pb - pt) * k1 });
  const labels = (reduced ? T.still : T.live).map((t, i) => {
    const e = el('span', { class: 'nl-label', 'data-k': String(i + 1), text: t });
    put(e, 50, (L.labels[i] / H) * 100);
    return e;
  });
  const node = el('div', { class: `ev-layer ev-night-lamps ${reduced ? 'still' : 'live'}` }, glow, ...panes, win, lamp, ...labels);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const look = (e) => { const c = getComputedStyle(e); return { opacity: c.opacity, filter: c.filter }; };
    const was = [glow, lit, panes[0]].map(look);
    node.dataset.n = String(n);
    for (const e of [glow, lit]) { e.classList.add('on'); e.classList.toggle('more', n >= 3); }
    panes.forEach((p) => p.classList.toggle('season', n >= 2));
    labels.forEach((l, i) => l.classList.toggle('on', i < n));
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const t = (duration, o = {}) => ({ duration, easing: 'ease-in-out', fill: 'backwards', ...o });
    const fade = (e, delay) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], t(TAG_MS, { delay })));
    if (n === 1) {
      // 심지에 불이 붙고(한 번 출렁) 방이 천천히 밝아진다
      anims.add(lit.animate([{ opacity: 0 }, { opacity: 0.75, offset: 0.35 }, { opacity: 0.55, offset: 0.5 }, { opacity: 1 }], t(LIGHT_MS)));
      anims.add(glow.animate([{ opacity: 0 }, { opacity: look(glow).opacity }], t(LIGHT_MS, { delay: 200 })));
      fade(labels[0], LIGHT_MS);
    } else if (n === 2) {
      panes.forEach((p) => anims.add(p.animate([{ filter: was[2].filter }, ...SEASONS.map((filter) => ({ filter })), { filter: look(p).filter }], t(SEASON_MS, { easing: 'linear' }))));
      fade(labels[1], SEASON_MS * 0.75);
    } else {
      anims.add(lit.animate([was[1], look(lit)], t(MORE_MS)));
      anims.add(glow.animate([was[0], look(glow)], t(MORE_MS)));
      fade(labels[2], MORE_MS * 0.8);
    }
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
      wide.calm(true);
    },
    end() {},
    pause() { anims.pause(); wide.calm(true); },
    resume() { anims.resume(); wide.calm(false); },
    destroy() { anims.cancelAll(); node.remove(); wide.undo(); },
  };
}
