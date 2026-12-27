function venuePiano(k, parent, angle, scale = 1) {
  const { box, post, rod, group, object } = k;
  const g = group(parent, 0, 0, 0, angle);
  g.scale.setScalar(scale);
  const ebony = '#181924',
    lacquer = '#101420',
    brass = '#c29b58',
    ivory = '#f6efda';
  // Grand case with the curved treble rim and a real, propped-open lid.
  const outline = new THREE.Shape();
  outline.moveTo(-0.83, -0.67);
  outline.lineTo(0.83, -0.67);
  outline.lineTo(0.83, -0.15);
  outline.bezierCurveTo(0.83, 0.81, 0.11, 0.31, 0.04, 1.05);
  outline.bezierCurveTo(-0.01, 1.51, -0.83, 1.43, -0.83, 1.12);
  outline.closePath();
  function casePart(host, depth, y, color, offset = 0) {
    const m = object(
      host,
      new THREE.ExtrudeGeometry(outline, {
        depth,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2,
        curveSegments: 14,
      }),
      new THREE.MeshPhongMaterial({ color, shininess: 63 }),
      offset,
      y,
      0,
      [-Math.PI / 2, 0, 0],
    );
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  casePart(g, 0.31, 0.664, lacquer);
  const soundboard = casePart(g, 0.013, 0.982, '#ad7238');
  soundboard.scale.set(0.94, 0.94, 1);
  const hinge = group(g, -0.83, 1.018, 0);
  hinge.rotation.z = 0.51;
  casePart(hinge, 0.042, 0, ebony, 0.83);
  rod(g, brass, [0.59, 0.991, 0.02], [0.376, 1.71, 0.02], 0.026, 'metal');
  for (let j = 0; j < 31; j++) {
    const x = (j / 30) * 1.39 - 0.695;
    rod(g, '#e7c779', [x, 1.01, 0.48], [x * 0.86, 1.01, x < -0.13 ? -1.15 : -0.411], 0.006, 'metal');
  }
  box(g, lacquer, 0, 0.698, 0.775, 1.681, 0.158, 0.363);
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * 0.0294;
    box(g, ivory, x, 0.797, 0.816, 0.0285, 0.043, 0.228);
    if ([0, 2, 3, 5, 6].includes(i % 7) && i < 51)
      box(g, '#131921', x + 0.0147, 0.828, 0.778, 0.0175, 0.039, 0.148);
  }
  for (const [x, z] of [
    [-0.73, 0.585],
    [0.73, 0.585],
    [-0.47, -1.075],
  ]) {
    post(g, ebony, x, 0.082, z, 0.052, 0.638, 'metal', 1.87);
    post(g, brass, x, 0.013, z, 0.071, 0.092, 'metal');
  }
  for (const s of [-1, 1]) post(g, ebony, 0.099 * s, 0.137, 0.543, 0.022, 0.55);
  box(g, ebony, 0, 0.119, 0.533, 0.343, 0.067, 0.131);
  for (const x of [-0.076, 0, 0.076]) box(g, brass, x, 0.113, 0.672, 0.043, 0.038, 0.158, null, 'metal');
  const stool = group(g, 0, 0, 1.382);
  venueTable(k, stool, 0.893, 0.411, 0.486, ebony, ebony);
  box(stool, '#352b2c', 0, 0.512, 0, 0.88, 0.083, 0.407);
}

