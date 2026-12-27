// Small original prints and diagrams used by several pieces of furniture.
function landscapeArt(k, variant = 0) {
  return k.texture('landscape' + variant, 768, 504, (c, w, h, rand) => {
    const palettes = [
      ['#e1af72', '#e8cb98', '#dc8354', '#953f3e', '#63333e', '#315050', '#162f39'],
      ['#28355b', '#9b839c', '#e7cb98', '#566790', '#40597a', '#263e5e', '#16243a'],
      ['#9dbdac', '#f2d5a5', '#ffefb7', '#879c78', '#4d795f', '#254b4c', '#133242'],
    ];
    const colors = palettes[variant % palettes.length];
    const sky = c.createLinearGradient(0, 0, 0, h / 2);
    sky.addColorStop(0, colors[0]);
    sky.addColorStop(1, colors[1]);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = colors[2];
    c.beginPath();
    c.arc(w * (variant % 2 ? 0.327 : 0.717), h * 0.338, 78, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w + 10; x += 5) {
        const y = h * 0.47 + i * 55 + Math.sin(x * 0.0072 + i * 1.88) * 58 + Math.cos(x * 0.02 + i) * 29;
        c.lineTo(x, y - rand() * 9);
      }
      c.lineTo(w, h);
      c.fillStyle = colors[i + 3];
      c.fill();
    }
    c.fillStyle = colors[6];
    for (let j = 0; j < 31; j++) {
      const x = rand() * w,
        r = 21 + 79 * Math.abs(x / w - 0.5),
        y = h - 31 - rand() * r * 2.76;
      c.beginPath();
      c.moveTo(x - r / 2, h);
      c.lineTo(x, y);
      c.lineTo(x + r / 2, h);
      c.fill();
    }
    for (let j = 0; j < 12500; j++) {
      c.fillStyle = rand() < 0.5 ? '#ffffff1f' : '#0d182c17';
      c.fillRect(rand() * w, rand() * h, 2.2, 1.9);
    }
  });
}

function venuePrint(k, g, map, x, y, z, w, h, frame = '#6d4326') {
  k.box(g, frame, x, y, z, w, h, 0.089, null, 'shell');
  k.box(g, '#e7d8b9', x, y, z + 0.052, w - 0.124, h - 0.124, 0.022, null, 'shell');
  k.panel(g, map, x, y, z + 0.07, w - 0.28, h - 0.28);
}

function venueDial(k, g, x, y, z, r, color) {
  const dial = k.texture('dial', 384, 384, (c, w) => {
    c.translate(w / 2, w / 2);
    c.fillStyle = '#f8ebd1';
    c.beginPath();
    c.arc(0, 0, 187, 0, 7);
    c.fill();
    c.fillStyle = '#302d29';
    for (let i = 0; i < 60; i++) {
      c.rotate(Math.PI / 30);
      c.fillRect(-2, -178, 4, i % 5 ? 9 : 24);
    }
    c.font = '600 29px Georgia';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let j = 1; j <= 12; j++)
      c.fillText(String(j), 134 * Math.sin((j * Math.PI) / 6), -134 * Math.cos((j * Math.PI) / 6));
    c.fillStyle = color;
    c.font = 'bold 19px system-ui';
    c.fillText(k.room.building.code, 0, -49);
  });
  k.panel(g, dial, x, y, z, r * 2, r * 2, null, false, true);
  k.ring(g, color, x, y, z, r, 0.067, [0, 0, 0], 'metal');
  const hands = [0.54, 0.8].map((length, i) => {
    const pivot = k.group(g, x, y, z + 0.031 + i * 0.022);
    k.object(
      pivot,
      new THREE.BoxGeometry(r * (i ? 0.039 : 0.059), length * r, 0.016),
      new THREE.MeshBasicMaterial({ color: '#222932' }),
      0,
      (length / 2 - 0.075) * r,
      0,
    );
    return pivot;
  });
  let minute = -1;
  k.animate(() => {
    const stamp = Math.floor(Date.now() / 60000);
    if (stamp === minute) return;
    minute = stamp;
    const t = tor(Date.now());
    hands[0].rotation.z = (-(t.h + t.mi / 60) * Math.PI) / 6;
    hands[1].rotation.z = (-t.mi * Math.PI) / 30;
  });
  k.ball(g, color, x, y, z + 0.06, 0.052);
}

