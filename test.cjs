// node --test test.cjs   (Node 20+)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const F = require('./frame.js'),
  IO = require('./files.js');

test('横图、竖图、方图在五种比例和边距极值下都不越界', () => {
  for (const r of ['3:4', '4:5', '9:16', '1:1', '16:9']) {
    for (const [w, h] of [
      [1200, 640],
      [640, 1200],
      [960, 960],
      [3000, 7],
      [1, 800],
    ]) {
      for (const margin of [0, 6, 30]) {
        const out = F.size(r, 1080),
          s = { ...F.defaults(), margin };
        const p = F.plan({ w, h }, out, s);
        assert.ok(p.dx >= p.m - 1e-6 && p.dy >= p.m - 1e-6);
        assert.ok(p.dw + p.dx <= out.w - p.m + 1e-6 && p.dh + p.dy <= out.h - p.m + 1e-6);
        assert.ok(Math.abs(p.dw / p.dh - w / h) < 1e-6);
        assert.equal(p.remaining, 1);
      }
    }
  }
});
test('放大和四个极限位置不露底', () => {
  const out = F.size('3:4', 1080);
  for (const src of [
    { w: 1200, h: 640 },
    { w: 640, h: 1200 },
  ])
    for (const x of [0, 0.5, 1])
      for (const y of [0, 0.5, 1]) {
        const s = { ...F.defaults(), mode: 'crop', x, y, zoom: 2 };
        const p = F.plan(src, out, s);
        assert.ok(p.dx <= p.m && p.dy <= p.m);
        assert.ok(p.dx + p.dw >= out.w - p.m - 1e-6 && p.dy + p.dh >= out.h - p.m - 1e-6);
        assert.ok(p.remaining < 1);
      }
});
test('单张的拖动不会改变整批定义', () => {
  const orig = { ...F.defaults(), mode: 'crop' },
    out = F.size('1:1', 1080);
  const p = F.plan({ w: 2400, h: 1200 }, out, orig);
  const local = F.drag(orig, p, -9999, 8888);
  assert.deepEqual([orig.x, orig.y, local.x, local.y], [0.5, 0.5, 1, 0.5]);
  const copy = F.defaults();
  copy.margin = 18;
  assert.equal(F.defaults().margin, 6);
});
test('自定义尺寸限制与空值', () => {
  assert.deepEqual(F.size('3:4', 1080), { w: 1080, h: 1440 });
  assert.equal(F.size('9:16', 2560).h, 4096);
  assert.throws(() => F.size('0:1', 640));
  assert.throws(() => F.plan({ w: 0, h: 10 }, { w: 100, h: 100 }, F.defaults()));
});
test('拒绝损坏、超限和动画文件', () => {
  assert.throws(() => IO.dimensions(new Uint8Array(1)));
  assert.throws(() => IO.dimensions(new Uint8Array(100)));
  const b = Buffer.alloc(40);
  b.set([137, 80, 78, 71, 13, 10, 26, 10]);
  b.write('IHDR', 12);
  b.writeUInt32BE(6000, 16);
  b.writeUInt32BE(6000, 20);
  assert.throws(() => IO.dimensions(b));
  b.writeUInt32BE(200, 16);
  assert.equal(IO.dimensions(b).w, 200);
  b.write('acTL', 24);
  assert.throws(() => IO.dimensions(b));
});
test('ZIP 名称、重复文件、储存法和 CRC32', async () => {
  const bytes = new TextEncoder().encode('123456789');
  const a = IO.entryName('图/01.png', 0, 'jpg'),
    b = IO.entryName('图/01.png', 1, 'jpg');
  assert.notEqual(a, b);
  assert.ok(!a.includes('/'));
  assert.throws(() => IO.zip([{ name: '../b', bytes }]));
  assert.throws(() =>
    IO.zip([
      { name: a, bytes },
      { name: a, bytes },
    ]),
  );
  const data = new DataView(
    await IO.zip([
      { name: a, bytes },
      { name: b, bytes },
    ]).arrayBuffer(),
  );
  assert.equal(data.getUint32(0, true), 0x04034b50);
  assert.equal(data.getUint32(14, true), 0xcbf43926);
  assert.equal(data.getUint16(data.byteLength - 12, true), 2);
});
