// 시간 지도: 어두운 바탕 위 금색 점선 길로 15칸을 시대 순(나선)으로 잇는다.
// 'p' 길(실제 사제·영향 관계)은 금색 관계선, 'thread' 길(이야기 순서)은 점선.
// params: {focus?: nodeId}
import { el, svg } from './dom.js';
import { plain } from './plain.js';
import { MAP } from '../data/map.js';
import { PEOPLE_Q, portrait } from '../data/people.js';
import { UI, fill } from '../data/ui-text.js';
import { saveSlot } from '../state.js';
import { nodeOpen, nodeGlow } from '../rules/map-open.js';
import { endingSeen } from '../rules/ending.js';
import { artUrl } from './art.js';
import { prefetchFirstCity } from './prefetch.js';

// 지도 판에서 보이는 부분(1000×1000 판 중 칸이 있는 곳)
const VB = { x: 190, y: 130, w: 760, h: 830 };
const CENTER = { x: 572, y: 548 };
// 결말 뒤 작은 반걸음 빛의 자리(판 좌표): 이야기 줄의 마지막 칸(르베그 664,917) 너머, 나선이 이어질 빈 곳
const STEP = { x: 548, y: 902 };

const byId = Object.fromEntries(MAP.nodes.map((n) => [n.id, n]));
const nodeName = (n) => n.name ?? PEOPLE_Q[n.person]?.ko ?? n.id;
// 지도 위 이름표·읽기 이름: 같은 이름의 칸이 둘일 때(6장 괴팅겐·8장 괴팅겐) 자료의 label로 가린다. 카드 제목은 nodeName 그대로
const mapLabel = (n) => n.label ?? nodeName(n);
// 징검다리 이름표는 성(이름의 마지막 낱말)만 — 점이 촘촘한 곳이라 '아이작 배로'처럼 길면 이웃 점에 닿는다(읽기 이름은 mapLabel 그대로)
const stoneLabel = (n) => n.label ?? nodeName(n).split(' ').pop();
const f1 = (v) => Math.round(v * 10) / 10;
// 징검다리 장면을 보고 지도로 돌아올 때 비출 칸: 그 장면을 보아야 열리는 다음 칸(없으면 장면의 도시).
// 2장 에우독소스 → 시라쿠사, 4장 카발리에리 → 페르마 → 배로 → 케임브리지·하노버.
const nextOf = (n) => MAP.nodes.find((m) => m.openWhen?.includes(n.scene.id))?.id ?? n.scene.city;

// 시대 순 칸을 부드러운 곡선(Catmull-Rom → 베지어)으로 잇는 구간들
function chainSegments() {
  const pts = MAP.nodes;
  const segs = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const p0 = pts[k - 1] ?? pts[k];
    const p1 = pts[k];
    const p2 = pts[k + 1];
    const p3 = pts[k + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    const edge = MAP.edges.find(([a, b]) => (a === p1.id && b === p2.id) || (a === p2.id && b === p1.id));
    segs.push({ a: p1.id, b: p2.id, d: `M${p1.x} ${p1.y} C${f1(c1.x)} ${f1(c1.y)} ${f1(c2.x)} ${f1(c2.y)} ${p2.x} ${p2.y}`, edge });
  }
  return segs;
}

// 안쪽(옛날)으로 감겨 들어가는 희미한 나선 — '시간의 나선' 배경
function spiralPath() {
  const out = [];
  for (let t = 0; t <= 4.4 * Math.PI; t += 0.08) {
    const r = 18 + 34 * t;
    out.push(`${f1(CENTER.x + r * Math.cos(t + 2.1))} ${f1(CENTER.y + r * Math.sin(t + 2.1))}`);
  }
  return `M${out.join(' L')}`;
}

