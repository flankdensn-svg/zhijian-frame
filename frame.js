// Coordinates are in final output pixels. Preview and downloads share this renderer.
(function (root) {
  'use strict';
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const defaults = () => ({
    mode: 'fit',
    margin: 6,
    shadow: true,
    background: '#ffffff',
    x: 0.5,
    y: 0.5,
    zoom: 1,
  });
  function size(ratio, width) {
    const [a, b] = ratio.split(':').map(Number);
    if (![a, b, width].every((v) => Number.isFinite(v) && v > 0)) throw Error('画布参数无效');
    const w = clamp(Math.round(width), 320, Math.min(2560, Math.floor((4096 * a) / b)));
    return { w, h: Math.round((w * b) / a) };
  }
  function plan(src, out, s) {
    if (![src.w, src.h, out.w, out.h].every((v) => v > 0 && isFinite(v))) throw Error('图片尺寸无效');
    const m = Math.round((Math.min(out.w, out.h) * clamp(s.margin, 0, 30)) / 100);
    const w = out.w - 2 * m,
      h = out.h - 2 * m;
    const crop = s.mode === 'crop';
    const k = crop
      ? Math.max(w / src.w, h / src.h) * clamp(s.zoom, 1, 3)
      : Math.min(w / src.w, h / src.h);
    const dw = src.w * k,
      dh = src.h * k;
    const dx = m + (w - dw) * (crop ? clamp(s.x) : 0.5),
      dy = m + (h - dh) * (crop ? clamp(s.y) : 0.5);
    return {
      m,
      w,
      h,
      dw,
      dh,
      dx,
      dy,
      remaining: crop ? Math.min(w / dw, 1) * Math.min(h / dh, 1) : 1,
      crop,
    };
  }
  function tint(canvas, make) {
    const sample = make(16, 16),
      ctx = sample.getContext('2d');
    ctx.drawImage(canvas, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    const rgb = [0, 0, 0];
    let n = 0;
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        if (Math.min(x, 15 - x, y, 15 - y) > 1) continue;
        const p = (y * 16 + x) * 4,
          alpha = data[p + 3] / 255;
        for (let i = 0; i < 3; i++) rgb[i] += data[p + i] * alpha;
        n += alpha;
      }
    return (
      '#' +
      rgb
        .map((v) =>
          Math.round(n ? 245 * 0.72 + (v / n) * 0.28 : 247)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }
  function draw(canvas, source, item, out, s) {
    const p = plan(item, out, s),
      c = canvas.getContext('2d');
    c.save();
    c.scale(canvas.width / out.w, canvas.height / out.h);
    c.fillStyle = s.background === 'auto' ? item.tint : s.background;
    c.fillRect(0, 0, out.w, out.h);
    const [x, y, w, h] = p.crop ? [p.m, p.m, p.w, p.h] : [p.dx, p.dy, p.dw, p.dh];
    if (s.shadow) {
      c.save();
      c.shadowColor = 'rgba(20,26,21,.26)';
      c.shadowBlur = canvas.width * 0.026;
      c.shadowOffsetY = canvas.width * 0.011;
      c.fillRect(x, y, w, h);
      c.restore();
    }
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(source, p.dx, p.dy, p.dw, p.dh);
    c.restore();
    return p;
  }
  function drag(s, p, dx, dy) {
    if (!p.crop) return s;
    return {
      ...s,
      x: p.dw > p.w + 0.001 ? clamp(s.x - dx / (p.dw - p.w)) : 0.5,
      y: p.dh > p.h + 0.001 ? clamp(s.y - dy / (p.dh - p.h)) : 0.5,
    };
  }
  const api = { defaults, plan, size, tint, draw, drag, clamp };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Frame = api;
})(globalThis);
