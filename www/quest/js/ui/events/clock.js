// 멈출 수 있는 타이머(사건용): 탭이 가려지면 pause() — 남은 시간을 기억했다가 resume()에서 이어 간다.
// 시험에서는 now·setTimeout·clearTimeout을 넣어 가짜 시간으로 돌린다.
export function createClock({ now = () => performance.now(), setTimeout: st = globalThis.setTimeout, clearTimeout: ct = globalThis.clearTimeout } = {}) {
  const jobs = new Set(); // {fn, left, start, id}
  let paused = false;

  function arm(job) {
    job.start = now();
    job.id = st(() => { jobs.delete(job); job.fn(); }, Math.max(0, job.left));
  }

  return {
    after(ms, fn) {
      const job = { fn, left: ms, start: 0, id: null };
      jobs.add(job);
      if (!paused) arm(job);
      return () => { ct(job.id); jobs.delete(job); };
    },
    pause() {
      if (paused) return;
      paused = true;
      const t = now();
      for (const job of jobs) { ct(job.id); job.id = null; job.left -= t - job.start; }
    },
    resume() {
      if (!paused) return;
      paused = false;
      for (const job of jobs) arm(job);
    },
    clear() {
      for (const job of jobs) ct(job.id);
      jobs.clear();
    },
    get paused() { return paused; },
  };
}
