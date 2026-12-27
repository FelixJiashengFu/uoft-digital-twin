// The 96 seat anchors in the Blender theatre are shared with the relay.
// Differentiation stays on the walls, projection surround and ceiling.
function classroomTone(b, room) {
  const variants = {
    LM: ['#b39966', '#ad9165', '#b99e70'],
    SS: ['#974536', '#644c42', '#aa6539'],
    MP: ['#354652', '#263342', '#43464e'],
    BA: ['#355783', '#294258', '#365b64'],
    UC: ['#723637', '#72313d', '#643437'],
    GB: ['#8e3e30', '#406171', '#2f5063'],
    CH: ['#693832'],
    SF: ['#315b98'],
    ES: ['#456c62'],
    MY: ['#435069'],
  };
  const palette = variants[b.code] || [b.colour];
  return palette[(parseInt(room.number, 10) || 0) % palette.length];
}
function classroomTrim(art, b, node, room) {
  const { box, group } = art,
    code = b.code;
  const sides = [-1, 1];
  const tone = classroomTone(b, room);
  const index = parseInt(room.number, 10) || 1;
  const cool = '#d6d9d5',
    charcoal = '#374049',
    brass = '#bd9956';
  const pi = Math.PI;
  for (const s of sides) {
    const side = group(s * 6.638, 0, -8.25, (-pi * s) / 2, node);
    if (code === 'LM') {
      // The historical theatre uses buff seats, tall grey absorbers and
      // recessed white lights. Keep the teaching graphics on the boards.
      for (let j = -3; j <= 3; j++) {
        const x = j * 2.16;
        box(side, '#cbb894', x, 2.053, 0, 2.149, 3.663, 0.089);
        box(side, '#6d6359', x, 2.341, 0.047, 1.123, 2.289, 0.092);
        for (let a = -4; a <= 4; a++)
          box(side, a % 3 ? '#acaaa1' : '#c1beb3', x + a * 0.113, 2.341, 0.104, 0.109, 2.147, 0.055);
        box(side, '#796246', x, 0.84, 0.072, 2.133, 0.063, 0.147);
      }
      for (const x of [1.683, 4.872]) {
        for (let i = 0; i < 6; i++) {
          const z = -1.622 - i * 2.655;
          box(node, cool, x * s, 4.194, z, 1.299, 0.081, 1.028);
          box(node, '#fffde9', x * s, 4.142, z, 1.175, 0.039, 0.944, true);
          for (let t = -3; t <= 3; t++) box(node, cool, x * s + 0.145 * t, 4.114, z, 0.021, 0.023, 0.967);
        }
      }
    } else if (code === 'MP') {
      for (let j = -3; j <= 3; j++) {
        const x = j * 2.141;
        const c = ['#922b22', '#c7452c', '#d36f36', '#952923'][(j + index) % 4];
        for (let q = 0; q < 6; q++) {
          box(side, q === 3 ? c : cool, x + (q - 2.5) * 0.352, 2.327, 0.072, 0.331, 2.697, 0.127);
        }
        box(side, '#fcddba', x, 3.71, 0.158, 1.968, 0.053, 0.039, true);
        if (j % 2 === 0)
          for (let t = -5; t <= 5; t++)
            box(
              side,
              '#6b281f',
              x + t * 0.153,
              1.363,
              0.175,
              0.079,
              0.121 + 0.327 * Math.abs(Math.cos(t * 0.654)),
              0.061,
            );
      }
    } else if (code === 'BA') {
      for (let j = -3; j <= 3; j++) {
        const x = j * 2.151;
        if ((j + index) % 2) {
          box(side, '#beab7a', x, 1.935, 0.204, 2.132, 3.107, 0.089);
          for (let a = 0; a < 19; a++) {
            box(side, '#827554', x, 0.437 + a * 0.159, 0.25, 2.121, 0.012, 0.013);
            for (let n = -2; n <= 2; n++) {
              const u = x + n * 0.394 + (a % 2 ? 0.082 : -0.082);
              box(side, '#827554', u, 0.524 + a * 0.159, 0.251, 0.015, 0.148, 0.012);
            }
          }
        } else {
          box(side, '#243b4b', x, 2.22, 0.198, 2.144, 2.591, 0.102);
          for (let q = 0; q < 7; q++)
            box(side, q % 2 ? '#627683' : '#436876', x + (q - 3) * 0.284, 2.21, 0.259, 0.251, 2.296, 0.057);
          box(side, '#c8eff5', x, 1.024, 0.244, 1.813, 0.071, 0.044, true);
        }
      }
    } else if (code === 'SS' || code === 'GB' || code === 'MY') {
      const warm = code === 'SS' || code === 'MY';
      for (let j = -4; j <= 4; j++) {
        const x = j * 1.615;
        box(side, warm ? '#ac8054' : '#96a19f', x, 2.043, 0.203, 1.574, 3.015, 0.093);
        if (warm) {
          for (let a = -5; a <= 5; a++)
            box(side, a % 3 ? '#cca06f' : '#bd8d5c', x + a * 0.139, 2.056, 0.263, 0.104, 2.863, 0.108);
        } else {
          for (let a = -7; a <= 7; a++) box(side, '#c0c8c4', x, 2.072 + a * 0.195, 0.266, 1.553, 0.183, 0.044);
        }
        if ((j + index) % 3 === 0) {
          box(side, tone, x, 2.491, 0.323, 0.759, 1.946, 0.094);
          for (const s of sides) box(side, '#fbeaac', x + 0.368 * s, 2.493, 0.377, 0.029, 1.916, 0.02, true);
        }
      }
      if (warm)
        for (let j = 0; j < 13; j++)
          box(node, '#b78759', s * (3.102 + j * 0.298), 4.172, -8.25, 0.095, 0.181, 15.998);
    } else if (code === 'CH') {
      const gallery = group(0, 0, 0, 0, side);
      for (const y of [1.469, 2.614]) {
        box(gallery, '#f4ddaa', 0, y - 0.123, 0.361, 16.21, 0.232, 0.377);
        box(gallery, '#67523d', 0, y + 0.231, 0.501, 16.174, 0.057, 0.053);
        for (let j = -40; j <= 40; j++) box(gallery, '#4b3628', j * 0.198, y + 0.094, 0.485, 0.025, 0.296, 0.035);
      }
      const x = s * 5.203;
      box(node, '#34221e', x, 2.764, -15.766, 3.071, 1.542, 0.231);
      for (let i = -10; i <= 10; i++) {
        const len = 1.084 + 0.424 * Math.cos(i * 0.447) ** 2;
        box(node, i % 3 ? '#9d7340' : '#684524', x + 0.136 * i, 1.995 + len / 2, -15.632, 0.114, len, 0.151);
        box(node, brass, x + 0.136 * i, 2.229, -15.539, 0.113, 0.075, 0.05);
      }
    } else if (code === 'SF') {
      for (let j = 0; j < 4; j++) {
        const radius = 7.751 + j * 2.152;
        for (let i = 0; i < 19; i++) {
          const t = (s * (i + 0.5) * Math.asin(6.346 / radius)) / 19;
          const x = radius * Math.sin(t),
            z = -15.571 + radius * Math.cos(t);
          box(node, '#fffbe4', x, 4.071, z, (radius * Math.asin(6.346 / radius)) / 18.9, 0.074, 0.159, true, [
            0,
            t,
            0,
          ]);
        }
      }
    }
  }
}
function corridorTrim(art, b, plan, shell) {
  const { box, group } = art,
    code = b.code,
    sides = [-1, 1];
  const palette = {
    LM: ['#c6c4bb', '#aaa9a6', '#929793', '#c2c0b7', '#b8b7af'],
    GB: ['#c3c8bc', '#cad2c3', '#a6b0ad', '#a9afa9', '#a4aaa4'],
    ES: ['#a44935', '#a04332', '#a34936', '#ab503d', '#9b412f'],
  }[code];
  if (code === 'LM' && plan.level === 1) {
    box(shell, '#354048', 0, 0.007, 6.874, 5.118, 0.014, 4.892);
    for (let i = 0; i < 53; i++) box(shell, '#495357', 0, 0.018, 4.538 + i * 0.091, 4.874, 0.008, 0.033);
  }
  if (!palette) return;
  for (const s of sides) {
    const node = group(s * 7.352, 0, 4.75, (-s * Math.PI) / 2);
    if (s === -1 && plan.rooms.some((r) => r.slot === 'W')) continue;
    for (const offset of [-3.311, 3.311]) {
      const span = 2.61;
      if (code === 'LM')
        for (let j = 0; j < 37; j++) {
          const x = offset + ((j - 18) * span) / 37;
          box(node, palette[(j * j + plan.level) % 5], x, 2.142, 0.023, span / 37, 3.945, 0.084);
        }
      else if (code === 'GB')
        for (let j = 0; j < 6; j++)
          for (let q = 0; q < 16; q++)
            box(
              node,
              palette[(j + q + plan.level) % 5],
              offset + ((j - 2.5) * span) / 6,
              0.311 + 0.232 * q,
              0.029,
              span / 6 - 0.009,
              0.225,
              0.087,
            );
      else box(node, palette[plan.level % 5], offset, 2.12, 0.031, span, 3.943, 0.086);
    }
  }
}
