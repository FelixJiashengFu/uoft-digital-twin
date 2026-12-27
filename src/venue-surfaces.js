// Envelope profiles use different height, daylight, acoustic treatment and
// flooring. Older halls retain their original 14 by 16.5 metre footprint.
function venueStyle(key) {
  const profiles = {
    RLREAD: [7.2, 'concrete', 'carpet', 'city', '#b3ada5', '#bf8e55', '#b2522f'],
    RLCOMMONS: [5.9, 'fins', 'carpet', 'glass', '#dadbd5', '#c48849', '#35816f'],
    HHGREAT: [9.5, 'hammer', 'stone', 'rose', '#e2ccab', '#633b24', '#572727'],
    HHART: [6.5, 'gallery', 'oak', 'blank', '#e7e2d3', '#a27246', '#364753'],
    RBBOOKS: [11, 'stacks', 'rug', 'books', '#957558', '#623820', '#873532'],
    SMQUIET: [7.3, 'vault', 'carpet', 'arch', '#eadbbd', '#674126', '#78403c'],
    DASTUDIO: [8.2, 'folded', 'stone', 'glass', '#f0ede4', '#cba177', '#456471'],
    DAMODELS: [6.8, 'gallery', 'stone', 'high', '#e4dfd5', '#b0845d', '#246270'],
    EJRECITAL: [8.8, 'acoustic', 'carpet', 'panels', '#7e543e', '#835334', '#975141'],
    EJENSEMBLE: [6.1, 'fins', 'oak', 'high', '#cda77d', '#8e552f', '#405a66'],
    GOCOURT: [9.9, 'arena', 'court', 'high', '#a5b2bc', '#bd8751', '#174788'],
    TCFEAST: [9.4, 'hammer', 'oak', 'lancet', '#d0af84', '#74401f', '#8b2c34'],
    LWMOOT: [6.6, 'coffer', 'carpet', 'city', '#c9b298', '#83502e', '#1c4d54'],
    RTTRADE: [5.4, 'grid', 'carpet', 'city', '#b7c5c8', '#896341', '#12355c'],
    ABSKY: [10, 'dome', 'stars', 'dark', '#152343', '#364566', '#27447e'],
    KXCOURT: [8.1, 'court', 'stone', 'arch', '#ceb694', '#8b6546', '#47654b'],
    MSBONES: [6.2, 'gallery', 'tile', 'high', '#d5dfd6', '#b39574', '#296462'],
    EXHALL: [5.3, 'grid', 'tile', 'high', '#d6d8ce', '#946642', '#324c67'],
    FIMATH: [6.8, 'folded', 'oak', 'high', '#e7d9b8', '#98673e', '#1c5c4e'],
    PBATRIUM: [12, 'pods', 'stone', 'glass', '#d1dcdf', '#ba885e', '#294b76'],
    SUCAFE: [5.5, 'works', 'oak', 'city', '#c39472', '#80442a', '#37604b'],
    VCLOUNGE: [6.6, 'coffer', 'rug', 'lancet', '#cea477', '#62371f', '#8a3827'],
    BTSTAGE: [9.3, 'theatre', 'carpet', 'panels', '#552635', '#63311f', '#9f1837'],
    INSCREEN: [6.7, 'cinema', 'stars', 'dark', '#222539', '#553643', '#a63739'],
    VAICE: [9.6, 'arena', 'ice', 'high', '#98adbc', '#875731', '#1a4282'],
    PRPOETRY: [5.7, 'disks', 'carpet', 'glass', '#e0dedb', '#bd8b58', '#30474a'],
    LMSTUDIO: [5.7, 'works', 'tile', 'city', '#d4ded8', '#a9653e', '#0a696a'],
    BASYSTEMS: [5.7, 'grid', 'carpet', 'city', '#8eabb9', '#9e734d', '#1d5993'],
    SSFOLIO: [6.3, 'coffer', 'oak', 'high', '#cbbca0', '#935f3b', '#984337'],
    MPOPTICS: [5.8, 'works', 'stars', 'dark', '#273848', '#66594b', '#275988'],
    UCARCH: [8.1, 'vault', 'stone', 'rose', '#d3b996', '#785134', '#882f43'],
    MYMAKER: [6.2, 'works', 'stone', 'glass', '#adb7b8', '#b47a42', '#c36122'],
    ESROCKS: [7.3, 'gallery', 'stone', 'high', '#c3b8a5', '#82573a', '#266856'],
    GBBRIDGE: [7.2, 'arena', 'stone', 'glass', '#d0cdc1', '#97623b', '#2f6179'],
    SFPOWER: [8.3, 'works', 'stone', 'arch', '#aa7d60', '#724733', '#1b6260'],
    CHGALLERY: [9.7, 'rotunda', 'walnut', 'arch', '#dec8aa', '#794329', '#772133'],
  };
  const [h, roof, floor, window, wall, wood, accent] = profiles[key];
  const historic = ['hammer', 'coffer', 'vault', 'stacks', 'rotunda', 'court'].includes(roof);
  return {
    h,
    roof,
    floor,
    window,
    wall,
    wood,
    accent,
    historic,
    edge: historic ? '#472b21' : '#2d424a',
    metal: historic ? '#c9a25e' : '#78909b',
    lamp: historic || roof === 'acoustic' ? '#ffdda0' : '#fff3d8',
  };
}

