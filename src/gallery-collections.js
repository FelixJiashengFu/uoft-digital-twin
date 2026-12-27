// Book arts, archive furniture and special collections. Keep the face of the
// shelves modelled even when seen obliquely from the aisle.
function collectionCover(k, kind, i) {
  return k.texture('edition' + kind + i, 256, 340, (c, w, h, rnd) => {
    const paper = ['#b85237', '#f2dc9a', '#304e5e', '#2e7066', '#e9e2cf', '#622637'][i % 6];
    const ink = i % 3 === 1 ? '#1b3a46' : '#fff5cd';
    c.fillStyle = paper;
    c.fillRect(0, 0, w, h);
    c.fillStyle = ink;
    c.font = 'bold 24px Georgia';
    c.fillText(k.room.building.code + '    /    0' + (i + 1), 19, 39);
    c.fillRect(19, 56, 218, 2);
    c.strokeStyle = ink;
    c.lineWidth = 1.8;
    if (kind === 'manuscript') {
      c.fillStyle = '#f4dfab';
      c.fillRect(11, 10, w - 22, h - 20);
      c.fillStyle = i % 2 ? '#254768' : '#922919';
      c.font = 'bold 76px Georgia';
      c.fillText('AEVOSU'[i], 30, 91);
      for (let j = 0; j < 26; j++) {
        const left = j < 6 ? 92 : 32;
        c.fillStyle = j % 11 ? '#473128' : '#9b4126';
        for (let x = left; x < 209; x += 7 + rnd() * 8) c.fillRect(x, 33 + j * 10.65, 6 + rnd() * 7, 3 + rnd());
      }
      c.strokeStyle = '#c89340';
      c.strokeRect(24, 22, w - 48, h - 44);
    } else if (kind === 'herbCase') {
      c.fillStyle = '#f7efdd';
      c.fillRect(12, 13, w - 24, h - 26);
      c.strokeStyle = '#7f673b';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(130, 255);
      c.lineTo(117, 57);
      c.stroke();
      for (let j = 0; j < 9; j++) {
        if (i % 3 === 0 && j % 3 === 0) continue;
        c.fillStyle = ['#6a7036', '#4c5129', '#a07b3c'][j % 3];
        c.beginPath();
        c.ellipse(
          j % 2 ? 94 : 151,
          55 + j * 19,
          25 + i * 2.5 + j * 1.26,
          6 + (i % 3) * 4 + j * 0.72,
          (j % 2 ? 1 : -1) * (0.46 + i * 0.13),
          0,
          7,
        );
        c.fill();
      }
      c.fillStyle = '#58433b';
      c.font = '17px Georgia';
      c.fillText('Herbarium   ·   ' + (14 + i), 41, 296);
      c.fillRect(34, 268, w - 68, 1.8);
    } else {
      for (let j = 0; j < 18; j++) {
        c.beginPath();
        c.ellipse(128, 157, 82 - j * 2, 27 + j * 2, i * 0.9 + j * 0.1, 0, 7);
        c.stroke();
      }
      c.fillStyle = ink;
      c.font = 'bold 24px Georgia';
      c.fillText(kind === 'recordWall' ? 'ÉTUDES' : k.room.building.code === 'EJ' ? 'SONATA' : 'FOLIO', 19, 278);
      c.fillRect(19, 292, 205, 1.6);
      c.fillRect(19, 300, 108, 2.6);
    }
  });
}
function galleryCollections(k, g, f, st) {
  const { box, rod, post, panel, ball, group, ring, rand } = k,
    { kind, w, l, variant } = f;
  const { wood, edge, metal } = st,
    brass = '#c7a058',
    ink = '#202932',
    ivory = '#e2cb99';
  const sides = [-1, 1],
    pi = Math.PI;
  switch (kind) {
    case 'rareStacks':
    case 'curvedStacks': {
      const curve = kind === 'curvedStacks',
        n = curve ? 10 : 5,
        dx = curve ? (w - 0.62) / n : w / n;
      for (let j = 0; j < n; j++) {
        const t = (2 * j + 1) / n - 1,
          x = (t * n * dx) / 2;
        const a = group(g, x, 0, curve ? -0.956 + 2.11 * t * t : 0, curve ? -0.66 * t : 0);
        const high = curve ? 2.86 : 3.26;
        const bay = dx * (curve ? 1 + 0.25 * t * t : 1);
        bookBay(k, group(a, 0, 0, curve ? 0.021 : 0.112), bay, high, j % 2);
        if (!curve) {
          bookBay(k, group(a, 0, 0, -0.112, pi), bay, high, (j + 1) % 2);
          for (const s of sides) box(a, st.lamp, 0, high - 0.06, s * 0.191, bay - 0.068, 0.028, 0.024, null, 'lit');
        }
        for (const y of [0.075, high]) box(a, wood, 0, y, 0, bay + 0.041, 0.15, 0.54);
        box(a, curve ? '#c48947' : '#64341d', -bay / 2, high / 2, 0, 0.1, high, 0.61);
        box(a, brass, 0, high, 0.281, 0.339, 0.078, 0.026, null, 'metal');
      }
      break;
    }
    case 'apothecary':
    case 'cardFile':
    case 'typeCase': {
      const med = kind === 'apothecary',
        type = kind === 'typeCase';
      const rows = type ? 8 : med ? 7 : 6,
        h = type ? 1.23 : med ? 2.37 : 1.62;
      const n = Math.round(w / (type ? 0.82 : med ? 0.487 : 0.414)),
        dx = (w - 0.156) / n,
        dy = (h - 0.226) / rows;
      const face = Math.min(0.54, l / 2 - 0.135);
      box(g, '#38241b', 0, h / 2, 0, w - 0.04, h, face * 2);
      for (const y of [0.073, h - 0.045]) box(g, wood, 0, y, 0, w, 0.127, face * 2 + 0.16);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < rows; j++) {
          const x = (i - (n - 1) / 2) * dx,
            y = 0.137 + (j + 0.5) * dy;
          const z = face + (l > 1.45 && (i + 3 * j + variant) % 23 === 8 ? 0.23 : 0.052);
          const color = med ? ['#854a30', '#79432d', '#874c26'] : ['#975b37', '#a66638', '#b07241'];
          box(g, color[(i + j) % 3], x, y, z / 2, dx - 0.017, dy - 0.015, z);
          box(g, brass, x, y + dy * 0.108, z + 0.009, dx * 0.49, dy * 0.401, 0.022, null, 'metal');
          box(g, ivory, x, y + dy * 0.108, z + 0.022, dx * 0.39, dy * 0.26, 0.009);
          box(g, ink, x, y + dy * 0.118, z + 0.028, dx * (0.11 + rand() * 0.144), 0.008, 0.006);
          box(g, brass, x, y - dy * 0.212, z + 0.034, dx * 0.302, 0.033, 0.074, null, 'metal');
        }
      if (type)
        for (let i = -1; i <= 1; i++) {
          const b = group(g, i * w * 0.314, h + 0.036, 0, i * 0.075);
          box(b, edge, 0, 0, 0, w * 0.271, 0.046, 0.785);
          for (let z = -3; z <= 3; z++)
            for (let j = -5; j <= 5; j++)
              box(
                b,
                j % 4 ? '#aba39a' : brass,
                j * w * 0.023,
                0.036,
                z * 0.101,
                w * 0.021,
                0.064 + rand() * 0.016,
                0.095,
              );
        }
      if (!med && !type) for (let i = -1; i <= 1; i++) venueBook(k, g, i * w * 0.316, h + 0.02, 0, i === 0);
      break;
    }
    case 'journals':
    case 'manuscript':
    case 'recordWall':
    case 'filmStore':
    case 'herbCase': {
      const film = kind === 'filmStore',
        disc = kind === 'recordWall',
        plate = kind === 'herbCase',
        folio = kind === 'manuscript';
      const deep = l > 1.4,
        h = disc ? 3.1 : plate ? 2.24 : deep && !film ? 1.43 : 2.141;
      const d = Math.min(l - 0.1, deep ? 1.01 : 0.508);
      const rows = disc ? 4 : plate ? 2 : film ? 5 : deep ? 2 : 3,
        n = Math.floor(w / (disc ? 0.823 : plate ? 0.765 : film ? 0.55 : 0.537));
      const dx = (w - 0.141) / n,
        dy = (h - 0.16) / rows;
      box(g, disc ? ink : wood, 0, h / 2, 0, w, h, 0.104);
      for (let i = 0; i <= rows; i++) box(g, wood, 0, 0.094 + dy * i, 0, w, 0.056, d);
      for (const s of sides) box(g, wood, s * (w / 2 - 0.034), h / 2, 0, 0.068, h, d);
      for (const sign of (deep || k.room.venue.layout === 'stacks') && !disc ? [1, -1] : [1]) {
        const a = group(g, 0, 0, 0, sign < 0 ? pi : 0);
        for (let j = 0; j < rows; j++) {
          const base = 0.128 + j * dy;
          box(a, brass, 0, base + 0.021, d / 2, w, 0.052, 0.021, null, 'metal');
          for (let i = 0; i < n; i++) {
            const x = (i + 0.5 - n / 2) * dx,
              index = (2 * j + i + variant) % 6;
            if (film) {
              for (let r = 0; r < 3 + (index % 2); r++) {
                const y = base + r * 0.081;
                post(a, r % 2 ? '#8c9794' : '#576b71', x, y, d * 0.251, 0.21, 0.075, 'metal', 1, 20);
                box(a, ivory, x, y + 0.037, d * 0.251 + 0.205, 0.162, 0.042, 0.021);
              }
            } else {
              const width = Math.min(dx * 0.835, dy * 0.714),
                height = disc ? width : width * 1.263;
              const z = d * 0.302;
              if (disc) {
                rod(
                  a,
                  '#192025',
                  [x + width * 0.235, base + height / 2, z - 0.088],
                  [x + width * 0.235, base + height / 2, z - 0.072],
                  width * 0.5,
                  'metal',
                  1,
                  32,
                );
                ring(a, '#566068', x + width * 0.235, base + height / 2, z - 0.07, width * 0.46, 0.005, [0, 0, 0]);
              }
              const page = group(a, disc ? x - 0.07 : x, base + height / 2, z);
              page.rotation.x = disc ? 0 : -0.24;
              box(page, ivory, 0, 0, 0, width, height, 0.043);
              panel(page, collectionCover(k, kind, index), 0, 0, 0.023, width - 0.008, height - 0.008);
            }
          }
        }
      }
      break;
    }
    case 'binding':
    case 'scanner': {
      const scan = kind === 'scanner';
      venueTable(k, g, w, 1.72, 0.849, scan ? '#beab93' : wood, edge);
      for (const dir of sides) {
        const a = group(g, w * 0.248 * dir, 0.85, 0, dir * 0.043);
        if (scan) {
          box(a, ink, 0, 0.057, 0, 1.491, 0.114, 1.01);
          for (const s of sides) {
            const b = group(a, 0.317 * s, 0.316, 0);
            b.rotation.z = s * 0.49;
            box(b, edge, 0, 0, 0, 0.72, 0.097, 0.94);
            box(b, '#782e1d', 0, 0.067, 0, 0.707, 0.034, 0.883);
            box(b, ivory, 0, 0.116, 0, 0.681, 0.101, 0.86);
            panel(b, collectionCover(k, 'manuscript', s + 1), 0, 0.168, 0, 0.631, 0.83, [-pi / 2, 0, 0]);
            post(a, metal, 0.663 * s, 0.079, -0.404, 0.036, 1.243, 'metal');
            box(a, ink, 0.663 * s, 1.34, 0.004, 0.094, 0.072, 0.958);
            box(a, '#fffde5', s * 0.663, 1.303, 0.004, 0.069, 0.016, 0.887, null, 'lit');
            box(a, ink, s * 0.278, 1.273, 0.011, 0.228, 0.163, 0.22);
            post(a, metal, s * 0.278, 1.118, 0.011, 0.071, 0.099, 'metal');
          }
          box(a, edge, 0, 1.341, 0, 1.38, 0.075, 0.114);
        } else {
          box(a, wood, 0, 0.075, -0.18, 1.68, 0.15, 0.755);
          for (const s of sides) post(a, brass, 0.699 * s, 0.13, -0.18, 0.05, 0.976, 'metal');
          box(a, wood, 0, 0.922, -0.18, 1.66, 0.135, 0.182);
          post(a, edge, 0, 0.368, -0.18, 0.046, 0.849, 'metal');
          rod(a, brass, [-0.336, 1.16, -0.18], [0.336, 1.16, -0.18], 0.028, 'metal');
          box(a, edge, 0, 0.451, -0.18, 1.302, 0.087, 0.642);
          for (let j = 0; j < 4; j++)
            box(a, j % 2 ? ivory : '#7d361e', 0, 0.184 + j * 0.065, -0.18, 0.761, 0.062, 0.579);
          venueBook(k, a, 0, 0, 0.545, true, 1.54);
          venueBook(k, a, 0.64, 0, 0.53, false, 1.36);
        }
      }
      break;
    }
    case 'glassCase':
    case 'chemCase':
    case 'rockCore':
    case 'scopeCase':
    case 'trophies': {
      const cup = kind === 'trophies',
        core = kind === 'rockCore',
        optic = kind === 'scopeCase';
      const n = Math.max(2, Math.floor(w / (cup ? 1.156 : 1.377))),
        dx = w / n;
      const d = Math.min(l - 0.1, 1.12),
        base = 0.858,
        h = l < 1.97 ? 2.472 : 2.12;
      box(g, edge, 0, base / 2, 0, w, base, d);
      box(g, wood, 0, base / 2 + 0.037, d / 2, w - 0.196, base - 0.19, 0.027);
      for (let i = 0; i <= n; i++) {
        const x = ((i - n / 2) * (w - 0.066)) / n;
        for (const s of sides)
          box(g, metal, x, (base + h) / 2, s * (d / 2 - 0.024), 0.054, h - base, 0.049, null, 'metal');
        if (i === n) break;
        const a = group(g, (i + 0.5 - n / 2) * dx, base, 0);
        box(a, ivory, 0, 0.098, d * 0.418, 0.39, 0.147, 0.021, [-0.36, 0, 0]);
        for (let j = 0; j < 3; j++)
          box(a, edge, 0, 0.098 + j * 0.028, d * 0.418 + 0.014 - j * 0.01, 0.28 - 0.045 * j, 0.01, 0.01);
        if (cup) {
          const color = [brass, '#e4dcbd', '#b07147'][i % 3],
            lift = i % 2 ? 0.025 : 0.156;
          box(a, ink, 0, 0.109 + lift / 2, 0, 0.475, 0.218 + lift, 0.414);
          box(a, color, 0, 0.131 + lift, 0.21, 0.252, 0.106, 0.019, null, 'metal');
          post(a, color, 0, 0.218 + lift, 0, 0.177, 0.153, 'metal', 0.32, 20);
          post(a, color, 0, 0.361 + lift, 0, 0.056, 0.345, 'metal', 1.421, 16);
          post(a, color, 0, 0.63 + lift, 0, 0.104, 0.315, 'metal', 2.317, 28);
          ring(a, color, 0, 0.94 + lift, 0, 0.247, 0.023);
          for (const s of sides) ring(a, color, 0.226 * s, 0.807 + lift, 0, 0.134, 0.023, [0, 0, 0]);
        } else if (core) {
          const rocks = ['#76544c', '#7e735e', '#a95736', '#c0ae90', '#889999'];
          for (let j = 0; j < 5; j++) {
            const x = (j - 2) * dx * 0.165;
            let y = 0;
            for (let t = 0; t < 6; t++) {
              const len = 0.078 + rand() * 0.116;
              post(a, rocks[(j + i + t) % 5], x, y, 0, 0.085, len - 0.003, 'solid', 1, 8);
              y += len;
            }
          }
        } else if (optic) {
          post(a, ink, 0, 0, 0, 0.29, 0.119);
          post(a, brass, 0, 0.117, -0.142, 0.049, 0.721, 'metal');
          box(a, ink, 0, 0.388, 0, 0.39, 0.05, 0.37);
          rod(a, brass, [0, 0.489, 0.115], [0, 1.015, -0.099], 0.082, 'metal');
          rod(a, ink, [0, 0.903, -0.047], [0, 1.094, -0.13], 0.062, 'metal');
          rod(a, brass, [-0.174, 0.773, -0.065], [0.174, 0.773, -0.065], 0.059, 'metal');
          for (const s of sides) rod(a, ink, [s * 0.15, 0.773, -0.065], [s * 0.226, 0.773, -0.065], 0.099);
        } else {
          for (let j = -1; j <= 1; j++) {
            const x = j * dx * 0.29,
              rise = 0.491 + rand() * 0.34;
            const color = ['#65a5a2', '#8b4945', '#c99b3a', '#416998'][(i + j + 1) % 4];
            post(a, color, x, 0.016, 0, 0.147, rise * 0.55, 'solid', j ? 0.44 : 0.86, 20);
            post(a, '#c6f4fd', x, 0.008, 0, 0.167, rise * 0.724, 'glass', 0.298, 20);
            post(a, '#9bbcc3', x, rise * 0.724, 0, 0.043, 0.273, 'metal');
            ring(a, metal, x, rise * 0.724 + 0.274, 0, 0.048, 0.012);
          }
        }
      }
      box(g, edge, 0, h, 0, w, 0.095, d);
      box(g, '#fff7dd', 0, h - 0.052, 0, w - 0.056, 0.019, d - 0.164, null, 'lit');
      box(g, '#bbdef0', 0, (h + base) / 2, d / 2, w, h - base, 0.013, null, 'glass');
      break;
    }
    default:
      return false;
  }
  return true;
}
