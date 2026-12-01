// 괴물 그림: 유화풍 오려 낸 그림(MONSTER_ART) — 못 불러오면 아래 코드 SVG(글자 없음)로 대신 보인다.
// SVG 는 금색 선 + 주황 눈. 움직임은 quest.css 의 .monster 규칙이 맡는다
// (prefers-reduced-motion 이면 모두 멈춘다). 그림판은 300×150.
import { svg, el } from './dom.js';
import { artUrl } from './art.js';

// 찡그린 눈 두 개 + 눈썹. (x, y) = 두 눈의 가운데, gap = 눈 사이 거리의 절반
const angryEyes = (x, y, gap, r = 8) =>
  `<ellipse class="eye" cx="${x - gap}" cy="${y}" rx="${r}" ry="${r}"/><ellipse class="eye" cx="${x + gap}" cy="${y}" rx="${r}" ry="${r}"/>` +
  `<circle class="pupil" cx="${x - gap + r * 0.3}" cy="${y + r * 0.2}" r="${r * 0.32}"/><circle class="pupil" cx="${x + gap - r * 0.3}" cy="${y + r * 0.2}" r="${r * 0.32}"/>` +
  `<path class="angry" d="M${x - gap - r * 1.4} ${y - r * 1.9} l${r * 2.5} ${r * 0.95} M${x + gap + r * 1.4} ${y - r * 1.9} l${-r * 2.5} ${r * 0.95}"/>`;

// 톱니 입: x부터 n번 꺾인다
const zigzag = (x, y, n, w = 9, h = 7) => {
  let d = `M${x} ${y}`;
  for (let i = 0; i < n; i++) d += ` l${w} ${i % 2 ? h : -h}`;
  return `<path class="angry mouth" d="${d}"/>`;
};

// ── 끝없는 반걸음: 반으로, 또 반으로 쪼개지는 사각형. 점선은 영영 다 채우지 못하는 '하나'.
function halfStep() {
  let pieces = '';
  let x = 6;
  let w = 144;
  let h = 112;
  for (let i = 0; i < 9; i++) {
    const hh = i < 2 ? 112 : h;
    pieces += `<rect class="piece" style="--i:${i}" x="${x.toFixed(2)}" y="20" width="${w.toFixed(2)}" height="${hh.toFixed(2)}" rx="${Math.max(0.4, 3 - i * 0.4).toFixed(1)}"/>`;
    x += w;
    w /= 2;
    if (i >= 1) h /= 2;
  }
  return '<g class="body">' +
    '<rect class="ghost" x="6" y="20" width="288" height="112" rx="3"/>' +
    pieces +
    angryEyes(77, 66, 22, 9) +
    zigzag(46, 104, 7) +
    '<path class="ln foot" d="M40 132v10M110 132v10M176 132v8"/>' +
    '</g>';
}

// ── 멈춘 화살: 공중에 멈춘 화살과, 순간마다 같은 자리에 찍힌 여러 겹 잔상(겹친 장면 틀)
function stoppedArrow() {
  const arrow = (cls) => `<g class="${cls}">` +
    '<path class="ln shaft" d="M62 80H214"/>' +
    '<path class="ln fletch" d="M62 80l-16-16M62 80l-16 16M76 80l-16-16M76 80l-16 16"/>' +
    '<path class="ln head" d="M214 64l34 16-34 16z"/>' +
    '</g>';
  let frames = '';
  for (let k = 3; k >= 1; k--) {
    frames += `<g class="frame" style="--k:${k}" transform="translate(${k * 9} ${-k * 7})">` +
      '<rect class="ghost" x="30" y="34" width="236" height="96" rx="6"/>' +
      arrow('echo') + '</g>';
  }
  return '<g class="body">' + frames +
    '<rect class="ln card" x="30" y="34" width="236" height="96" rx="6"/>' +
    // 끊긴 움직임 선과 '멈춤' 두 줄
    '<path class="ln trail" d="M8 70h18M2 80h24M8 90h18"/>' +
    '<path class="angry pause" d="M34 66v28M42 66v28"/>' +
    '<g class="tremble">' + arrow('main') +
    '<path class="ln core" d="M118 80c0-12 10-20 26-20s26 8 26 20-10 20-26 20-26-8-26-20z"/>' +
    angryEyes(144, 78, 11, 6) +
    zigzag(130, 94, 3, 9, 4) +
    '</g></g>';
}

