// 「들고 온 생각들」(대본 10-할레 can-recount): 9장의 액자 지도(ev-atlas-portraits, 새 그림 아님) 나선 액자 열하나에 게임이 가진 초상을 얹는다.
// 보기만 하는 단계형 세 번(주인공의 대사 한 줄에 누름 하나):
//   처음: 초상 열하나가 어스름에 잠겨 있다. 칸토어의 칸은 처음부터 어둡다
//   1번: 안쪽 세 칸(제논·아르키메데스·마다바)이 금빛 테를 두르고 밝아진다
//   2번: 가운데 네 칸(뉴턴·라이프니츠·오일러·가우스)
//   3번: 바깥 칸(코시·리만·바이어슈트라스 — 데데킨트의 점은 대사가 말한다). 칸토어 칸은 끝까지 어둡다
// 자리는 9장에서 잰 그대로(ATLAS_FRAMES · ATLAS_WHO · atlasPoly), 묶음은 memoryGroups. 금테 빛 = 같은 그림을 금테 모양으로 오려 밝게 한 사본(9장 edge-clear와 같은 길).
// 이름표는 없다(대본) — 누름마다 화면 읽기에만 알린다. 움직임 줄임: 누를 때마다 그 결과가 바로.
// 폰은 9장 edge-clear와 같은 규칙: 칸을 다시 쌓지 않고 그림판을 줄여 액자를 다 들인다(fitStage), 넓은 화면은 액자가 대화 상자 위에 다 들게(fitWide).
// 움직임은 filter·opacity(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { artUrl } from '../art.js';
import { portrait } from '../../data/people.js';
import { fitStage, fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { ATLAS_FRAMES, ATLAS_WHO, MEMORY_FRAMES as M, atlasPoly, polygonClip } from '../../rules/shapes.js';

const ART = 'ev-atlas-portraits';
const ONE_MS = 620; // 한 칸이 밝아지는 시간
const GAP_MS = 260; // 한 칸씩의 사이
const FLASH = 'brightness(1.75) saturate(1)'; // 금테가 한 번 환히 빛남
const LAST = ATLAS_WHO.indexOf('cantor');

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const unfit = fitStage(stage, M.fit.need);
  const wide = fitWide(stage, M.fit.y);
  const rims = ATLAS_FRAMES.map((F, i) => {
    const r = el('img', { class: 'mf-rim', src: artUrl(ART), alt: '', decoding: 'sync', draggable: 'false', 'data-i': String(i) });
    r.style.clipPath = polygonClip(atlasPoly(F, M.rim));
    return r;
  });
  const faces = ATLAS_WHO.map((who) => el('img', { class: 'mf-face', src: portrait(who, 320), alt: '', decoding: 'sync', draggable: 'false' }));
  const cells = ATLAS_FRAMES.map((F, i) => {
    const c = el('div', { class: `mf-cell${i === LAST ? ' dark' : ''}`, 'data-i': String(i), 'data-who': ATLAS_WHO[i] }, faces[i]);
    putBox(c, { left: F.x - F.rx, top: F.y - F.ry, w: 2 * F.rx, h: 2 * F.ry });
    c.style.rotate = `${F.tilt}deg`;
    return c;
  });
  const node = el('div', { class: `ev-layer ev-memory-frames ${reduced ? 'still' : 'live'}` }, ...rims, ...cells);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  const look = (e) => getComputedStyle(e).filter; // 밝기는 quest.css(.mf-face · .mf-rim) 한 곳에
  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    const was = Number(node.dataset.n);
    const dim = look(faces[M.groups[n - 1][0]]); // 이번에 밝아질 칸의 지금(어스름) 모습 — 켜기 전에 읽는다
    const lit = M.groups.slice(0, n).flat();
    node.dataset.n = String(n);
    cells.forEach((c, i) => { c.classList.toggle('on', lit.includes(i)); rims[i].classList.toggle('on', lit.includes(i)); });
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const fresh = M.groups.slice(was, n).flat();
    const RIM = look(rims[fresh[0] ?? 0]);
    fresh.forEach((i, j) => {
      const t = { duration: ONE_MS, delay: j * GAP_MS, easing: 'ease-in-out', fill: 'backwards' };
      anims.add(faces[i].animate([{ filter: dim }, { filter: look(faces[i]) }], t));
      anims.add(rims[i].animate([{ opacity: 0, filter: RIM }, { opacity: 1, filter: FLASH, offset: 0.6 }, { opacity: 1, filter: RIM }], t));
    });
  }

  return {
    node,
    label: (i) => T.acts[Math.min(i, T.acts.length - 1)],
    act() {
      if (k >= total) return;
      k += 1;
      sfx(k === total ? 'join' : 'stop');
      show(Math.min(k, M.groups.length), true);
    },
    finish() {
      anims.finishAll();
      if (k < total) { k = total; show(M.groups.length, false); }
      wide.calm(true);
    },
    end() {},
    pause() { anims.pause(); wide.calm(true); },
    resume() { anims.resume(); wide.calm(false); },
    destroy() { anims.cancelAll(); node.remove(); unfit(); wide.undo(); },
  };
}
