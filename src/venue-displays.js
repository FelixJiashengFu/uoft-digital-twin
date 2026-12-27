function venueExhibition(k, g, f, style) {
  const { box, group, ball, post, panel, rod, ring, rock, object, rand } = k;
  const { kind, w, l, variant } = f;
  const { accent, edge, wood, metal } = style;
  const pi = Math.PI,
    ivory = '#ede5cb',
    gold = '#cf9e4a',
    silver = '#a2b0b8';
  const sides = [-1, 1];
  function plinth(height = 1, color = edge) {
    box(g, color, 0, height / 2, 0, w, height, l);
    box(g, metal, 0, height + 0.034, 0, w + 0.019, 0.069, l + 0.019);
    box(g, '#ffe0a6', 0, height - 0.089, l / 2 + 0.012, w - 0.106, 0.018, 0.02, null, 'lit');
    box(g, ivory, 0, height - 0.264, l / 2 + 0.018, 0.519, 0.193, 0.024);
    for (let i = 0; i < 3; i++)
      box(g, edge, 0, height - 0.22 - i * 0.043, l / 2 + 0.036, 0.376 - i * 0.042, 0.009, 0.009);
  }
  switch (kind) {
    case 'vitrine': {
      plinth(0.917, wood);
      const base = group(g, 0, 1.034, 0);
      box(base, '#294541', 0, 0, 0, w - 0.073, 0.085, l - 0.076);
      for (const a of sides)
        for (const b of sides)
          post(base, metal, a * (w / 2 - 0.035), 0, b * (l / 2 - 0.035), 0.027, 0.578, 'metal');
      box(base, '#b9e4e5', 0, 0.304, 0, w - 0.069, 0.569, l - 0.065, null, 'glass');
      for (const s of sides) box(base, metal, 0, 0.59, s * (l / 2 - 0.04), w - 0.065, 0.051, 0.049);
      for (const s of sides) {
        const stand = group(base, s * w * 0.236, 0.151, 0);
        stand.rotation.x = 0.19;
        venueBook(k, stand, 0, 0, 0, s > 0 || variant % 2 === 0, 2.15);
        for (const t of sides) box(stand, metal, t * 0.26, -0.079, 0, 0.044, 0.141, 0.489);
      }
      break;
    }
    case 'artWall':
      box(g, '#e9e3d8', 0, 1.76, 0, w, 3.519, 0.183, null, 'shell');
      for (const s of sides) {
        const side = group(g, 0, 0, s * 0.086, s < 0 ? pi : 0);
        venuePrint(k, side, landscapeArt(k, (variant + (s > 0 ? 1 : 0)) % 3), 0, 1.974, 0.052, w - 0.455, 1.996);
      }
      break;
    case 'sculpture':
      plinth(0.822, ivory);
      for (let j = 0; j < 4; j++)
        ring(g, j % 2 ? gold : accent, 0, 1.602 + j * 0.232, 0, 0.546, 0.079, [j * 0.35, variant * j * 0.52, 0]);
      ball(g, '#b64533', 0, 1.977, 0, 0.277, 0.464, 0.277, 'metal');
      break;
    case 'telescope':
      for (let j = 0; j < 3; j++) {
        const a = (j * 2 * pi) / 3;
        rod(g, wood, [0, 1.308, 0], [0.891 * Math.cos(a), 0, 0.891 * Math.sin(a)], 0.053);
      }
      ball(g, silver, 0, 1.317, 0, 0.199, 0.179, 0.178, 'metal');
      const tube = group(g, 0, 1.676, 0, 0.639);
      tube.rotation.z = 0.521;
      rod(tube, '#e2dfda', [-0.646, 0, 0], [0.926, 0, 0], 0.193, 'metal');
      rod(tube, edge, [0.868, 0, 0], [1.123, 0, 0], 0.211);
      rod(tube, '#408bb7', [1.119, 0, 0], [1.131, 0, 0], 0.159, 'metal');
      rod(tube, gold, [-0.947, 0, 0], [-0.626, 0, 0], 0.102, 'metal');
      rod(tube, edge, [-0.373, 0.228, 0], [0.299, 0.228, 0], 0.064);
      break;
    case 'orrery': {
      post(g, '#183258', 0, 0, 0, 1.41, 0.76, 'solid', 0.896, 36);
      post(g, gold, 0, 0.76, 0, 1.32, 0.076, 'metal', 1, 36);
      post(g, gold, 0, 0.823, 0, 0.075, 1.558, 'metal');
      ball(g, '#ffcf58', 0, 2.419, 0, 0.513, 0.513, 0.513, 'lit');
      for (let i = 0; i < 5; i++) {
        const orbit = group(g, 0, 2.42, 0, 0);
        orbit.rotation.z = 0.119 + i * 0.066;
        const r = 0.866 + i * 0.42;
        ring(orbit, '#b7a377', 0, 0, 0, r, 0.013, undefined, 'shell');
        const c = ['#d09c74', '#ecc373', '#55a3df', '#d7683e', '#c89966'][i];
        const radius = [0.087, 0.132, 0.165, 0.137, 0.298][i];
        const planet = object(
          orbit,
          new THREE.SphereGeometry(radius, 24, 14),
          new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: 0.113 }),
          r,
          0,
          0,
        );
        k.animate((t) => {
          const a = i * 2.399 + (t * 0.497) / (i + 1);
          planet.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        });
      }
      break;
    }
    case 'globe': {
      post(g, wood, 0, 0, 0, 0.685, 0.133);
      post(g, wood, 0, 0.111, 0, 0.118, 0.932);
      const globe = group(g, 0, 1.688, 0);
      globe.rotation.z = 0.41;
      ring(globe, gold, 0, 0, 0, 0.787, 0.035, [0, 0, 0]);
      ball(globe, '#47869e', 0, 0, 0, 0.715, 0.715, 0.715, 'metal');
      for (let i = 0; i < 7; i++) ring(globe, '#d3b579', 0, 0, 0, 0.722, 0.006, [0, (pi * i) / 7, 0]);
      for (let j = -2; j <= 2; j++)
        ring(globe, '#d1ba81', 0, j * 0.239, 0, Math.sqrt(0.722 ** 2 - (j * 0.239) ** 2), 0.008);
      for (let i = 0; i < 45; i++) {
        const a = (i % 3) * 2.09 + rand() * 0.946,
          b = rand() * 1.74 - 0.73;
        rock(
          globe,
          '#c6b77a',
          0.673 * Math.cos(a) * Math.cos(b),
          0.673 * Math.sin(b),
          0.673 * Math.sin(a) * Math.cos(b),
          0.152,
          0.136,
          0.119,
        );
      }
      break;
    }
    case 'polyhedron': {
      plinth(0.747);
      const geom = k.own(new THREE.IcosahedronGeometry(1.405));
      const frame = new THREE.LineSegments(
        k.own(new THREE.EdgesGeometry(geom)),
        k.own(new THREE.LineBasicMaterial({ color: gold })),
      );
      frame.position.y = 2.378;
      g.add(frame);
      const body = object(
        g,
        geom,
        new THREE.MeshPhongMaterial({
          color: accent,
          transparent: true,
          opacity: 0.64,
          depthWrite: false,
          flatShading: true,
        }),
        0,
        2.378,
        0,
      );
      k.animate((t) => {
        frame.rotation.y = body.rotation.y = t * 0.26;
      });
      break;
    }
    case 'chalk':
      venuePrint(k, g, venueDiagram(k, 'chalk'), 0, 1.923, 0.086, w - 0.21, 2.986, wood);
      box(g, wood, 0, 0.509, 0.169, w, 0.078, 0.24);
      for (let j = -2; j <= 2; j++) box(g, ivory, j * 0.958, 0.568, 0.224, 0.128, 0.037, 0.038);
      break;
    case 'crystal': {
      plinth(0.79, '#3e4d4c');
      const colors = f.x > 0 ? ['#5a99ba', '#ad744d', '#438f78'] : ['#9772b0', '#d99d39', '#8ba5ad'];
      for (let j = 0; j < 15; j++) {
        const x = (rand() - 0.5) * 2.664,
          z = (rand() - 0.5) * 1.019;
        const node = group(g, x, 0.868, z, rand() * pi);
        const h = 0.402 + rand() * 1.323,
          r = 0.143 + rand() * 0.211;
        node.rotation.z = (rand() - 0.5) * 0.676;
        post(node, colors[variant], 0, 0, 0, r, h, 'metal', 1, 6);
        post(node, colors[variant], 0, h, 0, r, h * 0.326, 'metal', 0, 6);
      }
      break;
    }
    case 'strata':
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 32; i++) {
          const y = j * 0.416 + 0.33 + Math.sin(i * 0.247) * 0.345;
          box(
            g,
            ['#97573e', '#bf8761', '#d4aa79', '#815241', '#714137', '#d5bb8b', '#a0735a', '#8b9188', '#715b4c'][j],
            (i - 15.5) * 0.39,
            y,
            0,
            0.39,
            0.462,
            0.52 + rand() * 0.226,
            [0, 0, 0.198 * Math.cos(i * 0.247)],
            'shell',
          );
        }
      break;
    case 'specimen':
      plinth(0.991, '#375660');
      for (let i = -1; i <= 1; i++) {
        const host = group(g, i * 0.951, 1.07, 0);
        post(host, metal, 0, 0, 0, 0.318, 0.056);
        post(host, silver, 0, 0, 0, 0.029, 0.558);
        for (let j = 0; j < 5; j++)
          ball(host, ivory, 0, 0.31 + j * 0.148, 0, 0.304, 0.103, 0.202, 'solid', [0, j * 0.576, 0]);
        post(host, '#abcdda', 0, 0.074, 0, 0.391, 1.214, 'glass');
      }
      break;
    case 'skeleton':
      post(g, accent, 0, 0, 0, 1.206, 0.251, 'solid', 1, 40);
      post(g, silver, 0, 0.251, -0.25, 0.023, 2.384, 'metal');
      const bones = group(g, 0, 0.26, 0);
      bones.scale.setScalar(1.398);
      for (let i = 0; i < 18; i++) ball(bones, ivory, 0, 0.83 + i * 0.036, -0.077, 0.047, 0.031, 0.046);
      for (const s of sides) {
        const bone = (a, b, r) => rod(bones, ivory, a, b, r);
        ball(bones, ivory, s * 0.099, 0.92, 0, 0.105, 0.1, 0.074);
        bone([s * 0.142, 0.9, 0], [s * 0.107, 0.482, 0], 0.037);
        bone([s * 0.107, 0.454, 0], [s * 0.111, 0.063, 0], 0.029);
        ball(bones, ivory, s * 0.107, 0.469, 0, 0.051);
        ball(bones, ivory, s * 0.112, 0.047, 0.075, 0.05, 0.045, 0.111);
        for (let j = 0; j < 8; j++) {
          const z = 0.146 + 0.047 * Math.sin((j * pi) / 8);
          bone([0, 1.358 - j * 0.04, -0.078], [s * z, 1.332 - j * 0.038, 0], 0.015);
          bone([s * z, 1.332 - j * 0.038, 0], [s * 0.022, 1.298 - j * 0.035, 0.097], 0.015);
        }
        bone([0, 1.402, 0], [s * 0.222, 1.384, 0], 0.024);
        bone([s * 0.222, 1.384, 0], [s * 0.273, 1.063, 0], 0.026);
        bone([s * 0.273, 1.063, 0], [s * 0.312, 0.798, 0.062], 0.021);
        for (let j = 0; j < 5; j++) bone([s * 0.312, 0.804, 0.066], [s * (0.264 + j * 0.022), 0.675, 0.103], 0.008);
      }
      ball(bones, ivory, 0, 1.584, 0, 0.105, 0.126, 0.119);
      box(bones, ivory, 0, 1.489, 0.056, 0.127, 0.081, 0.127);
      for (const s of sides) ball(bones, '#4f4534', s * 0.039, 1.567, 0.102, 0.032, 0.036, 0.021);
      break;
    default:
      return false;
  }
  return true;
}
