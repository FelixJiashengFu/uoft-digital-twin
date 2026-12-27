// One additional authored study per building. Eye positions are above
// accessible floor points so “Walk over” still has a valid destination.
const galleryStudies = {
  LMRESONANCE: ['Instrument island', '谱仪与展厅', -2.468, 3.962, 3.353, 0.269, 1.73, 9.632],
  BAATRIUM: ['Upper crossing', '挑廊与旧砖墙', 1.723, 6.913, 3.97, -4.551, 3.734, 12.296],
  SSCOMMONS: ['Study tables', '窗下自习桌', -1.397, 3.559, 2.851, 2.457, 0.726, 8.527],
  MPCAFE: ['Tinted partition', '橙红玻璃隔断', -1.637, 2.584, 3.297, -3.589, 1.935, 8.865],
  UCLIBRARY: ['Timber roof', '木屋架与书廊', -0.368, 5.644, 3.827, 1.744, 4.701, 11.752],
  MYSTEPS: ['Along the flight', '沿梯级向上看', -6.889, 1.872, 11.405, -0.664, 2.218, 11.404],
  ESGLASSHOUSE: ['Between the palms', '穿过棕榈树冠', 0.321, 4.687, 4.381, 0.372, 1.162, 12.279],
  GBFRAME: ['From above the frame', '俯看试验架', -2.847, 5.183, 4.624, 0.092, 1.786, 9.348],
  SFPIT: ['Lower concourse', '从回廊俯瞰', -4.896, 4.631, 3.084, 0.441, 0.882, 10.912],
  CHROTUNDA: ['Dome and laylight', '穹顶与采光窗', 0.191, 2.129, 8.638, 0.217, 11.041, 9.489],
  RLBOOTHS: ['Maple partitions', '木隔板与窗景', -0.543, 3.663, 3.519, 1.717, 1.051, 8.011],
  HHDEBATES: ['Roof truss', '辩论厅屋架', 0.317, 2.37, 4.373, 0.231, 6.498, 10.431],
  RBBALCONY: ['Upper gallery', '书廊上方', 0.113, 5.621, 3.401, 3.124, 3.482, 10.331],
  SMMORRISON: ['Window study', '临窗阅览区', -0.296, 3.171, 2.991, 3.382, 1.047, 9.384],
  DASTAIR: ['Skylight and stair', '采光顶与台阶', -6.914, 1.762, 11.126, 0.185, 2.192, 11.126],
  EJHARP: ['Instrument chamber', '室内乐全景', 0.677, 3.427, 3.115, -0.541, 1.108, 8.119],
  GOTRAIN: ['Window bracing', '训练层窗边斜撑', 0.153, 3.515, 3.673, 5.243, 2.438, 10.424],
  TCCHAPEL: ['Looking down the nave', '纵览礼拜堂', 0.142, 5.251, 3.278, 0.051, 2.314, 12.174],
  LWATRIUM: ['Over the lobby', '俯瞰中庭', 3.172, 6.658, 3.388, -3.33, 1.974, 11.472],
  RTPINK: ['Landing rail', '平台与粉色扶手', -6.878, 1.754, 11.477, 0.189, 2.352, 11.477],
  ABDECK: ['Observing floor', '月球与望远镜', -0.316, 3.415, 3.227, -0.53, 1.741, 10.75],
  KXVAULT: ['Vaulted crossing', '拱顶与石柱', 0.183, 2.321, 3.551, 3.082, 5.041, 10.546],
  MSSTUDENT: ['Games tables', '活动室全景', 0.224, 4.134, 3.227, -0.323, 0.814, 8.219],
  EXDESKS: ['Desk rows', '考场桌列', 0.418, 3.753, 2.214, 1.107, 0.358, 9.335],
  FISPIRAL: ['From the upper gallery', '从上层俯视旋梯', 4.919, 8.022, 7.962, -1.272, 3.199, 12.42],
  PBCAPSULE: ['From the lectern', '讲台回望', 0.317, 2.351, 11.963, -1.553, 0.949, 6.578],
  SUWELCOME: ['At the service desk', '服务台侧面', -2.791, 2.537, 3.29, 0.911, 1.223, 8.139],
  VCCHAPEL: ['From the back row', '礼拜堂后排', -0.391, 4.169, 3.28, 3.68, 3.117, 10.509],
  BTHOUSE: ['Balcony sight line', '楼座俯瞰', -4.476, 5.651, 2.852, 0.681, 1.173, 10.482],
  INLOBBY: ['Poster display', '从玻璃墙望向海报', -2.917, 1.653, 3.046, 3.559, 1.863, 8.573],
  VARAIL: ['Over the boards', '从看台俯瞰冰面', 0.228, 6.231, 10.424, 0, 0.437, 15.375],
  PRATRIUM: ['Upper study floor', '从上层看红色楼梯', 3.343, 5.494, 3.427, -0.232, 2.723, 12.298],
};