function venueRose(k, g, x, y, z, r) {
  const glass = k.texture('rose', 640, 640, (c, w, h) => {
    c.translate(w / 2, h / 2);
    const colors = ['#ffcf6e', '#368f9e', '#d55645', '#355585', '#cde1c6', '#95425b'];
    c.fillStyle = '#30252b';
    c.beginPath();
    c.arc(0, 0, 318, 0, 7);
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#392735';
    for (let j = 0; j < 24; j++) {
      c.rotate(Math.PI / 12);
      for (const [d, rx, ry, t] of [
        [248, 27, 63, 0],
        [141, 17, 47, 3],
        [65, 9, 28, 1],
      ]) {
        c.beginPath();
        c.ellipse(0, d, rx, ry, 0, 0, 7);
        c.fillStyle = colors[(j + t) % 6];
        c.fill();
        c.stroke();
      }
      c.fillStyle = '#fff0a6';
      c.beginPath();
      c.arc(0, 247, 8, 0, 7);
      c.fill();
    }
    c.fillStyle = '#efb258';
    c.beginPath();
    c.arc(0, 0, 31, 0, 7);
    c.fill();
  });
  k.panel(g, glass, x, y, z, 2 * r, 2 * r, null, false, true);
  for (const q of [0.27, 0.61, 1.01])
    k.ring(g, '#b1874e', x, y, z + 0.015, r * q, q === 1.01 ? 0.117 : 0.031, [0, 0, 0], 'shell');
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.25) * Math.PI) / 6;
    k.rod(g, '#5a3c24', [x, y, z + 0.035], [x + r * Math.cos(a), y + r * Math.sin(a), z + 0.035], 0.027, 'shell');
  }
}

