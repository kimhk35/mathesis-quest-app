// v3 대사 상자: 초상 64px · 금색 이름 · 명조 15px 대사 · ▼. 글자가 한 글자씩 나온다.
import { el, svg, reducedMotion } from './dom.js';
import { PEOPLE_Q, portrait } from '../data/people.js';
import { bustOf } from '../data/cast.js';
import { artUrl } from './art.js';

const FIGURE = '<circle cx="14" cy="10" r="5"/><path d="M5 27c1-7 5-10 9-10s8 3 9 10"/>';
const CHAR_MS = 28;

export function speaker(state, who) {
  if (who === 'narration') return { kind: 'narration', name: '' };
  if (who === 'hero') return { kind: 'hero', name: state?.name ?? '' };
  // 반신 그림이 있는 주민은 작은 상자에도 그 얼굴(경주·사건 그림처럼 큰 인물이 숨어 있을 때 보인다)
  // 같은 이름이라도 도시마다 얼굴이 다를 수 있다(5장 여관 주인) — 지금 있는 도시(state.place.city)로 고른다
  if (who?.startsWith('npc:')) { const b = bustOf(who, state?.place?.city); return { kind: 'npc', name: who.slice(4), img: b ? artUrl(b) : undefined }; }
  if (PEOPLE_Q[who]) return { kind: 'person', name: PEOPLE_Q[who].ko, img: portrait(who, 320) };
  return { kind: 'npc', name: who ?? '' };
}

function face(sp) {
  if (sp.kind === 'npc' && sp.img) { // 반신 그림(1:1)에서 얼굴 쪽만 크게
    const d = el('div', { class: 'talk-face bust', 'aria-hidden': 'true' });
    d.style.backgroundImage = `url("${sp.img}")`;
    return d;
  }
  if (sp.img) return el('img', { class: 'talk-face', src: sp.img, alt: '', width: '64', height: '64', decoding: 'async' });
  return el('div', { class: `talk-face ${sp.kind}`, 'aria-hidden': 'true' }, svg(FIGURE, { viewBox: '0 0 28 28', width: '38', height: '38' }));
}

/** 대사 상자. say(line)로 한 줄 띄우고, done()/finish()로 한 글자씩 나오기를 다룬다. */
export function createTalkBox(state) {
  const name = el('b', { class: 'talk-name' });
  const text = el('p', { class: 'talk-text' });
  const body = el('div', { class: 'talk-body' }, name, text);
  const next = el('span', { class: 'next', 'aria-hidden': 'true', text: '▼' });
  // 눈에 보이는 글자판은 한 글자씩 바뀌므로 읽어 주지 않고(aria-hidden),
  // 안 보이는 알림 칸에 한 줄 전체를 한 번만 넣어 화면 낭독기가 깨끗하게 읽게 한다.
  body.setAttribute('aria-hidden', 'true');
  const live = el('p', { class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const node = el('div', { class: 'talk-box', role: 'group' }, body, live, next);
  let chars = [];
  let shown = 0;
  let timer = null;

  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  const done = () => shown >= chars.length;
  function finish() {
    stop();
    shown = chars.length;
    text.textContent = chars.join('');
    node.classList.add('ready');
  }

  function say(line) {
    stop();
    const sp = speaker(state(), line.who);
    node.querySelector('.talk-face')?.remove();
    if (sp.kind !== 'narration') node.prepend(face(sp));
    node.classList.toggle('narration', sp.kind === 'narration');
    name.textContent = sp.name;
    name.hidden = !sp.name;
    chars = Array.from(line.text);
    live.textContent = sp.name ? `${sp.name}: ${line.text}` : line.text;
    shown = 0;
    node.classList.remove('ready');
    if (reducedMotion()) { finish(); return; }
    text.textContent = '';
    timer = setInterval(() => {
      shown += 1;
      text.textContent = chars.slice(0, shown).join('');
      if (done()) finish();
    }, CHAR_MS);
  }

  return { node, say, done, finish, destroy: stop };
}

const HEART = '<path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 5 6.4 5c2.1 0 3.6 1.2 4.6 2.7C12 6.2 13.5 5 15.6 5 19 5 21.1 8.4 19.6 11.8 17.5 16.4 12 21 12 21z"/>';

/** 친밀도가 오를 때 작은 하트가 떠오른다("+1" 글자 없음). */
export function heartPop(parent, label) {
  const h = el('span', { class: 'heart-pop', role: 'img', 'aria-label': label }, svg(HEART, { viewBox: '0 0 24 24', width: '26', height: '26' }));
  parent.append(h);
  setTimeout(() => h.remove(), 1400);
}