function venueFloor(k, style) {
  const { floor, accent, window: windows } = style;
  const unit = narrow() ? 56 : 80;
  const { width = 14, depth = 16.5 } = k.room;
  const half = width / 2;
  return k.texture('floor', Math.round(width * unit), Math.round(depth * unit), (c, w, h, rnd, weather) => {
    const wood = ['walnut', 'oak', 'court', 'rug'].includes(floor);
    const base = {
      oak: '#bf8c59',
      walnut: '#945437',
      court: '#dda866',
      rug: '#996144',
      carpet: k.room.key === 'RLREAD' ? '#928e87' : k.room.key === 'SMQUIET' ? '#88766b' : '#576572',
      stars: '#273250',
      stone: '#bfb8ad',
      brick: '#b37a51',
      tile: '#ccd3ce',
      ice: '#d0e4ed',
    }[floor];
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    const col = (x, y, width, height, colour) => {
      c.fillStyle = colour;
      c.fillRect(x, y, width, height);
    };
    const step = Math.round(unit * (wood ? 0.15 : floor === 'tile' ? 0.69 : 1.04));
    if (floor !== 'ice')
      for (let x = 0; x < w; x += step) {
        const len = wood ? step * 15 : step;
        for (let y = wood ? -rnd() * len : 0; y < h; y += len) {
          col(x, y, step, len, rnd() < 0.5 ? '#ffffff0c' : '#0000000b');
          col(x, y, wood ? 0.7 : 1.4, len, '#1f151033');
          col(x, y, step, 0.85, '#28181030');
          if (wood)
            for (let i = 0; i < 7; i++)
              col(
                x + rnd() * step,
                y + rnd() * len * 0.52,
                0.8,
                len * 0.46,
                rnd() < 0.5 ? '#faf6ce16' : '#4d301813',
              );
        }
      }
    if (floor === 'brick') {
      for (let j = 0; j < h; j += 20)
        for (let i = -30; i < w; i += 44) {
          col(i + (j % 40 ? 22 : 0), j, 42, 18, rnd() < 0.48 ? '#6831233c' : '#efc38738');
        }
    }
    if (k.room.key === 'UCLIBRARY') {
      col(0, 0, w, h, '#913034');
      for (const sign of [-1, 1]) col(w * (0.5 + sign * 0.124), 0, 0.016 * w, h, '#b9594d');
    }
    if (k.room.key === 'KXVAULT') {
      col(w * 0.39, h * 0.249, w * 0.22, h * 0.745, '#374359');
      for (const sign of [-1, 1]) col(w * (0.5 + sign * 0.105), h * 0.25, w * 0.003, h * 0.744, '#c4aa6b');
    }
    if (k.room.key === 'RTPINK') {
      col(0, 0, w, h, '#18253b3b');
      for (let j = 0; j < 19; j++) col((w * j) / 18, 0, 1.06, h, '#ecebe446');
    }
    if (floor === 'rug') {
      col(w * 0.08, h * 0.11, w * 0.84, h * 0.78, accent);
      for (const q of [0.092, 0.103, 0.126, 0.132]) {
        c.strokeStyle = '#f6ce8db0';
        c.lineWidth = q < 0.1 ? 5 : 2;
        c.strokeRect(w * q, h * 0.11 + w * (q - 0.08), w * (1 - 2 * q), h * 0.78 - 2 * w * (q - 0.08));
      }
      for (let i = 0; i < 13; i++)
        for (let j = 0; j < 15; j++) {
          c.save();
          c.translate(w * (0.157 + i * 0.057), h * (0.2 + j * 0.043));
          c.rotate(Math.PI / 4);
          col(-10, -10, 20, 20, '#f8ce8340');
          col(-5, -5, 10, 10, '#330e2059');
          c.restore();
        }
    }
    if (floor === 'court' || floor === 'ice') sportLines(c, w, h, unit, floor, rnd);
    // Grain and aggregate still show when a visitor looks down at the floor.
    for (let i = 0; i < 34000; i++) {
      col(rnd() * w, rnd() * h, 0.5 + rnd() * 1.55, 1.35, i % 2 ? '#ffffff24' : '#171a1420');
    }
    c.save();
    c.scale(unit, unit);
    c.translate(half, 0);
    if (
      !['night', 'snow', 'rain'].includes(weather) &&
      ['rose', 'arch', 'lancet', 'city', 'glass'].includes(windows)
    ) {
      c.save();
      c.transform(1, weather === 'sunset' ? -0.53 : 0.41, 0, 1, 0, 0);
      for (let j = -1; j < 6; j++) {
        const y = j * 3.29 + 1.47;
        for (let i = 0; i < 3; i++) {
          const glow = c.createLinearGradient(-half, 0, 1.65, 0);
          const colour =
            weather === 'sunset'
              ? '#ffab57'
              : windows === 'rose'
                ? ['#ffd18f', '#ffd8ad', '#aeebff'][i]
                : '#fff3be';
          glow.addColorStop(0, colour + '95');
          glow.addColorStop(1, colour + '00');
          col(-half, y + i * 0.817, half + 1.65, 0.732, glow);
        }
      }
      c.restore();
    }
    if (weather === 'night' || weather === 'rain') {
      // Warm pools under the pendants. Work in the same metric frame as the
      // furniture to keep the illumination fixed when the camera moves.
      col(-half, 0, width, depth, weather === 'night' ? '#1020483a' : '#23334823');
      for (const x of [-4.25, 0, 4.25])
        for (const y of [2, 6.2, 10.4, 14.6]) {
          const glow = c.createRadialGradient(x, y, 0, x, y, 2.4);
          glow.addColorStop(0, '#ffcc797a');
          glow.addColorStop(1, '#ffce7800');
          col(x - 2.4, y - 2.4, 4.8, 4.8, glow);
        }
    }
    for (const f of k.room.fixtures) {
      c.save();
      c.translate(f.x, depth - f.d);
      c.rotate((f.turn * Math.PI) / 2);
      for (const [radius, colour] of [
        [0.49, '#1618200b'],
        [0.28, '#15142111'],
        [0.14, '#17121b15'],
        [0.035, '#1b12171c'],
      ]) {
        c.fillStyle = colour;
        c.beginPath();
        c.roundRect(-f.w / 2 - radius, -f.l / 2 - radius, f.w + radius * 2, f.l + radius * 2, radius + 0.07);
        c.fill();
      }
      c.restore();
    }
    for (const s of [-1, 1]) {
      const shade = c.createLinearGradient(half * s, 0, (half - 1.01) * s, 0);
      shade.addColorStop(0, '#17102174');
      shade.addColorStop(1, '#17102100');
      col(-half, 0, width, depth, shade);
    }
    c.restore();
  });
}

