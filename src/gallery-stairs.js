// Each flight uses a horizontal tread and vertical riser. Ramp-shaped side
// panels, handrails and posts follow the same pitch as the run below them.
function stairAssembly(k, g, f, st) {
  const { group, box, post, beam, rod, ring } = k;
  const { kind, w, l } = f;
  const pink = kind === 'pinkStair',
    red = kind === 'redStair',
    stone = kind === 'stoneStair',
    folded = kind === 'whiteStair';
  const hue = pink ? '#df196e' : red ? '#c62321' : folded ? '#eeede4' : stone ? '#c0aa85' : '#cb9e65';
  const concrete = pink ? '#838487' : red ? '#a9acac' : stone ? '#b4a287' : '#d8d3c5';
  const edge = st.edge,
    metal = st.metal,
    pi = Math.PI;
  const sides = [-1, 1];
  function flight(parent, x, y, z, turn, run, rise, width, open = false) {
    const node = group(parent, x, y, z, turn);
    const steps = Math.ceil(rise / 0.179),
      dx = run / steps,
      dy = rise / steps;
    for (let i = 0; i < steps; i++) {
      const X = (i + 0.5) * dx,
        Y = (i + 1) * dy;
      box(node, concrete, X, Y - dy * 0.531, 0, dx + 0.003, dy * 1.14, width, null, 'shell');
      box(node, open ? '#738782' : '#e8dfd0', X, Y + 0.012, 0, dx + 0.027, 0.051, width + 0.012, null, 'shell');
      box(node, st.edge, X - dx * 0.46, Y + 0.037, 0, 0.027, 0.006, width - 0.097, null, 'shell');
    }
    beam(node, '#878580', [0, -0.149, 0], [run, rise - 0.149, 0], 0.225, width, 'shell');
    for (const s of sides) {
      const Z = s * width * 0.49,
        rail = open ? '#244944' : pink ? '#b80c5c' : '#5b4c41';
      if (!open) {
        beam(node, hue, [0, 0.366, Z], [run, rise + 0.366, Z], 1.279, 0.122, 'shell');
        if (kind === 'cascade')
          for (let j = 0; j < steps; j++) {
            const X = j * dx;
            box(node, '#936d46', X, dy * j + 0.341, Z + s * 0.073, 0.016, 1.226, 0.014, null, 'shell');
          }
      }
      for (let j = 0; j <= steps; j += open ? 2 : 4)
        post(node, rail, dx * j, 0.036 + dy * j, Z, 0.023, 1.058, 'shell');
      rod(node, rail, [0, 1.094, Z], [run, rise + 1.094, Z], 0.047, 'shell');
      box(node, metal, run + 0.017, rise - 0.084, Z, 0.114, 0.259, 0.197, null, 'shell');
    }
  }
  if (kind === 'spiral') {
    // The Fields Institute stair winds around a genuine open well.
    const twist = pi * 2.11,
      outer = 3.2,
      inner = 1.374,
      rise = 6.567,
      total = 46;
    for (let i = 0; i < total; i++) {
      const angle = -1.02 + (i * twist) / total,
        y = ((i + 1) * rise) / total;
      const step = group(g, 0, y, 0, angle);
      for (const [radius, colour] of [
        [inner, '#734329'],
        [outer, '#ac6843'],
      ]) {
        box(step, colour, 0, 0.282, radius, ((radius * twist) / total) * 1.066, 1.482, 0.102, null, 'shell');
        const a = (j) => -1.02 + ((i + j - 0.5) * twist) / total;
        const p = (j) => [Math.sin(a(j)) * radius, y + 1.046 + ((j - 0.5) * rise) / total, Math.cos(a(j)) * radius];
        rod(g, '#e3b791', p(0), p(1), 0.058, 'shell');
      }
      const middle = (inner + outer) / 2;
      box(
        step,
        '#586367',
        0,
        -0.13,
        middle,
        ((outer * twist) / total) * 1.025,
        0.155,
        outer - inner,
        null,
        'shell',
      );
      box(
        step,
        '#e9ceb3',
        0,
        -0.049,
        middle,
        ((outer * twist) / total) * 1.024,
        0.055,
        outer - inner,
        null,
        'shell',
      );
      if (i % 3 === 0) box(step, '#ffdfaa', 0, -0.221, middle, 0.067, 0.037, outer - inner - 0.22, null, 'lit');
    }
    const end = -1.02 + twist;
    const landing = group(g, 0, rise - 0.129, 0, end);
    const reach = 5.457;
    box(landing, '#95573d', reach / 2, 0, 2.289, reach, 0.217, 1.842, null, 'shell');
    for (const r of [inner, outer]) {
      galleryRail(k, group(landing, reach / 2, 0.109, r), reach, '#473428');
      box(landing, '#ffefc4', reach / 2, -0.111, r, reach, 0.031, 0.045, null, 'lit');
    }
    // Tie the tangential landing into a crossing gallery and vertical supports.
    const bridge = group(g, 0, rise - 0.154, 5.109);
    box(bridge, '#b5a391', 1.44, 0, 0, 14.95, 0.291, 1.956, null, 'shell');
    galleryRail(k, group(bridge, 1.44, 0.141, 0.914), 14.94, '#293d44');
    box(bridge, '#ffe7ae', 1.44, -0.169, 0.868, 14.86, 0.039, 0.068, null, 'lit');
    for (const s of sides) post(bridge, '#aca798', 1.44 + 6.861 * s, -rise, 0, 0.186, rise, 'shell');
    for (const r of [inner, outer])
      post(g, '#596061', -Math.sin(1.02) * r, 0, Math.cos(1.02) * r, 0.084, 0.596, 'shell');
    return true;
  }
  if (kind === 'greenSteps') {
    const run = w - 0.812;
    flight(g, -run / 2, 0, 0, 0, run, 3.169, l * 0.77, true);
    box(g, '#596558', w / 2 - 0.28, 3.055, 0, 0.6, 0.202, l, null, 'shell');
    post(g, edge, w / 2 - 0.31, 0, -0.312, 0.076, 3.001);
    return true;
  }
  if (stone) {
    const flightNode = group(g, 0, 0, 0, pi / 2);
    flight(flightNode, -l / 2 + 0.12, 0, 0, 0, l - 0.24, 1.975, w * 0.838, true);
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        const z = l * 0.47 - l * 0.3 * j;
        post(g, concrete, s * w * 0.427, j * 0.588, z, 0.153, 0.986, 'shell');
        k.ball(g, '#cdaf81', s * w * 0.427, j * 0.588 + 1.08, z, 0.184, 0.184, 0.184, 'shell');
      }
    return true;
  }
  if (!['cascade', 'whiteStair', 'pinkStair', 'redStair'].includes(kind)) return false;
  const startX = -w * 0.353,
    endX = w * 0.353;
  const width = folded ? 2.65 : 1.926,
    run = endX - startX;
  const spacing = width + 0.524,
    rise = Math.min(3.68, (st.h - 1.693) / 2);
  for (let j = 0; j < 2; j++) {
    const sign = j % 2 ? -1 : 1,
      z = spacing * (0.5 - j);
    flight(g, sign * startX, j * rise, z, j * pi, run, rise, width, red);
    const x = sign * (endX + 0.738);
    box(g, concrete, x, (j + 1) * rise - 0.142, 0, 1.49, 0.31, spacing + width, null, 'shell');
    box(g, hue, x + sign * 0.725, (j + 1) * rise + 0.349, 0, 0.15, 1.365, spacing + width, null, 'shell');
    for (const side of sides) {
      box(g, hue, x, (j + 1) * rise + 0.35, (side * (spacing + width)) / 2, 1.49, 1.365, 0.129, null, 'shell');
      if (!pink) post(g, edge, x + sign * 0.512, 0, side * 1.92, 0.074, (j + 1) * rise - 0.222, 'shell');
    }
  }
  for (const s of sides) {
    box(g, concrete, 0, rise * 2 - 0.16, s * (l * 0.5 - 0.667), w, 0.322, 1.301, null, 'shell');
    galleryRail(k, group(g, 0, 2 * rise, s * (l * 0.5 - 1.211)), w, edge);
  }
  for (const sign of sides) {
    const y = sign < 0 ? 2 * rise : rise;
    const reach = (k.room.width - w) / 2 + 0.474;
    const X = sign * (endX + 1.41 + reach / 2);
    box(g, concrete, X, y - 0.134, 0, reach, 0.272, spacing + width, null, 'shell');
    for (const s of sides) galleryRail(k, group(g, X, y + 0.01, s * (spacing + width) * 0.5), reach, edge);
  }
  if (red) {
    for (let j = 0; j <= 12; j++) {
      const x = (j / 12 - 0.5) * w;
      post(g, edge, x, 0, l * 0.327, 0.029, st.h - 0.76, 'shell');
      if (j % 3 === 0) box(g, '#d51c27', x, st.h * 0.46, l * 0.313, 0.255, st.h * 0.89, 0.076, null, 'shell');
    }
    box(g, '#73aeb5', 0, st.h * 0.45, l * 0.328, w, st.h * 0.882, 0.038, null, 'glass');
  }
  return true;
}
