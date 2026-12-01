// 「또렷해지는 초상」(대본 09-베를린 door-open): 펼친 지도책(ev-atlas-portraits)에 나선으로 놓인 빈 액자 열하나. 그 안쪽 타원(그림에서 잰 ATLAS_FRAMES)에
// 게임이 이미 가진 초상(320)을 오려 얹는다. 보기만 하는 단계형 두 번(해설 한 줄에 누름 하나):
//   처음: 초상 열하나가 모두 흐리고 어둡다(2D filter: blur·brightness)
//   1번: 안쪽(옛날 — 제논)부터 다섯이 하나씩 또렷해지고 금테가 밝아진다
//   2번: 나머지도 한꺼번에 또렷해진다. 칸토어의 칸 하나만 어둡다
// 금테의 빛 = 같은 그림을 금테 모양(atlasPoly)으로 오려 밝게 한 사본(초상 아래). 책 전체는 저녁 빛으로 조금 어둡게(.to-night).
// 이름표는 없다(대본) — 누름마다 화면 읽기에만 알린다. 움직임 줄임: 누를 때마다 그 결과가 바로.
// 그림판: 액자가 그림 가로 39% · 세로 65%에 걸쳐 있어, 폰은 그림판을 줄이고(fitStage) 넓은 화면은 액자가 대화 상자 위에 다 들게 맞춘다(fitWide).
// 움직임은 filter·opacity(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { artUrl } from '../art.js';
import { portrait } from '../../data/people.js';
import { fitStage, fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { ATLAS_FRAMES, ATLAS_WHO, EDGE_CLEAR as E, atlasPoly, polygonClip } from '../../rules/shapes.js';

const ART = 'ev-atlas-portraits';
const ONE_MS = 620; // 초상 하나가 또렷해지는 시간
const GAP_MS = 380; // 하나씩의 사이
const ALL_MS = 1100;
const FLASH = 'brightness(1.75) saturate(1)'; // 금테가 한 번 환히 빛남
const LAST = ATLAS_WHO.indexOf('cantor');

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 2;
  const reduced = reducedMotion();
  const anims = animSet();
  const unfit = fitStage(stage, E.fit.need);
  const wide = fitWide(stage, E.fit.y);
  const dusk = el('img', { class: 'to-night', src: artUrl(ART), alt: '', decoding: 'sync', draggable: 'false' });
  dusk.style.setProperty('--night', String(E.night));
  const rims = ATLAS_FRAMES.map((F, i) => {
    const r = el('img', { class: 'edc-rim', src: artUrl(ART), alt: '', decoding: 'sync', draggable: 'false', 'data-i': String(i) });
    r.style.clipPath = polygonClip(atlasPoly(F, E.rim));
    return r;
  });
  const faces = ATLAS_WHO.map((who) => el('img', { class: 'edc-face', src: portrait(who, 320), alt: '', decoding: 'sync', draggable: 'false' }));
  const cells = ATLAS_FRAMES.map((F, i) => {
    const c = el('div', { class: 'edc-cell', 'data-who': ATLAS_WHO[i] }, faces[i]);
    putBox(c, { left: F.x - F.rx, top: F.y - F.ry, w: 2 * F.rx, h: 2 * F.ry });
    c.style.rotate = `${F.tilt}deg`;
    return c;
  });
  const node = el('div', { class: `ev-layer ev-edge-clear ${reduced ? 'still' : 'live'}` }, dusk, ...rims, ...cells);
  let k = 0;
  let clear = 0; // 또렷한 초상의 수
  node.dataset.n = '0';
  say(T.start);

  const look = (e) => getComputedStyle(e).filter; // 흐림·밝기는 quest.css(.edc-face · .edc-rim) 한 곳에
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const from = clear;
    const vague = look(faces[LAST]); // 아직 흐린 초상의 모습
    clear = n >= 2 ? LAST : E.first;
    node.dataset.n = String(n);
    cells.forEach((c, i) => { c.classList.toggle('on', i < clear); rims[i].classList.toggle('on', i < clear); });
    cells[LAST].classList.toggle('dark', n >= 2);
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const ms = n === 1 ? ONE_MS : ALL_MS;
    const RIM = look(rims[0]);
    for (let i = from; i < clear; i++) {
      const t = { duration: ms, delay: n === 1 ? i * GAP_MS : 0, easing: 'ease-in-out', fill: 'backwards' };
      anims.add(faces[i].animate([{ filter: vague }, { filter: look(faces[i]) }], t));
      anims.add(rims[i].animate([{ opacity: 0, filter: RIM }, { opacity: 1, filter: FLASH, offset: 0.6 }, { opacity: 1, filter: RIM }], t));
    }
    if (n >= 2) {
      // 이미 또렷한 안쪽 다섯의 금테도 함께 한 번 빛나고, 칸토어는 흐림이 걷혀도 어둡다
      for (let i = 0; i < from; i++) anims.add(rims[i].animate([{ filter: RIM }, { filter: FLASH, offset: 0.6 }, { filter: RIM }], { duration: ms, easing: 'ease-in-out' }));
      anims.add(faces[LAST].animate([{ filter: vague }, { filter: look(faces[LAST]) }], { duration: ms, easing: 'ease-in-out', fill: 'backwards' }));
    }
  }

  return {
    node,
    label: (i) => T.acts[Math.min(i, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, 2), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(2, false); }
      wide.calm(true);
    },
    end() {},
    pause() { anims.pause(); wide.calm(true); },
    resume() { anims.resume(); wide.calm(false); },
    destroy() { anims.cancelAll(); node.remove(); unfit(); wide.undo(); },
  };
}