function venueDiagram(k, type) {
  return k.texture('diagram' + type, 768, 448, (c, w, h, rand) => {
    const dark = type !== 'drawing';
    c.fillStyle = dark ? (type === 'chalk' ? '#1b403c' : '#102539') : '#f7f4e8';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = dark ? '#b5e7f014' : '#617d9030';
    c.lineWidth = 1;
    for (let x = 0; x < w; x += 22) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h);
      c.stroke();
    }
    for (let y = 0; y < h; y += 22) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
    c.fillStyle = dark ? '#f0d293' : '#233e55';
    c.font = '600 22px system-ui';
    const headings = {
      drawing: 'SECTION   A — A',
      code: 'STUDIO    /    GEOMETRY',
      ticker: 'MARKET LAB    /    SIMULATION',
      wave: 'OPTICS    /    SPECTRUM',
      chemistry: 'MOLECULAR GEOMETRY',
      chalk: '',
      map: 'ST. GEORGE    /    STUDY MAP',
    };
    c.fillText(headings[type] || '', 34, 43);
    if (type === 'code') {
      for (let i = 0; i < 17; i++) {
        c.fillStyle = '#75929b';
        c.font = '16px monospace';
        c.fillText(String(i + 1).padStart(2, '0'), 27, 83 + i * 20.5);
        let u = 67 + (i % 6) * 22;
        for (let j = 0; j < 3 + (i % 4); j++) {
          c.fillStyle = ['#66cdc0', '#ffd58b', '#cf9af4', '#e8f2ed'][(i + j) % 4];
          const len = 21 + rand() * 47;
          c.fillRect(u, 74 + i * 20.5, len, 8);
          u += len + 12;
        }
      }
    } else if (type === 'ticker') {
      for (let j = 0; j < 3; j++) {
        let v = 142 + j * 96;
        c.strokeStyle = ['#f5b865', '#55cfad', '#65aaff'][j];
        c.lineWidth = 4;
        c.beginPath();
        for (let i = 0; i < 89; i++) {
          v = Math.max(75, Math.min(405, v + (rand() - 0.5) * 35));
          c.lineTo(30 + i * 6.1, v);
        }
        c.stroke();
      }
      c.font = 'bold 21px monospace';
      for (let i = 0; i < 11; i++) {
        c.fillStyle = i % 3 ? '#57d3b0' : '#fd8f74';
        c.fillText('S' + String(i + 1).padStart(2, '0') + '  ' + (50 + rand() * 35).toFixed(2), 598, 80 + i * 31);
      }
    } else if (type === 'chalk') {
      c.fillStyle = '#f6e6bd';
      c.font = 'italic 46px Georgia';
      c.fillText('V − E + F = 2', 55, 94);
      c.fillText('exp(iπ) + 1 = 0', 55, 182);
      c.fillText('x² + y² = r²', 55, 277);
      c.fillText('sin² θ + cos² θ = 1', 55, 371);
      c.strokeStyle = '#aad8de';
      c.lineWidth = 3;
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        c.ellipse(562, 204, 136, 53, (i * Math.PI) / 12, 0, 7);
        c.stroke();
      }
    } else if (type === 'drawing' || type === 'map') {
      c.lineWidth = 2;
      c.strokeStyle = dark ? '#bce8dc' : '#39536b';
      if (type === 'map') {
        c.save();
        c.translate(385, 227);
        c.rotate(-0.23);
        for (let i = -4; i <= 4; i++)
          for (let j = -3; j <= 3; j++) {
            if (Math.abs(i) < 2 && Math.abs(j) < 2) continue;
            const x = i * 86 - 32,
              y = j * 58 - 24;
            c.fillStyle = rand() > 0.42 ? '#488897' : '#355572';
            c.fillRect(x, y, 67, 47);
            c.strokeRect(x + 7, y + 6, 31 + rand() * 23, 21 + rand() * 17);
          }
        c.beginPath();
        c.ellipse(0, 0, 64, 73, 0, 0, 7);
        c.stroke();
        c.restore();
      } else {
        for (let j = 0; j < 3; j++) {
          c.strokeRect(48 + j * 223, 178 - j * 37, 202, 158 + j * 37);
          for (let i = 0; i < 6; i++) c.strokeRect(59 + j * 223 + 29 * i, 201 - j * 34, 23, 105 + j * 34);
        }
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(24, 345);
        c.lineTo(735, 345);
        c.stroke();
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(31, 176);
        c.lineTo(491, 86);
        c.lineTo(719, 102);
        c.stroke();
        c.font = '18px monospace';
        c.fillText('1   /   200', 48, 397);
      }
    } else if (type === 'chemistry') {
      const atoms = [
        [1, 0],
        [0.5, 0.866],
        [-0.5, 0.866],
        [-1, 0],
        [-0.5, -0.866],
        [0.5, -0.866],
      ];
      c.strokeStyle = '#f9db95';
      c.lineWidth = 6;
      c.beginPath();
      atoms.forEach(([x, y]) => c.lineTo(227 + x * 139, 249 + y * 139));
      c.closePath();
      c.stroke();
      c.beginPath();
      c.arc(227, 249, 84, 0, 7);
      c.stroke();
      c.font = 'bold 60px system-ui';
      c.fillText('C₆H₆', 447, 226);
      c.fillStyle = '#a5ebe4';
      c.font = '32px system-ui';
      c.fillText('120°  /  planar', 447, 301);
    } else {
      for (let j = 0; j < 5; j++) {
        c.strokeStyle = ['#6cc9ff', '#8be198', '#f2de69', '#ff9d5d', '#f47377'][j];
        c.lineWidth = 3;
        c.beginPath();
        for (let i = 0; i < 702; i++) c.lineTo(33 + i, 247 + 124 * Math.sin(i * 0.017 * (1 + j * 0.37)));
        c.stroke();
      }
    }
  });
}
