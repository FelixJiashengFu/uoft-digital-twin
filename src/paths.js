// Illustrative distances along the existing path layer only. It also contains
// steps and cycleways, and carries neither access rules nor entrance data.
function createPathNetwork(roads) {
  const nodes = [], byPosition = new Map(), segments = [];
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function node(x, y) {
    const key = x + ',' + y;
    if (!byPosition.has(key)) {
      const p = { x: x / 10, z: -y / 10, id: nodes.length, links: [], component: -1 };
      nodes.push(p);
      byPosition.set(key, p);
    }
    return byPosition.get(key);
  }
  function fraction(p, a, b) {
    const dx = b.x - a.x, dz = b.z - a.z;
    return ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz);
  }
  const interpolate = (a, b, t) => ({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) });

  // process.py simplifies each polyline separately to 0.4 m, then rounds to
  // decimetres. A T-junction can therefore lose its shared vertex. Split the
  // other segment at the path end within 0.5 m. Never join arbitrary crossings.
  const cells = new Map();
  const cell = (v) => Math.floor(v / 20);
  for (const line of roads.path || []) {
    let prev;
    for (let i = 0; i + 1 < line.length; i += 2) {
      const p = node(line[i], line[i + 1]);
      if (i === 0 || i === line.length - 2) p.end = true;
      if (prev && prev !== p) {
        prev.links.push(p);
        p.links.push(prev);
        segments.push({ a: prev, b: p, cuts: [] });
      }
      prev = p;
    }
  }
  for (const p of nodes) {
    if (!p.end || !p.links.length) continue;
    const key = cell(p.x) + ',' + cell(p.z);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(p);
  }
  const tolerance = 0.5;
  for (const edge of segments) {
    const { a, b } = edge;
    const east = cell(Math.max(a.x, b.x) + tolerance), south = cell(Math.max(a.z, b.z) + tolerance);
    for (let i = cell(Math.min(a.x, b.x) - tolerance); i <= east; i++) {
      for (let j = cell(Math.min(a.z, b.z) - tolerance); j <= south; j++) {
        for (const p of cells.get(i + ',' + j) || []) {
          if (p === a || p === b || p.links.includes(a) || p.links.includes(b)) continue;
          const t = fraction(p, a, b);
          if (t <= 0 || t >= 1) continue;
          const gap = distance(p, interpolate(a, b, t));
          if (gap <= tolerance && (!p.cut || gap < p.cut.gap)) p.cut = { edge, t, gap };
        }
      }
    }
  }
  for (const p of nodes) {
    if (p.cut) p.cut.edge.cuts.push({ p, t: p.cut.t });
    p.links.length = 0;
    delete p.cut;
  }
  const edges = [];
  function connect(a, b) {
    const length = distance(a, b);
    a.links.push({ to: b, length });
    b.links.push({ to: a, length });
    edges.push({ a, b });
  }
  for (const { a, b, cuts } of segments) {
    let prev = a;
    for (const { p } of cuts.sort((x, y) => x.t - y.t)) {
      connect(prev, p);
      prev = p;
    }
    connect(prev, b);
  }

  const components = [];
  for (const n of nodes) {
    if (n.component >= 0 || !n.links.length) continue;
    const queue = [n];
    n.component = components.length;
    for (const p of queue) {
      for (const { to } of p.links) {
        if (to.component !== -1) continue;
        to.component = n.component;
        queue.push(to);
      }
    }
    components.push(queue.length);
  }

  // Project building centres onto segments, not just vertices. Consider
  // nearby alternatives to isolated courtyards, but respect explicit points
  // already on a path. Never draw a straight connector across a footprint.
  // The largest campus footprint centres here are ~61 m from a through
  // path. Reject farther snaps, and cap any extra gap to another component.
  const maxGap = 65, maxExtraGap = 40, gapWeight = 3;
  function snaps(p) {
    const candidates = new Map();
    let nearest = Infinity;
    for (const edge of edges) {
      const { a, b } = edge;
      if (p.x < Math.min(a.x, b.x) - maxGap || p.x > Math.max(a.x, b.x) + maxGap ||
          p.z < Math.min(a.z, b.z) - maxGap || p.z > Math.max(a.z, b.z) + maxGap) continue;
      const t = Math.max(0, Math.min(1, fraction(p, a, b)));
      const at = interpolate(a, b, t), gap = distance(p, at);
      if (gap > maxGap) continue;
      nearest = Math.min(nearest, gap);
      if (!candidates.has(a.component)) candidates.set(a.component, []);
      candidates.get(a.component).push({ at, gap, edge });
    }
    for (const [key, items] of candidates) {
      items.sort((a, b) => a.gap - b.gap);
      if (items[0].gap > nearest + (nearest < tolerance ? 1e-6 : maxExtraGap)) candidates.delete(key);
    }
    return candidates;
  }

  // Multi-source A* between virtual points on path segments. For buildings
  // consider nearby sides to avoid a long detour from a courtyard. Charge
  // three metres per metre of snap gap for ranking only. The straight-line
  // distance to the requested goal remains a lower bound on remaining cost.
  function shortest(starts, goals, destination) {
    const cost = new Float64Array(nodes.length).fill(Infinity);
    const open = [], exits = new Map();
    let best = Infinity, winner;
    function finish(start, goal, score, via) {
      if (score >= best) return;
      best = score;
      winner = { start, goal, via };
    }
    function visit(p, via, start, d) {
      if (cost[p.id] <= d) return;
      cost[p.id] = d;
      const f = d + distance(p, destination);
      // The frontier stays small on this dataset. Keep the lowest score last.
      let i = open.length;
      while (i > 0 && open[i - 1].f < f) i--;
      open.splice(i, 0, { p, via, start, d, f });
    }
    for (const goal of goals) {
      for (const p of [goal.edge.a, goal.edge.b]) {
        const d = distance(p, goal.at) + gapWeight * goal.gap;
        if (!exits.has(p) || d < exits.get(p).d) exits.set(p, { goal, d });
      }
    }
    for (const start of starts) {
      for (const goal of goals) {
        if (start.edge === goal.edge) finish(start, goal, distance(start.at, goal.at) + gapWeight * (start.gap + goal.gap));
      }
      for (const p of [start.edge.a, start.edge.b]) visit(p, null, start, gapWeight * start.gap + distance(start.at, p));
    }
    while (open.length) {
      const step = open.pop(), { p, d, start } = step;
      if (step.f >= best) break;
      if (d > cost[p.id]) continue;
      const exit = exits.get(p);
      if (exit) finish(start, exit.goal, d + exit.d, step);
      for (const { to, length } of p.links) visit(to, step, start, d + length);
    }
    return winner;
  }
  function route(from, to) {
    if (![from, to].every(p => Number.isFinite(p?.x) && Number.isFinite(p?.z))) return null;
    const goals = snaps(to);
    let left, right;
    for (const [id, a] of snaps(from)) {
      const b = goals.get(id);
      if (b && (!left || a[0].gap + b[0].gap < left[0].gap + right[0].gap)) { left = a; right = b; }
    }
    if (!left || distance(left[0].at, right[0].at) < 0.1) return null;
    const radius = Math.min(18, distance(from, to) / 8);
    const nearby = list => list.filter(v => v.gap <= list[0].gap + (list[0].gap < tolerance ? 1e-6 : radius));
    const result = shortest(nearby(left), nearby(right), to);
    if (!result) return null;
    const { start, goal, via } = result;
    const path = [goal.at];
    for (let s = via; s; s = s.via) path.push({ x: s.p.x, z: s.p.z });
    path.push(start.at);
    const points = path.reverse().filter((p, i, all) => !i || distance(p, all[i - 1]) > 1e-6);
    if (points.length < 2) return null;
    let length = 0;
    for (let i = 1; i < points.length; i++) length += distance(points[i - 1], points[i]);
    return { points, distance: length, startGap: start.gap, endGap: goal.gap };
  }
  return { route, components };
}