// Find a useful line of sight to each authored exhibit. Clearance is checked
// in room coordinates, so the same view works in a north, east or west wing.
function galleryViews(room) {
  const { width, depth, fixtures, venue } = room;
  // Long shelves can hide one another even when both camera and subject
  // are reachable. Compose along the centre aisle on these narrow floors.
  const vistas = {
    BAATRIUM: [
      [2.43, 2.329, 3.12, -6.683, 4.29, 10.104],
      [0, 2.279, 9.14, 0, 5.876, 16.982],
    ],
    LWATRIUM: [
      [1.764, 1.756, 4.169, -6.316, 5.315, 10.953],
      [-0.536, 2.156, 8.24, 0.094, 4.274, 16.771],
    ],
    FISPIRAL: [
      [3.687, 2.737, 3.346, -1.44, 3.571, 12.19],
      [-1.283, 2.061, 3.2, -3.83, 0.719, 5.64],
    ],
    MYSTEPS: [[-4.796, 1.829, 7.375, 1.147, 3.473, 12.771]],
    DASTAIR: [[-4.353, 1.965, 7.489, 0.35, 3.442, 12.844]],
    RTPINK: [[-4.665, 2.46, 7.425, 0.035, 3.183, 12.472]],
    PRATRIUM: [[-0.843, 2.631, 3.096, 0.585, 3.447, 11.578]],
    UCLIBRARY: [[0.386, 1.876, 9.192, -1.993, 4.138, 15.33]],
    DAMEDIATHEQUE: [[0.563, 2.181, 8.011, -0.972, 4.129, 16.963]],
    CHROTUNDA: [
      [0.427, 2.055, 6.241, 6.395, 4.396, 8.712],
      [0, 2.328, 8.842, 0, 4.352, 15.59],
    ],
    TCCHAPEL: [
      [0, 2.038, 6.231, 6.367, 3.832, 8.615],
      [0, 1.851, 9.468, 0, 3.953, 15.675],
    ],
    VCCHAPEL: [
      [0.193, 2.003, 7.776, 6.725, 5.191, 10.032],
      [0, 2.131, 9.724, 0, 3.727, 15.498],
    ],
    EXWAIT: [[0.095, 1.857, 4.532, -4.169, 1.85, 7.45]],
    SFPIT: [[0.627, 2.139, 9.02, -0.164, 3.451, 16.542]],
    PBCAPSULE: [[0.036, 2.271, 3.387, -1.695, 1.391, 9.422]],
    EJTHEATRE: [[0, 2.159, 8.981, 1.238, 2.368, 16.643]],
    ABHALL: [[0.019, 1.854, 4.117, -3.884, 1.966, 9.11]],
    INLOBBY: [[0.63, 1.972, 4.696, -3.55, 1.551, 8.534]],
    BTHOUSE: [null, [0, 1.948, 8.46, -2.62, 3.34, 14.63]],
    VARAIL: [[0, 2.599, 11.976, 0, 1.546, 15.949]],
  };
  const sizes = {
    pinkStair: 4.1,
    spiral: 4.3,
    whiteStair: 4.1,
    redStair: 4.2,
    cascade: 4.6,
    brickLane: 4.7,
    glazedBridge: 4,
    curveGallery: 4,
    limestone: 3.4,
    columns: 3.1,
    rotunda: 4,
    organ: 3.45,
    greenOrgan: 4,
    ribVault: 4,
    vicChapel: 3.6,
    trussHall: 3.7,
    chapel: 4.2,
    pitGallery: 3.2,
    naveLibrary: 3.5,
    drone: 3.65,
    podBridge: 1.06,
    podHall: 3,
    sunLounge: 3.8,
    tracery: 3.32,
    stageSpot: 3.76,
    lightingRig: 3.2,
    curtains: 3.2,
    livingWall: 2.31,
    nmr: 2,
    loadFrame: 2.6,
    broadcast: 1.425,
    palms: 2.25,
    lilies: 0.71,
    telescope: 1.58,
    mirror: 1.53,
    galleryBench: 0.5,
    armchair: 0.821,
    pendulum: 1.989,
    ruled: 1.923,
    earthCut: 1.99,
    moon: 2.04,
    orrery: 2.31,
    polyhedron: 2.11,
    yoga: 0.266,
    running: 0.972,
    pool: 0.92,
    stands: 1.17,
    harp: 1.3,
    sofa: 0.871,
    chalk: 1.81,
    server: 1.48,
    displayWall: 1.918,
    spectrum: 1.82,
    starPlate: 1.883,
    globeLamp: 2.5,
    shelves: 1.745,
    rareStacks: 1.964,
    journals: 1.531,
    rockCore: 1.697,
    trophies: 1.582,
    glassCase: 1.545,
    rose: 2.164,
    honours: 2.38,
    portrait: 1.691,
    starMap: 1.831,
    glassBooth: 1.737,
    whiteboard: 1.818,
    stoneSeats: 0.72,
    charging: 1.205,
    materialWall: 1.531,
    smartBoard: 1.979,
    filmReel: 1.874,
    molecule: 1.96,
    lattice: 1.92,
    stoneStair: 1.85,
    glassPod: 1.68,
  };
  const solids = fixtures.map((item) => {
    const [u, v] = item.turn % 2 ? [item.l / 2, item.w / 2] : [item.w / 2, item.l / 2];
    return { item, u, v, height: (sizes[item.kind] || 1.18) * item.scale };
  });
  const contains = (q, x, d, margin) =>
    Math.abs(x - q.item.x) < q.u + margin && Math.abs(d - q.item.d) < q.v + margin;
  function shoot(kind) {
    let best = -1e6,
      view;
    for (const target of solids.filter((v) => v.item.kind === kind)) {
      const { item, u, v, height } = target;
      const span = Math.max(u, v);
      const high = height > 2.5;
      const near = high ? 4.28 : Math.min(4.25, 1.83 + span * 0.54);
      for (const offset of [0.34, -0.34, 0, 0.73, -0.73, 1.12, -1.12, 1.57, -1.57, 2.37, -2.37, Math.PI]) {
        const angle = (item.turn * Math.PI) / 2 + offset;
        const xdir = Math.sin(angle),
          ddir = -Math.cos(angle);
        const edge = Math.min(u / (Math.abs(xdir) || 0.001), v / (Math.abs(ddir) || 0.001));
        for (const factor of [1, 0.74, 1.35, 0.5, 1.67]) {
          const dist = edge + near * factor;
          const x = item.x + dist * xdir,
            d = item.d + dist * ddir;
          if (
            Math.abs(x) > width / 2 - 0.601 ||
            d < 0.619 ||
            d > depth - 0.62 ||
            solids.some((a) => contains(a, x, d, 0.334))
          )
            continue;
          const y = high
            ? Math.min(4.7, height * 0.84 + 0.26)
            : Math.min(3.43, 1.49 + 0.18 * span + height * 0.239);
          let score = 10 - Math.abs(offset - 0.081) * 1.06 - Math.abs(factor - 1) * 2.435;
          for (const other of solids) {
            if (other === target) continue;
            for (let i = 1; i < 16; i++) {
              const t = i / 16;
              if (
                contains(other, x + (item.x - x) * t, d + (item.d - d) * t, 0.035) &&
                other.height * 1.46 > y + (height - y) * t - 0.15
              ) {
                score -= 6;
                break;
              }
            }
          }
          if (score > best) {
            best = score;
            view = [...galleryObjects[kind].slice(0, 2), x, y, d, item.x, height, item.d];
          }
        }
      }
    }
    if (!view) throw new Error('No reachable viewpoint for ' + room.key + ' / ' + kind);
    return view;
  }
  if (venue.focus === 'podBridge')
    return [
      ['Pod entrance', '悬舱入口', 0, 1.733, 10.11, 0, 1.786, 16.37],
      ['Glass railings', '连桥玻璃护栏', -0.867, 2.184, 6.811, 1.546, 1.033, 10.26],
    ];
  const pair = vistas[room.key] || [];
  if (venue.layout === 'stacks') {
    pair[0] = [-0.449, 1.807, 5.15, 1.611, 1.365, 7.803];
    pair[1] = [0.347, 1.984, 11.742, 0, 1.245, depth - 1.543];
  }
  const views = [venue.focus, venue.side].map((kind, i) =>
    pair[i] ? [...galleryObjects[kind].slice(0, 2), ...pair[i]] : shoot(kind),
  );
  if (galleryStudies[room.key]) views.push(galleryStudies[room.key]);
  return views;
}
