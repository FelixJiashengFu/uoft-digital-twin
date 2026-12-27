// Original vector artwork, drawn at the resolution used in detail view.
// The front panels never fetch a photo or a remote font.
function galleryArtwork(k, kind, version = 0) {
  const tall = ['poster', 'portrait', 'timeline', 'honours'].includes(kind);
  const code = k.room.building.code,
    pi = Math.PI;
  return k.texture('wall-' + kind + version, tall ? 480 : 1024, tall ? 640 : 540, (c, w, h, rnd) => {
    const fg = '#ebdcac',
      ink = '#122336',
      sea = '#368d91',
      red = '#bb452c';
    const bg = ['#67322e', '#263648', '#1e4a45', '#61412d', '#453640', '#344353'][version % 6];
    const rect = (x, y, b, a, f) => {
      c.fillStyle = f;
      c.fillRect(x, y, b, a);
    };
    function oval(x, y, a, b, color, r = 0) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, a, b, r, 0, 2 * pi);
      c.fill();
    }
    function stroke(points, color, line = 2) {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.strokeStyle = color;
      c.lineWidth = line;
      c.stroke();
    }
    function label(s, x, y, px, col = fg, font = 'Georgia') {
      c.fillStyle = col;
      c.font = 'bold ' + px + 'px ' + font;
      c.fillText(s, x, y);
    }
    rect(0, 0, w, h, tall ? bg : ink);
    if (kind === 'portrait') {
      const turn = version % 2 === 0 ? 1 : -1;
      const wash = c.createRadialGradient(144, 188, 30, 236, 254, 363);
      wash.addColorStop(0, '#efcd884f');
      wash.addColorStop(1, '#20160f88');
      rect(0, 0, w, h, wash);
      c.save();
      c.translate(w / 2, 0);
      c.scale(turn, 1);
      const skin = ['#ce905a', '#d89f6c', '#8f563a', '#b6794e', '#daaa77', '#975b38'][version % 6];
      const hair = ['#3e2b22', '#c0ad89', '#291c17', '#644128', '#e0d5b6', '#271e1d'][version % 6];
      oval(0, 588, 201, 243, '#191e24', -0.14);
      rect(-41, 285, 89, 110, skin);
      oval(0, 401, 66, 64, '#decfb5');
      for (const s of [-1, 1]) {
        stroke(
          [
            [s * 142, 624],
            [s * 131, 441],
            [s * 74, 369],
            [s * 14, 541],
          ],
          version % 2 ? '#693222' : '#263f52',
          33,
        );
        stroke(
          [
            [s * 111, 616],
            [s * 111, 452],
            [s * 73, 407],
            [s * 12, 561],
          ],
          '#c19a58',
          7,
        );
      }
      oval(-3, 242, 92, 122, hair, -0.096);
      oval(16, 256, 73, 98, skin, 0.149);
      oval(49, 238, 37, 72, '#ffd99b59', 0.076);
      oval(3, 167, 84, 37, hair, -0.127);
      oval(-53, 226, 22, 62, hair, 0.21);
      oval(-51, 272, 14, 26, skin);
      for (const s of [-1, 1]) {
        oval(37 + s * 31, 235, 16, 4, '#50362b', 0.07 * s);
        oval(39 + s * 31, 246, 8, 5, '#3c2c27');
        if (version % 3 === 1) {
          c.beginPath();
          c.arc(37 + s * 30, 251, 26, 0, 7);
          c.strokeStyle = '#564334';
          c.lineWidth = 3;
          c.stroke();
        }
      }
      stroke(
        [
          [47, 247],
          [54, 276],
          [42, 278],
        ],
        '#8e5438',
        4,
      );
      stroke(
        [
          [21, 304],
          [41, 306],
          [61, 299],
        ],
        '#72392b',
        5,
      );
      if (version === 3) oval(23, 337, 48, 28, hair);
      if (version % 2 === 0) {
        rect(-87, 105, 158, 50, '#16191d');
        stroke(
          [
            [-135, 117],
            [-9, 80],
            [110, 109],
            [-9, 140],
            [-135, 117],
          ],
          '#171b20',
          22,
        );
        stroke(
          [
            [-117, 119],
            [-117, 215],
          ],
          '#dbb968',
          6,
        );
      }
      c.restore();
      for (let j = 0; j < 14554; j++)
        rect(w * rnd(), h * rnd(), 1 + 6 * rnd(), 1 + 4 * rnd(), j % 2 ? '#ffedaf10' : '#120e1321');
      return;
    }
    if (kind === 'honours') {
      for (let j = 0; j < 3; j++) {
        c.strokeStyle = fg;
        c.lineWidth = 3;
        c.strokeRect(17 + j * 7, 17 + j * 7, w - 34 - j * 14, h - 34 - j * 14);
      }
      c.textAlign = 'center';
      label(code, w / 2, 536, 77);
      c.translate(240, 249);
      for (let i = 0; i < 16; i++) {
        oval(0, 118, 17, 61, fg, -0.31);
        oval(0, 79, 13, 45, '#b78346', 0.42);
        c.rotate(pi / 8);
      }
      oval(0, 0, 46, 46, fg);
      return;
    }
    if (kind === 'poster' || kind === 'timeline') {
      const show = kind === 'poster';
      const titles = show
        ? ['NIGHT', 'LIGHT', 'STAGE', 'MOTION', 'WAVES', 'REEL']
        : ['FORM', 'SITE', 'PLAN', 'HALL', 'CAMPUS', 'ROOM'];
      label(code + '    /    0' + (version + 1), 34, 57, 24, fg, 'system-ui');
      rect(34, 75, 412, 3, fg);
      c.save();
      c.beginPath();
      c.rect(34, 97, 412, 395);
      c.clip();
      rect(34, 97, 412, 395, '#eed8ab');
      if (show) {
        for (let j = 0; j < 12; j++) {
          const a = 0.219 * j;
          oval(
            100 + version * 37 + j * 12,
            175 + j * 21,
            137 - j * 2,
            83 - j * 3,
            j % 3 === 0 ? sea : j % 3 === 1 ? red : ink,
            a,
          );
        }
      } else {
        for (let j = 0; j < 11; j++) {
          const high = 90 + Math.sin(0.7 * j + version) * 91 + 105;
          rect(34 + j * 38, 451 - high, 37, high, j % 3 ? ink : sea);
          for (let y = 466 - high; y < 434; y += 31) rect(41 + j * 38, y, 23, 19, fg);
          if (j % 4 === 1) rect(43 + j * 38, 432 - high, 17, 23, red);
        }
        for (let j = 0; j < 7; j++) rect(58, 119 + 11 * j, 49 + 75 * rnd(), 4, bg);
        rect(34, 451, 412, 10, red);
      }
      c.restore();
      label(titles[version % 6], 34, 577, 62, fg, 'system-ui');
      rect(34, 602, 412, 3, fg);
      return;
    }
    if (kind === 'starPlate' || kind === 'starMap') {
      for (let j = 0; j < 2500; j++)
        oval(w * rnd(), h * rnd(), 0.27 + rnd(), 0.32 + 1.12 * rnd(), j % 3 ? '#fff3ce' : '#9fc4ff');
      for (const side of [-1, 1]) {
        c.save();
        c.translate(512 + side * 238, h / 2);
        c.rotate(0.29 * side + version);
        for (let j = 0; j < 12; j++) {
          c.rotate(pi / 6);
          stroke(
            [
              [0, 0],
              [0, 218],
            ],
            '#4d748e',
            1,
          );
          if (j % 2 === 0) {
            c.beginPath();
            c.arc(0, 0, 18 * (j + 2), 0, 7);
            c.stroke();
          }
        }
        for (let j = 0; j < 12; j++) {
          c.rotate(pi / 6);
          const a = 65 + rnd() * 90,
            path = [];
          for (let i = 0; i < 5; i++) {
            const x = i * 21 - 39,
              y = a + rnd() * 51;
            path.push([x, y]);
            oval(x, y, 3.8, 3.8, i % 3 ? '#efce8b' : '#e0edff');
          }
          stroke(path, '#9db8c7', 1.67);
        }
        c.restore();
      }
      label('N', 266, 37, 21);
      label('S', 744, 37, 21);
      return;
    }
    if (kind === 'spectrum') {
      const optical = code === 'AB';
      for (let y = 77; y < 478; y += 41) rect(53, y, 922, 1, '#445162');
      for (let x = 54; x < 976; x += 46) rect(x, 77, 1, 401, '#445162');
      label(optical ? 'VISIBLE SPECTRUM' : 'MAGNETIC RESONANCE    /    δ', 46, 53, 26);
      if (optical) {
        for (let i = 0; i < 920; i++) rect(54 + i, 274, 1, 95, 'hsl(' + (267 - i * 0.287) + ',85%,58%)');
        for (let i = 0; i < 48; i++) rect(64 + 900 * rnd(), 274, 1 + 5 * rnd(), 95, '#081627');
      }
      const pts = [];
      for (let x = 0; x < 920; x++) {
        let value = 0;
        for (const [n, a, b] of [
          [148, 218, 2],
          [271, 92, 3],
          [277, 213, 3],
          [283, 92, 3],
          [488, 119, 5],
          [655, 187, 4],
          [668, 253, 4],
          [780, 288, 2],
        ]) {
          const z = (x - n) / b;
          value += a / (1 + z * z);
        }
        pts.push([54 + x, (optical ? 240 : 448) - value * (optical ? 0.45 : 1.04) - rnd() * 4.3]);
      }
      stroke(pts, '#80e4dd', 2.58);
      for (let j = 0; j <= 10; j++)
        label(optical ? String(400 + 30 * j) : String(10 - j), 48 + j * 91, 511, 17, fg, 'monospace');
      return;
    }
    if (kind === 'orbital') {
      label('ORBITAL STUDIES', 40, 53, 24);
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(182 + i * 329, 278);
        c.rotate(i * 0.29);
        for (let j = 0; j < 2 * (1 + i); j++) {
          const col = j % 2 ? '#ed8455' : '#5eade5';
          for (let q = 0; q < 25; q++) {
            c.beginPath();
            c.ellipse(0, 74, 53 - q * 1.94, 67 - q * 1.91, 0, 0, 7);
            c.strokeStyle = col;
            c.lineWidth = 0.76;
            c.stroke();
          }
          c.rotate(pi / (1 + i));
        }
        c.restore();
      }
      return;
    }
    if (kind === 'tactics') {
      const ice = code === 'VA';
      rect(0, 0, w, h, ice ? '#e4eaf0' : '#b98a58');
      const color = ice ? red : '#fbe9c2';
      stroke(
        [
          [511, 23],
          [511, 517],
        ],
        color,
        5,
      );
      c.strokeStyle = color;
      c.lineWidth = 5;
      c.strokeRect(25, 25, w - 50, h - 50);
      for (const s of [-1, 1]) {
        if (ice)
          stroke(
            [
              [512 + 162 * s, 25],
              [512 + 162 * s, 515],
            ],
            '#3c6794',
            6,
          );
        else rect(512 + 404 * s - 79, 171, 158, 198, '#99603a');
        for (const dy of [-121, 121]) {
          c.beginPath();
          c.arc(512 + 286 * s, 270 + dy, 67, 0, 7);
          c.strokeStyle = color;
          c.stroke();
        }
      }
      for (let j = 0; j < 8; j++) {
        const x = 144 + j * 88,
          y = 270 + 130 * Math.sin(j * 2.41);
        oval(x, y, 20, 20, j % 2 ? red : ink);
        stroke(
          [
            [x, y],
            [x + 82, y - 39],
            [x + 69, y - 28],
          ],
          ink,
          4,
        );
      }
      return;
    }
    if (kind === 'mirror') {
      const sheen = c.createLinearGradient(0, h, 0, 0);
      for (const [at, color] of [
        [0, '#9e9e95'],
        [0.35, '#c8cac0'],
        [0.361, '#8799a1'],
        [0.84, '#b2c4cc'],
        [1, '#edefed'],
      ])
        sheen.addColorStop(at, color);
      rect(0, 0, w, h, sheen);
      for (let i = 0; i < 8; i++) rect(31 + i * 131, 103, 95, 196, '#e9f3f239');
      c.transform(1, 0, -0.52, 1, 0, 0);
      for (let i = 0; i < 6; i++) rect(136 + i * 234, 0, i % 2 ? 34 : 119, h, '#fafbff30');
      return;
    }
    rect(0, 0, w, h, '#f0f2eb');
    const math = code === 'FI' || code === 'BA' || code === 'MY';
    label(code + '   /   ' + (math ? 'GEOMETRY' : 'WORKSHOP'), 51, 61, 27, ink, 'system-ui');
    for (let j = 0; j < 5; j++) {
      const x = 92 + 167 * j,
        y = 170 + 42 * Math.cos(j * 1.45);
      stroke(
        [
          [x, y],
          [x + 66, y + 81],
          [x + 151, y + 24],
        ],
        '#487894',
        3,
      );
      oval(x, y, 27, 27, j % 2 ? sea : red);
      oval(x + 66, y + 81, 15, 15, ink);
      rect(x - 28, 370, 136, 71, j % 2 ? '#f3d989' : '#b9dada');
      for (let i = 0; i < 3; i++) rect(x - 9, 388 + i * 14, 37 + 64 * rnd(), 3.4, ink);
    }
    if (math) label('r(t) = (cos t, sin t)               0 ≤ t ≤ 2π', 56, 325, 28, ink);
  });
}