function venueStage(k, g, f, style) {
  const { box, ball, rod, group, post, panel, texture, ring } = k;
  const { wood, accent, edge, metal } = style;
  const { w, l, kind, variant } = f,
    pi = Math.PI;
  function stand(host, x, z, angle) {
    const node = group(host, x, 0, z, angle);
    post(node, '#25313c', 0, 0.14, 0, 0.022, 1.03);
    for (let i = 0; i < 3; i++)
      rod(node, '#29343f', [0, 0.19, 0], [0.25 * Math.sin(i * 2.094), 0.027, 0.25 * Math.cos(i * 2.094)], 0.015);
    box(node, '#27313a', 0, 1.19, -0.024, 0.562, 0.384, 0.036, [-0.37, 0, 0]);
    box(node, '#f7edda', 0, 1.214, 0.007, 0.48, 0.324, 0.009, [-0.37, 0, 0]);
    box(node, '#27313a', 0, 1.037, 0.083, 0.57, 0.041, 0.082);
  }
  function dais(height) {
    box(g, edge, 0, height * 0.5, 0, w, height, l);
    box(g, wood, 0, height - 0.047, 0, w, 0.094, l + 0.034);
    box(g, '#ffdc99', 0, height - 0.118, l / 2 + 0.006, w - 0.012, 0.032, 0.021, null, 'lit');
  }
  switch (kind) {
    case 'piano':
      venuePiano(k, g, -0.48);
      break;
    case 'velvet':
    case 'cinema': {
      const count = kind === 'cinema' ? 5 : 6;
      for (let i = 0; i < count; i++) {
        const x = ((i - (count - 1) / 2) * (w - 0.12)) / count;
        const bank = (f.x + x) / 5.71;
        const arc = kind === 'velvet';
        const seat = venueChair(
          k,
          g,
          x,
          arc ? 0.14 - 0.361 * bank * bank : 0,
          arc ? bank * 0.181 : 0,
          accent,
          edge,
          true,
        );
        seat.scale.set(1.09, 1, 1.09);
        box(seat, metal, 0, 0.789, 0.325, 0.074, 0.046, 0.013, null, 'metal');
        if (kind === 'cinema') ring(seat, '#36303b', 0.292, 0.714, -0.152, 0.065, 0.014);
      }
      break;
    }
    case 'concert':
      dais(0.518);
      venuePiano(k, group(g, -0.49, 0.518, 0.238), -1.09, 1.29);
      recitalShell(k, g, w);
      for (const s of [-1, 1]) {
        const mic = group(g, s * 2.79, 0.518, 0.38);
        post(mic, edge, 0, 0, 0, 0.15, 0.046);
        post(mic, edge, 0, 0, 0, 0.021, 1.86);
        rod(mic, edge, [0, 1.91, 0], [-s * 0.68, 1.631, 0], 0.023);
        rod(mic, metal, [-s * 0.65, 1.65, 0], [-s * 0.831, 1.556, 0], 0.054);
      }
      break;
    case 'lectern':
      box(g, wood, 0, 0.58, 0, 0.817, 1.154, 0.534);
      box(g, edge, 0, 1.152, 0, 1.03, 0.118, 0.689, [0.18, 0, 0]);
      box(g, accent, 0, 0.815, 0.278, 0.697, 0.428, 0.042);
      rod(g, edge, [0.23, 1.16, 0], [0.23, 1.478, -0.124], 0.021);
      ball(g, '#28242a', 0.23, 1.489, -0.128, 0.055);
      break;
    case 'stands':
      for (let i = -1; i <= 1; i++) {
        const node = group(g, i * 1.41, 0, -0.12, (f.x > 0 ? 1 : -1) * 0.18);
        venueChair(k, node, 0, -0.295, pi, accent, edge);
        stand(node, 0.11, 0.489, pi);
        if (i === 1 && variant % 2 === 0) {
          const strings = group(node, -0.31, 0.176, 0.116, 0.314);
          strings.rotation.z = 0.19;
          for (const [y, r] of [
            [0.22, 0.19],
            [0.5, 0.161],
          ])
            ball(strings, '#aa5924', 0, y, 0, r, r * 1.17, 0.092);
          box(strings, '#46322e', 0, 0.802, 0.052, 0.066, 0.812, 0.069);
          for (const a of [-1, 1])
            rod(strings, '#dfcbb0', [a * 0.015, 0.23, 0.116], [a * 0.015, 1.176, 0.112], 0.004);
        }
      }
      break;
    case 'conductor':
      dais(0.19);
      stand(group(g, 0, 0.19, 0), 0, 0.289, pi);
      break;
    case 'timpani':
      for (const i of [-1, 0, 1]) {
        const node = group(g, i * 1.045, 0, i ? 0.086 : -0.51);
        post(node, '#b06638', 0, 0.463, 0, 0.218, 0.506, 'metal', 2.26, 24);
        post(node, '#f5e9d3', 0, 0.962, 0, 0.51, 0.069, 'solid', 1, 32);
        ring(node, edge, 0, 0.99, 0, 0.5, 0.033);
        for (const s of [-1, 1]) post(node, edge, s * 0.304, 0, 0, 0.031, 0.81);
      }
      break;
    case 'stageSet':
      dais(0.648);
      for (const s of [-1, 1]) {
        for (let j = 0; j < 14; j++)
          post(
            g,
            ['#871a32', '#a52b41', '#661024'][j % 3],
            s * (4.058 + j * 0.184),
            0.651,
            1.37 + Math.sin(j * 2) * 0.1,
            0.153,
            6.39,
            'shell',
          );
        box(g, metal, s * 5.718, 3.787, 1.765, 0.224, 6.972, 0.267);
      }
      for (let j = 0; j < 8; j++) ball(g, '#8b233a', (j - 3.5) * 1.487, 6.631, 1.69, 0.975, 0.688, 0.197);
      box(g, '#d7ae61', 0, 7.202, 1.861, 12.4, 0.259, 0.278);
      panel(g, landscapeArt(k, 1), 0, 3.342, -2.32, 10.91, 5.43);
      break;
    case 'screen': {
      dais(0.32);
      box(g, '#111620', 0, 3.137, -0.13, 11.44, 4.885, 0.23, null, 'shell');
      const poster = texture('film', 1216, 512, (c, w, h) => {
        c.drawImage(landscapeArt(k, 0).image, 0, 0, w, h);
        c.fillStyle = '#10192b59';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#fef7da';
        c.textAlign = 'center';
        c.font = 'italic 118px Georgia';
        c.fillText('St. George', w * 0.5, h * 0.54);
        c.font = '600 25px system-ui';
        c.fillText('C A M P U S    F I L M    S O C I E T Y', w / 2, h * 0.71);
      });
      panel(g, poster, 0, 3.139, 0.017, 11.146, 4.69);
      break;
    }
    case 'organ':
      dais(0.475);
      if (k.room.building.code === 'CH') convocationOrgan(k, g, w, wood, edge, metal);
      else {
        const chapel = k.room.building.code === 'TC';
        const tone = chapel ? '#6e4329' : '#7b5630';
        if (!chapel) {
          grandPipes(k, group(g, 0, 1.648, -1.212), 5.739, 4.889, '#e3c996');
          for (const s of [-1, 1]) {
            for (let j = 0; j < 10; j++) {
              const x = s * (3.062 + j * 0.258);
              box(g, j % 2 ? '#8f5e38' : '#ad6f41', x, 2.674, -1.294, 0.205, 4.332, 0.235);
            }
          }
        } else {
          for (const s of [-1, 1]) {
            grandPipes(k, group(g, s * 4.572, 0.547, -1.294), 2.526, 4.67, tone);
            post(g, tone, s * 2.892, 0.491, -1.724, 0.167, 6.322, 'shell', 1, 20);
            post(g, '#d6af69', s * 2.892, 5.928, -1.724, 0.216, 0.269, 'metal');
          }
          for (let j = -2; j <= 2; j++) {
            const x = j * 1.023,
              top = 6.388 - 0.41 * Math.abs(j);
            box(g, '#b79363', x, top / 2 + 0.435, -1.674, 1.097, top, 0.186, null, 'shell');
            k.panel(g, venueLeadedGlass(k, !!(j % 2)), x, top / 2 + 0.435, -1.56, 0.95, top - 0.179);
          }
        }
        box(g, tone, 0, 0.848, -1.183, 11.91, 0.814, 0.571);
      }
      box(g, wood, 0, 1.076, 0.57, 2.51, 1.202, 0.818);
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 44; j++)
          box(
            g,
            j % 3 === 1 ? edge : '#f9efd4',
            (j - 21.5) * 0.044,
            1.178 + i * 0.121,
            1.241 - i * 0.12,
            0.041,
            0.044,
            0.213,
          );
      break;
    default:
      return false;
  }
  return true;
}
