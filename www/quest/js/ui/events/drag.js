// 사건 끌기 도우미(설계서 10.13): Pointer Events + setPointerCapture.
// 좌표는 지금 사건 그림판(.art-stage)의 getBoundingClientRect 기준 % — x = 그림 폭 %, y = 그림 높이 %(그림의 % 좌표와 같다).

/** 포인터 위치를 그림판 % 좌표로. w·h = 그림판의 화면 크기(px) */
export function stagePoint(stage, e) {
  const r = stage.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, w: r.width, h: r.height, cx: e.clientX, cy: e.clientY };
}

/**
 * target 위에서 누른 채 움직이는 것을 지켜본다. start(p)·move(p)·end(p, cancelled) — p = stagePoint.
 * 돌려주는 함수를 부르면 지켜보기를 멈춘다.
 */
export function onDrag(target, stage, { start, move, end }) {
  let id = null;
  const down = (e) => {
    if (id != null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    id = e.pointerId;
    try { target.setPointerCapture(id); } catch { /* 이미 놓음 */ }
    e.preventDefault();
    start?.(stagePoint(stage, e), e);
  };
  const mv = (e) => { if (e.pointerId === id) move?.(stagePoint(stage, e), e); };
  const up = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    end?.(stagePoint(stage, e), e.type === 'pointercancel');
  };
  const on = [['pointerdown', down], ['pointermove', mv], ['pointerup', up], ['pointercancel', up]];
  for (const [t, f] of on) target.addEventListener(t, f);
  return () => { for (const [t, f] of on) target.removeEventListener(t, f); id = null; };
}

/** Web Animations를 모아 두고 멈추기·이어 가기·지우기를 한 번에 */
export function animSet() {
  const all = new Set();
  let held = [];
  return {
    add(a) { all.add(a); a.finished.then(() => all.delete(a), () => all.delete(a)); return a; },
    pause() { held = [...all].filter((a) => a.playState === 'running'); held.forEach((a) => a.pause()); },
    resume() { held.forEach((a) => { try { a.play(); } catch { /* 끝남 */ } }); held = []; },
    cancel() { all.forEach((a) => a.cancel()); all.clear(); held = []; },
  };
}
