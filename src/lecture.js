// The visible slide is a texture on the physical projector screen. Only slide
// indexes and poll counts cross the wire. No image upload or shared script.
const pollDestinations = (room) =>
  ['UC179', 'BA1130', 'SS2102', 'LM162'].filter((key) => key !== room.key).slice(0, 3);
function lectureTopic(code) {
  const topics = {
    LM: [
      wt('Benzene', '苯环'),
      'C₆H₆',
      wt('6 π electrons', '6 个 π 电子'),
      wt(
        'The dark atoms are carbon and the light ones hydrogen. The two alternating bond patterns represent the same molecule.',
        '深色球表示碳，浅色球表示氢。交替单双键是苯环的一种凯库勒式画法。',
      ),
    ],
    BA: [
      wt('Binary tree', '二叉树'),
      '2³ − 1',
      wt('7 nodes • 3 levels', '7 个节点 · 3 层'),
      wt(
        'Each parent in this perfect binary tree has two children. Three levels give seven nodes.',
        '这棵满二叉树有三层，每个非叶节点都连着两个子节点，共七个节点。',
      ),
    ],
    MP: [
      wt('Sine wave', '正弦波'),
      'y = A sin(kx)',
      wt('λ = 2π / k', '波长 λ = 2π / k'),
      wt(
        'A snapshot of a sinusoidal wave. Successive crests are one wavelength apart.',
        '这是某一时刻的正弦波形，相邻两个波峰之间的距离是一个波长。',
      ),
    ],
    ES: [
      wt('Crystal habit', '晶体形态'),
      wt('Prism', '棱柱'),
      wt('Hexagonal section', '六边形截面'),
      wt(
        'A six-sided crystal model with pyramidal terminations. Look for the two hexagonal rings.',
        '六方柱晶体的示意模型。中段截面呈六边形，两端收成锥形。',
      ),
    ],
    CH: [
      wt('Rotunda', '圆形礼堂'),
      'C = 2πr',
      wt('Dome study', '穹顶结构示意'),
      wt('A study of the repeated ribs in a circular dome.', '观察圆形穹顶中沿周向重复排列的拱肋。'),
    ],
    UC: [
      wt('Round arch', '半圆拱'),
      wt('180° arc', '180° 圆弧'),
      wt('Stone by stone', '拱顶与拱脚'),
      wt(
        'A semicircular arch in section. Follow the two concentric curves between the piers.',
        '侧面观察半圆拱，看看两条同心弧线如何连接两侧的拱墩。',
      ),
    ],
    SS: [
      wt('Cube', '立方体'),
      'V − E + F = 2',
      wt('8 vertices • 12 edges', '8 个顶点 · 12 条棱'),
      wt('Count eight vertices, twelve edges and six faces.', '数一数立方体的八个顶点、十二条棱和六个面。'),
    ],
  };
  return (
    topics[code] || [
      wt('Truss', '桁架'),
      wt('Triangles', '三角形'),
      wt('A bridge span', '桥梁结构示意'),
      wt(
        'Two braced frames connected by transverse beams. See how triangles repeat along the span.',
        '两片桁架之间有横梁相连，观察三角形单元沿桥跨的排列。',
      ),
    ]
  );
}
function lectureProjection(art, room, node, screen) {
  const nextClassrooms = pollDestinations(room);
  const tex = screen.material.map,
    bitmap = tex.image;
  const base = document.createElement('canvas');
  base.width = bitmap.width;
  base.height = bitmap.height;
  base.getContext('2d').drawImage(bitmap, 0, 0);
  const b = room.building,
    code = b.code;
  const molecular = code === 'LM';
  const topic = lectureTopic(code);
  const model = new THREE.Group();
  model.position.set(1.78, 1.27, -14.9);
  model.visible = false;
  node.add(model);
  const sphere = art.own(new THREE.SphereGeometry(1, 16, 12));
  const rod = art.own(new THREE.CylinderGeometry(1, 1, 1, 9));
  const mat = (colour) => art.own(new THREE.MeshStandardMaterial({ color: colour, roughness: 0.4 }));
  const carbon = mat('#213a4c'),
    hydrogen = mat('#f5fcff'),
    bond = mat('#7ca59f'),
    accent = mat(b.colour);
  function atom(p, r, material) {
    const ball = new THREE.Mesh(sphere, material);
    ball.position.copy(p);
    ball.scale.setScalar(r);
    model.add(ball);
  }
  function edge(p, q, r, material) {
    const bar = new THREE.Mesh(rod, material);
    bar.position.addVectors(p, q).multiplyScalar(0.5);
    bar.scale.set(r, p.distanceTo(q), r);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize());
    model.add(bar);
  }
  let built = false;
  function buildModel() {
    built = true;
    const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const ring = (r, h, i, n) => v(r * Math.cos((i * Math.PI * 2) / n), h, r * Math.sin((i * Math.PI * 2) / n));
    if (molecular) {
      const hex = (i, r) => new THREE.Vector3(Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r, 0);
      for (let i = 0; i < 6; i++) {
        const c = hex(i, 0.735),
          h = hex(i, 1.22);
        atom(c, 0.136, carbon);
        atom(h, 0.098, hydrogen);
        edge(c, h, 0.027, bond);
        edge(c, hex(i + 1, 0.735), 0.035, accent);
        if (i % 2 === 0) edge(hex(i, 0.603), hex(i + 1, 0.603), 0.028, accent);
      }
    } else if (code === 'BA') {
      const tree = [
        v(0, 0.92),
        v(-0.59, 0.18),
        v(0.59, 0.18),
        v(-0.941, -0.71),
        v(-0.29, -0.71),
        v(0.29, -0.71),
        v(0.941, -0.71),
      ];
      for (let j = 0; j < tree.length; j++) {
        atom(tree[j], 0.162, j === 0 ? carbon : j < 3 ? accent : bond);
        if (j) edge(tree[j], tree[(j - 1) >> 1], 0.044, carbon);
      }
    } else if (code === 'MP') {
      const wave = (t) => v(t * 0.137, 0.61 * Math.sin(t));
      for (let k = 0; k < 56; k++) edge(wave((k - 28) * 0.28), wave((k - 27) * 0.28), 0.039, accent);
      edge(v(-1.082, 0), v(1.082, 0), 0.018, bond);
      edge(v(0, -0.891), v(0, 0.891), 0.018, bond);
      for (let j = -2; j <= 2; j++) atom(wave(j * Math.PI), 0.065, carbon);
    } else if (code === 'ES') {
      for (let k = 0; k < 6; k++) {
        edge(ring(0.635, -0.657, k, 6), ring(0.635, 0.657, k, 6), 0.034, accent);
        for (const s of [-1, 1]) {
          const p = ring(0.635, s * 0.657, k, 6);
          atom(p, 0.067, carbon);
          edge(p, ring(0.635, s * 0.657, k + 1, 6), 0.03, bond);
          edge(p, v(0, s * 1.149), 0.03, accent);
        }
      }
    } else if (code === 'UC') {
      const arc = (i, r, z) => v(r * Math.cos((i * Math.PI) / 15), r * Math.sin((i * Math.PI) / 15) - 0.24, z);
      for (const z of [-0.3, 0.3]) {
        for (let i = 0; i <= 15; i++) {
          edge(arc(i, 0.75, z), arc(i, 1.02, z), 0.035, accent);
          if (i < 15) for (const r of [0.75, 1.02]) edge(arc(i, r, z), arc(i + 1, r, z), 0.037, carbon);
          if (z > 0) edge(arc(i, 1.02, z), arc(i, 1.02, -z), 0.027, bond);
        }
        for (const s of [-1, 1]) edge(v(s * 0.9, -0.953, z), v(s * 0.9, -0.219, z), 0.114, accent);
      }
    } else if (code === 'CH') {
      for (let i = 0; i < 14; i++) {
        const a = ring(0.977, -0.22, i, 14),
          b = ring(0.687, 0.316, i, 14);
        edge(ring(0.977, -0.814, i, 14), a, 0.038, accent);
        edge(a, ring(0.977, -0.22, i + 1, 14), 0.039, carbon);
        edge(a, b, 0.028, bond);
        edge(b, v(0, 0.677), 0.035, bond);
      }
    } else if (code === 'SS') {
      const pts = Array.from(
        { length: 8 },
        (_, i) => new THREE.Vector3(i & 1 ? 0.69 : -0.69, i & 2 ? 0.69 : -0.69, i & 4 ? 0.69 : -0.69),
      );
      for (let i = 0; i < 8; i++) {
        atom(pts[i], 0.103, i % 2 ? accent : carbon);
        for (const n of [1, 2, 4]) if (!(i & n)) edge(pts[i], pts[i | n], 0.036, bond);
      }
    }
    if (!molecular && !['BA', 'MP', 'ES', 'UC', 'CH', 'SS'].includes(code)) {
      const joint = (k, s) => v((k - 3) * 0.356, k % 2 ? 0.287 : -0.29, s * 0.413);
      for (let k = 0; k < 7; k++) {
        edge(joint(k, -1), joint(k, 1), 0.021, bond);
        for (const side of [-1, 1]) {
          const at = joint(k, side);
          atom(at, 0.072, carbon);
          if (k > 0) edge(at, joint(k - 1, side), 0.033, accent);
          if (k > 1) edge(at, joint(k - 2, side), 0.032, accent);
        }
      }
    }
  }
  const ctx = bitmap.getContext('2d'),
    w = bitmap.width,
    h = bitmap.height;
  function show(page, counts, strokes = []) {
    model.visible = page === 1;
    if (model.visible && !built) buildModel();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (page === 3) boardSurface(ctx, w, h, strokes);
    else if (!page) ctx.drawImage(base, 0, 0);
    else {
      ctx.fillStyle = page === 1 ? '#f3f7f5' : '#102d47';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = page === 1 ? b.colour : b.ink;
      ctx.font = 'bold 42px system-ui';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(classroomName(room) + '   /   ' + (page === 1 ? '3D STUDIO' : 'ROOM POLL'), 58, 76);
      if (page === 1) {
        ctx.fillStyle = '#1b3654';
        ctx.font = 'bold 85px system-ui';
        ctx.fillText(topic[0], 52, 211, 500);
        ctx.font = '600 70px system-ui';
        ctx.fillStyle = b.colour;
        ctx.fillText(topic[1], 54, 339, 515);
        ctx.font = '500 44px system-ui';
        ctx.fillText(topic[2], 58, 461, 512);
      } else {
        ctx.font = 'bold 51px system-ui';
        ctx.fillStyle = '#fff';
        ctx.fillText(wt('Where should we meet next?', '下一站去哪里？'), 54, 161);
        const total = Math.max(
          1,
          counts.reduce((a, b) => a + b, 0),
        );
        for (let i = 0; i < 3; i++) {
          const y = 260 + 96 * i;
          ctx.fillStyle = '#e8effb';
          ctx.font = '600 41px system-ui';
          ctx.fillText(nextClassrooms[i].replace(/^([A-Z]+)/, '$1 '), 56, y);
          ctx.fillStyle = '#375471';
          ctx.fillRect(269, y - 19, 585, 38);
          ctx.fillStyle = ['#82d8bd', '#f6bd70', '#a4bcff'][i];
          ctx.fillRect(269, y - 19, (585 * counts[i]) / total, 38);
          ctx.fillStyle = 'white';
          ctx.fillText(String(counts[i]), 887, y);
        }
      }
    }
    tex.needsUpdate = true;
  }
  return {
    show,
    tick(time) {
      if (!model.visible || reduceMotion) return;
      const phase = (time * Math.PI) / 6000;
      model.rotation.set(
        molecular ? 0.21 : 0.24,
        Math.sin(phase) * (['MP', 'UC', 'BA', 'LM'].includes(code) ? 0.73 : 1.55),
        molecular ? 0.11 + phase * 0.5 : 0.05,
      );
    },
  };
}
