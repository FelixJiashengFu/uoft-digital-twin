// Expanded, north-up overview. Work in the same projected metres as the 3D
// controller; a selected blue polygon resolves back to its stable building id.
function walkAtlas(base, world, peers, p, go, find) {
  const el = $('#wChart'),
    ctx = el.getContext('2d');
  let centre,
    zoom,
    width,
    height,
    scale,
    drag,
    selection,
    labels = [];
  const buildings = new Map();
  function outline(path, r) {
    path.moveTo(r[0] / 10, -r[1] / 10);
    for (let j = 2; j < r.length; j += 2) path.lineTo(r[j] / 10, -r[j + 1] / 10);
    path.closePath();
  }
  for (const g of geo) {
    if (g.x || !meta[g.m].cp) continue;
    const shape = new Path2D();
    outline(shape, g.o);
    for (const hole of g.h || []) outline(shape, hole);
    if (!buildings.has(g.m)) buildings.set(g.m, []);
    buildings.get(g.m).push(shape);
  }
  const big = campusIdx
    .filter((i) => meta[i].n && anchors[i])
    .sort(
      (a, b) =>
        Number(!roomCodes[meta[a].id]) - Number(!roomCodes[meta[b].id]) ||
        (meta[a].lm?.rank || 99) - (meta[b].lm?.rank || 99),
    );
  const screen = (q) => [width / 2 + (q.x - centre.x) * scale, height / 2 + (q.z - centre.z) * scale];
  function point(e) {
    const box = el.getBoundingClientRect();
    return {
      x: centre.x + (e.clientX - box.left - width / 2) / scale,
      z: centre.z + (e.clientY - box.top - height / 2) / scale,
    };
  }
  function setCentre(x, z) {
    centre = { x: clamp(x, -820, 820), z: clamp(z, -934, 934) };
  }
  function changeZoom(value, at = centre) {
    const next = clamp(value, 1, 9),
      t = zoom / next;
    setCentre(at.x + (centre.x - at.x) * t, at.z + (centre.z - at.z) * t);
    zoom = next;
    if (zoom === 1) setCentre(0, 0);
  }
  function choose(pick) {
    selection = pick;
    const b = $('#wMapGo');
    b.hidden = !pick;
    const place = meta[pick?.mi];
    $('#wMapName').textContent = place
      ? comparisonName(place)
      : pick
        ? wt('Meeting point', '集合点')
        : wt('Choose a building or open ground', '点选教学楼或空地');
    $('#wMapNote').textContent = pick
      ? wt('Outdoor route • ', '室外路线 · ') + Math.ceil(pick.route.distance) + ' m'
      : wt('Blue • you    Purple • friends    Gold • destination', '蓝色是你，紫色是同伴，金色是终点');
    b.textContent = place ? wt('Guide me', '让向导带路') : wt('Walk here', '走到这里');
  }
  function selectAt(e) {
    const q = point(e),
      [x, y] = screen(q);
    let mi = labels.find((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1)?.mi;
    if (mi === undefined) {
      ctx.save();
      ctx.resetTransform();
      for (const [i, rings] of buildings) {
        if (rings.some((r) => ctx.isPointInPath(r, q.x, q.z, 'evenodd'))) {
          mi = i;
          break;
        }
      }
      ctx.restore();
    }
    const goal = mi === undefined ? world.nearest(q, 7) : world.approach(p, mi, anchors[mi]);
    const route = world.route(p, goal);
    if (!route) {
      choose(null);
      $('#wMapName').textContent = wt('Choose a reachable spot outdoors', '请选择可步行到达的室外地点');
      return;
    }
    choose({ mi, goal, route });
  }
  function reset() {
    setCentre(0, 0);
    zoom = 1;
    choose(null);
  }
  el.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, at: centre, id: e.pointerId, moved: false };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved) setCentre(drag.at.x - dx / scale, drag.at.z - dy / scale);
  });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId === drag?.id && !drag.moved) selectAt(e);
    drag = null;
  });
  el.addEventListener('pointercancel', () => {
    drag = null;
  });
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      changeZoom(zoom * Math.exp(clamp(-e.deltaY * 0.002, -0.45, 0.45)), point(e));
    },
    { passive: false },
  );
  $('#wMapSearch').onclick = find;
  $('#wCentre').onclick = () => {
    setCentre(p.x, p.z);
    zoom = 4;
  };
  $('#wPlus').onclick = () => changeZoom(zoom * 1.6);
  $('#wMinus').onclick = () => changeZoom(zoom / 1.6);
  $('#wMapGo').onclick = () => {
    if (selection) go(selection);
  };

  function dot(q, size, col) {
    const [x, y] = screen(q);
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  function draw(active) {
    width = el.clientWidth;
    height = el.clientHeight;
    if (width < 1 || height < 1) return;
    if (el.width !== width * 2 || el.height !== height * 2) {
      el.width = width * 2;
      el.height = height * 2;
    }
    scale = Math.min(width / 1700, height / 1920) * zoom;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#e3eae3';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2 - centre.x * scale, height / 2 - centre.z * scale);
    ctx.scale(scale, scale);
    ctx.drawImage(base, -850, -960);
    if (selection?.mi !== undefined) {
      ctx.fillStyle = '#05635c';
      for (const path of buildings.get(selection.mi)) ctx.fill(path, 'evenodd');
    }
    ctx.restore();
    const route = selection?.route || active;
    if (route) {
      ctx.beginPath();
      for (const q of route.points) ctx.lineTo(...screen(q));
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#007f79';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    labels = [];
    const spots = [p, ...Array.from(peers.values(), (peer) => peer.actor.p)];
    if (route) spots.push(route.points.at(-1));
    const avoid = spots.map((q) => {
      const [x, y] = screen(q);
      return { x0: x - 11, x1: x + 11, y0: y - 11, y1: y + 11 };
    });
    ctx.font = 'bold 12px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const mi of big) {
      const m = meta[mi],
        short = roomCodes[m.id];
      if (!short && zoom < 2.4) continue;
      const [x, y] = screen(anchors[mi]);
      const display = zoom < 2.4 ? short : comparisonName(m);
      const half = ctx.measureText(display).width / 2 + 5;
      if (x < half || x > width - half || y < 10 || y > height - 10 || (y > height - 152 && x > width - 70))
        continue;
      if (avoid.some((r) => x + half + 3 > r.x0 && x - half - 3 < r.x1 && y + 11 > r.y0 && y - 11 < r.y1)) continue;
      const r = { mi, x0: x - half, x1: x + half, y0: y - 9, y1: y + 9 };
      labels.push(r);
      avoid.push(r);
      ctx.fillStyle = mi === selection?.mi ? '#09695d' : '#143151e6';
      ctx.beginPath();
      ctx.roundRect(r.x0, r.y0, half * 2, 18, 5);
      ctx.fill();
      ctx.fillStyle = 'white';
      ctx.fillText(display, x, y + 0.5);
    }
    if (route) dot(route.points.at(-1), 7, '#dc781c');
    for (const v of peers.values()) dot(v.actor.p, 6, '#a13985');
    dot(p, 7, '#0763d4');
    ctx.fillStyle = '#173558';
    ctx.fillText('N', 16, 19);
    const metres = scale < 0.45 ? 100 : scale < 1.35 ? 50 : 20;
    ctx.textAlign = 'left';
    ctx.fillText(metres + ' m', 10, height - 21);
    ctx.fillRect(10, height - 12, scale * metres, 2);
  }
  reset();
  return { draw, reset };
}
