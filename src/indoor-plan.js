// Indoor & outdoor searches share this parser. An unrecognised classroom
// remains a classroom query: don't silently claim success at the building.
function searchVenue(input) {
  const key = input.toUpperCase().replace(/[\s\-_.:]+/g, '');
  if (Object.hasOwn(teachingData.venues, key)) return key;
  if (key.length < 3 && !/[\u4e00-\u9fff]/.test(input)) return;
  const matches = Object.keys(teachingData.venues).filter((id) => {
    const v = teachingData.venues[id];
    const named = [v.en, v.zh, id.slice(0, 2) + ' ' + v.en, id.slice(0, 2) + ' ' + v.zh];
    return named.some((s) => normalizeSearch(s).replace(/\s/g, '') === key.toLowerCase());
  });
  if (matches.length === 1) return matches[0];
}
function teachingQuery(value) {
  const requested = normalizeSearch(value)
    .replace(
      /^(?:请)?(?:带我|领我|陪我|我想|导航)?(?:去|到|前往|前往教室|进入)\s*|^(?:please )?(?:take me to|walk me to|guide me to|go to|directions to|room) (?:the )?/,
      '',
    )
    .replace(/[!?.？。！]+$/, '')
    .trim();
  // Some actual labels end with 教室 or 讲堂. Prefer the complete title.
  const cleaned = requested.replace(/(?:教室|讲堂|号)+$/, '')
    .trim();
  const code = cleaned.toUpperCase().replace(/[\s\-_.:]+/g, '');
  const venue = searchVenue(requested) || (requested!==cleaned && searchVenue(cleaned));
  if (venue) return { code: venue.slice(0, 2), key: venue };
  const match = code.match(/^([A-Z]{2})(\d{1,5}[A-Z]?|HALL)$/);
  if (match && roomBuildings[match[1]]) return { code: match[1], key: code };
  const room = cleaned.match(/^(?:化学楼|化学实验楼|拉什米勒(?:化学实验楼)?|lash miller|chemistry)\s*(\d{1,4})$/);
  if (room) return { code: 'LM', key: 'LM' + room[1] };
  return null;
}
function roomFromText(query) {
  const part = teachingQuery(query);
  if (!part) return null;
  const b = teachingData.buildings.find((v) => v.code === part.code);
  const number = b?.floors.flatMap((f) => Object.values(f.rooms)).find((n) => roomKey(b.code, n) === part.key);
  return number ? { ...part, label: roomTitle(b.code, number), id: b.id, legacy: b.legacy && !teachingData.venues[part.key], venue: teachingData.venues[part.key] } : null;
}
function spaceLabel(floor, point, locale = wt) {
  if (!floor) return locale('Outdoors', '校园室外');
  const room = point && floor.roomAt(point);
  return room ? classroomName(room) : floor.building.code + ' · ' + floor.level + locale('F', ' 楼');
}
function indoorMap(canvas, plan, p, peers, route, guide, options = {}) {
  const ctx = canvas.getContext('2d'),
    big = !!options.big;
  const w = big ? canvas.clientWidth : 160,
    h = big ? canvas.clientHeight : 160;
  if (w < 2 || h < 2) return;
  if (canvas.width !== w * 2 || canvas.height !== h * 2) {
    canvas.width = w * 2;
    canvas.height = h * 2;
  }
  const { bounds } = plan;
  const scale = big ? Math.min((w - 20) / (bounds.x1 - bounds.x0), (h - 22) / (bounds.z1 - bounds.z0)) : 4.9;
  const ox = w / 2 - scale * (big ? (bounds.x0 + bounds.x1) / 2 : p.x),
    oz = h / 2 - scale * (big ? (bounds.z0 + bounds.z1) / 2 : p.z);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.fillStyle = '#e9ede9';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(ox, oz);
  ctx.scale(scale, scale);
  function rect(a, colour, margin = 0) {
    ctx.fillStyle = colour;
    ctx.fillRect(a.x0 - margin, a.z0 - margin, a.x1 - a.x0 + 2 * margin, a.z1 - a.z0 + 2 * margin);
  }
  plan.areas.forEach((a) => rect(a, '#fffdf7'));
  for (const r of plan.rooms) rect(r.box, r.key === options.target ? '#a4e4d3' : '#d5e2eb');
  const furnishings = {
    bank:'#8da6bd', cinema:'#7a6680', velvet:'#975353', bleachers:'#4778a3', rinkSide:'#4778a3',
    garden:'#71986e', planter:'#679375', tree:'#518360', fountain:'#4589a7', pier:'#796553',
    column:'#7e8a92', shelves:'#866141', vitrine:'#967849', labIsland:'#468482', hood:'#468482',
    computer:'#406b88', terminals:'#406b88', server:'#435b78', stageSet:'#884259', concert:'#884259',
    organ:'#884259', chalk:'#396450', flywheel:'#b7623e', engine:'#b7623e',
  };
  for (const a of plan.blocks) rect(a, furnishings[a.kind] || '#ae9377');
  plan.walls.forEach((a) => rect(a, '#334e64', big ? 0.13 : 0.205));
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (route) {
    ctx.beginPath();
    for (const q of route.points) ctx.lineTo(q.x, q.z);
    ctx.lineWidth = 6 / scale;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.lineWidth = 3.4 / scale;
    ctx.strokeStyle = '#087b70';
    ctx.stroke();
  }
  ctx.restore();
  function label(text, at, bg) {
    const x = at.x * scale + ox,
      y = at.z * scale + oz;
    if (!big && (x < 7 || x > w - 7 || y < 7 || y > h - 7)) return;
    const font = big ? Math.min(13, Math.max(10, scale * 1.48)) : 10;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + font + 'px system-ui,sans-serif';
    const max = big ? Math.max(42, scale * 13) : 60;
    const r = Math.min(ctx.measureText(text).width, max) * 0.5 + 4;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - r, y - font * 0.746, r * 2, font * 1.49, 4);
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.fillText(text, x, y, max);
  }
  for (const r of plan.rooms) {
    const normalised = r.at(0, big ? r.depth / 2 : Math.min(r.depth / 2, 5.9));
    label(
      r.venue ? (big && scale > 5 ? wt(r.venue.en, r.venue.zh) : r.number) : big && scale > 5 ? classroomName(r) : r.number,
      normalised,
      r.key === options.target ? '#0c695d' : '#264765',
    );
  }
  if (plan.level === 1) label(wt('EXIT', '出口'), { x: 0, z: 8.2 }, '#235e54');
  if (plan.building.floors.length > 1) label('↕', { x: 6, z: 4.5 }, '#405174');
  function dot(q, r, fill) {
    const x = q.x * scale + ox,
      y = q.z * scale + oz;
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  if (route) dot(route.points.at(-1), 5, '#eb8013');
  for (const v of peers.values())
    if (zoneOf(v.target) === plan.space) {
      const pose = v.actor.p.seated || (zoneOf(p) === plan.space ? v.actor.p : v.target);
      dot(pose, 5, '#a12d69');
    }
  if (guide) dot(guide.p, 4.5, '#ef9818');
  if (zoneOf(p) === plan.space) {
    ctx.save();
    ctx.translate(p.x * scale + ox, p.z * scale + oz);
    ctx.rotate(options.yaw ?? p.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#0d5bb5';
    ctx.fill();
    ctx.restore();
  }
  return {
    at(x, y) {
      return { x: (x - ox) / scale, z: (y - oz) / scale };
    },
  };
}
function indoorSheet(school, floor, guide, guideFloor, leave, showCampus) {
  let current = floor,
    coords;
  const levels = $('#wLevels'),
    choices = $('#wFloorRooms'),
    canvas = $('#wFloorPlan');
  function configure() {
    const b = current.building;
    $('#wFloorTitle').textContent = b.code+' · '+wt(b.name,b.zh||b.name);
    $('#wFloorNote').textContent = b.legacy && current.rooms.some((r) => !r.venue)
      ? wt(
          'Historical model • Before renovation. Not for on-site directions.',
          '改建前的历史示意场景，仅供游戏探索。',
        )
      : wt(
          'Illustrative interior • Virtual floors and entrances are unverified.',
          '游戏内楼层和入口为示意，请勿用于实地导航。',
        );
    levels.replaceChildren();
    for (const f of b.floors) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = f.level + wt('F', ' 楼');
      if (f.level === floor.level) {
        const here=document.createElement('span');
        here.className='w-here';
        here.textContent=wt('Here','当前');
        btn.setAttribute('aria-current','location');
        btn.append(here);
      }
      const badge = document.createElement('small');
      badge.dataset.countFloor = floorKey(b.code, f.level);
      badge.hidden = true;
      btn.append(badge);
      btn.setAttribute('aria-pressed', String(f.level === current.level));
      btn.onclick = () => {
        current = school.floors.get(floorKey(b.code, f.level));
        coords = null;
        configure();
      };
      levels.append(btn);
    }
    choices.replaceChildren();
    for (const r of current.rooms) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = classroomName(r);
      btn.dataset.room = r.key;
      btn.onclick = () => guide(r.key);
      choices.append(btn);
    }
    $('#wToFloor').hidden = floor === current;
    $('#wToFloor').textContent = wt('Take lift to ', '乘电梯到 ') + current.level + wt('F', ' 楼');
    $('#wToFloor').onclick = () => guideFloor(current.space);
  }
  configure();
  $('#wToCampus').onclick = leave;
  $('#wAllMap').onclick = showCampus;
  canvas.onclick = (e) => {
    if (!coords) return;
    const rect = canvas.getBoundingClientRect(),
      q = coords.at(e.clientX - rect.x, e.clientY - rect.y);
    const r = current.roomAt(q);
    if (r) guide(r.key);
    else if (current.level === 1 && current.distance(q, school.exit) < 2.4) leave();
    else if (current !== floor && current.distance(q, school.lift) < 3.1) guideFloor(current.space);
  };
  return {
    draw(p, peers, route, actor, target) {
      for (const badge of levels.querySelectorAll('[data-count-floor]')) {
        const names = [];
        for (const peer of peers.values())
          if (zoneOf(peer.target) === badge.dataset.countFloor) names.push(peer.name);
        badge.hidden = !names.length;
        if (badge.textContent !== String(names.length)) badge.textContent = String(names.length);
        badge.title = names.join(' · ');
        badge.setAttribute('aria-label', names.length + wt(' friends here', ' 位同伴在这层'));
      }
      coords = indoorMap(
        canvas,
        current,
        p,
        peers,
        current === floor ? route : null,
        current === floor ? actor : null,
        { big: true, target },
      );
    },
  };
}
