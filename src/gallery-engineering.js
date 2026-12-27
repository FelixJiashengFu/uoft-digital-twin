// Teaching models, workshop benches and exhibition frames
function galleryEngineering(k, g, f, st) {
  const { group, box, post, ball, rod, beam, ring, panel } = k,
    { kind, w, l, variant } = f;
  const { edge, wood } = st,
    steel = '#91a0a4',
    tan = '#cd974a',
    red = '#b1362d',
    rail = '#236065',
    white = '#e8e7da';
  const sides = [-1, 1],
    pi = Math.PI,
    code = k.room.building.code;
  switch (kind) {
    case 'gears': {
      const n = w > 6 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const deck = group(g, ((i + 0.5 - n / 2) * w) / n, 0, 0.151);
        deck.scale.setScalar(Math.min(1, l / 1.998));
        venueEngineering(k, deck, { kind: 'flywheel', w: 4.347, l: 1.84 }, st);
      }
      break;
    }
    case 'trussModel':
    case 'loadFrame': {
      const big = kind === 'loadFrame';
      const high = big ? 1.081 : 0.792,
        span = w * 0.779,
        rise = big ? 1.152 : 0.66;
      const z = big ? 0.735 : 0.46,
        bar = big ? 0.127 : 0.06;
      if (big) {
        box(g, '#a0a39c', 0, 0.196, 0, w, 0.392, l);
        for (let j = -6; j <= 6; j++)
          for (let i = -3; i <= 3; i++) post(g, '#5b6468', j * 0.55, 0.389, i * 0.574, 0.049, 0.013);
        const x = w * 0.452;
        for (const s of sides) {
          for (const t of sides) {
            box(g, rail, x * s, 2.81, 0.041 + t * 0.219, 0.466, 4.931, 0.069);
            box(g, steel, span * s * 0.464, 0.728, t * z, 0.319, 0.729, 0.449);
          }
          box(g, rail, x * s, 2.81, 0.034, 0.082, 4.931, 0.492);
          for (const y of [0.541, 4.915]) box(g, steel, x * s, y, 0, 0.675, 0.25, 1.952);
        }
        box(g, rail, 0, 5.107, 0, w - 0.041, 0.445, 0.925);
        for (const y of [4.919, 5.298]) box(g, '#15474e', 0, y, 0, w, 0.091, 1.184);
        for (const s of sides) {
          const x = s * 1.06;
          post(g, steel, x, 2.39, 0, 0.134, 1.798, 'metal');
          post(g, red, x, 3.307, 0, 0.293, 1.599);
          post(g, edge, x, 3.203, 0, 0.335, 0.172);
          box(g, edge, x, 2.35, 0, 0.398, 0.162, 1.781);
        }
      } else venueTable(k, g, w, l - 0.273, high, wood, edge);
      const n = big ? 6 : 5;
      const dx = span / n;
      for (const s of sides) {
        for (const y of [high, high + rise]) box(g, big ? red : rail, 0, y, s * z, span + 0.042, bar, bar);
        for (let j = 0; j <= n; j++) {
          const x = (j - n / 2) * dx;
          box(g, steel, x, high + rise / 2, s * z, bar, rise, bar);
          if (j < n)
            beam(
              g,
              big ? red : tan,
              [x, high + (j % 2) * rise, s * z],
              [x + dx, high + ((j + 1) % 2) * rise, s * z],
              bar * 0.763,
              bar * 0.717,
            );
          if (s > 0) box(g, edge, x, high + rise, 0, bar, bar, 2 * z);
          for (const y of [high, high + rise]) box(g, steel, x, y, s * z, bar * 1.628, bar * 1.628, bar * 1.122);
        }
      }
      break;
    }
    case 'robot': {
      const rear = l < 1.74,
        n = rear ? 3 : 1;
      const color = code === 'BA' ? '#d56c1e' : '#e7b234';
      for (let j = 0; j < n; j++) {
        const a = group(g, ((j + 0.5 - n / 2) * w) / n, 0, 0, (j + variant) % 2 ? pi - 0.28 : 0.24);
        a.scale.setScalar(rear ? 0.68 : 1);
        box(a, edge, 0, 0.352, 0, 2.485, 0.704, 1.438);
        box(a, steel, 0, 0.761, 0, 2.571, 0.142, 1.528);
        post(a, edge, -0.519, 0.83, 0, 0.423, 0.183);
        post(a, color, -0.519, 1.01, 0, 0.353, 0.334);
        const points = [
          [-0.519, 1.38],
          [-0.846, 2.417],
          [0.419, 2.671 - 0.348 * ((variant + j) % 3)],
          [0.892, 1.914],
        ];
        for (let i = 0; i < points.length; i++) {
          const [x, y] = points[i],
            r = 0.256 - i * 0.039;
          rod(a, color, [x, y, -r], [x, y, r], r, 'solid', 1, 24);
          rod(a, '#283541', [x, y, -r - 0.041], [x, y, r + 0.041], r * 0.711, 'metal', 1, 24);
          rod(a, steel, [x, y, -r - 0.066], [x, y, r + 0.066], r * 0.412, 'metal', 1, 16);
          if (i === 0) continue;
          const [u, v] = points[i - 1];
          beam(a, color, [x, y, 0], [u, v, 0], r * 1.54, r * 1.71);
          for (const s of sides) rod(a, edge, [x, y, s * r * 0.984], [u, v, s * r * 0.984], 0.029, 'metal');
        }
        post(a, edge, 0.892, 1.669, 0, 0.099, 0.192);
        for (const s of sides) box(a, steel, 0.892 + 0.087 * s, 1.564, 0, 0.052, 0.241, 0.119, [0, 0, s * 0.147]);
        for (const s of sides) box(a, red, 0.772, 0.925, 0.249 * s, 0.214, 0.192, 0.267);
      }
      break;
    }
    case 'electronics':
    case 'laser': {
      const large = kind === 'laser',
        tone = code === 'GB' ? red : code === 'BA' ? rail : '#364456';
      venueTable(k, g, w, large ? 2.32 : 1.479, 0.814, code === 'GB' ? red : wood, edge);
      if (large) {
        box(g, white, 0, 1.181, 0, w - 0.48, 0.73, 2.032);
        box(g, edge, 0, 1.567, -0.05, w - 1.07, 0.187, 1.56);
        for (const s of sides) box(g, tone, s * (w / 2 - 0.44), 1.694, 0, 0.357, 0.298, 2.056);
        box(g, '#83c8cb', 0, 1.771, 0, w - 1.195, 0.101, 1.92, null, 'glass');
        box(g, tone, 0, 1.779, 0.973, w - 1.154, 0.11, 0.144);
        box(g, steel, 0, 1.585, 1.096, 1.251, 0.074, 0.061, null, 'metal');
        box(g, edge, 1.374, 1.331, 1.027, 0.683, 0.269, 0.044);
        box(g, '#aaecf3', 1.374, 1.331, 1.057, 0.457, 0.136, 0.02, null, 'lit');
        break;
      }
      for (const s of sides) {
        const a = group(g, s * w * 0.248, 0.814, 0);
        for (let j = 0; j < 2; j++) {
          const x = j ? 0.624 : -0.397;
          box(a, white, x, 0.379, -0.19, j ? 0.651 : 1.19, 0.717, 0.719);
          box(a, tone, x, 0.384, 0.179, j ? 0.629 : 1.139, 0.667, 0.049);
          if (!j) panel(a, venueDiagram(k, code === 'MP' ? 'wave' : 'code'), x - 0.124, 0.376, 0.211, 0.797, 0.51);
          else box(a, '#75d0c7', x, 0.585, 0.212, 0.446, 0.141, 0.031, null, 'lit');
          for (let i = 0; i < 4; i++) {
            const u = x + (j ? ((i % 2) - 0.5) * 0.232 : 0.407),
              v = j ? 0.172 + 0.164 * Math.floor(i / 2) : 0.144 + i * 0.155;
            rod(a, i === 0 ? red : steel, [u, v, 0.219], [u, v, 0.299], 0.059, 'metal');
          }
        }
        venueChair(k, g, s * w * 0.248, 0.998, 0, tone, edge);
        box(a, '#286348', 0, 0.031, 0.51, 0.986, 0.058, 0.325);
        for (let i = -3; i <= 3; i++) box(a, i % 2 ? edge : tan, i * 0.114, 0.08, 0.51, 0.051, 0.045, 0.158);
      }
      break;
    }
    case 'press': {
      const a = group(g, 0, 0, 0, variant ? -0.258 : 0.111);
      const tone = '#234741';
      box(a, edge, 0, 0.129, 0, 3.45, 0.258, 1.917);
      const x = -0.332;
      for (const s of sides) {
        box(a, tone, x, 0.968, 0.627 * s, 2.312, 1.534, 0.222);
        box(a, wood, x, 1.529, 0, 2.765, 0.175, 1.641);
        for (let j = 0; j < 3; j++) {
          const u = x - 0.862 + j * 0.823;
          post(a, steel, u, 1.53, s * 0.61, 0.04, 0.733, 'metal');
        }
        for (const y of [0.326, 1.337, 2.257]) box(a, edge, x, y, s * 0.612, 2.609, 0.127, 0.416);
      }
      for (let j = 0; j < 3; j++) {
        const u = x - 0.862 + j * 0.823;
        rod(a, j === 1 ? red : edge, [u, 1.851, -0.719], [u, 1.851, 0.719], 0.213, 'metal', 1, 24);
        rod(a, tan, [u, 1.851, -0.792], [u, 1.851, 0.792], 0.069, 'metal');
      }
      ring(a, tone, 1.103, 1.157, 0.91, 0.795, 0.067, [0, 0, 0]);
      for (let i = 0; i < 6; i++) {
        const b = (i * pi) / 3;
        rod(a, tone, [1.103, 1.157, 0.91], [1.103 + 0.789 * Math.cos(b), 1.157 + 0.789 * Math.sin(b), 0.91], 0.033);
      }
      rod(a, tan, [1.103, 1.157, -0.646], [1.103, 1.157, 1.096], 0.126, 'metal');
      break;
    }
    case 'drone': {
      const h = st.h - 1.103;
      for (const s of sides) {
        for (const t of sides) post(g, steel, s * w * 0.486, 0, t * l * 0.483, 0.075, h, 'metal');
        for (const y of [0.153, h]) {
          box(g, edge, s * w * 0.486, y, 0, 0.122, 0.127, l * 0.97);
          box(g, edge, 0, y, s * l * 0.483, w * 0.975, 0.127, 0.122);
        }
        for (let i = -15; i <= 15; i++) {
          box(g, '#5e6f73', s * w * 0.486, h / 2, l * 0.031 * i, 0.014, h, 0.014);
          box(g, '#5e6f73', s * w * 0.486, (h * (i + 15)) / 30, 0, 0.014, 0.014, l * 0.97);
        }
        for (let j = 0; j < 3; j++) {
          const x = s * 2.157,
            z = (j - 1) * 3.42,
            y = 1.42 + ((j + s + 1) % 3) * 0.877;
          const tone = j % 2 ? red : '#205583';
          post(g, edge, x, 0, z, 0.035, y - 0.771);
          ring(g, tone, x, y, z, 0.842, 0.063, [0, 0, 0]);
          ring(g, white, x, y, z, 0.786, 0.032, [0, 0, 0], 'lit');
        }
      }
      for (const [x, y, z, rot] of [
        [-0.833, 2.608, 2.393, -0.184],
        [1.137, 3.181, -1.261, 0.226],
      ]) {
        const air = group(g, x, y, z, rot);
        air.rotation.z = rot;
        post(g, steel, x, y, z, 0.007, h - y);
        box(air, white, 0, 0, 0, 0.686, 0.303, 0.735);
        ball(air, edge, 0, -0.147, 0.293, 0.155);
        for (const a of sides)
          for (const b of sides) {
            beam(air, edge, [0, 0, 0], [a * 0.682, 0.02, b * 0.682], 0.116);
            post(air, red, a * 0.682, 0, b * 0.682, 0.097, 0.205);
            box(air, edge, a * 0.682, 0.213, b * 0.682, 0.786, 0.027, 0.097, [0, a * b * 0.27, 0]);
            ring(air, steel, a * 0.682, 0.217, b * 0.682, 0.414, 0.019);
          }
      }
      break;
    }
    case 'flume': {
      box(g, edge, 0, 0.276, 0, w - 0.344, 0.552, l);
      box(g, '#42899d', 0, 0.68, 0, w - 0.512, 0.261, l - 0.104);
      for (let j = 0; j < 16; j++) {
        const z = (j / 16 - 0.5) * l;
        box(g, '#83cbd3', 0, 0.813, z + 0.136, w - 0.565, 0.019, 0.042);
        if (j % 2 === 0) box(g, steel, 0, 0.884, z + 0.136, 0.476, 0.163, 0.083, [0, j * 0.682, 0]);
      }
      for (const s of sides) {
        box(g, '#8ee1d5', 0, 1.078, s * (l / 2 - 0.051), w - 0.385, 1.026, 0.059, null, 'glass');
        box(g, '#91b5c1', s * (w / 2 - 0.191), 1.091, 0, 0.067, 1.026, l, null, 'glass');
        box(g, steel, s * (w / 2 - 0.194), 1.618, 0, 0.1, 0.083, l);
        for (let i = 0; i < 9; i++)
          box(g, steel, s * (w / 2 - 0.194), 1.066, ((i - 4) * (l - 0.108)) / 8, 0.09, 1.178, 0.071);
      }
      for (const s of sides) box(g, red, 0, 1.843, s * l * 0.269, w, 0.335, 0.291);
      break;
    }
    case 'pump': {
      box(g, edge, 0, 0.196, 0, w, 0.392, l);
      for (let j = 0; j < 3; j++) {
        const a = group(g, (j - 1) * w * 0.307, 0.392, 0);
        const tone = j % 2 ? rail : '#32628b';
        box(a, steel, 0, 0.119, 0, 1.978, 0.238, 0.861);
        rod(a, tone, [-0.914, 0.594, 0], [0.252, 0.594, 0], 0.396, 'solid', 1, 24);
        for (let i = 0; i < 12; i++) {
          const u = (i * pi) / 6;
          box(a, tone, -0.355, 0.594 + Math.sin(u) * 0.41, Math.cos(u) * 0.41, 1.034, 0.048, 0.106, [u, 0, 0]);
        }
        rod(a, steel, [0.14, 0.595, 0], [0.548, 0.595, 0], 0.141, 'metal');
        rod(a, red, [0.538, 0.594, -0.321], [0.538, 0.594, 0.353], 0.358, 'solid', 1, 28);
        post(a, red, 0.55, 0.655, 0, 0.132, 0.685);
        post(a, steel, 0.55, 1.341, 0, 0.215, 0.083, 'metal');
        ring(a, white, 0.538, 0.594, 0.363, 0.263, 0.019, [0, 0, 0]);
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
