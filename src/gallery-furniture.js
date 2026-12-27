function galleryFurniture(k, g, f, st) {
  const { box, post, group, ball, rod, ring, panel } = k;
  const { kind, w, l, variant } = f;
  const { edge, metal, accent, wood } = st;
  const pi = Math.PI,
    sides = [-1, 1];
  switch (kind) {
    case 'studyBar':
    case 'bar':
    case 'longStudy':
    case 'studyTable':
    case 'linen': {
      const bar = kind === 'bar' || kind === 'studyBar',
        cloth = kind === 'linen';
      const n = Math.max(1, Math.floor(w / (cloth ? 1.04 : 1.237)));
      const wide = Math.min(bar ? 0.773 : 1.38, l * 0.545),
        high = bar ? 0.995 : 0.79;
      const top = group(g, 0, 0, bar ? -0.27 : 0);
      venueTable(k, top, w - 0.071, wide, high, cloth ? '#e5dfcc' : wood, st.historic ? wood : edge);
      if (bar) box(top, wood, 0, 0.475, -wide * 0.411, w - 0.124, 0.888, 0.092);
      if (cloth) for (const s of sides) box(g, '#eeeada', 0, 0.58, s * wide * 0.5, w - 0.079, 0.377, 0.026);
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5 - n / 2) * w) / n;
        if (!bar && !cloth && j % 2 === 0) venueLamp(k, top, x, high, 0, st.historic);
        for (const s of bar ? [1] : sides) {
          const z = (wide / 2 + (bar ? 0.261 : 0.307)) * s;
          if (bar) {
            post(top, edge, x, 0, z, 0.242, 0.059, 'metal');
            post(top, metal, x, 0, z, 0.036, 0.641, 'metal');
            post(top, accent, x, 0.647, z, 0.246, 0.108);
            ring(top, metal, x, 0.271, z, 0.149, 0.019);
          } else venueChair(k, top, x, z, s > 0 ? 0 : pi, cloth ? '#772332' : accent, edge, st.id === 'tory');
          if (cloth) {
            post(top, '#f7f5ea', x, high + 0.009, s * 0.384, 0.173, 0.023);
            post(top, '#bd9962', x + 0.284, high + 0.012, s * 0.39, 0.043, 0.133, 'metal');
          } else if ((j + variant + s) % 3 !== 0)
            venueBook(k, top, x + 0.056, high + 0.009, s * wide * 0.219, (j + variant) % 2 === 1, 0.83);
        }
      }
      break;
    }
    case 'oakPods':
    case 'slatAlcove': {
      const oak = kind === 'oakPods',
        n = Math.max(1, Math.floor(w / 2.3)),
        pitch = w / n;
      for (let j = 0; j < n; j++) {
        const pod = group(g, (j + 0.5 - n / 2) * pitch, 0, 0);
        box(pod, wood, 0, 0.839, -l * 0.426, pitch - 0.03, 1.651, 0.157);
        box(pod, wood, 0, 0.222, -l * 0.289, pitch - 0.088, 0.441, 0.538);
        box(pod, oak ? '#b96230' : '#b2a081', 0, 0.476, -l * 0.269, pitch - 0.114, 0.134, 0.507);
        box(pod, oak ? '#b96230' : '#b2a081', 0, 0.828, -l * 0.347, pitch - 0.105, 0.679, 0.118);
        for (const s of sides) box(pod, wood, s * (pitch / 2 - 0.047), 0.859, 0, 0.088, 1.712, l - 0.058);
        if (oak) {
          const desk = group(pod, 0, 0, l * 0.099);
          venueTable(k, desk, pitch - 0.498, 0.652, 0.782, '#e2ba83', edge);
          venueBook(k, desk, 0, 0.789, 0, true);
        } else {
          for (let i = 0; i < 26; i++) {
            const x = ((i - 12.5) * pitch) / 26;
            const angle = Math.sin(i * 0.151);
            box(pod, wood, x, 2.092, -l * 0.369, pitch * 0.029, 4.041, 0.138 + 0.163 * angle);
            box(pod, '#503921', x + pitch * 0.017, 2.171, -l * 0.411, pitch * 0.011, 3.881, 0.068);
            box(pod, wood, x, 3.947 - 0.376 * angle, 0, pitch * 0.027, 0.106, l, [0.37, 0, 0]);
          }
        }
      }
      break;
    }
    case 'podRow': {
      const n = 6,
        dx = (w - 0.053) / n;
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5 - n / 2) * dx;
        const t = (u + f.x) / 6.52;
        const desk = group(g, u, 0, 0.124 - 0.263 * t * t, t * 0.086);
        box(desk, '#e3e2d2', 0, 0.801, -0.358, dx + 0.019, 0.064, 0.599);
        box(desk, edge, 0, 0.439, -0.549, dx, 0.673, 0.048);
        venueChair(k, desk, 0, 0.202, 0, '#456575', edge, true);
        if (j % 3 === 1) venueBook(k, desk, 0, 0.834, -0.349, true);
        if (j % 2 === 0) box(desk, '#aaaa97', 0.241, 0.842, -0.416, 0.087, 0.015, 0.084);
      }
      break;
    }
    case 'foldSeats':
    case 'lectureRows':
    case 'businessSeats':
    case 'baderSeats':
    case 'choir': {
      const chairs = Math.max(2, Math.floor(w / 0.685)),
        pitch = w / chairs,
        fold = kind === 'foldSeats';
      for (let j = 0; j < chairs; j++) {
        const node = group(g, (j + 0.5 - chairs / 2) * pitch, 0, 0, (j - chairs / 2) * 0.017);
        const color = kind === 'lectureRows' ? '#252929' : kind === 'businessSeats' ? '#504938' : accent;
        if (fold) {
          for (const s of sides) {
            rod(node, edge, [s * 0.228, 0, -0.239], [s * 0.228, 0.548, 0.236], 0.023);
            rod(node, edge, [s * 0.228, 0, 0.249], [s * 0.228, 0.545, -0.214], 0.023);
            post(node, edge, s * 0.229, 0.43, 0.231, 0.022, 0.563);
          }
          box(node, color, 0, 0.464, 0, 0.514, 0.063, 0.479);
          box(node, color, 0, 0.887, 0.248, 0.481, 0.216, 0.053);
        } else {
          venueChair(k, node, 0, 0, 0, color, kind === 'choir' ? wood : edge, true);
          if (kind === 'lectureRows') box(node, wood, 0.158, 0.728, -0.213, 0.316, 0.041, 0.244);
          if (kind === 'baderSeats') box(node, metal, 0, 0.884, 0.336, 0.091, 0.057, 0.017, null, 'metal');
        }
      }
      break;
    }
    case 'helpDesk':
    case 'tickets':
    case 'returns':
    case 'shop':
    case 'curvedDesk': {
      const counter = group(g, 0, 0, 0.04);
      if (kind === 'curvedDesk') {
        for (let j = 0; j < 25; j++) {
          const a = (j - 12) * 0.062;
          const X = Math.sin(a) * w * 0.665,
            Z = l * (Math.cos(a) - 0.774);
          const unit = group(g, X, 0, Z, a * 0.5);
          box(unit, wood, 0, 0.529, 0, w * 0.045, 1.059, 0.327);
          box(unit, edge, 0, 1.082, 0, w * 0.047, 0.1, 0.723);
          for (const y of [0.112, 0.907]) box(unit, metal, 0, y, 0.183, w * 0.049, 0.044, 0.032);
        }
      } else {
        box(counter, wood, 0, 0.532, 0, w - 0.108, 1.062, l * 0.569);
        box(counter, edge, 0, 1.083, 0, w, 0.107, l * 0.628);
        for (let i = 0; i < Math.floor(w / 0.147); i++)
          box(counter, accent, -w / 2 + 0.114 + i * 0.147, 0.511, l * 0.291, 0.066, 0.883, 0.038);
      }
      for (const s of sides) {
        const x = s * w * 0.223;
        if (kind === 'tickets' || kind === 'shop') {
          box(g, metal, x, 2.036, 0, w * 0.45, 1.859, 0.104, null, 'glass');
          for (const t of sides) post(g, edge, x + t * w * 0.222, 1.149, 0, 0.035, 1.921);
          box(g, accent, x, 2.907, 0, w * 0.448, 0.396, 0.174);
          box(g, '#ffe6a4', x, 2.709, 0.005, w * 0.42, 0.045, 0.164, null, 'lit');
        }
        if (kind === 'returns') {
          box(g, '#365765', x, 1.397, 0, 1.073, 0.571, 0.541);
          box(g, '#101f25', x, 1.439, 0.283, 0.757, 0.146, 0.031);
          box(g, '#8cdcbb', x, 1.583, 0.281, 0.271, 0.033, 0.029, null, 'lit');
        } else {
          const z = kind === 'curvedDesk' ? l * 0.151 : 0.073;
          box(g, edge, x, 1.563, z, 0.847, 0.513, 0.082);
          post(g, metal, x, 1.11, z, 0.036, 0.382);
          if (kind === 'shop') {
            for (let i = 0; i < 4; i++)
              k.ball(
                g,
                ['#c39235', '#214c72', '#eee6d5', '#a04a36'][i],
                x - 0.714 + i * 0.48,
                1.234,
                0.196,
                0.181,
                0.129,
                0.156,
              );
          }
          venueBook(k, g, x + (s > 0 ? -0.669 : 0.669), 1.144, z, true, 0.798);
        }
      }
      break;
    }
    case 'stoneSeats':
      for (const s of sides) {
        box(g, edge, s * w * 0.229, 0.252, 0, w * 0.408, 0.482, l * 0.731);
        box(g, '#cdc4b3', s * w * 0.229, 0.739, -l * 0.267, w * 0.404, 0.548, 0.194);
        box(g, '#dcdad4', s * w * 0.434, 0.324, 0, 0.392, 0.661, l * 0.887);
      }
      break;
    case 'glassPod':
    case 'glassBooth':
    case 'physicsPod': {
      const glass = kind === 'physicsPod' ? '#ed4a1a' : '#86adb9',
        H = Math.min(3.556, st.h - 0.813);
      box(g, edge, 0, H, 0, w, 0.135, l);
      box(g, st.lamp, 0, H - 0.099, 0, w * 0.762, 0.027, 0.17, null, 'lit');
      for (const s of sides) {
        box(g, glass, s * (w / 2 - 0.05), H * 0.5, 0, 0.057, H, l - 0.031, null, 'glass');
        box(g, glass, s * w * 0.344, H * 0.5, l / 2 - 0.04, w * 0.306, H, 0.058, null, 'glass');
        for (const j of [-1, 0, 1]) post(g, edge, s * (w / 2 - 0.052), 0, j * (l / 2 - 0.046), 0.036, H);
        box(
          g,
          kind === 'physicsPod' ? (s < 0 ? '#ec4c13' : '#ae151b') : accent,
          s * w * 0.405,
          H / 2,
          -l / 2 + 0.051,
          w * 0.172,
          H,
          0.09,
        );
      }
      if (l > 2.3) {
        venueTable(k, g, w * 0.584, 1.103, 0.776, '#e3e1d9', edge);
        for (const s of sides)
          for (const x of [-0.19, 0.19]) venueChair(k, g, x * w, s * 0.875, s > 0 ? 0 : pi, accent, edge);
      }
      const image = venueDiagram(k, kind === 'glassBooth' ? 'wave' : 'drawing');
      panel(g, image, 0, 1.92, -l / 2 + 0.181, Math.min(3.466, w * 0.586), 1.586);
      break;
    }
    case 'drawers': {
      box(g, '#eceae1', 0, 0.44, 0, w - 0.096, 0.889, l * 0.523);
      box(g, '#285965', 0, 0.948, 0, w, 0.116, l * 0.617);
      const n = Math.ceil(w / 0.833);
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5 - n / 2) * (w - 0.108)) / n;
        for (const s of sides)
          for (let i = 0; i < 4; i++) {
            box(g, i % 2 ? '#f2f3ee' : '#e1e1db', x, 0.124 + i * 0.211, s * l * 0.271, w / n - 0.053, 0.196, 0.061);
            box(g, edge, x, 0.171 + i * 0.211, s * (l * 0.271 + 0.049), 0.238, 0.026, 0.056);
          }
        if (j % 2 === 0) {
          box(g, edge, x, 1.231, 0, 0.06, 0.541, 0.081);
          box(g, edge, x, 1.531, 0.061, 0.938, 0.582, 0.081);
          panel(g, venueDiagram(k, 'chemistry'), x, 1.531, 0.105, 0.876, 0.526);
          box(g, edge, x, 1.025, 0.263, 0.637, 0.031, 0.177);
        } else venueBook(k, g, x, 1.008, 0.084, true);
      }
      break;
    }
    case 'lockers':
    case 'teamLockers':
    case 'charging': {
      const charge = kind === 'charging',
        team = kind === 'teamLockers';
      const n = Math.max(3, Math.floor(w / (team ? 0.99 : charge ? 0.727 : 0.513)));
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5 - n / 2) * w) / n,
          pitch = w / n,
          H = charge ? 1.904 : team ? 2.22 : 2.303;
        const c = charge ? '#ede9db' : team ? accent : st.id === 'birch' ? wood : j % 3 ? edge : '#465459';
        box(g, c, x, H * 0.509, -l * 0.124, pitch - 0.019, H, l * 0.688);
        const rows = team ? 1 : charge ? 5 : 2;
        for (let i = 0; i < rows; i++) {
          const y = ((i + 0.5) * H) / rows;
          box(g, team ? '#162f49' : c, x, y, l * 0.232, pitch - 0.056, H / rows - 0.066, 0.087);
          if (team) {
            box(g, j % 2 ? '#35629a' : '#e9e8df', x, y + 0.148, l * 0.27, pitch * 0.569, 0.866, 0.116);
            for (const s of sides)
              box(
                g,
                j % 2 ? '#35629a' : '#e9e8df',
                x + s * pitch * 0.321,
                y + 0.277,
                l * 0.292,
                0.185,
                0.518,
                0.128,
                [0, 0, s * 0.318],
              );
            box(g, wood, x, 0.469, l * 0.316, pitch, 0.104, l * 0.37);
          } else if (charge) {
            box(g, edge, x, y, l * 0.273, pitch - 0.082, 0.129, 0.072);
            box(g, '#407fe5', x - pitch * 0.302, y, l * 0.316, 0.096, 0.073, 0.024, null, 'lit');
          } else {
            box(g, metal, x + pitch * 0.287, y, l * 0.307, 0.036, 0.138, 0.069, null, 'metal');
            if (rows === 2)
              for (let t = 0; t < 3; t++)
                box(g, '#151e28', x, y + 0.274 + t * 0.045, l * 0.285, pitch * 0.51, 0.015, 0.05);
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
