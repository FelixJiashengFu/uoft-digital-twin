// Original, stylised views through the glass. No network images, photography,
// real-time location or university floor plans are needed by the viewer.
function venueDaylight(k, variant = 0) {
  return k.texture('day' + variant, 512, 768, (c, w, h, rnd, weather) => {
    const night = weather === 'night',
      dusk = weather === 'sunset',
      wet = weather === 'rain';
    const season = campusWeather[weather] || campusWeather.autumn;
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, night || dusk || wet ? season.sky : '#8ec8e8');
    sky.addColorStop(0.53, weather === 'autumn' ? '#ffecd0' : season.horizon);
    sky.addColorStop(1, night ? '#182a43' : '#8bada9');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = night ? '#b7bada0b' : '#fff8ee23';
      c.beginPath();
      c.ellipse(rnd() * w, 63 + rnd() * 215, rnd() * 146, 5 + rnd() * 13, 0, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 19; i++) {
      const x = i * 31 - 22,
        top = 250 + rnd() * 188,
        wide = 33 + rnd() * 63;
      c.fillStyle = night
        ? ['#13243a', '#192b50', '#1e3856'][i % 3]
        : ['#99b1be', '#aec1c7', '#b3b3b1', '#94adbc'][i % 4];
      c.fillRect(x, top, wide, h - top);
      if (night || dusk) {
        for (let j = 0; j < 14; j++)
          for (let q = 0; q < 6; q++) {
            c.fillStyle = (j * 5 + i * 3 + q * 13) % 9 < 4 ? '#ffcf8f' : '#667a97';
            c.fillRect(x + 2 + (q * wide) / 6, top + j * 14 + 7, wide / 6 - 2, 5);
          }
      } else {
        c.fillStyle = '#eff1e660';
        for (let j = 0; j < 12; j++) c.fillRect(x + 2, top + j * 14 + 7, wide - 4, 4);
      }
    }
    if (variant === 3) {
      const shaft = (y, rx, ry) => {
        c.fillStyle = '#778e9c';
        c.beginPath();
        c.ellipse(252, y, rx, ry, 0, 0, Math.PI * 2);
        c.fill();
      };
      c.fillStyle = '#879ca7';
      c.beginPath();
      c.moveTo(224, 560);
      c.lineTo(251, 65);
      c.lineTo(254, 65);
      c.lineTo(279, 560);
      c.fill();
      shaft(207, 33, 8);
      shaft(216, 26, 8);
      shaft(191, 19, 7);
    }
    const ledge = 430 + variant * 15;
    c.fillStyle = night ? '#1e3151' : '#bf8f71';
    c.fillRect(0, ledge, w, h - ledge);
    for (let i = 0; i < 9; i++) {
      const x = i * 62;
      c.fillStyle = night ? '#233354' : '#a47355';
      c.fillRect(x, ledge - 22, 27, 24);
      for (let j = 0; j < 3; j++) {
        c.fillStyle = night ? '#3d4a62' : '#e4c5a5';
        c.fillRect(x + 5, ledge + 18 + j * 89, 43, 67);
        c.fillStyle = night ? ((i + j) % 3 ? '#302f48' : '#ffc988') : '#647e88';
        c.fillRect(x + 10, ledge + 22 + j * 89, 32, 58);
      }
    }
    for (let j = 0; j < 9; j++) {
      const x = rnd() * w,
        y = 465 + rnd() * 230,
        size = 65 + rnd() * 99;
      c.fillStyle = '#675e4a';
      c.fillRect(x - 6, y, 12, h - y);
      const leaf = night
        ? ['#152442', '#162739', '#213550', '#24404f']
        : weather === 'spring' && variant % 2 === 0
          ? ['#b56c7c', '#de95a2', '#ffcdd0', '#ffecdc']
          : weather === 'snow'
            ? ['#718899', '#a9c1c8', '#deedf0', '#f7ffff']
            : variant === 2 || dusk
              ? ['#ab6443', '#d98948', '#daaa46', '#f5bc6a']
              : ['#678477', '#88a072', '#a9bb79', '#c1ce91'];
      for (let i = 0; i < 80; i++) {
        const a = rnd() * Math.PI * 2,
          r = rnd() * size;
        c.fillStyle = leaf[Math.min(3, Math.floor(rnd() * 2.5 + (Math.sin(a) < 0 ? 1.3 : 0)))];
        c.beginPath();
        c.arc(x + r * Math.cos(a), y + r * Math.sin(a), rnd() * 27 + 5, 0, 7);
        c.fill();
      }
    }
    c.fillStyle = night ? '#32538a1b' : dusk ? '#ff731440' : wet ? '#152d5385' : '#f8f4dc26';
    c.fillRect(0, 0, w, h);
    if (weather === 'snow' || wet || night) {
      for (let i = 0; i < 310; i++) {
        const x = rnd() * w,
          y = rnd() * (night ? 232 : h);
        if (wet) {
          c.strokeStyle = '#cedbe764';
          c.lineWidth = 1.3;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x - 4, y + 13 + rnd() * 22);
          c.stroke();
        } else {
          c.fillStyle = night ? '#fff2d685' : '#ffffffc8';
          c.beginPath();
          c.arc(x, y, rnd() * (night ? 1.42 : 4.54), 0, 7);
          c.fill();
        }
      }
    }
  });
}

