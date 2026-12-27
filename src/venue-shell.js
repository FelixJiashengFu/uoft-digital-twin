function venueShell(k, style) {
  const { root, room, box, panel, group, beam, rod, post, ball } = k;
  const { h, roof, window: glazing, wall, wood, historic, edge, accent, metal } = style;
  const pi = Math.PI;
  const floor = venueFloor(k, style);
  panel(root, floor, 0, 0, -8.25, 14, 16.5, [-pi / 2, 0, 0], true);
  // Roofs, walls and overhead structure should not shadow an entire interior.
  // Only furniture casts into the directional pass, onto the floor and walls.
  const skin = (node, c, x, y, z, w, t, d, rot) => box(node, c, x, y, z, w, t, d, rot, 'shell');
  const top = (node, c, x, y, z, w, t, d) => box(node, c, x, y, z, w, t, d, null, 'lit');
  const sides = [-1, 1];
  skin(root, wall, 0, (h + 4.56) / 2, -0.038, 14.14, h - 4.56, 0.13);
  for (const side of sides) {
    const back = group(root, side * 4.3, 0, -0.124, pi);
    skin(back, wall, 0, 2.31, 0, 5.42, 4.62, 0.054);
    skin(back, edge, 0, 0.16, 0.045, 5.42, 0.31, 0.064);
    skin(back, wood, 0, 1.01, 0.045, 5.42, 0.12, 0.074);
    const sidewall = group(root, 7 * side, 0, -8.25, (-side * pi) / 2);
    skin(sidewall, wall, 0, h / 2, -0.059, 16.6, h, 0.134);
    skin(sidewall, edge, 0, 0.096, 0.055, 16.5, 0.18, 0.113);
    if (historic) {
      skin(sidewall, wood, 0, 0.69, 0.043, 16.5, 1.08, 0.082);
      for (let i = 0; i < 27; i++) {
        const x = (i - 13) * 0.608;
        skin(sidewall, edge, x, 0.697, 0.087, 0.495, 0.878, 0.049);
        skin(sidewall, wood, x, 0.698, 0.114, 0.425, 0.794, 0.038);
      }
      skin(sidewall, edge, 0, 1.252, 0.102, 16.5, 0.096, 0.211);
      skin(sidewall, metal, 0, 1.324, 0.094, 16.5, 0.04, 0.18);
    }
    const bayWidth = 3.27;
    for (let i = 0; i < 5; i++) {
      const bay = group(sidewall, (i - 2) * bayWidth, 0, 0.03);
      if (glazing === 'books') continue;
      const arch = ['arch', 'rose', 'lancet'].includes(glazing);
      if (arch || ['glass', 'city', 'high'].includes(glazing)) {
        const low = glazing === 'high' ? h * 0.59 : glazing === 'glass' ? 0.23 : historic ? 1.57 : 1.09;
        const high = h - (arch ? 2.06 : roof === 'works' ? 1.62 : glazing === 'city' ? 1.07 : 0.61);
        const wide = arch ? 2.1 : glazing === 'glass' ? 3.18 : 2.82;
        const height = high - low,
          mid = (high + low) / 2;
        const glass = ['HHGREAT', 'TCFEAST', 'SMQUIET'].includes(k.room.key)
          ? hallGlass(k)
          : glazing === 'rose' || glazing === 'lancet'
            ? venueLeadedGlass(k, glazing === 'rose')
            : venueDaylight(k, (i + (side > 0 ? 1 : 0)) % 3);
        const frame = historic ? '#795436' : '#3d5260';
        skin(bay, frame, 0, mid, 0.009, wide + 0.17, height + 0.2, 0.095);
        panel(bay, glass, 0, mid, 0.069, wide, height);
        for (let j = 0; j <= 3; j++)
          skin(bay, frame, (j / 3 - 0.5) * wide, mid, 0.088, historic ? 0.081 : 0.045, height + 0.16, 0.092);
        for (let j = 0; j <= Math.ceil(height / 1.69); j++) {
          const y = low + (j * height) / Math.ceil(height / 1.69);
          skin(bay, frame, 0, y, 0.1, wide + 0.085, 0.055, 0.096);
        }
        skin(bay, historic ? '#ceb48d' : '#bcc4c3', 0, low - 0.106, 0.104, wide + 0.27, 0.12, 0.27);
        if (arch) {
          venueArch(k, bay, 0, high, 0.122, wide / 2, 0.167, 0.18);
          const glassTop = k.texture('archTop', 256, 128, (c, w, h) => {
            c.save();
            c.beginPath();
            c.arc(w / 2, h, w / 2, Math.PI, 2 * Math.PI);
            c.clip();
            c.drawImage(glass.image, 0, 0, w, h * 1.5);
            c.restore();
          });
          panel(bay, glassTop, 0, high + wide / 4 - 0.01, 0.105, wide, wide / 2, null, false, true);
          for (let j = 1; j < 6; j++)
            rod(
              bay,
              frame,
              [0, high, 0.132],
              [(Math.cos((j * pi) / 6) * wide) / 2, high + (Math.sin((j * pi) / 6) * wide) / 2, 0.132],
              0.036,
              'shell',
            );
        }
      } else if (glazing === 'panels' || glazing === 'dark') {
        for (let j = 0; j < 9; j++) {
          const x = (j - 4) * 0.352;
          skin(bay, j % 2 ? wall : wood, x, h * 0.475, 0.055, 0.326, h * 0.888, 0.109 + (j % 3) * 0.043);
        }
        if (roof !== 'dome') {
          skin(bay, edge, 0, h * 0.46, 0.188, 0.32, 1.86, 0.126);
          top(bay, roof === 'cinema' ? '#ec8f65' : '#ffda95', 0, h * 0.46, 0.257, 0.1, 1.6, 0.023);
        }
      }
      if (glazing !== 'blank') {
        const thick = historic ? 0.24 : 0.14;
        skin(bay, historic ? wood : metal, -bayWidth / 2, h / 2, 0.105, thick, h, 0.22);
        if (historic)
          for (const y of [0.28, 1.32, h - 1.08])
            skin(bay, '#ceac73', -bayWidth / 2, y, 0.111, thick + 0.14, 0.13, 0.29);
      }
    }
    skin(sidewall, accent, 0, h - 0.31, 0.08, 16.5, 0.42, 0.22);
    top(sidewall, style.lamp, 0, h - 0.558, 0.192, 16.5, 0.045, 0.048);
    if (['cinema', 'theatre', 'dome', 'works'].includes(roof))
      top(sidewall, roof === 'works' ? '#ffb364' : '#82d3ed', 0, 0.219, 0.132, 16.47, 0.027, 0.02);
  }
  const front = group(root, 0, 0, -16.5);
  skin(front, wall, 0, h / 2, -0.062, 14.15, h, 0.14);
  skin(front, wood, 0, 0.12, 0.05, 14, 0.24, 0.1);
  skin(front, edge, 0, h - 0.35, 0.077, 14, 0.42, 0.18);
  if (historic || ['acoustic', 'theatre'].includes(roof)) {
    for (let j = 0; j < 33; j++) {
      const length = roof === 'acoustic' ? h - 0.54 : 1.48;
      skin(front, wood, (j - 16) * 0.42, length / 2, 0.063, 0.404, length, 0.11 + (j % 3) * 0.033);
    }
    skin(front, metal, 0, 1.52, 0.115, 14, 0.078, 0.19);
  }
  if (roof !== 'court' && roof !== 'dome') {
    skin(
      root,
      historic
        ? wood
        : roof === 'works' || roof === 'arena'
          ? '#34434c'
          : roof === 'cinema' || roof === 'theatre'
            ? '#251d27'
            : '#d8dacd',
      0,
      h + 0.06,
      -8.25,
      14.23,
      0.13,
      16.73,
    );
  }
  if (['hammer', 'vault', 'court', 'rotunda', 'coffer', 'stacks'].includes(roof)) heritageRoof(k, style);
  else modernRoof(k, style);
  venueFeature(k, style, front);
}

function venueArch(k, g, x, y, z, r, thickness, depth) {
  const stone = ['#dbbd90', '#c19d6b', '#e0c9a4', '#cba371'];
  const n = 21;
  for (let i = 0; i < n; i++) {
    const t = (Math.PI * (i + 0.5)) / n;
    k.box(
      g,
      stone[i % 4],
      x + Math.cos(t) * r,
      y + Math.sin(t) * r,
      z,
      thickness,
      (Math.PI * (r + thickness * 0.37)) / n,
      depth,
      [0, 0, t],
      'shell',
    );
  }
}
