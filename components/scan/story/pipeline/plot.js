// One dot per sampled person. React owns the count and the sample switch.
export function plot(paint, matched, total) {
  const ctx = paint.getContext('2d');
  if (!ctx) return;
  const clamp = (n) => Math.min(1, Math.max(0, n)),
    reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Arrange people in radial bands around their LinkedIn contact. Keep the opening
  // below the portrait clear so the label never obscures a counted mark.
  const arc = Math.PI * 1.39,
    inner = 134,
    outer = 287;
  function audience([matched, count]) {
    const rows = Math.max(3, Math.round(Math.sqrt(count / 6.1)));
    const points = [],
      spacing = (outer - inner) / (rows - 1);
    const lengths = Array.from({ length: rows }, (_, i) => inner + i * spacing);
    const total = lengths.reduce((sum, r) => sum + r, 0);
    let along = 0;
    for (const r of lengths) {
      along += r;
      const n = Math.round((count * along) / total) - points.length;
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n;
        points.push({ r, u, angle: (u - 0.5) * arc, size: Math.min((arc * r) / n, spacing, 25) });
      }
    }
    points.sort((a, b) => a.angle - b.angle || a.r - b.r);
    return points.map((p, i) => ({ ...p, hot: i < matched }));
  }
  const points = audience([matched, total]);
  let frame = 0,
    currentMotion = 1;
  function ink(progress) {
    const scale = paint.width / 600;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, 600, 518);
    // Sweep from the matched sector, then rest. At every frame each person owns exactly one mark.
    for (const p of points) {
      const depth = (p.r - inner) / (outer - inner);
      const k = clamp(progress * 1.65 - p.u * 0.49 - depth * 0.16);
      const peak = Math.sin(k * Math.PI);
      const r = p.r + peak * 4;
      const x = 300 + r * Math.sin(p.angle),
        y = 294 - r * Math.cos(p.angle);
      const light = Math.max(0, Math.cos(p.angle + 0.64));
      ctx.globalAlpha = p.hot ? 1 : (0.99 - depth * 0.55) * (0.73 + 0.22 * light + 0.05 * peak);
      ctx.fillStyle = p.hot ? (peak > 0.6 ? '#ffa57e' : '#ff704a') : '#f4e2c8';
      const radius = p.size * (p.hot ? 0.398 : 0.337 - depth * 0.08) * (1 + peak * 0.29);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function sizeField() {
    const px = Math.min(3, Math.max(2, devicePixelRatio));
    paint.width = Math.round(paint.getBoundingClientRect().width * px);
    paint.height = Math.round((paint.width * 518) / 600);
    ink(currentMotion);
  }

  const started = performance.now();
  function sweep(now) {
    currentMotion = reduced.matches ? 1 : clamp((now - started) / 890);
    ink(currentMotion);
    if (currentMotion < 1) frame = requestAnimationFrame(sweep);
  }
  sizeField();
  if (!reduced.matches) frame = requestAnimationFrame(sweep);
  const size = new ResizeObserver(sizeField);
  size.observe(paint);
  return () => {
    cancelAnimationFrame(frame);
    size.disconnect();
  };
}