function venueLeadedGlass(k, rose = false) {
  return k.texture('glass' + rose, 384, 700, (c, w, h, rnd) => {
    const colors = ['#b24a43', '#28577d', '#edb555', '#549791', '#894451', '#f8dc96', '#749abb'];
    c.fillStyle = '#3c3636';
    c.fillRect(0, 0, w, h);
    function diamond(x, y, r, fill) {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(x, y - r * 1.35);
      c.lineTo(x + r, y);
      c.lineTo(x, y + r * 1.35);
      c.lineTo(x - r, y);
      c.fill();
    }
    for (let j = -1; j < 21; j++)
      for (let i = -1; i < 9; i++) {
        const x = i * 56 + (j % 2) * 28,
          y = j * 37.8;
        diamond(
          x,
          y,
          25.6,
          rose && (j + i) % 3 === 0
            ? colors[(i + j + 12) % 7]
            : ['#ffe4a1', '#f8eac6', '#d4ddd5', '#faebc6'][Math.floor(rnd() * 4)],
        );
        diamond(x, y, 6.2, '#bd863e');
      }
    for (const x of [9, w - 9, w / 3, (w * 2) / 3]) {
      c.fillStyle = '#4a3c2f';
      c.fillRect(x - 6, 0, 12, h);
      c.fillStyle = '#ae8542';
      c.fillRect(x - 2, 0, 4, h);
    }
    for (const y of [158, 519]) {
      c.save();
      c.translate(w / 2, y);
      const count = rose ? 12 : 8,
        r = rose ? 118 : 83;
      c.lineWidth = 7;
      c.strokeStyle = '#362d32';
      c.fillStyle = '#204868';
      c.beginPath();
      c.arc(0, 0, r + 5, 0, 7);
      c.fill();
      c.stroke();
      for (let j = 0; j < count; j++) {
        c.rotate((2 * Math.PI) / count);
        c.fillStyle = colors[(j * 3 + 2) % 7];
        c.beginPath();
        c.ellipse(0, -r * 0.56, r * 0.17, r * 0.4, 0, 0, 7);
        c.fill();
        c.stroke();
        diamond(0, -r * 0.64, 6, '#fff2b3');
      }
      c.fillStyle = '#ffce58';
      c.beginPath();
      c.arc(0, 0, r * 0.23, 0, 7);
      c.fill();
      c.stroke();
      c.restore();
    }
  });
}

// Use one texture per bay, with physical stiles, shelves and gilded cornices.
// The distant galleries can thus hold thousands of spines without extra draws.
function bookBay(k, g, width, height, variant = 0) {
  const { box, texture, panel } = k;
  const map = texture('books' + variant, 768, 640, (c, w, h, rnd) => {
    const palette = ['#814438', '#977354', '#542e29', '#8a573a', '#244847', '#334253', '#7c3133', '#be905c'];
    c.fillStyle = '#2a1716';
    c.fillRect(0, 0, w, h);
    for (let row = 0; row < 5; row++) {
      const base = (row + 1) * 128 - 9;
      for (let x = 4; x < w - 6;) {
        const thick = Math.floor(8 + rnd() * 24),
          len = 66 + Math.round(rnd() * 48);
        c.fillStyle = palette[Math.floor(rnd() * palette.length)];
        c.fillRect(x, base - len, thick - 1, len);
        c.fillStyle = '#f9daa54a';
        c.fillRect(x + 1, base - len, 2, len);
        c.fillStyle = '#e8bb74b0';
        for (let i = 0; i < 4; i++) c.fillRect(x + 2, base - len + [7, 12, 35, len - 8][i], thick - 5, 1.8);
        if (rnd() < 0.55) c.fillRect(x + 3, base - len + 19, thick - 7, 8);
        x += thick + 1;
      }
    }
  });
  box(g, '#563122', 0, height * 0.5, -0.029, width, height, 0.065, null, 'shell');
  panel(g, map, 0, height * 0.5, 0.012, width - 0.075, height - 0.06, null, true);
  for (let j = 0; j <= 5; j++) {
    box(g, '#824927', 0, 0.035 + (j * (height - 0.07)) / 5, 0.064, width, 0.06, 0.17, null, 'shell');
  }
  for (const s of [-1, 1])
    box(g, '#653719', s * (width / 2 - 0.038), height / 2, 0.079, 0.074, height, 0.16, null, 'shell');
}
