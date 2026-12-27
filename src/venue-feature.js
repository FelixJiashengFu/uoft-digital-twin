// Architectural focal points at the end of the room, above the occupied zone.
function venueFeature(k, style, front) {
  const { room, group, box, panel, post, rod, ball, beam, ring } = k;
  const { h, roof, wall, wood, metal, edge, accent } = style;
  const key = room.key;
  const sides = [-1, 1];
  if (key === 'GOCOURT' || key === 'VAICE') {
    const ice = key === 'VAICE';
    const board = k.texture('scoreboard', 960, 328, (c, w, h) => {
      c.fillStyle = '#101e37';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.font = 'bold 39px system-ui';
      c.fillStyle = '#f5f4e6';
      c.fillText('HOME', w * 0.17, 66);
      c.fillText('VISITOR', w * 0.83, 66);
      c.font = 'bold 108px monospace';
      c.fillStyle = '#ffce57';
      c.fillText(ice ? '02:16' : '08:24', w / 2, 149);
      c.fillStyle = '#ff6961';
      c.fillText(ice ? '3' : '62', w * 0.17, 193);
      c.fillText(ice ? '2' : '58', w * 0.83, 193);
      c.font = 'bold 28px system-ui';
      c.fillStyle = '#f8f5e7';
      c.fillText(ice ? 'PERIOD   3' : 'QUARTER   4', w / 2, 224);
      c.fillStyle = '#185293';
      c.fillRect(0, 262, w, h - 262);
      c.font = 'bold 27px system-ui';
      c.fillStyle = '#d6eeff';
      c.fillText(ice ? 'V A R S I T Y   A R E N A' : 'G O L D R I N G   C E N T R E', w / 2, 305);
    });
    box(front, edge, 0, 6.112, 0.352, 6.196, 2.234, 0.649, null, 'shell');
    panel(front, board, 0, 6.112, 0.681, 6.008, 2.076);
    for (const s of sides) {
      for (let i = 0; i < 2; i++) {
        const x = s * (3.98 + i * 1.52);
        box(front, i ? accent : '#eff4e9', x, 5.823, 0.132, 1.253, 4.022, 0.151, null, 'shell');
        for (const elev of [4.01, 4.165, 7.612])
          box(front, i ? '#eff4e9' : accent, x, elev, 0.226, 1.232, 0.082, 0.028);
        const mark = k.texture('banner' + i, 192, 320, (c, w, h) => {
          c.fillStyle = i ? accent : '#eff4e9';
          c.fillRect(0, 0, w, h);
          c.textAlign = 'center';
          c.fillStyle = i ? '#f5f1de' : accent;
          c.font = 'bold 130px Georgia';
          c.fillText(i ? 'T' : 'U', w / 2, 176);
          c.font = 'bold 25px system-ui';
          c.fillText('TORONTO', w / 2, 242);
        });
        panel(front, mark, x, 5.914, 0.231, 1.249, 2.331);
      }
      box(front, accent, s * 4.133, 1.252, 0.137, 5.632, 2.435, 0.207, null, 'shell');
      for (let j = 0; j < 5; j++)
        box(front, '#3165a0', s * (1.922 + 1.093 * j), 1.244, 0.254, 1.03, 2.354, 0.072, null, 'shell');
    }
    if (ice) {
      const mount = group(k.root, 0, 5.568, -8.821);
      box(mount, '#172433', 0, 0, 0, 3.479, 1.696, 3.479, null, 'shell');
      for (let j = 0; j < 4; j++) {
        const side = group(mount, 0, 0, 0, (j * Math.PI) / 2);
        panel(side, board, 0, 0, 1.744, 3.326, 1.213);
        box(side, '#f6e5bd', 0, 0.72, 1.741, 3.422, 0.061, 0.065, null, 'lit');
        post(side, '#19262d', 1.45, 0.795, 1.45, 0.034, h - 6.364, 'shell');
      }
      box(front, '#f6f4e9', 0, 0.546, 0.328, 13.602, 1.085, 0.123);
      box(front, '#bd3d32', 0, 1.1, 0.331, 13.62, 0.061, 0.127);
    }
  }
  if (key === 'LWMOOT') {
    for (let i = -22; i <= 22; i++)
      box(front, i % 2 ? wood : '#875636', i * 0.302, 2.813, 0.111, 0.293, 5.611, 0.143, null, 'shell');
    box(front, edge, 0, 3.774, 0.217, 3.861, 3.622, 0.15, null, 'shell');
    const brass = '#e0b766';
    post(front, brass, 0, 2.633, 0.35, 0.065, 2.34, 'metal');
    box(front, brass, 0, 2.628, 0.35, 1.49, 0.132, 0.131);
    box(front, brass, 0, 4.653, 0.35, 2.753, 0.086, 0.091);
    for (const s of sides) {
      const x = s * 1.097;
      for (const t of sides) rod(front, brass, [x, 4.65, 0.35], [x + t * 0.519, 3.462, 0.35], 0.024);
      ball(front, brass, x, 3.436, 0.35, 0.543, 0.096, 0.189, 'metal');
      venuePrint(k, front, landscapeArt(k, s > 0 ? 1 : 0), s * 4.393, 3.579, 0.228, 3.244, 2.397, edge);
    }
  }
  if (key === 'SUCAFE') {
    const mural = k.texture('mural', 1024, 384, (c, w, h) => {
      c.drawImage(landscapeArt(k, 2).image, 0, 0, w, h);
      c.fillStyle = '#1d403a66';
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.fillStyle = '#fff5dc';
      c.font = 'italic 104px Georgia';
      c.fillText('College Café', w / 2, h * 0.54);
      c.font = 'bold 25px system-ui';
      c.fillText('S T U D E N T    C O M M O N S', w / 2, h * 0.77);
    });
    venuePrint(k, front, mural, 0, 2.723, 0.292, 8.56, 3.406, wood);
    for (const x of [-4.52, -1.59, 1.59, 4.52]) {
      post(k.root, edge, x, 2.997, -11.57, 0.019, 2.442, 'shell');
      post(k.root, accent, x, 2.713, -11.57, 0.444, 0.352, 'shell', 0.318, 24);
      ball(k.root, '#ffe3a4', x, 2.721, -11.57, 0.237, 0.141, 0.237, 'lit');
    }
  }
  if (key === 'MSBONES') {
    box(front, accent, 0, 2.689, 0.093, 13.92, 5.354, 0.133, null, 'shell');
    for (const s of sides) {
      const map = k.texture('anatomy' + s, 416, 608, (c, w, h) => {
        c.fillStyle = '#e7e0ca';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#2e5155';
        c.font = 'bold 28px Georgia';
        c.fillText(s > 0 ? 'II    /    RIBS' : 'I    /    SPINE', 34, 59);
        c.strokeStyle = '#73503b';
        c.lineWidth = 4;
        for (let i = 0; i < 16; i++) {
          const y = 101 + i * 27,
            x = w / 2 + Math.sin(i * 0.417) * (s > 0 ? 0 : 28),
            r = 16 + i * 0.95;
          c.strokeRect(x - r, y, r * 2, 19);
          if (s > 0 && i < 12) {
            const length = 79 + 51 * Math.sin(i * 0.298);
            c.beginPath();
            c.ellipse(w / 2, y + 17, length, 32, 0, 0, Math.PI * 2);
            c.stroke();
          } else {
            c.beginPath();
            c.moveTo(x - r, y);
            c.lineTo(x - r - 31, y - 8);
            c.lineTo(x - r - 19, y + 9);
            c.lineTo(x - r, y + 11);
            c.stroke();
          }
        }
      });
      venuePrint(k, front, map, s * 3.59, 2.796, 0.211, 2.781, 4.076, edge);
    }
    venueDial(k, front, 0, 4.136, 0.275, 0.577, metal);
  }
  if (key === 'SFPOWER') {
    for (let j = 0; j < 14; j++)
      for (let i = -7; i <= 7; i++)
        box(
          front,
          (i + j) % 3 === 0 ? '#945039' : '#aa6647',
          i * 0.966 + 0.472 * (j % 2),
          0.274 + j * 0.426,
          0.051,
          0.931,
          0.392,
          0.104,
          null,
          'shell',
        );
    for (const y of [4.654, 5.129, 5.603])
      rod(front, '#808a84', [-6.88, y, 0.312], [6.88, y, 0.312], 0.153, 'metal');
    venueDial(k, front, 0, 4.752, 0.516, 0.85, metal);
  }
  if (key === 'CHGALLERY') box(front, edge, 0, 4.354, 0.16, 12.36, 8.33, 0.153, null, 'shell');
  if (key === 'EXHALL' || key === 'EJENSEMBLE') venueDial(k, front, 0, 3.52, 0.29, 0.747, edge);
  if (key === 'EXHALL') {
    for (const s of sides) {
      box(front, edge, s * 3.97, 2.48, 0.154, 4.86, 2.44, 0.184, null, 'shell');
      const sign = k.texture('exam' + s, 512, 240, (c, w, h) => {
        c.fillStyle = '#193856';
        c.fillRect(0, 0, w, h);
        c.textAlign = 'center';
        c.fillStyle = '#fff2d0';
        c.font = 'bold 38px system-ui';
        c.fillText(s < 0 ? 'SECTION A' : 'SECTION B', w / 2, 87);
        c.fillStyle = '#d1e7f3';
        c.font = '31px system-ui';
        c.fillText(s < 0 ? '01  –  15' : '16  –  30', w / 2, 161);
      });
      panel(front, sign, s * 3.97, 2.48, 0.25, 4.71, 2.29);
    }
  }
  if (key === 'EJENSEMBLE')
    for (const s of sides)
      for (let j = 0; j < 11; j++)
        box(front, j % 2 ? wood : '#744733', s * (1.54 + j * 0.45), 2.65, 0.152, 0.303, 4.47, 0.287, null, 'shell');
  if (['LMSTUDIO', 'BASYSTEMS', 'MPOPTICS', 'GBBRIDGE', 'FIMATH', 'SSFOLIO', 'DAMODELS'].includes(key)) {
    const type =
      { LMSTUDIO: 'chemistry', BASYSTEMS: 'code', MPOPTICS: 'wave', FIMATH: 'chalk', SSFOLIO: 'map' }[key] ||
      'drawing';
    venuePrint(k, front, venueDiagram(k, type), 0, 3.31, 0.242, 6.16, 3.31, edge);
    if (key === 'LMSTUDIO') {
      const mobile = group(k.root, 0, 3.59, -10.37);
      mobile.scale.setScalar(0.877);
      const pt = (i, r) => [
        r * Math.cos((i * Math.PI) / 3),
        r * 0.55 * Math.sin((i * Math.PI) / 3),
        r * 0.835 * Math.sin((i * Math.PI) / 3),
      ];
      for (let j = 0; j < 6; j++) {
        const a = pt(j, 1.109),
          b = pt(j, 1.938);
        ball(mobile, '#243843', ...a, 0.21);
        ball(mobile, '#f4f2e3', ...b, 0.157);
        rod(mobile, '#4ba9a8', a, b, 0.057, 'metal');
        rod(mobile, '#beced1', a, pt(j + 1, 1.109), 0.059, 'metal');
        if (j % 2) {
          rod(mobile, '#e6bd68', pt(j, 0.855), pt(j + 1, 0.855), 0.036, 'metal');
          rod(mobile, '#7e9296', a, [a[0], 2.395, a[2]], 0.009, 'shell');
        }
      }
    }
  }
  if (key === 'HHART') {
    for (let i = 0; i < 3; i++)
      venuePrint(k, front, landscapeArt(k, i), (i - 1) * 4.17, 2.671, 0.217, 3.91, 2.79, edge);
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        const host = group(k.root, 6.92 * s, 0, -3.61 - i * 4.89, (-s * Math.PI) / 2);
        venuePrint(k, host, landscapeArt(k, (i + 1) % 3), 0, 2.47, 0.111, 3.61, 2.42, edge);
      }
  }
  if (key === 'HHGREAT') {
    hartWindows(k, front, style);
    return;
  }
  if (key === 'TCFEAST') {
    trinityHanging(k, front, style);
    return;
  }
  if (key === 'SMQUIET' || key === 'VCLOUNGE') {
    if (key === 'SMQUIET') gersteinFrieze(k, front, style);
    venueDial(k, front, 0, key === 'SMQUIET' ? 5.126 : 4.18, 0.342, 0.917, metal);
    for (const s of sides) {
      for (const x of [2.63, 4.97]) {
        const g = group(front, s * x, 0, 0.099);
        panel(g, venueLeadedGlass(k), 0, 3.88, 0.077, 1.65, 2.46);
        venueArch(k, g, 0, 5.07, 0.077, 0.843, 0.213, 0.22);
        for (const t of sides) box(g, wood, t * 0.84, 3.88, 0.131, 0.14, 2.54, 0.132, null, 'shell');
        box(g, metal, 0, 2.61, 0.126, 1.93, 0.096, 0.17, null, 'shell');
      }
    }
    return;
  }
  if (['UCARCH', 'KXCOURT'].includes(key)) {
    const y = h * 0.583;
    venueRose(k, front, 0, y, 0.23, 1.72);
    for (const s of sides) {
      const x = s * 4.56;
      {
        panel(front, venueLeadedGlass(k, true), x, 3.67, 0.148, 2.144, 3.81);
        venueArch(k, front, x, 5.56, 0.173, 1.112, 0.222, 0.209);
        for (const t of sides) box(front, wood, x + 1.128 * t, 3.67, 0.141, 0.112, 3.97, 0.231, null, 'shell');
      }
      for (const pos of [3.046, 6.29]) {
        box(front, wood, s * pos, h * 0.414, 0.168, 0.347, h * 0.827, 0.292, null, 'shell');
        for (const level of [0.3, 1.55, h * 0.8])
          box(front, metal, s * pos, level, 0.184, 0.44, 0.104, 0.351, null, 'shell');
      }
    }
    return;
  }
  if (key === 'RLREAD' || key === 'RLCOMMONS' || key === 'DASTUDIO' || key === 'PBATRIUM' || key === 'PRPOETRY') {
    const low = key === 'RLCOMMONS' || key === 'PBATRIUM' ? 0.24 : 2.74;
    const high = h - 0.59;
    for (const j of [-2, -1, 0, 1, 2]) {
      const x = j * 2.68;
      panel(front, venueDaylight(k, j === 0 ? 3 : j > 0 ? 0 : 2), x, (high + low) / 2, 0.103, 2.657, high - low);
      for (const s of sides) {
        box(front, edge, x + s * 1.331, (high + low) / 2, 0.149, 0.07, high - low, 0.132, null, 'shell');
        if (roof === 'concrete')
          beam(front, '#9f9b8f', [x + 1.34 * s, low, 0.217], [x, high, 0.217], 0.115, 0.124, 'shell');
      }
    }
    for (let y = low; y <= high; y += 1.78) box(front, edge, 0, y, 0.169, 13.47, 0.077, 0.18, null, 'shell');
  }
}
