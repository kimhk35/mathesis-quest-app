// 도시 인장 자리 맞추기(점검 F9): 좁은 폰 화면에서는 3:2 그림의 가로 28~80%만 보여(quest.css .art-stage),
// 그림 가장자리 가까운 인장이 화면 밖으로 잘리거나 긴 이름표가 옆 인장·이름표를 덮는다.
// 그려 놓은 뒤 실제 크기를 재서 ① 인장은 화면 안(여백 MARGIN)으로 최소한만 옮기고
// ② 이름표는 자료가 고른 방향(아래·위 up, 오른쪽 side-r, 왼쪽 side-l)을 먼저, 안 되면 다른 방향으로 뒤집어
// 화면 밖으로 나가지 않고 다른 인장·이름표·머리줄·아래 메뉴·소리 단추에 닿지 않는 자리를 고른다.
// 고를 자리가 모두 막혀 있을 때만 단추 전체를 옆으로 조금 민다(옮긴 거리만큼 감점 — 인장은 그림 속 건물 위에 남게).
// 넓은 화면(pc)에서 자료의 자리가 이미 맞으면 아무것도 바꾸지 않는다.

const MARGIN = 6; // 화면 가장자리와 띄울 거리(px)
const VERT = ['down', 'up'];
const SIDE = ['c', 'r', 'l'];

const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const moved = (r, dx, dy = 0) => ({ left: r.left + dx, right: r.right + dx, top: r.top + dy, bottom: r.bottom + dy });
const box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };

/** 자료가 정한 처음 방향(data-fit-pref = 'down-c' 등)을 단추에 적어 둔다. */
function prefOf(b) {
  if (!b.dataset.fitPref) {
    const v = b.classList.contains('up') ? 'up' : 'down';
    const s = b.classList.contains('side-r') ? 'r' : b.classList.contains('side-l') ? 'l' : 'c';
    b.dataset.fitPref = `${v}-${s}`;
  }
  return b.dataset.fitPref;
}

function setDir(b, dir) {
  const [v, s, w] = dir.split('-');
  b.classList.toggle('wrap', w === 'w');
  b.classList.toggle('up', v === 'up');
  b.classList.toggle('side-r', s === 'r');
  b.classList.toggle('side-l', s === 'l');
}

/**
 * 도시 화면의 인장 단추(.place)들을 화면 안·서로 겹치지 않게 놓는다.
 * @param {HTMLElement} stage 도시 화면(.stage.city) — 화면 경계
 * @param {HTMLElement[]} buttons 인장 단추들(먼저 온 것이 먼저 좋은 자리를 고른다 — 본 이야기 장소를 앞에)
 */
export function fitPlaces(stage, buttons) {
  if (!stage.isConnected || !buttons.length) return;
  const view = box(stage);
  if (view.right - view.left < 1) return;
  const L = view.left + MARGIN, R = view.right - MARGIN, T = view.top + MARGIN, B = view.bottom - MARGIN;
  // 이름표가 닿으면 안 되는 화면 부품: 머리줄·아래 메뉴·소리·밝기 단추(보이는 것만)
  const chrome = [...stage.querySelectorAll(':scope > .hud, :scope > .dock'), ...document.querySelectorAll('body > .snd')]
    .filter((e) => e.checkVisibility?.() ?? true).map(box);

  // ① 자료 그대로 되돌린 뒤, 인장만 화면 안으로(가로·세로) — 인장끼리의 자리는 그림을 따른다.
  const items = buttons.map((b) => {
    setDir(b, prefOf(b));
    b.style.translate = '';
    const s = box(b.querySelector('.seal'));
    const dx = s.left < L ? L - s.left : s.right > R ? R - s.right : 0;
    const dy = s.top < T ? T - s.top : s.bottom > B ? B - s.bottom : 0;
    return { b, dx, dy, seal: moved(s, dx, dy) };
  });

  // ② 이름표 방향 고르기
  const placed = []; // { label, button }
  for (const it of items) {
    const pref = prefOf(it.b);
    // 고르는 차례: 자료의 방향 → 같은 위아래에서 옆만 바꾸기 → 위아래 뒤집기(자료의 옆 방향부터)
    const [pv, ps] = pref.split('-');
    const ov = VERT.find((v) => v !== pv);
    const one = [pref, ...SIDE.filter((s) => s !== ps).map((s) => `${pv}-${s}`), `${ov}-${ps}`, ...SIDE.filter((s) => s !== ps).map((s) => `${ov}-${s}`)];
    // 그래도 막히면 긴 이름표를 두 줄로 접어 본다(-w: '울즈소프 농가 / · 본 이야기')
    const order = [...one, ...one.map((d) => `${d}-w`)];
    let best = null;
    order.forEach((dir, rank) => {
      setDir(it.b, dir);
      it.b.style.translate = `${it.dx}px ${it.dy}px`;
      const lab = box(it.b.querySelector('.label'));
      const btn = box(it.b);
      // 이름표가 화면 밖이면 단추째 옆으로 민다 — 단, 인장은 화면 안에 남는 만큼만
      let push = lab.left < L ? L - lab.left : lab.right > R ? R - lab.right : 0;
      push = Math.max(L - it.seal.left, Math.min(R - it.seal.right, push));
      const label = moved(lab, push);
      const button = moved(btn, push);
      const seal = moved(it.seal, push);
      let bad = 0;
      if (label.left < L - 0.5 || label.right > R + 0.5 || label.top < T || label.bottom > B) bad += 1;
      for (const o of items) if (o !== it && hit(button, o.seal)) bad += 1; // 이 단추(이름표·빈 칸)가 다른 인장을 덮으면 그 인장을 못 누른다
      for (const p of placed) {
        if (hit(label, p.label)) bad += 1;
        if (hit(seal, p.button)) bad += 1;
      }
      for (const c of chrome) if (hit(label, c) || hit(seal, c)) bad += 1;
      const score = bad * 1000 + Math.abs(push) * 2 + rank * 6;
      if (!best || score < best.score) best = { score, dir, push, label, button };
    });
    setDir(it.b, best.dir);
    it.dx += best.push;
    it.seal = moved(it.seal, best.push);
    it.b.style.translate = it.dx || it.dy ? `${it.dx}px ${it.dy}px` : '';
    it.b.dataset.fit = best.dir === prefOf(it.b) && !it.dx && !it.dy ? '' : best.dir; // 시험·점검용 표시(빈 값 = 자료 그대로)
    placed.push({ label: best.label, button: best.button });
  }
}
