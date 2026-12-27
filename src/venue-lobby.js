// A framed render of the featured room. The entrance hall
// always advertises a reachable room, including a lift stop on another level.
function venueLobby(art, plan) {
  const b = plan.building;
  const destinations = featuredEntries.filter((entry) => entry.b === b);
  const feature = destinations.find((e) => e.level === plan.level) || destinations[0];
  if (!feature) return;
  const { box, group, sign } = art;
  const mount = group(5.25, 0, 0.151);
  const wood = ['HH', 'TC', 'UC', 'KX', 'RB', 'VC', 'SM', 'CH'].includes(b.code);
  const trim = wood ? '#67432f' : '#233f4d';
  box(mount, trim, 0, 2.438, 0, 3.825, 2.36, 0.109);
  for (const s of [-1, 1]) box(mount, '#ddb66f', s * 1.834, 2.438, 0.059, 0.024, 2.256, 0.018);
  box(mount, '#fff0b9', 0, 3.662, 0.107, 3.67, 0.043, 0.154, true);
  const frame = sign(
    mount,
    0,
    2.439,
    0.073,
    3.62,
    2.218,
    (c, w, h) => {
      c.fillStyle = b.colour;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.textBaseline = 'middle';
      c.font = 'bold 36px system-ui';
      c.fillText(wt(feature.venue.en, feature.venue.zh), 20, h - 43, w * 0.662);
      c.fillStyle = b.ink;
      c.textAlign = 'right';
      c.font = '600 29px system-ui';
      const level = feature.level + wt('F', ' 楼');
      c.fillText((plan.level === feature.level ? '↑  ' : '↕  ') + level, w - 19, h - 42);
    },
    0,
    640,
  );
  if (venuePreviews[feature.key]) {
    const t = frame.material.map,
      canvas = t.image,
      image = new Image();
    image.onload = () => {
      const c = canvas.getContext('2d');
      const w = canvas.width,
        h = canvas.height - 82,
        sourceH = (image.width * h) / w;
      c.drawImage(image, 0, (image.height - sourceH) / 2, image.width, sourceH, 0, 0, w, h);
      t.needsUpdate = true;
    };
    image.src = 'data:image/jpeg;base64,' + venuePreviews[feature.key];
  }
  return feature.key;
}

// Hanging lobby pieces distinguish buildings before reaching a destination.
function venueMobile(art, node, b, point, dot, hang, materials) {
  const { steel, bright, light, lacquer } = materials;
  const { box, group } = art,
    pi = Math.PI;
  const sides = [-1, 1];
  if (['RL', 'RB', 'PR', 'IN', 'EX'].includes(b.code)) {
    for (const s of sides) {
      const leaf = group(s * 0.627, 0, 0, 0, node);
      leaf.rotation.z = s * 0.34;
      box(leaf, b.colour, 0, 0, 0, 1.298, 0.135, 1.742);
      for (let i = 0; i < 4; i++)
        box(leaf, i % 2 ? '#eaddb7' : '#fff2d4', 0, 0.095 + i * 0.055, 0, 1.241, 0.056, 1.68, false, [
          0,
          0,
          s * 0.035 * i,
        ]);
      for (const t of sides) hang(point(s * 1.13, 0.26, t * 0.743));
    }
    box(node, '#c95131', 0, -0.066, 0.698, 0.148, 0.055, 0.836);
  } else if (['EJ', 'BT'].includes(b.code)) {
    for (let j = -8; j <= 8; j++) {
      const y = 0.36 * Math.sin(0.558 * j);
      box(node, '#f2e9cb', j * 0.146, y, 0, 0.14, 0.39, 1.194);
      if (![2, 6].includes((j + 8) % 7))
        box(node, '#202433', j * 0.146 + 0.067, y + 0.15, 0.203, 0.092, 0.204, 0.762);
      if (j % 4 === 0) hang(point(j * 0.146, y + 0.157, 0));
    }
  } else if (['GO', 'VA', 'AB', 'PB'].includes(b.code)) {
    dot(point(0, 0), 0.407, b.code === 'GO' ? bright : lacquer);
    hang(point(0, 0.26));
    for (let i = 0; i < 3; i++) {
      const hoop = new THREE.Mesh(
        art.own(new THREE.TorusGeometry(0.668 + i * 0.157, 0.026, 6, 36)),
        i % 2 ? bright : steel,
      );
      hoop.rotation.set(0.24 + i * 0.529, 0.51 + i * 0.546, 0.033);
      node.add(hoop);
    }
    if (b.code === 'AB') dot(point(0.774, 0.189, -0.535), 0.157, light);
  } else if (['DA', 'LW', 'RT', 'SU', 'MS', 'FI'].includes(b.code)) {
    for (let j = -4; j <= 4; j++) {
      const len = 0.511 + 0.488 * Math.cos(j * 0.897) ** 2;
      const x = j * 0.262;
      hang(point(x, 0.078, 0));
      box(node, j % 3 ? b.colour : '#d7a450', x, 0.074, 0, 0.201, len, 0.81);
      box(node, '#fff2cd', x, 0.061 - len / 2, 0, 0.19, 0.021, 0.784, true);
    }
  } else return false;
  return true;
}