// Keep the line legible at both campus and street scale. Geometry is built
// only when the route changes. Width, halo and pins are sized in CSS pixels.
function createRouteOverlay(scene) {
  let layer;
  function clear() {
    if (!layer) return;
    scene.remove(layer);
    const geometries = new Set();
    for (const item of layer.children) {
      if (!item.isSprite) geometries.add(item.geometry); // sprites use Three's shared quad
      item.material.map?.dispose();
      item.material.dispose();
    }
    geometries.forEach(g => g.dispose());
    layer = null;
  }

  // Segment quads plus round joins. For a quad, 'offset' stores the direction
  // to the other endpoint and 'side' picks the normal. For a join it stores
  // the unit circle, already in screen coordinates.
  function strip(points) {
    const pos = [], offsets = [], indices = [];
    function vertex(p, x, y, side) {
      pos.push(p.x, 0.18, p.z);
      offsets.push(x, y, side);
    }
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[i + 1];
      const j = pos.length / 3;
      vertex(a, 0, 0, 0);
      for (let k = 0; k <= 12; k++) {
        const angle = Math.PI * k / 6;
        vertex(a, Math.cos(angle), Math.sin(angle), 0);
        if (k) indices.push(j, j + k, j + k + 1);
      }
      if (!b) break;
      const dx = b.x - a.x, dz = b.z - a.z, q = pos.length / 3;
      vertex(a, dx, dz, 1);
      vertex(a, dx, dz, -1);
      vertex(b, -dx, -dz, 1);
      vertex(b, -dx, -dz, -1);
      indices.push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('offset', new THREE.Float32BufferAttribute(offsets, 3));
    g.setIndex(indices);
    return g;
  }
  function stroke(geometry, width, color, opacity, order) {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      uniforms: {
        widthPx: { value: width }, viewportPx: { value: new THREE.Vector2() },
        tint: { value: new THREE.Color(color) }, alpha: { value: opacity },
      },
      vertexShader: `
        attribute vec3 offset;
        uniform vec2 viewportPx;
        uniform float widthPx;
        void main() {
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          vec2 n = offset.xy;
          if (offset.z != 0.) {
            vec4 d = projectionMatrix * modelViewMatrix * vec4(offset.x, 0., offset.y, 0.);
            vec2 dir = (d.xy * p.w - p.xy * d.w) * viewportPx;
            n = offset.z * vec2(-dir.y, dir.x) / max(length(dir), 0.00001);
          }
          p.xy += n * p.w * widthPx / viewportPx;
          gl_Position = p;
        }`,
      fragmentShader: `
        uniform vec3 tint;
        uniform float alpha;
        void main() {
          gl_FragColor = vec4(tint, alpha);
          #include <encodings_fragment>
        }`,
    });
    material.forceSinglePass = true;
    const line = new THREE.Mesh(geometry, material);
    line.renderOrder = order;
    line.onBeforeRender = ({ domElement: el }) => {
      material.uniforms.viewportPx.value.set(Math.max(1, el.clientWidth), Math.max(1, el.clientHeight));
    };
    layer.add(line);
  }

  function pin(point, letter, color) {
    const icon = document.createElement('canvas');
    icon.width = icon.height = 128;
    const ctx = icon.getContext('2d');
    ctx.fillStyle = color;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(64, 64, 50, 0, Math.PI * 2);
    ctx.shadowColor = '#05234480';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.stroke();
    ctx.font = 'bold 62px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(letter, 64, 86);
    const map = new THREE.CanvasTexture(icon);
    map.encoding = THREE.sRGBEncoding;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map, sizeAttenuation: false, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    }));
    sprite.position.set(point.x, 0.18, point.z);
    sprite.renderOrder = 4;
    sprite.frustumCulled = false;
    sprite.onBeforeRender = (renderer, scene, camera) => {
      const height = Math.max(1, renderer.domElement.clientHeight);
      sprite.scale.setScalar(2 * 34 / (height * camera.projectionMatrix.elements[5]));
      sprite.updateMatrixWorld();
    };
    layer.add(sprite);
  }

  function show(route) {
    clear();
    if (!route || route.points.length < 2) return;
    layer = new THREE.Group();
    layer.renderOrder = 50;
    const ribbon = strip(route.points);
    stroke(ribbon, 10, '#052344', 0.3, 1);
    stroke(ribbon, 8, '#ffffff', 1, 2);
    stroke(ribbon, 5, '#0665ff', 1, 3);
    pin(route.points[0], 'A', '#0a50cc');
    pin(route.points[route.points.length - 1], 'B', '#c74407');
    scene.add(layer);
  }
  return { show, clear };
}