function board(isOpen) {
  const chain = chainSegments();
  const onChain = new Set(chain.map((s) => s.edge).filter(Boolean));
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const side = MAP.edges.filter((e) => !onChain.has(e)).map(([a, b, , desc]) => {
    const A = byId[a]; const B = byId[b];
    const mx = (A.x + B.x) / 2; const my = (A.y + B.y) / 2;
    // 가운데 쪽으로 살짝 휜 호
    const cx = mx + (CENTER.x - mx) * 0.25; const cy = my + (CENTER.y - my) * 0.25;
    return `<path class="m-rel side" d="M${A.x} ${A.y} Q${f1(cx)} ${f1(cy)} ${B.x} ${B.y}"><title>${esc(desc)}</title></path>`;
  }).join('');
  const main = chain.map((s) => {
    const rel = s.edge?.[4] === 'p';
    const lit = isOpen(byId[s.a]) && isOpen(byId[s.b]);
    const title = s.edge ? `<title>${esc(s.edge[3])}</title>` : '';
    return `<path class="${rel ? 'm-rel' : 'm-thread'}${lit ? ' lit' : ''}" d="${s.d}">${title}</path>`;
  }).join('');
  const rings = [150, 260, 370].map((r) => `<circle class="m-ring" cx="${CENTER.x}" cy="${CENTER.y}" r="${r}"/>`).join('');
  return svg(
    `<defs><radialGradient id="mglow"><stop offset="0" stop-color="currentColor" stop-opacity=".18"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
     <circle class="m-glow" cx="${CENTER.x}" cy="${CENTER.y}" r="420" fill="url(#mglow)"/>
     ${rings}<path class="m-spiral" d="${spiralPath()}"/>${side}${main}`,
    { class: 'map-board', viewBox: `${VB.x} ${VB.y} ${VB.w} ${VB.h}`, 'aria-hidden': 'true', fill: 'none' },
  );
}

