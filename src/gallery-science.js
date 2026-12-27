// Freestanding exhibits. Motion belongs to the display, independent of the
// avatar, navigation and the shared floor state.
function galleryScience(k, g, f, st) {
  const { group, post, box, rod, ring, ball, panel, object, rand } = k;
  const { kind, w, l, variant } = f,
    { wood, edge, metal } = st;
  const brass = '#c48a3d',
    steel = '#9aa8ad',
    snow = '#e8e9de',
    blue = '#235884',
    mint = '#4fa2a4';
  const pi = Math.PI,
    tau = pi * 2,
    sides = [-1, 1];
  function base(r, h) {
    post(g, edge, 0, 0, 0, r, h, 'solid', 1, 48);
    post(g, metal, 0, h - 0.117, 0, r + 0.013, 0.054, 'metal', 1, 48);
    ring(g, '#b1eef6', 0, h, 0, r * 0.91, 0.014, undefined, 'lit');
  }
  switch (kind) {
    case 'nmr': {
      base(2.052, 0.151);
      // Silhouette of a cylindrical magnet and its console. No control panel
      // or operational details are represented by this exhibition model.
      for (let j = 0; j < 3; j++) {
        const a = (j * tau) / 3 + pi;
        const x = 1.112 * Math.sin(a),
          z = 1.112 * Math.cos(a);
        post(g, steel, x, 0.149, z, 0.173, 1.469, 'metal');
        post(g, snow, x, 0.151, z, 0.269, 0.378);
        post(g, blue, x, 0.554, z, 0.177, 0.145);
      }
      post(g, snow, 0, 1.273, 0, 1.023, 1.937, 'solid', 1, 56);
      for (const y of [1.34, 1.493, 2.939, 3.147])
        post(g, y === 1.493 || y === 2.939 ? blue : steel, 0, y, 0, 1.046, 0.067, 'metal', 1, 56);
      post(g, steel, 0, 3.224, 0, 0.463, 0.193, 'metal', 1, 24);
      for (const s of sides) {
        post(g, snow, s * 0.562, 3.197, -0.209, 0.175, 0.439, 'solid');
        post(g, steel, s * 0.562, 3.628, -0.209, 0.212, 0.057, 'metal');
        const rack = group(g, s * 2.809, 0, -0.414, -0.303 * s);
        box(rack, '#a9b3bc', 0, 0.797, 0, 1.343, 1.593, 1.452);
        for (let j = 0; j < 6; j++) {
          box(rack, '#dae1de', 0, 0.221 + 0.214 * j, 0.732, 1.272, 0.186, 0.046);
          box(rack, edge, 0.263, 0.221 + 0.214 * j, 0.763, 0.525, 0.056, 0.029);
          box(
            rack,
            j % 2 ? '#75e6bd' : '#fd9457',
            0.485,
            0.221 + 0.214 * j,
            0.785,
            0.031,
            0.034,
            0.015,
            null,
            'lit',
          );
        }
        box(rack, edge, 0, 1.762, -0.264, 0.132, 0.411, 0.112);
        box(rack, edge, 0, 2.111, -0.222, 1.368, 0.806, 0.087);
        panel(rack, galleryArtwork(k, s > 0 ? 'spectrum' : 'orbital'), 0, 2.111, -0.175, 1.291, 0.73);
      }
      const face = k.texture('magnet', 512, 128, (c, w, h) => {
        c.fillStyle = '#f7f7ed';
        c.fillRect(0, 0, w, h);
        c.fillStyle = blue;
        c.font = 'bold 61px system-ui';
        c.textAlign = 'center';
        c.fillText('N M R', w * 0.5, 85);
      });
      panel(g, face, 0, 2.214, 1.039, 0.894, 0.241);
      break;
    }
    case 'molecule': {
      base(1.945, 0.397);
      const model = group(g, 0, 2.186, 0);
      model.rotation.x = -0.221;
      post(g, steel, 0, 0.387, 0, 0.046, 1.81, 'metal');
      ring(model, brass, 0, 0, 0, 0.589, 0.036, [0, 0, 0]);
      function p(j, r) {
        return [Math.cos((j * pi) / 3) * r, Math.sin((j * pi) / 3) * r, 0];
      }
      for (let j = 0; j < 6; j++) {
        const a = p(j, 1.061),
          b = p(j, 1.779);
        rod(model, steel, a, p(j + 1, 1.061), 0.081, 'metal');
        rod(model, steel, a, b, 0.048, 'metal');
        ball(model, '#2f3944', ...a, 0.236, 0.236, 0.236, 'metal');
        ball(model, snow, ...b, 0.162, 0.162, 0.162, 'metal');
      }
      ring(model, steel, 0, 0, 0, 2.031, 0.032, [0, 0, 0]);
      for (let i = 0; i < 24; i++) {
        const a = (i * pi) / 12;
        box(g, brass, 1.52 * Math.sin(a), 0.418, 1.52 * Math.cos(a), 0.041, 0.021, i % 3 ? 0.179 : 0.297, [
          0,
          a,
          0,
        ]);
      }
      break;
    }
    case 'lattice': {
      const n = w > 6 ? 4 : 2;
      const thick = Math.min(1.8, l - 0.079);
      box(g, edge, 0, 0.372, 0, w, 0.744, thick);
      for (let b = 0; b < n; b++) {
        const a = group(g, w * ((b + 0.5) / n - 0.5), 1.609, 0, thick > 1.6 ? 0.193 : 0);
        const d = thick > 1.6 ? 0.577 : 0.446;
        const rows = thick > 1.6 ? 2 : 1;
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            for (let m = 0; m <= rows; m++) {
              const x = i * 0.616,
                y = j * 0.633,
                z = (m - rows / 2) * d;
              const color = (i + j + m) % 2 ? ['#ca7441', '#62abaa'][b % 2] : snow;
              ball(a, color, x, y, z, 0.112, 0.112, 0.112, 'metal');
              if (i !== 1) rod(a, steel, [x, y, z], [x + 0.616, y, z], 0.017);
              if (j !== 1) rod(a, steel, [x, y, z], [x, y + 0.633, z], 0.017);
              if (m !== rows) rod(a, steel, [x, y, z], [x, y, z + d], 0.017);
              if ((b + variant) % 2 && i !== 1 && m !== rows && j !== 1) {
                const center = [x + 0.308, y + 0.316, z + d / 2];
                ball(a, brass, ...center, 0.106);
                for (const s of [0, 1])
                  for (const t of [0, 1]) rod(a, brass, center, [x + s * 0.616, y + t * 0.633, z + s * d], 0.018);
              }
            }
        box(g, metal, a.position.x, 0.744, 0, 1.719, 0.038, thick);
      }
      break;
    }
    case 'earthCut':
    case 'moon': {
      const moon = kind === 'moon',
        r = 1.414;
      base(1.465, 0.449);
      const body = group(g, 0, 2.065, 0);
      body.rotation.z = moon ? 0.09 : 0.34;
      body.rotation.y = moon ? 0 : 0.39;
      const map = k.texture('globe-surface', 1024, 512, (c, w, h, rnd) => {
        c.fillStyle = moon ? '#aaa79e' : '#2e6f94';
        c.fillRect(0, 0, w, h);
        if (moon) {
          for (let i = 0; i < 1134; i++) {
            const x = w * rnd(),
              y = h * rnd(),
              b = 3 + 31 * Math.pow(rnd(), 8);
            for (const [col, offset] of [
              ['#ded6be55', 3],
              ['#504e503e', 0],
              ['#a9a29656', -4],
            ]) {
              c.fillStyle = col;
              c.beginPath();
              c.ellipse(x + offset, y, b * 1.209, b, 0, 0, tau);
              c.fill();
            }
          }
        } else {
          for (const [x, y, sx, sy] of [
            [132, 151, 105, 73],
            [231, 289, 45, 86],
            [442, 242, 73, 113],
            [659, 129, 187, 91],
            [814, 354, 54, 38],
            [384, 84, 65, 41],
          ]) {
            for (let j = 0; j < 103; j++) {
              const a = tau * rnd(),
                radius = Math.sqrt(rnd());
              c.fillStyle = ['#8a914c', '#668856', '#c3a769', '#9d9b65'][j % 4];
              c.beginPath();
              c.ellipse(
                x + sx * Math.cos(a) * radius,
                y + sy * Math.sin(a) * radius,
                9 + rnd() * 33,
                5 + rnd() * 22,
                0,
                0,
                7,
              );
              c.fill();
            }
          }
          c.fillStyle = '#ece5ce80';
          for (let j = 0; j < 24; j++) c.fillRect((j * w) / 24, 0, 1.3, h);
          for (let j = 1; j < 12; j++) c.fillRect(0, (h * j) / 12, w, 1.34);
        }
      });
      const sphere = object(
        body,
        new THREE.SphereGeometry(r, 80, 48, moon ? 0 : pi / 2, moon ? tau : 1.5 * pi),
        new THREE.MeshPhongMaterial({ map, shininess: 4 }),
        0,
        0,
        0,
      );
      if (moon) {
        k.animate((t) => (sphere.rotation.y = t * 0.072));
        ring(body, brass, 0, 0, 0, r + 0.09, 0.024, [0, 0, 0]);
      } else {
        for (let i = 0; i < 4; i++) {
          const radius = [r, 1.32, 0.863, 0.404][i];
          const mat = new THREE.MeshLambertMaterial({
            color: ['#563624', '#c66934', '#f3a633', '#ffed9a'][i],
            side: THREE.DoubleSide,
          });
          for (const face of [0, pi / 2]) {
            const disk = object(body, new THREE.CircleGeometry(radius, 48, -pi / 2, pi), mat, 0, 0, 0, [
              0,
              face,
              0,
            ]);
            if (face) {
              disk.rotation.y = -pi / 2;
              disk.position.x = 0.004 * i;
            } else {
              disk.rotation.y = pi;
              disk.position.z = 0.004 * i;
            }
          }
        }
      }
      post(g, metal, 0, 0.419, 0, 0.18, 0.261, 'metal');
      for (const s of sides) {
        const a = group(g, s * (w * 0.321), 0, 0, -s * 0.236);
        post(a, edge, 0, 0, 0, 0.073, 1.365);
        post(a, edge, 0, 0, 0, 0.374, 0.101);
        venuePrint(k, a, galleryArtwork(k, moon ? 'starPlate' : 'spectrum'), 0, 1.574, 0.041, 1.487, 0.948, wood);
      }
      break;
    }
    case 'pendulum': {
      const h = Math.min(st.h - 0.867, w > 6 ? 5.153 : 3.463),
        radius = Math.min(l * 0.456, 1.41);
      const length = h - 0.966;
      post(g, wood, 0, 0, 0, radius, 0.165, 'solid', 1, 48);
      for (let i = 0; i < 48; i++) {
        const a = (i * pi) / 24,
          r = radius * 0.86;
        box(g, brass, r * Math.sin(a), 0.179, r * Math.cos(a), 0.022, 0.022, i % 6 ? 0.143 : 0.321, [0, a, 0]);
      }
      ring(g, brass, 0, 0.18, 0, radius * 0.973, 0.018);
      for (const s of sides) {
        const x = s * w * 0.309;
        for (const t of sides) rod(g, edge, [x, 0, l * 0.363 * t], [x, h, 0], 0.072);
        ball(g, brass, x, h, 0, 0.124);
        box(g, wood, x, 0.082, 0, 0.399, 0.164, l - 0.052);
      }
      rod(g, edge, [-w * 0.31, h, 0], [w * 0.31, h, 0], 0.104);
      const arm = group(g, 0, h, 0);
      object(
        arm,
        new THREE.CylinderGeometry(0.015, 0.015, length, 8),
        new THREE.MeshPhongMaterial({ color: steel }),
        0,
        -length / 2,
        0,
      );
      object(
        arm,
        new THREE.SphereGeometry(0.319, 32, 24),
        new THREE.MeshPhongMaterial({ color: brass, shininess: 68 }),
        0,
        -length,
        0,
      );
      k.animate((t) => (arm.rotation.z = 0.372 * Math.sin(t * Math.sqrt(9.81 / length))));
      break;
    }
    case 'wavebench': {
      venueTable(k, g, w, 1.142, 0.75, wood, edge);
      const span = w - 0.52;
      rod(g, steel, [-span / 2, 1.591, 0], [span / 2, 1.591, 0], 0.039, 'metal');
      for (const s of sides) post(g, edge, (s * span) / 2, 0.754, 0, 0.071, 0.972);
      const n = 39;
      const m = object(
        g,
        new THREE.SphereGeometry(0.069, 14, 10),
        new THREE.MeshPhongMaterial({ color: mint }),
        0,
        0,
        0,
      );
      // Update one instanced set of points for the travelling wave.
      const dots = k.own(new THREE.InstancedMesh(m.geometry, m.material, n)),
        pose = new THREE.Matrix4();
      m.removeFromParent();
      g.add(dots);
      dots.frustumCulled = false;
      for (let j = 0; j < n; j++) {
        const x = span * ((j + 1) / (n + 1) - 0.5);
        post(g, steel, x, 0.751, 0, 0.008, 1.61, 'metal');
        dots.setColorAt(j, new THREE.Color(j % 3 ? mint : brass));
      }
      k.animate((t) => {
        for (let i = 0; i < n; i++)
          dots.setMatrixAt(
            i,
            pose.makeTranslation(
              span * ((i + 1) / (n + 1) - 0.5),
              1.591 + 0.581 * Math.sin(i * 0.323 - t * 2.742),
              0,
            ),
          );
        dots.instanceMatrix.needsUpdate = true;
      });
      break;
    }
    case 'ruled': {
      box(g, edge, 0, 0.277, 0, w, 0.554, l - 0.154);
      for (let i = -1; i <= 1; i++) {
        const a = group(g, i * w * 0.314, 0.551, 0),
          h = 2.726 - i * i * 0.51;
        const r = 1.046;
        for (const y of [0, h]) ring(a, brass, 0, y, 0, r, 0.049);
        for (let j = 0; j < 52; j++) {
          const start = (j * pi) / 26,
            end = start + (j % 2 ? 1 : -1) * (1.971 + 0.426 * i);
          rod(
            a,
            j % 2 ? mint : '#cf7637',
            [r * Math.sin(start), 0, r * Math.cos(start)],
            [r * Math.sin(end), h, r * Math.cos(end)],
            0.017,
          );
        }
      }
      break;
    }
    case 'weatherStation': {
      venueTable(k, g, w, 1.669, 0.782, wood, edge);
      const a = group(g, -1.238, 0.782, 0);
      post(a, steel, 0, 0, 0, 0.052, 1.508, 'metal');
      post(a, edge, 0, 0, 0, 0.291, 0.073);
      const wind = group(a, 0, 1.458, 0);
      const mat = new THREE.MeshPhongMaterial({ color: steel, side: THREE.DoubleSide });
      for (let j = 0; j < 3; j++) {
        const dish = group(wind, 0, 0, 0, (tau * j) / 3);
        object(dish, new THREE.SphereGeometry(0.121, 16, 12, 0, pi), mat, 0.549, 0, 0);
        object(dish, new THREE.BoxGeometry(0.553, 0.023, 0.026), mat, 0.273, 0, 0);
      }
      k.animate((t) => (wind.rotation.y = 1.023 * t + variant));
      for (let j = 0; j < 9; j++) post(a, snow, 1.233, 0.161 + j * 0.074, 0, 0.292, 0.056, 'solid', 0.74, 20);
      post(a, edge, 1.233, 0, 0, 0.081, 0.813);
      box(g, edge, 1.381, 1.278, -0.102, 1.611, 0.901, 0.293);
      panel(g, venueDiagram(k, 'wave'), 1.381, 1.278, 0.047, 1.507, 0.802);
      break;
    }
    default:
      return false;
  }
  return true;
}