function sportLines(c, w, h, s, floor, rand) {
  c.save();
  c.scale(s, s);
  c.translate(7, 0);
  const line = (colour, x, y, X, Y, weight = 0.056) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = colour;
    c.lineWidth = weight;
    c.stroke();
  };
  const circle = (x, y, r, color, a = 0, b = 2 * Math.PI) => {
    c.beginPath();
    c.arc(x, y, r, a, b);
    c.strokeStyle = color;
    c.lineWidth = 0.055;
    c.stroke();
  };
  const blue = '#174987',
    red = '#bd3543',
    white = '#fffaf1';
  if (floor === 'court') {
    c.fillStyle = blue;
    c.fillRect(-1.76, 0.69, 3.52, 4.69);
    c.strokeStyle = white;
    c.lineWidth = 0.061;
    c.strokeRect(-4.95, 0.69, 9.9, 15.12);
    c.strokeRect(-1.76, 0.69, 3.52, 4.69);
    circle(0, 5.38, 1.32, white);
    circle(0, 1.91, 4.39, white, 0, Math.PI);
    for (const side of [-1, 1]) line(white, side * 4.39, 1.91, side * 4.39, 0.69);
    line(white, -4.95, 10.15, 4.95, 10.15);
    circle(0, 10.15, 1.56, white);
  } else {
    for (let i = 0; i < 440; i++) {
      const x = rand() * 14 - 7,
        y = rand() * 16.5;
      line('#ffffff70', x, y, x + rand() - 0.5, y + rand() * 1.45, 0.012);
    }
    line(red, -6, 2.32, 6, 2.32);
    line(blue, -6, 9.35, 6, 9.35, 0.21);
    line(red, -6, 13.18, 6, 13.18, 0.15);
    for (const side of [-1, 1]) {
      circle(2.87 * side, 5.55, 1.78, red);
      circle(2.87 * side, 5.55, 0.16, red);
    }
    circle(0, 13.18, 1.8, blue);
    circle(0, 2.32, 1.33, red, 0, Math.PI);
  }
  c.restore();
}
