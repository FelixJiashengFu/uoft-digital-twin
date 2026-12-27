function venueLife(k, g, f, style) {
  const { box, group, ball, post, panel, texture, rod, ring, rock, rand } = k;
  const { wood, metal, edge, accent } = style;
  const { kind, w, l } = f;
  const pi = Math.PI,
    sides = [-1, 1];
  const white = '#f6f4e6',
    red = '#bf352d',
    stone = '#beab92';
  switch (kind) {
    case 'bleachers':
    case 'rinkSide': {
      const ice = kind === 'rinkSide';
      for (let j = 0; j < 4; j++) {
        const z = ((1.5 - j) * l) / 4,
          y = 0.284 + j * 0.371;
        box(g, ice ? '#805430' : '#2b4772', 0, y / 2, z, w, y, l / 4);
        box(g, ice ? '#bc8b51' : '#396aab', 0, y + 0.046, z, w, 0.092, l / 4);
        for (let i = -8; i <= 8; i++) {
          const x = i * 0.781;
          box(g, i % 6 === 0 ? white : accent, x, y + 0.207, z - 0.081, 0.651, 0.37, 0.083, [-0.106, 0, 0]);
        }
      }
      if (ice) {
        box(g, white, 0, 0.537, l / 2 - 0.078, w, 1.077, 0.157);
        box(g, red, 0, 1.07, l / 2 - 0.065, w, 0.063, 0.182);
        box(g, '#f4c33e', 0, 0.081, l / 2 - 0.004, w, 0.156, 0.047);
        box(g, '#acd7e4', 0, 1.791, l / 2 - 0.083, w, 1.462, 0.038, null, 'glass');
        for (let j = -4; j <= 4; j++) post(g, metal, j * 1.875, 1.12, l / 2 - 0.085, 0.031, 1.39, 'metal');
      }
      break;
    }
    case 'hoop': {
      box(g, edge, 0, 1.94, -0.19, 0.331, 3.841, 0.386);
      box(g, '#3c5e85', 0, 1.078, -0.151, 0.68, 2.133, 0.572);
      box(g, edge, 0, 3.61, 0.866, 0.269, 0.211, 2.284);
      const board = group(g, 0, 3.426, 1.973);
      box(board, '#d0edf9', 0, 0, 0, 2.229, 1.389, 0.074, null, 'glass');
      for (const s of sides)
        for (const q of [0.3, 1]) {
          box(board, white, s * 1.09 * q, 0, 0.055, 0.054, 1.369 * q, 0.066);
          box(board, white, 0, s * 0.676 * q, 0.055, 2.211 * q, 0.054, 0.066);
        }
      ring(board, '#e9552e', 0, -0.38, 0.365, 0.264, 0.029);
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6;
        for (const s of sides)
          rod(
            board,
            white,
            [0.26 * Math.cos(a), -0.39, 0.365 + 0.26 * Math.sin(a)],
            [0.161 * Math.cos(a + s * 0.98), -0.88, 0.365 + 0.161 * Math.sin(a + s * 0.98)],
            0.007,
          );
      }
      break;
    }
    case 'goal':
      for (const s of sides) {
        post(g, red, 0.994 * s, 0, 0.49, 0.049, 1.286);
        rod(g, red, [0.994 * s, 0, 0.49], [0.909 * s, 0, -0.518], 0.047);
        rod(g, red, [0.994 * s, 1.286, 0.49], [0.909 * s, 0, -0.518], 0.036);
      }
      rod(g, red, [-0.994, 1.286, 0.49], [0.994, 1.286, 0.49], 0.053);
      for (let j = -10; j <= 10; j++) rod(g, white, [j * 0.097, 1.263, 0.49], [j * 0.091, 0, -0.51], 0.009);
      for (let j = 0; j < 15; j++) {
        const z = -0.51 + j / 14,
          y = (1.266 * j) / 14,
          a = 0.91 + j * 0.005;
        rod(g, white, [-a, y, z], [a, y, z], 0.01);
      }
      break;
    case 'garden':
      box(g, stone, 0, 0.192, 0, w, 0.385, l);
      box(g, '#5c7f42', 0, 0.39, 0, w - 0.183, 0.073, l - 0.212);
      for (const s of sides) {
        const host = group(g, 0.12 * s, 0.39, s * 1.914);
        post(host, '#6e412a', 0, 0, 0, 0.169, 2.898, 'solid', 0.57);
        for (let i = 0; i < 16; i++) {
          const a = i * 2.399,
            r = rand() * 1.146;
          const x = r * Math.sin(a),
            z = r * Math.cos(a),
            y = 2.351 + rand() * 1.664;
          rod(host, '#765136', [0, 1.57, 0], [x, y, z], 0.051);
          rock(host, ['#669247', '#8ba74c', '#94ad4f', '#407749'][i % 4], x, y, z, 0.887, 0.934, 0.814, [0, a, 0]);
        }
      }
      for (let i = 0; i < 82; i++) {
        const x = (rand() - 0.5) * (w - 0.428),
          z = (rand() - 0.5) * (l - 0.441);
        rock(g, ['#517d45', '#76a757', '#346c4d'][i % 3], x, 0.586, z, 0.221, 0.246, 0.212, [0, i, 0]);
        if (i % 2) ball(g, i % 3 ? '#f5b79f' : '#ffd35a', x, 0.819, z, 0.084, 0.071, 0.074);
      }
      break;
    case 'fountain':
      post(g, stone, 0, 0, 0, 0.89, 0.649, 'solid', 1, 28);
      post(g, '#66a7bf', 0, 0.654, 0, 0.817, 0.03, 'metal', 1, 28);
      ring(g, stone, 0, 0.702, 0, 0.848, 0.078);
      post(g, stone, 0, 0.637, 0, 0.148, 0.975);
      post(g, stone, 0, 1.299, 0, 0.131, 0.338, 'solid', 3.87);
      ball(g, metal, 0, 1.797, 0, 0.149);
      for (let i = 0; i < 9; i++) {
        const a = (i * 2 * pi) / 9;
        rod(
          g,
          '#adddea',
          [0.482 * Math.cos(a), 1.591, 0.482 * Math.sin(a)],
          [0.61 * Math.cos(a), 0.696, 0.61 * Math.sin(a)],
          0.014,
          'lit',
        );
      }
      break;
    case 'hearth':
      box(g, edge, 0, 1.301, -0.329, w, 2.585, 0.824);
      for (const s of sides) {
        box(g, stone, s * 1.925, 1.115, 0, 0.77, 2.193, 1.14);
        for (let i = 0; i < 5; i++) box(g, '#dec8a4', s * 1.918, 0.265 + i * 0.426, 0.593, 0.781, 0.399, 0.167);
      }
      box(g, stone, 0, 2.24, 0, 4.635, 0.392, 1.389);
      box(g, '#79523c', 0, 2.511, 0, w + 0.21, 0.187, 1.45);
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.206;
        rock(g, i % 2 ? '#e56123' : '#ec9d39', x, 0.461, 0.348, 0.281, 0.443 + rand() * 0.54, 0.299, [
          0,
          0,
          rand() - 0.5,
        ]);
        ball(g, '#ffd26f', x, 0.387, 0.501, 0.146, 0.291 + rand() * 0.283, 0.121, 'lit');
      }
      for (const y of [0.121, 0.299]) rod(g, '#422420', [-1.36, y, 0.632], [1.36, y, 0.632], 0.118);
      break;
    case 'coffeeBar': {
      box(g, wood, 0, 0.521, 1.362, w, 1.043, 1.091);
      for (let i = -30; i <= 30; i++) box(g, '#b38355', i * 0.147, 0.541, 1.914, 0.063, 0.965, 0.044);
      box(g, '#f2dfb6', 0, 1.074, 1.348, w, 0.144, 1.193);
      box(g, edge, 0, 1.715, -1.654, w, 3.428, 0.428);
      const menu = texture('menu', 640, 384, (c, w, h) => {
        c.fillStyle = '#21423a';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#f7d692';
        c.font = 'italic bold 51px Georgia';
        c.fillText('College Café', 43, 76);
        c.fillStyle = '#f6efda';
        c.font = '29px system-ui';
        ['ESPRESSO', 'FLAT WHITE', 'CHAI LATTE', 'FILTER COFFEE'].forEach((type, i) => {
          c.fillText(type, 45, 148 + 59 * i);
          c.fillText(['◆', '◆ ◆', '◆ ◆', '◆'][i], 482, 148 + 59 * i);
        });
      });
      panel(g, menu, 0, 2.255, -1.401, 4.082, 2.249);
      for (const s of sides) {
        const host = group(g, s * 3.287, 0, -1.288);
        for (let j = 0; j < 4; j++) {
          box(host, wood, 0, 1.124 + j * 0.588, 0, 2.258, 0.069, 0.489);
          for (let i = -3; i <= 3; i++)
            post(host, white, i * 0.283, 1.177 + j * 0.588, 0, 0.088, 0.182, 'solid', 1.23);
        }
        box(g, metal, s * 2.761, 1.566, 1.331, 1.444, 0.843, 0.67, null, 'metal');
        box(g, edge, s * 2.761, 1.492, 1.672, 1.267, 0.517, 0.048);
        for (const t of sides) post(g, white, s * 2.761 + t * 0.274, 1.246, 1.76, 0.085, 0.193);
      }
      for (let i = -3; i <= 3; i++) {
        post(g, i % 2 ? accent : white, i * 0.341, 1.155, 1.64, 0.089, 0.239, 'solid', 1.28);
        post(g, edge, i * 0.341, 1.39, 1.64, 0.118, 0.026);
      }
      break;
    }
    case 'reception':
    case 'benchBar':
    case 'counsel': {
      const court = kind === 'benchBar',
        reception = kind === 'reception';
      const y = court ? 1.46 : reception ? 1.148 : 0.833;
      if (court) box(g, edge, 0, 0.17, 0, w, 0.345, l);
      box(g, wood, 0, y / 2, 0.429, w - 0.144, y, 0.772);
      box(g, edge, 0, y, 0.429, w, 0.092, 0.873);
      for (let i = 0; i < Math.floor(w * 7); i++)
        box(g, metal, i * 0.14 - w / 2 + 0.126, y * 0.508, 0.817, 0.024, y * 0.789, 0.027);
      const people = court ? 3 : 2;
      for (let i = 0; i < people; i++) {
        const x = ((i + 0.5) / people - 0.5) * w;
        venueChair(k, group(g, 0, court ? 0.35 : 0, 0), x, -0.456, pi, accent, edge, true);
        if (reception) {
          box(g, '#34495d', x, y + 0.389, 0.388, 0.808, 0.467, 0.063);
          post(g, metal, x, y, 0.388, 0.031, 0.37);
        } else {
          venueBook(k, g, x + 0.276, y + 0.05, 0.436, true);
          rod(g, edge, [x - 0.227, y + 0.057, 0.456], [x - 0.173, y + 0.43, 0.22], 0.013);
          ball(g, edge, x - 0.173, y + 0.43, 0.22, 0.049);
        }
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