// ── 줄지 않는 거리: 아킬레우스의 발자국과 거북 등딱지 사이, 끝없이 줄어드는 간격 눈금
function endlessGap() {
  let ticks = '';
  const x0 = 70;
  const span = 112;
  for (let n = 0; n < 10; n++) {
    const x = x0 + span * (1 - 2 ** -n);
    const h = Math.max(3, 18 * 0.78 ** n);
    ticks += `<path class="ln tick" style="--i:${n}" d="M${x.toFixed(2)} 128v${(-h).toFixed(2)}"/>`;
  }
  // 맨발 자국: 넓은 앞꿈치 · 잘록한 발바닥 · 둥근 뒤꿈치 + 발가락 다섯
  const foot = '<path class="ln sole" d="M-1 0c-8 0-12 6-11 14 1 7 4 11 3 17-1 6-3 10 1 14 4 3 10 1 11-6 1-6-2-10 0-16 2-7 5-11 4-16-1-5-4-7-8-7z"/>' +
    '<circle class="ln toe" cx="-9" cy="-5" r="3.2"/><circle class="ln toe" cx="-3" cy="-8" r="2.7"/><circle class="ln toe" cx="3" cy="-8.5" r="2.4"/>' +
    '<circle class="ln toe" cx="8" cy="-6.5" r="2.1"/><circle class="ln toe" cx="12" cy="-3" r="1.8"/>';
  // 등딱지 육각무늬
  const hex = (cx, cy, r) => {
    const p = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i + Math.PI / 6;
      p.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`);
    }
    return `<path class="ln hex" d="M${p.join('L')}z"/>`;
  };
  const shell = hex(236, 86, 14) + hex(212, 98, 12) + hex(260, 98, 12) + hex(224, 66, 10) + hex(250, 66, 10);
  const clip = `gap-shell-${++clipN}`;
  const dome = 'M190 122c0-38 22-62 46-62s46 24 46 62z';
  return '<g class="body">' +
    `<defs><clipPath id="${clip}"><path d="${dome}"/></clipPath></defs>` +
    '<path class="ln ground" d="M6 128H294"/>' +
    `<g class="stride"><g transform="translate(34 66) rotate(8)">${foot}</g><g class="far" transform="translate(16 92) rotate(8) scale(.62)">${foot}</g></g>` +
    ticks +
    '<g class="turtle">' +
    '<path class="ln neck" d="M196 116c-4-1-7-3-9-6"/>' +
    '<ellipse class="ln head-t" cx="181" cy="106" rx="10.5" ry="8"/><path class="ln" d="M173 109c3 1.5 6 1.5 8 0"/>' +
    '<path class="ln leg" d="M200 122v8M276 122v8M214 124v6M262 124v6"/>' +
    `<path class="ln shell" d="${dome}"/>` +
    `<g class="pattern" clip-path="url(#${clip})">${shell}</g>` +
    angryEyes(236, 104, 13, 6) +
    '</g></g>';
}

let clipN = 0;
const DRAW = { 'half-step': halfStep, 'stopped-arrow': stoppedArrow, 'endless-gap': endlessGap };

/** 괴물 id → 그림 id (game/assets/art/<값>.webp, 모두 왼쪽을 본다). millet·place 는 뒤 계획의 새 괴물. */
export const MONSTER_ART = {
  'stopped-arrow': 'mon-stopped-arrow',
  'endless-gap': 'mon-endless-gap',
  'half-step': 'mon-half-step',
  millet: 'mon-millet',
  place: 'mon-place',
  // 2장 시라쿠사(그림은 있다. 능력치·약점은 Task 3). 2장 반걸음은 1장 그림을 다시 쓴다.
  'corner-circle': 'mon-corner-circle',
  'still-scale': 'mon-still-scale',
  'countless-sand': 'mon-countless-sand',
  'unsinking-crown': 'mon-unsinking-crown',
  'half-step-2': 'mon-half-step',
  // 3장 케랄라(그림은 있다)
  'scatter-leaf': 'mon-scatter-leaf',
  'zigzag-wave': 'mon-zigzag-wave',
  'broken-song': 'mon-broken-song',
  'swallow-shadow': 'mon-swallow-shadow',
  'swing-tail': 'mon-swing-tail',
  // 4장 케임브리지·하노버
  'stopped-hand': 'mon-stopped-hand',
  'half-thread': 'mon-half-thread',
  'sealed-letters': 'mon-sealed-letters',
  'peak-goblin': 'mon-peak-goblin',
  'infinitesimal-ghost': 'mon-infinitesimal-ghost',
  // 5장 상트페테르부르크(검은 알 both-sum은 도감에만)
  'endless-decimal': 'mon-endless-decimal',
  'ice-crystal': 'mon-ice-crystal',
  'endless-walk': 'mon-endless-walk',
  'endless-debt': 'mon-endless-debt',
  'nameless-sum': 'mon-nameless-sum',
  'both-sum': 'mon-both-egg',
  // 6장 괴팅겐(보스 그림 이름만 boss- 로 시작)
  'endless-tower': 'mon-endless-tower',
  'seeming-sum': 'mon-seeming-sum',
  'lone-number': 'mon-lone-number',
  'hidden-letter': 'mon-hidden-letter',
  'trusted-sum': 'boss-trusted-sum',
  // 7장 파리(보스 그림 이름만 boss- 로 시작)
  'near-arrow': 'mon-near-arrow',
  blinker: 'mon-blinker',
  'endless-echo': 'mon-endless-echo',
  'closed-door': 'mon-closed-door',
  'near-ghost': 'boss-near-ghost',
  // 8장 괴팅겐 · 리만(보스 그림 이름만 boss- 로 시작)
  'shuffle-hand': 'mon-shuffle-hand',
  'bottomless-pouch': 'mon-bottomless-pouch',
  'tangled-wire': 'mon-tangled-wire',
  'empty-hall': 'mon-empty-hall',
  'swap-sum': 'boss-swap-sum',
  // 9장 베를린(보스 그림 이름만 boss- 로 시작). 아직 안 그려진 그림은 tests/art-pending.mjs — 그동안 아래 코드 SVG가 대신 선다
  'saw-bit': 'mon-saw-bit',
  'smooth-seeming': 'mon-smooth-seeming',
  'barred-door': 'mon-barred-door',
  'dusty-report': 'mon-dusty-report',
  'monster-function': 'boss-monster-function',
  // 10장 할레(보스 그림 이름만 boss- 로 시작)
  'endless-row': 'mon-endless-row',
  'shade-shard': 'mon-shade-shard',
  'dimension-wall': 'mon-dimension-wall',
  'shut-ear': 'mon-shut-ear',
  boundless: 'boss-boundless',
};

/** 코드 SVG 괴물. 모르는 id면 반걸음 모양을 쓴다. */
function drawMonsterSvg(id) {
  const body = (DRAW[id] ?? halfStep)();
  return svg(body, { viewBox: '0 0 300 150', class: `monster m-${id}`, 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid meet' });
}

/** 괴물 그림. 그림이 있으면 <img>, 못 불러오면(404·느린 망) 코드 SVG 로 바꿔 끼운다. */
export function drawMonster(id) {
  const art = MONSTER_ART[id];
  if (!art) return drawMonsterSvg(id);
  const img = el('img', { class: `monster monster-art m-${id}`, src: artUrl(art), alt: '', 'aria-hidden': 'true', decoding: 'async', draggable: 'false' });
  img.addEventListener('error', () => img.replaceWith(drawMonsterSvg(id)), { once: true });
  return img;
}

// 차례 줄의 작은 얼굴(28×28)
const MINI = {
  'half-step': '<rect x="4" y="9" width="10" height="10"/><rect x="14" y="9" width="5" height="10"/><rect x="19" y="9" width="2.5" height="5"/><rect x="21.5" y="9" width="1.25" height="2.5"/>',
  'stopped-arrow': '<path d="M5 14h15M5 14l-2-3M5 14l-2 3M20 10l5 4-5 4z"/><path d="M11 9v10M13.5 9v10"/>',
  'endless-gap': '<path d="M4 20h20M6 20v-5M14 20v-3.5M18 20v-2.5M20 20v-1.5"/><path d="M15 13a6 5 0 0 1 10 0z"/>',
};
function monsterIconSvg(id) {
  return svg(MINI[id] ?? MINI['half-step'], { viewBox: '0 0 28 28', class: 'mini', 'aria-hidden': 'true' });
}

/** 차례 줄의 작은 얼굴: 같은 그림을 작은 원 안에 잘라 보인다. 못 불러오면 선 그림. */
export function monsterIcon(id) {
  const art = MONSTER_ART[id];
  if (!art) return monsterIconSvg(id);
  const img = el('img', { class: 'mini-art', src: artUrl(art), alt: '', 'aria-hidden': 'true', decoding: 'async', draggable: 'false' });
  img.addEventListener('error', () => img.replaceWith(monsterIconSvg(id)), { once: true });
  return img;
}
