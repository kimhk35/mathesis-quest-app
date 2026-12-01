// 「빈 의자 하나」(대본 10-할레 meet-1): 대학 강당 앞줄(ev-hall-rows — 의자 여덟이 두 줄 넷씩, 그림 가운데 34% 안)에
// 초대장(fx-invite)·이름 카드(fx-name-card)·답장(fx-reply) 조각을 놓는다. 이름 카드의 글자는 게임이 얹는다(크로네커의 카드만 — 다른 손님의 이름은 대본에 없다).
// 단계형 세 번(칸토어의 대사 한 줄에 누름 하나):
//   1번: 초대장들이 단 위에 모였다가 나가고, 앞줄 의자에 이름 카드가 하나씩 놓인다(빈 의자 = 윗줄 둘째만 빼고) — '초대한 사람들'
//   2번: 이름 카드 하나가 빈 의자에 놓인다(카드에 '크로네커') — '크로네커 — 비판하던 사람에게도'
//   3번: 답장 조각이 내려앉아 그 의자 등받이에 기대고, 의자는 빈 채 남는다 — '못 온다는 답장 · 의자는 그대로'
// 움직임 줄임(정지 그림): 누를 때마다 결과가 바로, 마지막 이름표는 대본 '정지 그림' 칸('크로네커의 자리 — 비워 둠').
// 자리는 모두 rules/shapes.js(HALL_SEATS · EMPTY_SEAT · hallCardBox · replyBox — 그림에서 잰 자리). 넓은 화면은 이름표~아랫줄 의자가 대화 상자 위에 들게(fitWide).
// 움직임은 translate·scale·rotate·opacity·filter(2D)뿐. 들어오는 움직임은 fill:'backwards'. 탭이 가려지면 함께 멈춘다.
import { el, reducedMotion } from '../dom.js';
import { animSet } from './sand-board.js';
import { put } from './line-order.js';
import { fitWide } from './fine-strips.js';
import { putBox } from './saw-grow.js';
import { paintedPiece, fromBox, HERE } from './chair-pair.js';
import { EMPTY_CHAIR as E, EMPTY_SEAT, HALL_SEATS, INVITE_ART, NAME_CARD_ART, REPLY_ART, hallCardBox, replyBox } from '../../rules/shapes.js';

const W = 1536;
const H = 1024;
const OUT_MS = 700; // 초대장이 나가는 시간
const CARD_MS = 420; // 카드 하나가 놓이는 시간
const CARD_GAP = 130;
const DROP_MS = 900; // 답장이 내려앉는 시간
const TAG_MS = 380;
const GUESTS = HALL_SEATS.map((_, i) => i).filter((i) => i !== EMPTY_SEAT);
// 초대장이 나가는 쪽(단 위 모인 자리에서 위·양옆으로, 그림 px)
const AWAY = [[-420, -260], [-300, -330], [-150, -380], [0, -400], [150, -380], [300, -330], [420, -260]];

export function make({ stage, T, sfx, def, say = () => {} }) {
  const total = def?.lines ?? 3;
  const reduced = reducedMotion();
  const anims = animSet();
  const wide = fitWide(stage, E.fit);
  const boxes = HALL_SEATS.map(hallCardBox);
  const cards = boxes.map((b, i) => {
    const e = paintedPiece('ech-card', 'fx-name-card', NAME_CARD_ART, { 'data-i': String(i) });
    if (i === EMPTY_SEAT) e.append(el('span', { class: 'ech-name', text: T.name }));
    putBox(e, b);
    e.style.zIndex = String(Math.round(HALL_SEATS[i][1]));
    return e;
  });
  const iw = E.invite.w;
  const ih = (iw * (INVITE_ART.paint[3] - INVITE_ART.paint[1])) / (INVITE_ART.paint[2] - INVITE_ART.paint[0]);
  const home = { left: E.invite.from[0] - iw / 2, top: E.invite.from[1] - ih / 2, w: iw, h: ih };
  const invites = AWAY.map((_, i) => {
    const e = paintedPiece('ech-invite', 'fx-invite', INVITE_ART, { 'data-i': String(i) });
    putBox(e, home);
    return e;
  });
  const rb = replyBox();
  const reply = paintedPiece('ech-reply', 'fx-reply', REPLY_ART);
  putBox(reply, rb);
  reply.style.rotate = `${E.reply.tilt}deg`;
  reply.style.zIndex = String(Math.round(HALL_SEATS[EMPTY_SEAT][1] + 1));
  const label = el('span', { class: 'ech-label' });
  put(label, (E.label[0] / W) * 100, (E.label[1] / H) * 100);
  const node = el('div', { class: `ev-layer ev-empty-chair ${reduced ? 'still' : 'live'}` }, ...invites, ...cards, reply, label);
  let k = 0;
  node.dataset.n = '0';
  say(T.start);

  function show(n, animate) {
    anims.finishAll();
    wide.calm(false);
    node.dataset.n = String(n);
    cards.forEach((c, i) => c.classList.toggle('on', i === EMPTY_SEAT ? n >= 2 : n >= 1));
    reply.classList.toggle('on', n >= 3);
    label.classList.add('on');
    label.textContent = reduced && n === total ? T.still : T.live[n - 1];
    say(T.tags[n - 1]);
    if (!animate || reduced) return;
    const fade = (e, delay) => anims.add(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: TAG_MS, delay, fill: 'backwards' }));
    if (n === 1) {
      // 초대장이 단 위에 모였다가 위·양옆으로 나간다(끝에는 보이지 않는다)
      invites.forEach((e, i) => anims.add(e.animate([
        { opacity: 0, translate: '0% 0%', scale: '0.8' },
        { opacity: 1, translate: '0% 0%', scale: '1', offset: 0.3 },
        { opacity: 0, translate: `${(AWAY[i][0] / iw) * 100}% ${(AWAY[i][1] / ih) * 100}%`, scale: '0.6' },
      ], { duration: OUT_MS, delay: i * 60, easing: 'ease-in' })));
      const t0 = OUT_MS * 0.8;
      GUESTS.forEach((i, j) => anims.add(cards[i].animate([{ ...fromBox(home, boxes[i]), opacity: 0 }, { ...HERE, opacity: 1 }], { duration: CARD_MS, delay: t0 + j * CARD_GAP, easing: 'ease-out', fill: 'backwards' })));
      fade(label, t0);
    } else if (n === 2) {
      const c = cards[EMPTY_SEAT];
      anims.add(c.animate([{ ...fromBox(home, boxes[EMPTY_SEAT]), opacity: 0 }, { ...HERE, opacity: 1 }], { duration: CARD_MS * 1.6, easing: 'ease-out', fill: 'backwards' }));
      fade(label, CARD_MS);
    } else if (n === 3) {
      anims.add(reply.animate([{ translate: '0% -260%', rotate: '14deg', opacity: 0 }, { translate: '0% -40%', rotate: '-12deg', opacity: 1, offset: 0.55 }, { translate: '0% 0%', rotate: `${E.reply.tilt}deg`, opacity: 1 }],
        { duration: DROP_MS, easing: 'ease-out', fill: 'backwards' }));
      fade(label, DROP_MS * 0.6);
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
