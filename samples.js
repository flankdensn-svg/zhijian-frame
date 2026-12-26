/* Three original landscape illustrations, generated locally and safe to try offline. */
(function (root) {
  'use strict';
  function landscape(i, make) {
    const [width, height] = [
      [1120, 1400],
      [1560, 900],
      [1200, 1200],
    ][i];
    const cv = make(width, height),
      c = cv.getContext('2d');
    const W = 1000,
      H = Math.round((1000 * height) / width);
    c.scale(width / W, height / H);
    let seed = 1927 + i;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    function rect(x, y, w, h, color) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }
    function gradient(y1, y2, cols) {
      const g = c.createLinearGradient(0, y1, 0, y2);
      cols.forEach((v, j) => g.addColorStop(j / (cols.length - 1), v));
      return g;
    }
    function shape(points, color) {
      c.fillStyle = color;
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.closePath();
      c.fill();
    }
    function disc(x, y, r, color) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    function land(points, col, jitter = 0) {
      const path = [[0, H]];
      for (let j = 1; j < points.length; j++) {
        const [x, y] = points[j - 1],
          [x2, y2] = points[j];
        for (let p = x; p < x2; p += 3)
          path.push([p, y + ((y2 - y) * (p - x)) / (x2 - x) + (rnd() - 0.5) * jitter]);
      }
      path.push([W, points.at(-1)[1]], [W, H]);
      shape(path, col);
    }
    function fir(x, y, h, col) {
      rect(x - h * 0.013, y - h, h * 0.026, h, col);
      for (let j = 0; j < 12; j++) {
        const a = h * (0.08 + j * 0.066),
          s = a * (0.14 + rnd() * 0.09),
          b = y - h + a;
        shape(
          [
            [x, b - h * 0.2],
            [x - s, b + s * 0.18],
            [x - s * 0.25, b - s * 0.25],
            [x, b],
            [x + s * 0.42, b - s * 0.19],
            [x + s, b + s * 0.16],
          ],
          col,
        );
      }
    }
    function birds(x, y) {
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.strokeStyle = '#253e3c';
      for (let j = 0; j < 4; j++) {
        const xx = x + j * 48,
          yy = y + Math.sin(1.8 * j) * 24 - j * 13,
          s = [10, 17, 14, 8][j];
        c.beginPath();
        c.moveTo(xx - s, yy - 4);
        c.quadraticCurveTo(xx - 4, yy - 6, xx, yy + 3);
        c.quadraticCurveTo(xx + 4, yy - 5, xx + s, yy - 7);
        c.stroke();
      }
    }
    function lake(y, cols, sun) {
      rect(0, y, W, H - y, gradient(y, H, cols));
      for (let j = 0; j < 1300; j++) {
        const row = rnd() * (H - y),
          x = rnd() * W;
        rect(x, y + row, 2 + rnd() * 55, 0.6 + rnd() * 2, rnd() > 0.46 ? '#ffffeb32' : '#10323520');
      }
      for (let j = 0; j < 250; j++) {
        const d = rnd() * (H - y) * 0.74;
        rect(
          sun + (rnd() - 0.5) * (100 + d * 0.38) - 20,
          y + d,
          4 + rnd() * 47,
          rnd() * 3 + 0.8,
          '#fff3c478',
        );
      }
    }
    if (i === 0) {
      rect(0, 0, W, H, gradient(0, 735, ['#86aeb2', '#f9d7ab', '#f29760']));
      disc(699, 285, 115, '#fff2cb');
      for (let j = 0; j < 19; j++) {
        const x = 60 + rnd() * 920,
          y = 130 + rnd() * 280,
          s = 60 + rnd() * 280;
        shape(
          [
            [x - s * 0.66, y + 6],
            [x - s * 0.36, y - 2],
            [x, y - 6],
            [x + s * 0.4, y - 1],
            [x, y + 2],
          ],
          '#fff1d97a',
        );
      }
      land(
        [
          [0, 436],
          [154, 279],
          [238, 344],
          [317, 283],
          [370, 333],
          [440, 246],
          [506, 308],
          [665, 490],
          [760, 449],
          [870, 361],
          [1000, 260],
        ],
        '#b59585',
        9,
      );
      land(
        [
          [0, 508],
          [155, 382],
          [218, 444],
          [307, 368],
          [356, 374],
          [463, 219],
          [489, 258],
          [509, 255],
          [606, 421],
          [665, 429],
          [732, 501],
          [868, 426],
          [1000, 403],
        ],
        '#647d82',
        8,
      );
      shape(
        [
          [307, 368],
          [356, 374],
          [463, 219],
          [489, 258],
          [509, 255],
          [577, 374],
          [510, 302],
          [520, 360],
          [470, 277],
          [450, 340],
          [448, 291],
          [419, 354],
          [408, 320],
          [365, 389],
        ],
        '#f8e5c8',
      );
      shape(
        [
          [463, 219],
          [470, 277],
          [448, 291],
          [415, 348],
          [387, 346],
        ],
        '#ffedcf',
      );
      land(
        [
          [0, 318],
          [71, 357],
          [230, 455],
          [364, 472],
          [511, 555],
          [590, 585],
          [732, 562],
          [821, 491],
          [1000, 449],
        ],
        '#426a6c',
        11,
      );
      land(
        [
          [0, 356],
          [191, 528],
          [319, 577],
          [459, 667],
          [577, 675],
          [640, 644],
          [705, 640],
          [909, 467],
          [1000, 423],
        ],
        '#265557',
        9,
      );
      for (let k = 0; k < 480; k++) {
        const x = rnd() * 1000;
        fir(x, Math.min(710, 452 + Math.min(x, 1000 - x) * 0.95), 18 + rnd() * 61, '#265557');
      }
      lake(700, ['#b8cabe', '#72aaa1', '#2b7b76', '#134b4c'], 691);
      shape(
        [
          [0, 598],
          [263, 686],
          [431, 704],
          [399, 712],
          [0, 727],
        ],
        '#163f44',
      );
      shape(
        [
          [1000, 562],
          [848, 683],
          [720, 706],
          [1000, 718],
        ],
        '#194749',
      );
      for (let k = 0; k < 160; k++) {
        const x = rnd() * 352;
        fir(x, 703, 8 + rnd() * 160 * (1 - x / 362), '#163f44');
        fir(1000 - x * 0.65, 707, 8 + rnd() * 140 * (1 - x / 367), '#194749');
      }
      birds(186, 218);
      // A single orange canoe.
      shape(
        [
          [552, 869],
          [693, 863],
          [674, 880],
          [571, 882],
        ],
        '#df5921',
      );
      shape(
        [
          [552, 867],
          [693, 861],
          [680, 868],
          [572, 873],
        ],
        '#ffce73',
      );
      disc(609, 835, 8, '#193638');
      shape(
        [
          [598, 861],
          [600, 844],
          [619, 841],
          [626, 862],
        ],
        '#223739',
      );
      shape(
        [
          [587, 835],
          [590, 832],
          [639, 878],
          [636, 881],
        ],
        '#243437',
      );
      land(
        [
          [0, 944],
          [76, 986],
          [220, 1107],
          [320, 1142],
          [417, 1250],
          [778, 1250],
          [910, 1098],
          [1000, 1078],
        ],
        '#123d3c',
        30,
      );
      for (let k = 0; k < 92; k++) {
        const x = rnd() * 420;
        fir(x, 1010 + x * 0.74, 75 + rnd() * (370 - x * 0.71), '#103638');
        fir(1000 - x * 0.61, 1150 + x * 0.56, 60 + rnd() * (310 - x * 0.63), '#103638');
      }
    } else if (i === 1) {
      rect(0, 0, W, H, gradient(0, 357, ['#99c2c7', '#f5dfab']));
      disc(273, 167, 68, '#fff6d0');
      land(
        [
          [0, 271],
          [150, 231],
          [240, 280],
          [355, 209],
          [506, 260],
          [706, 197],
          [1000, 258],
        ],
        '#82998b',
        3,
      );
      land(
        [
          [0, 280],
          [210, 351],
          [460, 304],
          [691, 231],
          [1000, 278],
        ],
        '#657e52',
        8,
      );
      land(
        [
          [0, 251],
          [241, 297],
          [421, 362],
          [620, 321],
          [1000, 295],
        ],
        '#d8ac47',
        3,
      );
      land(
        [
          [0, 421],
          [200, 374],
          [334, 319],
          [530, 304],
          [690, 319],
          [1000, 376],
        ],
        '#f1c460',
        3,
      );
      shape(
        [
          [0, 464],
          [516, 321],
          [625, 316],
          [157, 492],
        ],
        '#f6dc9a',
      );
      rect(580, 241, 106, 70, '#f6e3ba');
      rect(609, 248, 85, 63, '#d9a578');
      shape(
        [
          [571, 242],
          [605, 205],
          [678, 202],
          [701, 242],
        ],
        '#ab4223',
      );
      shape(
        [
          [578, 248],
          [605, 207],
          [630, 248],
        ],
        '#fce9c6',
      );
      rect(596, 266, 17, 42, '#653626');
      rect(645, 255, 14, 22, '#70543c');
      for (let k = 0; k < 10; k++) {
        const x = k < 6 ? 436 + k * 18 : 701 + (k - 6) * 27;
        c.fillStyle = '#2a503d';
        c.beginPath();
        c.ellipse(x, 262, 10, 52 + rnd() * 32, -0.025, 0, Math.PI * 2);
        c.fill();
      }
      land(
        [
          [0, 401],
          [178, 396],
          [472, 438],
          [618, 411],
          [824, 354],
          [1000, 328],
        ],
        '#817e32',
        4,
      );
      for (let k = 0; k < 3300; k++) {
        const x = rnd() * 1000,
          y = 396 + Math.sin((x - 134) * 0.006) * 39 + rnd() * 240;
        rect(x, y, 1.1, 26, '#354b3566');
        disc(x, y, 1 + rnd() ** 2 * 5, ['#ffd779', '#c8621e', '#ecae2c', '#f8ca40'][k % 4]);
      }
      birds(765, 177);
    } else {
      rect(0, 0, W, H, gradient(0, 625, ['#56769b', '#e39d86', '#ffb463']));
      disc(335, 442, 145, '#fff1b6');
      lake(593, ['#e0a575', '#5b8794', '#294e69'], 338);
      birds(192, 252);
      land(
        [
          [0, 925],
          [140, 833],
          [286, 798],
          [345, 718],
          [422, 694],
          [485, 586],
          [671, 521],
          [768, 538],
          [853, 586],
          [1000, 594],
        ],
        '#334d61',
        12,
      );
      shape(
        [
          [610, 555],
          [636, 264],
          [690, 264],
          [714, 535],
        ],
        '#f9eacf',
      );
      shape(
        [
          [672, 256],
          [690, 264],
          [715, 542],
          [696, 540],
        ],
        '#d59c82',
      );
      for (let j = 0; j < 3; j++)
        shape(
          [
            [632 - j * 7, 302 + j * 83],
            [695 + j * 7, 302 + j * 83],
            [699 + j * 7, 337 + j * 83],
            [629 - j * 7, 337 + j * 83],
          ],
          '#cf513a',
        );
      rect(634, 213, 58, 54, '#473f46');
      rect(640, 218, 41, 32, '#ffca63');
      rect(621, 258, 87, 12, '#283e4e');
      shape(
        [
          [622, 213],
          [663, 178],
          [704, 213],
        ],
        '#b4462d',
      );
      rect(663, 151, 3, 35, '#364053');
      land(
        [
          [0, 985],
          [215, 871],
          [442, 820],
          [684, 590],
          [803, 548],
          [1000, 560],
        ],
        '#173849',
        21,
      );
    }
    const pix = c.getImageData(0, 0, width, height);
    for (let j = 0; j < pix.data.length; j += 4) {
      const g = (rnd() + rnd() - 1) * 22;
      for (let k = 0; k < 3; k++) pix.data[j + k] += g;
    }
    c.putImageData(pix, 0, 0);
    return cv;
  }
  const api = { landscape, names: ['湖上清晨', '远山麦田', '海边灯塔'] };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Samples = api;
})(globalThis);
