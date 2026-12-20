// Shared motion helpers. Each effect ends in its final state and does nothing under reduced motion.
const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  inOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
};

// Tween the number shown in an element. The final value is always written, even when motion is off.
function countTo(el, to, {from = null, duration = 900, decimals = null, prefix = '', suffix = '', delay = 0} = {}) {
  if (!el) return;
  const start = from ?? (parseFloat(el.dataset.value) || 0);
  const places = decimals ?? ((String(to).split('.')[1] || '').length);
  const show = v => el.textContent = prefix + v.toFixed(places) + suffix;
  el.dataset.value = to;
  cancelAnimationFrame(el._countFrame);
  clearTimeout(el._countDelay);
  if (motionOff() || duration <= 0) { show(to); return; }
  if (delay) show(start);
  const run = () => {
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / duration);
      show(start + (to - start) * ease.out(p));
      if (p < 1) el._countFrame = requestAnimationFrame(step);
    };
    el._countFrame = requestAnimationFrame(step);
  };
  if (delay) el._countDelay = setTimeout(run, delay); else run();
}

// A transparent canvas over a square board. Changed cells flash and ring as an update sweeps down.
function cellFX(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cell-fx';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  let items = [], frame = 0, sweepAt = -1, dim = 9, sweepMs = 560;
  function fit() {
    const px = Math.round((host.clientWidth || 300) * Math.min(2, devicePixelRatio || 1));
    if (canvas.width !== px) canvas.width = canvas.height = px;
    return px;
  }
  function draw(now) {
    const px = fit(), g = canvas.getContext('2d'), u = px / dim;
    g.clearRect(0, 0, px, px);
    let alive = false;
    if (sweepAt >= 0) {
      const p = (now - sweepAt) / sweepMs;
      if (p < 1) {
        alive = true;
        const y = ease.inOut(p) * (px + u * 2) - u;
        const band = Math.max(u * 1.4, px * .12);
        const grad = g.createLinearGradient(0, y - band, 0, y + 2);
        grad.addColorStop(0, 'rgba(70,120,255,0)');
        grad.addColorStop(.85, 'rgba(70,120,255,.13)');
        grad.addColorStop(1, 'rgba(120,160,255,.42)');
        g.fillStyle = grad;
        g.fillRect(0, y - band, px, band + 2);
      } else sweepAt = -1;
    }
    for (const it of items) {
      const p = (now - it.t0) / it.dur;
      if (p < 0) { alive = true; continue; }
      if (p >= 1) continue;
      alive = true;
      const x = (it.i % dim) * u, y = Math.floor(it.i / dim) * u;
      g.globalAlpha = Math.pow(1 - p, 1.6) * (dim > 9 ? .7 : .5);
      g.fillStyle = it.color;
      g.fillRect(x, y, u, u);
      const grow = ease.out(p) * u * (dim > 9 ? .9 : .42);
      g.globalAlpha = (1 - p) * (dim > 9 ? .75 : 1);
      g.strokeStyle = it.color;
      g.lineWidth = Math.max(1.2, u * (dim > 9 ? .14 : .07));
      g.strokeRect(x - grow, y - grow, u + grow * 2, u + grow * 2);
      g.globalAlpha = 1;
    }
    items = items.filter(it => now - it.t0 < it.dur);
    if (alive) frame = requestAnimationFrame(draw);
    else { g.clearRect(0, 0, px, px); frame = 0; }
  }
  return {
    play(n, cells, {sweep = true, duration = 560} = {}) {
      if (motionOff() || !host.isConnected) return;
      dim = n; sweepMs = duration;
      const now = performance.now();
      for (const cell of cells) {
        const row = Math.floor(cell.i / n);
        items.push({i: cell.i, color: cell.color, t0: now + (sweep ? (row + .5) / n * duration * .9 : 0), dur: n > 9 ? 900 : 780});
      }
      if (sweep) sweepAt = now;
      if (!frame) frame = requestAnimationFrame(draw);
    },
    clear() { items = []; sweepAt = -1; }
  };
}
const FX_FIX = '#19b386', FX_LOSS = '#f2603f';
