'use strict';
const $ = (id) => document.getElementById(id);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));
const IO = PhotoIO,
  F = Frame;
const ui = {
  busy: '正在处理，请稍候',
  empty: '请先添加照片',
  individual: '已单独设置，整批修改不会覆盖',
  pending: '下次样式调整将仅用于这张照片',
  hint: '拖动画面调整构图',
  fail: '处理失败，请减少照片或缩小尺寸',
  add: '导入照片将替换示例',
  local: '照片只在本地处理',
};
let items = [],
  index = 0,
  ratio = '3:4',
  batch = F.defaults(),
  scope = 'batch',
  samples = false,
  busy = false;
let currentPlan, moveState, timer;
const current = () => items[index];
const styleOf = (it) => it?.own || batch;
const output = () =>
  F.size(ratio, Number($('width').value === 'custom' ? $('customW').value : $('width').value) || 1080);
const set = (el, active) => el.setAttribute('aria-pressed', String(active));
function message(text, hold = false) {
  clearTimeout(timer);
  $('toast').hidden = !text;
  $('toast').textContent = text;
  if (!hold) timer = setTimeout(() => ($('toast').hidden = true), 4800);
}
function lock(b) {
  busy = b;
  document.querySelector('main').inert = b;
  $('export').disabled = b || !items.length;
  $('help').disabled = b;
}
function paint() {
  const item = current(),
    out = output(),
    cv = $('photo');
  $('outSize').textContent = out.w + ' × ' + out.h + ' px';
  if (!item) return;
  const s = styleOf(item),
    box = $('canvasBox').getBoundingClientRect();
  const aspect = out.w / out.h;
  const w = Math.min(box.width, box.height * aspect);
  const scale = Math.min(1, (Math.max(1, w) * (window.devicePixelRatio || 1)) / out.w);
  cv.style.width = w + 'px';
  cv.style.height = w / aspect + 'px';
  cv.width = Math.max(1, Math.round(out.w * scale));
  cv.height = Math.max(1, Math.round(out.h * scale));
  cv.classList.toggle('crop', s.mode === 'crop');
  currentPlan = F.draw(cv, item.small, item, out, s);
  $('hint').textContent = currentPlan.crop
    ? ui.hint + ' · 保留 ' + Math.round(100 * currentPlan.remaining) + '%'
    : '保留完整画面';
}
function sync() {
  const it = current(),
    s = styleOf(it),
    valid = !!it;
  $('empty').hidden = valid;
  for (const n of [
    'stage',
    'remove',
    'single',
    'clear',
    'tag',
    'photoName',
    'sourceSize',
    'page',
    'hint',
  ])
    $(n).hidden = !valid;
  $('stylePanel').inert = !valid;
  $('export').disabled = !valid || busy;
  $('prev').disabled = $('next').disabled = items.length < 2;
  $('exportText').textContent = items.length > 1 ? '导出全部 (' + items.length + ')' : '导出照片';
  $('note').textContent = samples ? ui.add : ui.local;
  $('count').textContent = items.length + ' / ' + IO.limit.count;
  if (it) {
    $('photoName').textContent = it.name;
    $('sourceSize').textContent = it.w + ' × ' + it.h;
    $('page').textContent =
      String(index + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
    $('tag').textContent = it.own ? '独立' : samples ? '示例' : '整批';
    $('tag').classList.toggle('special', !!it.own);
  }
  $$('.thumb').forEach((el, i) => {
    set(el, i === index);
    el.querySelector('i').hidden = !items[i].own;
  });
  $$('[data-ratio]').forEach((el) => set(el, el.dataset.ratio === ratio));
  $$('[data-scope]').forEach((el) => set(el, el.dataset.scope === scope));
  const count = items.filter((o) => !o.own).length;
  $('scopeHint').textContent = it?.own
    ? ui.individual
    : scope === 'one'
      ? ui.pending
      : '调整将应用到 ' + count + ' 张照片，单独设置的除外';
  $('unlock').hidden = !it?.own;
  $$('[data-mode]').forEach((el) => set(el, el.dataset.mode === s.mode));
  $('margin').value = s.margin;
  $('marginVal').textContent = s.margin + '%';
  $('zoomWrap').hidden = s.mode !== 'crop';
  $('zoom').value = Math.round(s.zoom * 100);
  $('zoomVal').textContent = $('zoom').value + '%';
  $('shadow').checked = s.shadow;
  const opts = $$('[data-color]');
  opts.forEach((el) => set(el, el.dataset.color === s.background));
  const col = s.background === 'auto' ? it?.tint || '#ffffff' : s.background;
  $('custom').value = col;
  $('hex').textContent = col.toUpperCase();
  $('custom').parentElement.classList.toggle(
    'active',
    !opts.some((el) => el.dataset.color === s.background),
  );
  paint();
}
function select(to) {
  if (!items.length) return;
  index = (to + items.length) % items.length;
  scope = current().own ? 'one' : 'batch';
  sync();
  const strip = $('strip'),
    target = strip.children[index];
  if (target) {
    const r = target.getBoundingClientRect(),
      p = strip.getBoundingClientRect();
    if (r.right > p.right) strip.scrollLeft += r.right - p.right + 4;
    if (r.left < p.left) strip.scrollLeft -= p.left - r.left + 4;
  }
}
function list(to = 0) {
  $('strip').replaceChildren();
  items.forEach((it, i) => {
    const b = document.createElement('button'),
      badge = document.createElement('span');
    b.className = 'thumb';
    b.title = it.name;
    b.setAttribute('aria-label', '第 ' + (i + 1) + ' 张 ' + it.name);
    b.onclick = () => select(i);
    badge.textContent = String(i + 1).padStart(2, '0');
    b.append(it.small, badge, document.createElement('i'));
    $('strip').append(b);
  });
  if (items.length) select(to);
  else {
    index = 0;
    scope = 'batch';
    samples = false;
    $('photo').width = 1;
    sync();
  }
}
function example() {
  samples = true;
  items = Samples.names.map((name, i) => {
    const small = Samples.landscape(i, IO.surface);
    return {
      small,
      w: small.width,
      h: small.height,
      name: name + '.png',
      tint: F.tint(small, IO.surface),
    };
  });
  list();
}
async function add(files) {
  if (!files.length || busy) return;
  lock(true);
  const base = samples ? [] : items.slice(),
    start = base.length,
    errors = [];
  let sum = base.reduce((n, it) => n + it.blob.size, 0);
  try {
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (base.length >= IO.limit.count || i >= IO.limit.count * 2) {
        errors.push('单批最多 24 张，请分批选择（其余 ' + (files.length - i) + ' 张未加载）');
        break;
      }
      message('正在读入 ' + (i + 1) + ' / ' + files.length, true);
      try {
        if (sum + f.size > IO.limit.total) throw Error('整批最多 130 MB，请分批导入');
        const it = await IO.prepare(f);
        it.tint = F.tint(it.small, IO.surface);
        base.push(it);
        sum += f.size;
      } catch (e) {
        errors.push(f.name.slice(0, 40) + ' · ' + e.message);
      }
    }
    if (base.length > start) {
      samples = false;
      items = base;
      list(start);
    }
    message(
      errors.length
        ? errors.slice(0, 2).join('；') + (errors.length > 2 ? ' 等 ' + errors.length + ' 条提醒' : '')
        : '已添加 ' + (base.length - start) + ' 张照片',
    );
  } catch (e) {
    message(e.message || ui.fail);
  } finally {
    lock(false);
  }
}
function apply(changes) {
  if (!current()) return;
  if (scope === 'one') current().own = { ...styleOf(current()), ...changes };
  else batch = { ...batch, ...changes };
  sync();
}
// The remaining controls work entirely in memory.
function updateSize() {
  const custom = $('width').value === 'custom';
  $('customW').hidden = !custom;
  const dims = output();
  if (custom) $('customW').value = dims.w;
  sync();
}
for (const r of ['3:4', '1:1', '4:5', '9:16', '16:9']) {
  const [w, h] = r.split(':').map(Number),
    scale = 24 / Math.max(w, h);
  const b = document.createElement('button'),
    s = document.createElement('span'),
    shape = document.createElement('i');
  s.className = 'shape';
  shape.style.width = w * scale + 'px';
  shape.style.height = h * scale + 'px';
  s.append(shape);
  b.append(s, r);
  b.dataset.ratio = r;
  b.onclick = () => {
    ratio = r;
    updateSize();
  };
  $('ratios').append(b);
}
$('width').onchange = updateSize;
$('customW').onchange = updateSize;
$$('[data-scope]').forEach(
  (el) =>
    (el.onclick = () => {
      if (el.dataset.scope === 'batch' && current()?.own) {
        const i = items.findIndex((o) => !o.own);
        if (i === -1) {
          message('每张都有独立设置。先点「跟随整批」让当前照片恢复联动');
          return;
        }
        select(i);
        message('已切换到跟随整批的照片，独立样式保持不变');
        return;
      }
      scope = el.dataset.scope;
      sync();
    }),
);
$('unlock').onclick = () => {
  delete current().own;
  scope = 'batch';
  sync();
};
$('reset').onclick = () => {
  apply(F.defaults());
  message(scope === 'one' ? '这张已恢复初始样式' : '已恢复整批默认样式，保留单张设置');
};
$$('[data-mode]').forEach((el) => (el.onclick = () => apply({ mode: el.dataset.mode })));
$('margin').oninput = (e) => apply({ margin: +e.target.value });
$('zoom').oninput = (e) => apply({ zoom: e.target.value / 100 });
$('shadow').onchange = (e) => apply({ shadow: e.target.checked });
$$('[data-color]').forEach((el) => {
  if (el.dataset.color !== 'auto') el.style.background = el.dataset.color;
  el.onclick = () => apply({ background: el.dataset.color });
});
$('custom').oninput = (e) => apply({ background: e.target.value });
$('prev').onclick = () => select(index - 1);
$('next').onclick = () => select(index + 1);
$('photo').onpointerdown = (e) => {
  if (!currentPlan?.crop || e.button !== 0 || !e.isPrimary) return;
  e.currentTarget.setPointerCapture(e.pointerId);
  moveState = {
    id: e.pointerId,
    s: styleOf(current()),
    p: currentPlan,
    x: e.clientX,
    y: e.clientY,
    k: output().w / e.currentTarget.getBoundingClientRect().width,
  };
};
$('photo').onpointermove = (e) => {
  const m = moveState;
  if (!m || m.id !== e.pointerId) return;
  scope = 'one';
  apply(F.drag(m.s, m.p, (e.clientX - m.x) * m.k, (e.clientY - m.y) * m.k));
};
$('photo').onlostpointercapture = () => {
  moveState = null;
};
$('photo').onkeydown = (e) => {
  const delta = { ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1] }[e.key];
  if (!delta || !currentPlan?.crop) return;
  e.preventDefault();
  scope = 'one';
  apply(F.drag(styleOf(current()), currentPlan, ...delta.map((d) => d * output().w * 0.025)));
};
$('remove').onclick = () => {
  items.splice(index, 1);
  list(Math.min(index, items.length - 1));
};
$('clear').onclick = () => $('confirmClear').showModal();
$('accept').onclick = () => {
  $('confirmClear').close();
  items = [];
  list();
};
$('cancel').onclick = () => $('confirmClear').close();
$('help').onclick = () => $('guide').showModal();
$('close').onclick = () => $('guide').close();
$('demo').onclick = example;
$('browse').onclick = $('add').onclick = () => $('files').click();
$('files').onchange = (e) => {
  const files = Array.from(e.target.files);
  e.target.value = '';
  add(files);
};
document.addEventListener('dragover', (e) => {
  if (e.dataTransfer.types.includes('Files')) {
    e.preventDefault();
    if (!busy) $('drop').hidden = false;
  }
});
document.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) $('drop').hidden = true;
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  $('drop').hidden = true;
  if (!document.querySelector('dialog[open]')) add(Array.from(e.dataTransfer.files));
});
async function download(all) {
  if (busy || !items.length) return;
  lock(true);
  const entries = [],
    out = output(),
    ext = $('format').value,
    batchItems = all ? items : [current()];
  let sum = 0;
  try {
    for (let i = 0; i < batchItems.length; i++) {
      message('生成图片 ' + (i + 1) + ' / ' + batchItems.length, true);
      const it = batchItems[i],
        cv = IO.surface(out.w, out.h);
      const name = IO.entryName(it.name, all ? i : index, ext);
      try {
        const source = it.blob ? await IO.decode(it.blob) : it.small;
        F.draw(cv, source, it, out, styleOf(it));
        if (it.blob) source.removeAttribute('src');
        const file = await IO.encode(cv, ext);
        sum += file.size;
        if (sum > IO.limit.archive) throw Error('合计超过 160 MB，请缩小宽度或改用 JPG');
        if (batchItems.length === 1) IO.save(file, name);
        else entries.push({ name, bytes: new Uint8Array(await file.arrayBuffer()) });
      } catch (e) {
        throw Error(name + ' · ' + (e.message || ui.fail));
      } finally {
        cv.width = cv.height = 1;
      }
    }
    if (entries.length) IO.save(IO.zip(entries), '纸间画框-' + out.w + 'x' + out.h + '.zip');
    message('已生成 ' + batchItems.length + ' 张 ' + out.w + ' × ' + out.h + ' 的图片，请查看下载');
  } catch (e) {
    message(e.message || ui.fail);
  } finally {
    lock(false);
  }
}
$('export').onclick = () => download(true);
$('single').onclick = () => download(false);
new ResizeObserver(() => paint()).observe($('canvasBox'));
try {
  example();
} catch (e) {
  items = [];
  list();
  message('示例载入失败，请尝试添加照片');
}