export function mount(root, ctx) {
  const { go } = ctx;
  if (ctx.state) {
    ctx.state = { ...ctx.state, place: { ...ctx.state.place, at: 'map' } };
    if (ctx.slot != null) saveSlot(ctx.slot, ctx.state, ctx.storage);
  }

  const isOpen = (n) => nodeOpen(ctx.state, n);
  const isGlow = (n) => !isOpen(n) && nodeGlow(ctx.state, n); // 아직 못 들어가지만 다음 판을 알리며 빛나는 점
  const seenScene = (id) => (Array.isArray(ctx.state?.flags?.seen) ? ctx.state.flags.seen : []).includes(id);
  const nodesBox = el('div', { class: 'map-nodes' });
  const mapBox = el('div', { class: 'map-box' }, board(isOpen), nodesBox);
  const card = el('div', { class: 'map-card', 'aria-live': 'polite' });
  // 결말(dawn-library)을 본 저장: 머리에 '끝 화면 다시 보기', 지도 맨 끝(르베그 칸 너머)에 작은 금빛 반걸음(그린 그림 fx-small-step).
  // 모든 칸이 열린 것은 자료(map.js openWhen — 결말 사슬 안의 장면들)가 맡는다.
  const ended = endingSeen(ctx.state);
  const replay = ended ? el('button', { class: 'btn ghost map-replay', type: 'button', text: UI.map.replayEnding }) : null;
  replay?.addEventListener('click', () => go('ending', { back: 'map' }));
  const head = el('header', { class: 'map-head' },
    el('h1', { text: UI.map.title }),
    el('p', { text: UI.map.thread[MAP.thread] ?? '' }),
    replay);
  const stage = el('section', { class: 'stage map' }, head, el('div', { class: 'map-area' }, mapBox), card);
  if (ended) {
    const step = el('img', { class: 'map-step', src: artUrl('fx-small-step'), alt: '', 'aria-hidden': 'true', decoding: 'async', draggable: 'false',
      style: `left:${f1(((STEP.x - VB.x) / VB.w) * 100)}%;top:${f1(((STEP.y - VB.y) / VB.h) * 100)}%` });
    mapBox.append(step);
  }
  root.append(stage);

  const buttons = {};
  for (const n of MAP.nodes) {
    const open = isOpen(n);
    const glow = isGlow(n);
    // 점검 F4: 열렸지만 아직 들르지 않은 징검다리(장면이 있는 칸 — 1장 뒤 에우독소스, 4장 카발리에리·페르마·배로)는
    // 다음 갈 곳이므로 도시처럼 이름표를 단다(이름표 없는 작은 점이라 지도에서 어디인지 몰랐다)
    const nextStone = n.kind === 'stone' && open && !!n.scene && !seenScene(n.scene.id);
    // 이름표 쪽: 자료에 lab('l' = 점에서 오른쪽으로, 'r' = 점에서 왼쪽으로, 'u' = 점 위에서 오른쪽으로)이 있으면 그대로, 없으면 판 가장자리 쪽만 안으로 붙인다
    const edge = n.lab ? ` lab-${n.lab}` : n.x < 330 ? ' lab-l' : n.x > 820 ? ' lab-r' : '';
    const b = el('button', {
      class: `node ${n.kind}${open ? ' open' : ''}${glow ? ' glow' : ''}${nextStone ? ' next-stone' : ''}${edge}`, type: 'button', 'data-open': String(open), 'data-glow': String(glow), 'data-node': n.id,
      'aria-label': mapLabel(n),
      style: `left:${f1(((n.x - VB.x) / VB.w) * 100)}%;top:${f1(((n.y - VB.y) / VB.h) * 100)}%`,
    }, el('span', { class: 'dot', 'aria-hidden': 'true' }), n.kind === 'city' || nextStone ? el('span', { class: 'nlabel', 'aria-hidden': 'true', text: nextStone ? stoneLabel(n) : mapLabel(n) }) : null);
    b.addEventListener('click', () => select(n.id));
    buttons[n.id] = b;
    nodesBox.append(b);
  }

  function select(id) {
    const n = byId[id];
    for (const [k, b] of Object.entries(buttons)) b.classList.toggle('sel', k === id);
    const who = PEOPLE_Q[n.person];
    const open = isOpen(n);
    const glow = isGlow(n);
    const stone = n.kind === 'stone';
    const enter = el('button', { class: 'btn primary', type: 'button', text: stone ? UI.map.stoneEnter : UI.map.enter });
    enter.disabled = !open;
    enter.addEventListener('click', () => {
      if (stone && n.scene) go('talk', { scene: n.scene.id, city: n.scene.city, art: n.scene.art, then: { screen: 'map', params: { focus: nextOf(n) } } });
      else if (stone && n.with) go('city', { city: n.with }); // 도시 안에서 함께 만나는 사람의 칸(라이프니츠)은 그 도시로
      else if (!stone) go('city', { city: n.id });
    });
    const sub = [n.era, n.kind === 'city' ? who?.ko : UI.map.stone].filter(Boolean).join(' · ');
    const status = open ? null : el('p', { class: 'lock', text: (glow ? UI.map.teasers[n.id] : null) ?? (n.with ? fill(UI.map.withCity, { c: byId[n.with].name }) : UI.map.locked) });
    card.replaceChildren(
      el('div', { class: 'card-top' },
        el('img', { class: `card-face${open ? '' : ' dim'}`, src: portrait(n.person, 320), alt: fill(UI.menus.portraitAlt, { n: who?.ko ?? nodeName(n) }), width: '56', height: '56', decoding: 'async' }),
        el('div', { class: 'card-title' }, el('b', { text: nodeName(n) }), el('em', { text: sub }))),
      el('p', { class: 'card-line', text: plain(who?.s) }),
      ...(status ? [status] : []),
      enter);
  }

  // 장 끝에서 오면 그 장이 비추라는 곳(focus). 아니면(껐다가 「이어 하기」로 지도에 오면) 가장 앞선 열린 칸 — 지금 장의 도시나
  // 아직 안 본 징검다리 — 을 비춘다: 지난 도시에 카드가 열려 있으면 새로 열린 도시가 다녀온 도시들 사이에 묻혀 안 보였다(점검 6장 걷기, 2026-11-30)
  const frontier = [...MAP.nodes].reverse().find((n) => isOpen(n) && (n.kind === 'city' || (n.scene && !seenScene(n.scene.id))))?.id;
  select(byId[ctx.params?.focus] ? ctx.params.focus : frontier ?? (byId[ctx.state?.place?.city] ? ctx.state.place.city : 'elea'));
  // 점검 F8: 아직 엘레아에 들어가 보지 않았으면(인트로를 건너뛴 경우 포함) 지도를 보는 동안 1장 첫 장면 그림을 미리 받는다(한 번만)
  let pre = null;
  if (!seenScene('arrive')) pre = setTimeout(() => { prefetchFirstCity(); }, 800);
  return () => { clearTimeout(pre); stage.remove(); };
}