function galleryPrints(k, g, f, st) {
  const { group, box, post, panel, ring, ball } = k,
    { w, l, kind, variant } = f;
  const { wood, edge, metal, accent } = st,
    brass = '#c09953',
    pi = Math.PI;
  const sides = [-1, 1];
  function base(upper, depth = 0.217) {
    box(g, edge, 0, upper / 2, -depth / 2, w - 0.12, upper, depth);
    box(g, wood, 0, 0.131, 0, w, 0.262, Math.min(l, 0.665));
    box(g, metal, 0, upper, 0, w, 0.091, Math.min(l, 0.328));
  }
  switch (kind) {
    case 'mirror':
    case 'poster':
    case 'timeline':
    case 'landscape':
    case 'portrait':
    case 'honours': {
      const glass = kind === 'mirror',
        banner = kind === 'honours',
        landscape = kind === 'landscape';
      const h = banner ? 4.48 : glass ? 2.734 : w > 6 ? 3.185 : 2.768;
      const n = Math.max(1, Math.floor(w / (landscape ? 3.4 : glass ? 2.84 : 1.793)));
      const dx = (w - 0.232) / n;
      if (!banner) base(h);
      else {
        for (const s of sides) {
          post(g, brass, s * (w / 2 - 0.053), 0, 0, 0.053, h + 0.142, 'metal');
          ball(g, brass, s * (w / 2 - 0.053), h + 0.183, 0, 0.092);
        }
        box(g, brass, 0, h, 0, w, 0.062, 0.067, null, 'metal');
      }
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5 - n / 2) * dx;
        const idx = (j + variant * 3) % 6;
        if (banner) {
          const size = Math.min(1.626, dx - 0.23);
          const col = ['#67322e', '#263648', '#1e4a45', '#61412d', '#453640', '#344353'][idx];
          box(g, col, x, h - 1.453, 0, size, 2.91, 0.038);
          panel(g, galleryArtwork(k, kind, idx), x, h - 1.455, 0.023, size - 0.04, 2.81);
          for (let i = 0; i < 30; i++) post(g, brass, x + size * ((i + 0.5) / 30 - 0.5), h - 3.052, 0, 0.017, 0.16);
        } else if (glass) {
          panel(g, galleryArtwork(k, kind), x, h / 2 + 0.033, 0.033, dx - 0.03, h - 0.209);
          box(g, metal, x - dx / 2, h / 2, 0.043, 0.036, h, 0.063, null, 'metal');
          if (k.room.building.code === 'BT')
            for (let i = 0; i < 6; i++)
              ball(g, '#fff0ca', x - dx / 2, 0.43 + i * 0.397, 0.087, 0.063, 0.063, 0.063, 'lit');
        } else {
          const pw = Math.min(landscape ? 3.119 : h * 0.57, dx - 0.176);
          const ph = landscape ? pw * 0.696 : pw * 1.296;
          venuePrint(
            k,
            g,
            landscape ? landscapeArt(k, idx) : galleryArtwork(k, kind, idx),
            x,
            h * 0.554,
            0.108,
            pw,
            ph,
            kind === 'portrait' ? brass : wood,
          );
          box(g, brass, x, h * 0.554 - ph / 2 - 0.111, 0.057, pw * 0.376, 0.098, 0.05, null, 'metal');
          box(g, metal, x, h - 0.095, 0.147, pw * 0.679, 0.076, 0.274);
          box(g, '#fff1d2', x, h - 0.135, 0.172, pw * 0.63, 0.019, 0.213, null, 'lit');
        }
      }
      break;
    }
    case 'rose':
    case 'archCase': {
      const rose = kind === 'rose',
        h = rose ? 4.61 : 3.985;
      const n = rose ? 1 : Math.floor(w / 2.86),
        dx = w / n;
      base(h);
      for (let i = 0; i < n; i++) {
        const a = group(g, (i + 0.5 - n / 2) * dx, 0, 0.091);
        const r = rose ? 1.688 : Math.min(1.16, dx * 0.36);
        if (rose) venueRose(k, a, 0, 2.423, 0.081, r);
        else {
          panel(a, venueLeadedGlass(k), 0, 1.735, 0.053, r * 2, 2.93);
          venueArch(k, a, 0, 2.476, 0.117, r, 0.167, 0.204);
          for (let j = -2; j <= 2; j++) post(a, '#caa878', (r * j) / 2, 0.314, 0.143, j % 2 ? 0.05 : 0.104, 2.198);
          venueRose(k, a, 0, 2.856, 0.256, r * 0.488);
        }
      }
      break;
    }
    case 'globeLamp': {
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * w * 0.104,
          y = 2.551 + 1.043 * Math.cos(i * 1.572),
          z = ((i % 2) - 0.5) * 0.236;
        const r = i % 2 ? 0.262 : 0.351;
        post(g, edge, x, y, z, 0.016, st.h - y);
        post(g, brass, x, y + r * 0.861, z, 0.113, 0.157, 'metal');
        ball(g, '#ffeab9', x, y, z, r, r, r, 'lit');
        ring(g, brass, x, y, z, r * 1.047, 0.014);
      }
      box(g, wood, 0, 0.233, 0, w, 0.466, l - 0.07);
      break;
    }
    case 'materialWall':
    case 'puzzle': {
      const puzzle = kind === 'puzzle',
        h = 2.832,
        n = Math.ceil(w / 0.693),
        dx = (w - 0.18) / n;
      base(h);
      const swatches = puzzle
        ? ['#b94c2f', '#348479', '#dfad5a', '#607e9f', '#eae2c3']
        : ['#674330', '#838789', '#a5815b', '#c7ae88', '#a15038', '#d1cfc5'];
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5 - n / 2) * dx,
            y = 0.597 + 0.602 * j;
          const tone = Math.floor(k.rand() * swatches.length);
          box(g, swatches[tone], x, y, 0.082, dx - 0.051, 0.55, 0.125);
          if (puzzle) box(g, '#243648', x, y, 0.161, 0.224, 0.224, 0.026, [0, 0, 0.78 * tone]);
          else {
            box(g, '#efe0c2', x - 0.104, y - 0.174, 0.15, 0.196, 0.063, 0.012);
            for (let u = 0; u < 5; u++)
              box(g, '#40352b', x - 0.164 + 0.024 * u, y - 0.174, 0.161, 0.009, 0.035, 0.016);
          }
        }
      break;
    }
    case 'starPlate':
    case 'starMap':
    case 'spectrum':
    case 'orbital':
    case 'displayWall':
    case 'smartBoard':
    case 'tactics':
    case 'whiteboard': {
      const array = kind === 'displayWall',
        dry = kind === 'whiteboard' || kind === 'smartBoard';
      const n = w > 7 ? (array ? 3 : 2) : 1,
        dx = (w - 0.16) / n;
      const h = Math.min(dx * 0.509, array ? 1.516 : 2.78);
      const y = kind === 'spectrum' && k.room.venue.layout === 'islands' ? 1.521 : 1.947;
      const rows = array ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5 - n / 2) * dx;
        for (const s of sides) {
          box(g, edge, x + s * dx * 0.342, y * 0.495, -0.071, 0.075, y, 0.112);
          box(g, edge, x + s * dx * 0.342, 0.059, 0, 0.12, 0.117, Math.min(l, 0.79));
        }
        for (let j = 0; j < rows; j++) {
          const v = y + (j + 0.5 - rows / 2) * h;
          box(g, edge, x, v, 0, dx - 0.027, h - 0.012, 0.146);
          const id = i + j * n;
          const type = { MS: 'wave', PB: 'chemistry', RT: 'ticker', BA: 'code', EX: 'drawing' }[
            k.room.building.code
          ];
          const map = array
            ? venueDiagram(k, [type || 'drawing', 'wave', 'code', 'map', 'drawing', 'ticker'][id])
            : galleryArtwork(k, kind, kind === 'starMap' ? (i + variant * 2) % 4 : 0);
          panel(g, map, x, v, 0.075, dx - 0.139, h - 0.124);
          if (dry) {
            box(g, metal, x, v - h / 2, 0.108, dx - 0.027, 0.057, 0.196);
            for (let j = 0; j < 3; j++)
              box(
                g,
                ['#b92d28', '#28764c', '#285c80'][j],
                x + j * 0.235,
                v - h / 2 + 0.046,
                0.142,
                0.19,
                0.034,
                0.039,
              );
          }
        }
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
