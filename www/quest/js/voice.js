// 목소리 재생기. 한 번에 한 줄만 나오고, 나오는 동안 음악을 낮춘다(audio.duck).
//   voice.play(src)               바로 재생(앞 소리는 끊김). src가 없거나 꺼져 있으면 그냥 멈춤
//   voice.play(src, {queue:true}) 지금 나오는 소리가 끝난 뒤에 재생(고르기 글 다음 대답용)
//   voice.stop()                  멈춤
//   voice.enabled                 state.settings.voice 와 같은 값(main.js가 맞춘다). 소리 전체가 꺼져 있어도 재생하지 않는다
// 첫 소리는 사용자가 무언가 누른 뒤에만 난다(브라우저 규칙). 파일이 없거나 막혀도 게임은 멈추지 않는다.
import { audio } from './audio.js';

let el = null;
let queued = null;
let gen = 0; // 재생을 시작하거나 멈출 때마다 오른다

function node() {
  if (el || typeof document === 'undefined') return el;
  el = document.createElement('audio');
  el.id = 'voice-audio';
  el.preload = 'auto';
  el.hidden = true;
  const end = () => {
    audio.duck(false);
    if (queued) { const q = queued; queued = null; start(q); }
  };
  el.addEventListener('ended', end);
  el.addEventListener('error', end);
  document.body.append(el);
  return el;
}

function start(src) {
  const a = node();
  if (!a) return;
  const my = ++gen;
  a.src = src;
  const p = a.play();
  // 소리가 실제로 시작된 뒤에야 음악을 낮춘다(막히거나 파일이 없으면 음악은 그대로).
  // 오래된 play()의 결과는 세대가 달라졌으면 무시한다(빨리 넘길 때 앞 소리의 AbortError가 뒤 소리의 낮춤을 풀지 않게).
  if (p && p.then) p.then(() => { if (my === gen && !a.paused) audio.duck(true); }, () => {}); // 아직 눌린 적 없음 등: 조용히 포기
  else audio.duck(true);
}

if (typeof document !== 'undefined') {
  // 재생기는 처음부터 둔다(꺼져 있어도 src가 비어 있는 상태로 점검할 수 있다)
  if (document.body) node(); else document.addEventListener('DOMContentLoaded', node, { once: true });
}

// 스피커 단추·M 키로 소리를 끄면 목소리도 멈춘다.
audio.onChange((on) => { if (!on) voice.stop(); });

export const voice = {
  enabled: true,
  play(src, opts = {}) {
    if (!this.enabled || !audio.isOn() || !src) { if (!opts.queue) this.stop(); return; }
    const a = node();
    if (opts.queue && a && !a.paused && !a.ended) { queued = src; return; }
    queued = null;
    start(src);
  },
  stop() {
    queued = null;
    gen += 1;
    if (!el) return;
    el.pause();
    el.removeAttribute('src'); // 멈춘 뒤에는 src가 비어 있다(시험이 이를 본다)
    el.load?.();
    audio.duck(false);
  },
  /** 시험·점검용: 마지막으로 재생을 시작한 주소 */
  last: () => el?.getAttribute('src') ?? null,
};

// 탭이 가려지면 목소리도 멈춘다(배경에서 계속 흘러나오지 않게).
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) voice.stop(); });
}
