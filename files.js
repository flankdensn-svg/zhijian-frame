/* Browser-native I/O for the Zhijian photo tools. No network or storage. */
(function (root) {
  'use strict';
  const MB = 1024 * 1024,
    limit = { count: 24, file: 20 * MB, pixels: 26000000, total: 130 * MB, archive: 160 * MB };
  const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
  const normalize = (name) =>
    String(name || '照片')
      .replace(/\.[^.]*$/, '')
      .normalize('NFC')
      .replace(/[<>:"/\\|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '_')
      .replace(/^[ .]+|[ .]+$/g, '')
      .trim() || '照片';
  function entryName(name, i, ext) {
    return (
      String(i + 1).padStart(2, '0') +
      '-' +
      Array.from(normalize(name)).slice(0, 40).join('') +
      '.' +
      ext
    );
  }
  // Inspect dimensions before allocating a full-resolution raster. Reject animations.
  function dimensions(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      n = bytes.length;
    const word = (p) => v.getUint16(p),
      u32 = (p) => v.getUint32(p),
      le = (p) => v.getUint32(p, true);
    const tag = (p) => String.fromCharCode(...bytes.subarray(p, p + 4));
    if (n < 24) throw Error('图片文件太短或已损坏');
    let w = 0,
      h = 0,
      ext;
    if (u32(0) === 0x89504e47 && u32(4) === 0x0d0a1a0a && tag(12) === 'IHDR') {
      ext = 'png';
      w = u32(16);
      h = u32(20);
      for (let p = 8; p + 8 <= n; p += u32(p) + 12) {
        if (tag(p + 4) === 'acTL') throw Error('请先将动图转为静态图片');
        if (tag(p + 4) === 'IDAT') break;
      }
    } else if (word(0) === 0xffd8) {
      ext = 'jpg';
      let p = 2;
      while (p + 9 < n && bytes[p] === 255) {
        while (p < n && bytes[p] === 255) p++;
        const m = bytes[p++];
        if (m === 0xda || m === 0xd9 || p + 7 > n) break;
        if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(m)) {
          h = word(p + 3);
          w = word(p + 5);
          break;
        }
        const length = word(p);
        if (length < 2) break;
        p += length;
      }
    } else if (n >= 30 && tag(0) === 'RIFF' && tag(8) === 'WEBP') {
      ext = 'webp';
      if (tag(12) === 'VP8X') {
        if (bytes[20] & 2) throw Error('请先将动图转为静态图片');
        w = (le(24) & 0xffffff) + 1;
        h = bytes[27] + bytes[28] * 256 + bytes[29] * 65536 + 1;
      } else if (tag(12) === 'VP8 ') {
        w = v.getUint16(26, true) & 16383;
        h = v.getUint16(28, true) & 16383;
      } else if (tag(12) === 'VP8L') {
        w = (le(21) & 16383) + 1;
        h = ((le(21) >>> 14) & 16383) + 1;
      }
    } else throw Error('仅支持静态 JPG、PNG 和 WebP');
    if (!w || !h) throw Error('无法识别画面尺寸，请重新保存图片');
    if (w * h > limit.pixels || Math.max(w, h) > 12000)
      throw Error('超过 2600 万像素或单边超过 12000，请先缩小');
    return { w, h, ext };
  }
  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    if (!canvas.getContext('2d')) throw Error('画布内存不足，请缩小图片');
    return canvas;
  }
  async function decode(file) {
    const url = URL.createObjectURL(file),
      image = new Image();
    try {
      image.src = url;
      await image.decode();
      if (!image.naturalWidth || !image.naturalHeight) throw Error();
      return image;
    } catch {
      throw Error('浏览器无法解码，请检查文件或转换为 JPG');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function prepare(file, edge = 1100) {
    if (!file.size) throw Error('空文件');
    if (file.size > limit.file) throw Error('单张不能超过 20 MB');
    const bytes = new Uint8Array(await file.slice(0, 1024 * 1024).arrayBuffer());
    const { ext } = dimensions(bytes);
    const blob = file.slice(0, file.size, types[ext]);
    const image = await decode(blob),
      w = image.naturalWidth,
      h = image.naturalHeight;
    if (w * h > limit.pixels || Math.max(w, h) > 12000) throw Error('解码后尺寸过大');
    const ratio = Math.min(1, edge / Math.max(w, h));
    const small = surface(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));
    small.getContext('2d').drawImage(image, 0, 0, small.width, small.height);
    image.removeAttribute('src');
    return { name: file.name, w, h, small, blob };
  }
  function encode(c, ext, q = 0.94) {
    return new Promise((resolve, reject) =>
      c.toBlob(
        (b) => {
          if (!b || b.type !== types[ext])
            reject(Error('浏览器无法生成这种格式，请改用 PNG 或缩小画布'));
          else resolve(b);
        },
        types[ext],
        q,
      ),
    );
  }
  const table = Uint32Array.from({ length: 256 }, (_, c) => {
    for (let i = 0; i < 8; i++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    return c >>> 0;
  });
  // ZIP method 0 (stored), UTF-8 paths. Images are already encoded.
  function zip(entries) {
    if (!entries.length || entries.length > 256) throw Error('没有可打包的内容或条目过多');
    if (entries.reduce((n, e) => n + e.bytes.length, 0) > limit.archive)
      throw Error('压缩包超过 160 MB，请缩小图片或分批导出');
    const local = [],
      dir = [],
      seen = new Set();
    let offset = 0,
      dirSize = 0;
    const header = (n) => new DataView(new ArrayBuffer(n));
    const write = (v, p, n) => v.setUint32(p, n, true),
      short = (v, p, n) => v.setUint16(p, n, true);
    const now = new Date(),
      time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    for (const { name, bytes } of entries) {
      const key = name.toLowerCase();
      const path = new TextEncoder().encode(name);
      if (
        !path.length ||
        path.length > 240 ||
        /[\\/:]/.test(name) ||
        name === '.' ||
        name === '..' ||
        seen.has(key)
      )
        throw Error('文件名无效或重复');
      seen.add(key);
      let check = -1;
      for (let i = 0; i < bytes.length; i++) check = table[(check ^ bytes[i]) & 255] ^ (check >>> 8);
      const a = header(30),
        b = header(46);
      write(a, 0, 0x04034b50);
      write(b, 0, 0x02014b50);
      short(b, 4, 20);
      for (const [v, j] of [
        [a, 4],
        [b, 6],
      ]) {
        short(v, j, 20);
        short(v, j + 2, 2048);
        short(v, j + 6, time);
        short(v, j + 8, day);
        write(v, j + 10, ~check);
        write(v, j + 14, bytes.length);
        write(v, j + 18, bytes.length);
        short(v, j + 22, path.length);
      }
      write(b, 42, offset);
      local.push(a.buffer, path, bytes);
      dir.push(b.buffer, path);
      offset += 30 + path.length + bytes.length;
      dirSize += 46 + path.length;
    }
    const tail = header(22);
    write(tail, 0, 0x06054b50);
    short(tail, 8, entries.length);
    short(tail, 10, entries.length);
    write(tail, 12, dirSize);
    write(tail, 16, offset);
    return new Blob([...local, ...dir, tail.buffer], { type: 'application/zip' });
  }
  function save(blob, name) {
    const link = document.createElement('a');
    link.download = name;
    link.href = URL.createObjectURL(blob);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  const api = {
    limit,
    types,
    normalize,
    entryName,
    dimensions,
    surface,
    decode,
    prepare,
    encode,
    zip,
    save,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PhotoIO = api;
})(globalThis);
