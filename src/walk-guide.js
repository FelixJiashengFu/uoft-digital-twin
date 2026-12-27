// This module is included in the walk controller. Destination keys distinguish
// outdoor building IDs, classroom codes and named lift stops.
const campusPosition = { x: 0, z: 0 },
  peersOnCampus = new Map();
function syncCampusMap() {
  Object.assign(campusPosition, inside ? world.building.door : hero.p);
  peersOnCampus.clear();
  for (const [id, peer] of peers) {
    const site = school.floors.get(zoneOf(peer.target));
    peersOnCampus.set(id, site ? { actor: { p: site.building.door } } : peer);
  }
}
function nearEntrance(b) {
  const [x, z, nx, nz] = b.front;
  for (let d = 10; d >= 3; d -= 0.5) {
    const pos = { x: x + nx * d, z: z + nz * d };
    if (outdoor.visible(pos, b.door)) return pos;
  }
  return { ...b.door };
}
function startPending() {
  const room = pendingRoom,
    building = pending;
  pendingRoom = '';
  pending = -1;
  if (room) guideRoom(room);
  else if (building >= 0) guideTo(building);
}
function guideLabel(key) {
  const r = school.rooms.get(key),
    f = school.floors.get(key);
  if (r) return classroomName(r);
  if (f) return spaceLabel(f);
  if (key === 'EXIT') return W('Campus exit', '返回室外');
  const m = meta.find((v) => v.id === key && v.cp);
  return m ? comparisonName(m) : '';
}
function followDestination(key) {
  if (school.rooms.has(key)) guideRoom(key);
  else if (school.floors.has(key)) guideLevel(key);
  else if (key === 'EXIT' && inside) guideOutside();
  else guideTo(meta.findIndex((v) => v.id === key));
}
function changeSpace(to, point, yaw, notify) {
  const next = school.floors.get(to);
  if (to && !next) return false;
  const place = next || outdoor;
  const pos = place.nearest(point, 4);
  if (!pos) return false;
  if (space !== to) {
    endInspection();
    if (notify) net?.move(hero.p, performance.now(), true);
    if (inside) inside.dispose();
    space = to;
    world = place;
    inside = next ? buildTeachingScene(next, theatre) : null;
    app.classList.toggle('walk-indoor', !!inside);
    for (const a of crowd) {
      a.actor.root.visible = false;
      a.actor.tag.hidden = true;
    }
    for (const a of peers.values()) {
      a.actor.root.visible = false;
      a.actor.tag.hidden = true;
    }
    if (!inside) rig.resize(canvas.clientWidth, canvas.clientHeight, false);
    $('#wPlan').parentElement.querySelector('b').hidden = !!inside;
    $('#wRadar').setAttribute(
      'aria-label',
      inside ? W('Floor directory', '楼层目录') : W('Campus map', '校园地图'),
    );
    $('#wRadar').title = inside ? W('Floor directory (M)', '楼层目录 (M)') : W('Campus map (M)', '校园地图 (M)');
    $('#wIndoorTag').hidden = !inside;
    $('#wNear').hidden = !!inside;
    clearInput();
    $('#wTransition').classList.remove('crossing');
    void $('#wTransition').offsetWidth;
    $('#wTransition').classList.add('crossing');
    lastCross = performance.now();
    lastMap = lastRoster = 0;
    doorAction = null;
    hide('wDoorPrompt');
    if (root.querySelector('.w-sheet:not([hidden])')?.id !== 'wChat') toggleSheet();
  }
  Object.assign(hero.p, pos, { space, yaw, speed: 0 });
  Object.assign(rig.view, { yaw, pitch: inside ? 0.175 : 0.255 });
  turnHold = 0;
  if (notify) net?.send({ type: 'portal', ...roomPose(hero.p) });
  return true;
}
let correctionUntil = 0;
function reconcilePosition(m) {
  const to = zoneOf(m),
    pos = school.worldFor(to).nearest(m, 5);
  if (!pos) return;
  const sameSpace = space === to;
  if (!sameSpace || !selfSeat() || world.distance(hero.p, pos) > 0.12) stand();
  const view = { yaw: rig.view.yaw, pitch: rig.view.pitch };
  if (!changeSpace(to, pos, hero.p.yaw, false)) return;
  if (sameSpace) Object.assign(rig.view, view);
  // A brief network stall can release several queued poses in one tick.
  // Start from the relay's point, leave the route and follow state intact
  // and let the velocity allowance recover before taking another step.
  correctionUntil = performance.now() + 240;
  if (!trip) return;
  if (trip.kind === 'peer') {
    trip.route = null;
    trip.nextPlan = trip.metres = 0;
    trip.settle = null;
  } else if (trip.kind === 'guide') {
    const { to: dest = '', goal } = trip.request;
    const legs = school.legs(space, hero.p, dest, goal);
    if (!legs) {
      stopTrip();
      return;
    }
    trip.legs = legs;
    stageRoute();
  } else {
    const goal = trip.route.points.at(-1);
    const route = sameSpace && world.route(hero.p, goal);
    if (!route) {
      stopTrip();
      return;
    }
    trip.dispose?.();
    trip.route = route;
    trip.metres = 0;
    trip.dispose = walkTrail(route, inWorld(), inside ? world : null);
  }
}
function crossDoor(portal) {
  if (!portal) return;
  const b = portal.building;
  if (!changeSpace(portal.space, portal.spawn, portal.yaw, true)) return;
  const text =
    portal.action === 'enter'
      ? W('Entering ', '进入 ') + b.name
      : portal.action === 'exit'
        ? W('Back outside', '已回到室外')
        : W('Lift • ', '电梯 · ') + spaceLabel(world);
  message(text, 1850);
}
function portalHint() {
  let action, label;
  const p = hero.p,
    delay = now - lastCross > 640;
  if (inside) {
    const b = world.building;
    const visit = world.roomAt(p)?.venue;
    put('wInsideName', spaceLabel(world, p) + (visit ? '' : ' · ' + b.name));
    put(
      'wInsideNote',
      visit ? b.name + W(' · Illustrated', ' · 室内示意') :
        b.legacy ? W('Pre-renovation model', '改建前 · 历史示意') : W('Illustrative interior', '室内示意场景'),
    );
    if (world.level === 1 && world.distance(p, school.exit) < 3.05) {
      action = () => crossDoor(school.portal(space, ''));
      label = W('Exit building', '走出大楼');
    } else if (b.floors.length > 1 && world.distance(p, school.lift) < 3.3) {
      action = () => toggleSheet('wFloorSheet');
      label = W('Use lift', '乘坐电梯');
    }
  } else {
    for (const b of school.buildings.values())
      if (world.distance(p, b.door) < 4.65 && world.sight(p, b.door)) {
        action = () => crossDoor(school.portal('', floorKey(b.code)));
        label = W('Enter ', '进入 ') + b.name;
        break;
      }
  }
  doorAction = action && delay && (!trip || trip.paused) ? action : null;
  $('#wDoorPrompt').hidden = !doorAction;
  if (doorAction) $('#wDoorAction span').textContent = label;
}
function useDoor() {
  if (!doorAction) return;
  stopTrip();
  doorAction();
}
function results() {
  const raw = $('#wFind').value;
  const q = destinationQuery(raw);
  const parsed = teachingQuery(raw);
  const query = normalizeSearch(raw).replace(/\s+/g, '');
  const suggested = [
    'Convocation Hall',
    'University College',
    'Lash Miller Chemical Laboratories',
    'Robarts Library',
    'Sidney Smith Hall',
    'Bahen Centre for Information Technology',
    'Hart House',
    'Medical Sciences Building',
  ];
  const from = inside ? world.building.door : hero.p;
  const list = campusIdx
    .filter((i) => anchors[i])
    .map((i) => {
      const m = meta[i],
        name = comparisonName(m);
      const keys = normalizeSearch(
        [m.n, m.z, m.a, m.id, m.lm?.al, name, roomCodes[m.id], campusAliases[m.id], school.buildings.get(roomCodes[m.id])?.zh].join(' '),
      );
      const rank = suggested.indexOf(m.n);
      return {
        i,
        m,
        name,
        keys,
        rank: rank >= 0 ? rank : m.n ? 20 : m.a ? 40 : 60,
        dist: outdoor.wallDistance(from, i),
      };
    })
    .filter((row) => !q || q.split(' ').every((k) => row.keys.includes(k)));
  list.sort((a, b) => a.rank - b.rank || a.dist - b.dist);
  const choices = Array.from(school.rooms.values()).filter((r) => {
    if (parsed) return r.key === parsed.key;
    if (!q) return true;
    return (
      r.key.toLowerCase().includes(query) ||
      (r.venue && q.split(' ').every((term) => normalizeSearch([r.venue.terms, r.venue.en, r.venue.zh,
        r.building.name, r.building.zh, r.building.code].join(' ')).includes(term))) ||
      r.number.toLowerCase() === query ||
      list.some((row) => row.m.id === r.building.id)
    );
  });
  const priority = (r) =>
    r.space === space ? 0 : inside && world.building === r.building ? 1 : r.key === 'LM162' ? 2 : 3;
  choices.sort((a, b) => priority(a) - priority(b));
  const out = $('#wResults');
  out.replaceChildren();
  for (const btn of root.querySelectorAll('[data-scope]'))
    btn.setAttribute('aria-pressed', String(btn.dataset.scope === scope));
  if (parsed && !choices.length) {
    const info = document.createElement('p');
    info.className = 'w-no-room';
    info.textContent = W(
      'This room is not modelled. Search another room or go to the building entrance.',
      '暂未建模这间教室。可以换一个房号，或只前往楼门。',
    );
    out.append(info);
  }
  function addRoom(r) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'w-class-result';
    button.dataset.room = r.key;
    if (parsed) button.dataset.place = r.building.id;
    button.innerHTML = `<img src="${walkPortraits[4]}" alt=""><div><b>${esc(classroomName(r))}</b><small>${esc(r.building.name)} · ${school.floors.get(r.space).level}${W('F', ' 楼')}</small></div>
       <span class="${r.building.legacy && !r.venue ? 'legacy' : ''}">${r.building.legacy && !r.venue ? W('Historical', '历史示意') : r.venue ? W('Interior', '室内') : W('Classroom', '教室')}</span>${icon('next')}`;
    button.onclick = () => guideRoom(r.key);
    out.append(button);
  }
  const preferBuilding = scope === 'all' && !parsed && !!q && list.length > 0;
  if (scope !== 'building' && !preferBuilding) {
    const near = inside ? choices.filter((r) => r.building === world.building) : choices.slice(0, 1);
    for (const r of scope === 'class' || q ? choices : near) addRoom(r);
  }
  if (scope !== 'class' && (!parsed || !choices.length || scope === 'building')) {
    for (const { i, m, name, dist } of list) {
      const button = document.createElement('button');
      const hasInterior = school.buildings.has(roomCodes[m.id]);
      const small =
        (roomCodes[m.id] ? roomCodes[m.id] + ' · ' : '') +
        (lang === 'zh' && m.n && m.n !== name ? m.n : m.a || m.id);
      button.type = 'button';
      button.dataset.place = m.id;
      button.innerHTML = `<div><b>${esc(name)}</b><small>${esc(small)}</small></div><span>${hasInterior ? W('Entrance', '楼门') : '~' + Math.round(dist) + ' m'}</span>${icon('next')}`;
      button.onclick = () => guideTo(i);
      out.append(button);
    }
  }
  if (preferBuilding) for (const r of choices) addRoom(r);
  if (!out.childElementCount)
    out.textContent = W('Try “LM 162”, “SS 2102” or “Robarts”.', '试试“LM 162”“SS 2102”或“Robarts”。');
  out.scrollTop = 0;
}
function resetArrival() {
  arrival?.actor?.remove();
  arrival = null;
}
function stopTrip(completed = false) {
  if ($('#wDepart')) hide('wDepart');
  resetArrival();
  rememberedFollow = null;
  if (!trip) return;
  if (trip.kind === 'peer') net?.send({ type: 'follow', id: '' });
  trip.dispose?.();
  trip.actor?.remove();
  if (trip.destination) net?.send({ type: 'route', to: '', arrived: completed === true });
  trip = null;
  hide('wTrip');
  show('wDestination');
  if (hero) hero.p.speed = 0;
}
function showTrip(title, avatar) {
  toggleSheet();
  hide('wDestination');
  show('wTrip');
  put('wTarget', title);
  $('#wTarget').title = title;
  $('#wLeader').src = walkPortraits[avatar];
  $('#wPause').hidden = trip.kind === 'tap';
  pause(false);
  lastMap = 0;
}
function pause(value) {
  if (!trip) return;
  if (!value) {
    trip.waiting = false;
    hide('wDepart');
  }
  if (!value && trip.manual && trip.request) {
    startRoute(trip.request);
    return;
  }
  trip.paused = value;
  const el = $('#wPause'),
    label = value ? W('Continue', '继续') : W('Pause', '暂停');
  el.setAttribute('aria-label', label);
  el.title = label;
  el.innerHTML = icon(value ? 'play' : 'pause');
  if (value) {
    hero.p.speed = 0;
    if (trip.actor && trip.kind === 'guide') {
      trip.actor.p.speed = 0;
      trip.actor.p.yaw = facePoint(trip.actor.p, hero.p);
    }
  }
}
function stageRoute() {
  const { route, next } = trip.legs[0];
  trip.dispose?.();
  trip.route = route;
  trip.next = next;
  trip.metres = 0;
  trip.dispose = walkTrail(route, inWorld(), inside ? world : null);
  const lead = route.at(Math.min(3.5, route.distance));
  Object.assign(trip.actor.p, lead, { space, yaw: facePoint(hero.p, lead), speed: 0 });
  if (route.distance > 0.08) hero.p.yaw = facePoint(hero.p, route.at(0.75));
  trip.actor.say(
    next?.action === 'lift'
      ? W('This way to the lift', '这边坐电梯')
      : inside && trip.room
        ? W('Follow me to ', '跟我去 ') + classroomName(trip.room)
        : W('This way!', '跟我来！'),
    2100,
  );
  turnHold = 0;
}
function startRoute(request) {
  stand();
  const { goal, to = '', destination, mi, room, title } = request;
  const legs = school.legs(space, hero.p, to, goal);
  if (!legs) {
    message(W('No connected route.', '目前没有连通路线。'));
    return;
  }
  stopTrip();
  const actor = cast.actor(4, 'guide', W('Guide', '校园向导'));
  trip = { kind: 'guide', actor, mi, room, legs, request, destination };
  showTrip(title, 4);
  stageRoute();
  if (destination) net?.send({ type: 'route', to: destination });
}
function guideTo(mi) {
  if (!meta[mi]?.cp || !anchors[mi]) return;
  pending = -1;
  const b = school.buildings.get(roomCodes[meta[mi].id]);
  const goal = b?.door || outdoor.approach(inside ? world.building.door : hero.p, mi, anchors[mi]);
  startRoute({ mi, goal, title: comparisonName(meta[mi]), destination: meta[mi].id });
}
function guideRoom(key) {
  const room = school.rooms.get(key);
  if (!room) return;
  startRoute({
    mi: miOf(room.building),
    room,
    title: classroomName(room) + ' · ' + room.building.name,
    destination: key,
    to: room.space,
    goal: room.goal,
  });
}
function guideLevel(to) {
  const floor = school.floors.get(to);
  if (!floor) return;
  startRoute({ mi: miOf(floor.building), destination: to, title: spaceLabel(floor), to, goal: { x: 0, z: 3.7 } });
}
function guideOutside() {
  if (!inside) return;
  const b = world.building;
  startRoute({ goal: nearEntrance(b), title: W('Exit to campus', '走出大楼'), destination: 'EXIT' });
}
function guidePoint(goal, to = '') {
  startRoute({ goal, to, title: W('Meeting point', '集合点') });
}
function arriveNear(centre, p) {
  const angle = facePoint(p, centre);
  for (const a of [angle - 0.67, angle + 0.67, angle, angle - 1.57, angle + 1.57]) {
    const q = { x: p.x + 1.85 * Math.sin(a), z: p.z - 1.85 * Math.cos(a) };
    if (world.visible(p, q)) return q;
  }
  return p;
}
function welcomeAtRoom(room, actor, peer) {
  const p = room.at(1.94, 3.7);
  if (actor) {
    Object.assign(actor.p, p, { space, speed: 0, yaw: facePoint(p, hero.p) });
    actor.wave();
    actor.say(W('Welcome to ', '这里是 ') + classroomName(room) + '!', 3400);
  }
  arrival = { actor, room, mi: miOf(room.building), until: performance.now() + 8500, peer };
  if (peer && trip?.peer === peer) {
    trip.settle = room;
    trip.route = null;
    trip.nextPlan = 0;
  }
  if (!peer) {
    hero.p.yaw = room.yaw;
    rig.view.yaw = room.yaw;
    rig.view.pitch = rig.view.first ? venueEntryPitch(room) : 0.158;
    turnHold = now + 8200;
  }
  message(
    W('Inside ', '已进入 ') +
      classroomName(room) +
      (room.building.legacy && !room.venue ? W(' · Historical model', ' · 历史示意') : ''),
    4600,
  );
}
function arrived() {
  if (trip.kind === 'guide' && trip.next) {
    const portal = trip.next;
    trip.legs.shift();
    crossDoor(portal);
    stageRoute();
    return;
  }
  if (trip.detail) {
    const { detail } = trip;
    stopTrip();
    faceDetail(detail);
    return;
  }
  if (trip.seat) {
    const seat = trip.seat;
    stopTrip();
    reserve(seat);
    return;
  }
  const { actor, mi, room } = trip;
  trip.actor = null;
  stopTrip(true);
  if (!actor) return;
  if (room) {
    welcomeAtRoom(room, actor);
    return;
  }
  if (mi === undefined || inside) {
    actor.remove();
    message(W('You have arrived.', '已到达目的地。'));
    return;
  }
  const target = anchors[mi],
    at = arriveNear(target, hero.p);
  Object.assign(actor.p, at, { space, yaw: facePoint(at, hero.p), speed: 0 });
  actor.say(W('Here we are!', '我们到了！'), 3600);
  actor.wave();
  arrival = { actor, until: performance.now() + 7600, mi };
  const b = school.buildings.get(roomCodes[meta[mi].id]);
  hero.p.yaw = b ? b.yaw : facePoint(hero.p, target);
  turnHold = 0;
  message(
    b
      ? W('At the entrance • ', '已到楼门 · ') + b.name
      : W('Arrived near ', '已到达 ') + comparisonName(meta[mi]) + W('', ' 附近'),
    5050,
  );
}
function walkTo(point) {
  stand();
  const goal = world.nearest(point, 3);
  if (!goal) return;
  const route = world.route(hero.p, goal);
  if (!route || route.distance < 0.4) return;
  stopTrip();
  trip = { kind: 'tap', route, metres: 0, dispose: walkTrail(route, inWorld(), inside ? world : null) };
  showTrip(W('Walk here', '走到此处'), selected);
  turnHold = 0;
}
function followFriend(peer) {
  stand();
  stopTrip();
  net?.send({ type: 'follow', id: peer.id });
  trip = { kind: 'peer', peer, nextPlan: 0, metres: 0 };
  turnHold = 0;
  showTrip(W('Following ', '正在跟随 ') + peer.name, peer.avatar);
  if (!isHere(peer.target) || world.distance(hero.p, peer.actor.p) > 65)
    message(
      W(
        'Following across campus. Use Meet to go straight to your friend.',
        '正在跨区域跟随。也可以在玩家列表点“去身边”直接集合。',
      ),
      4200,
    );
}

// Peers compute the same ordering without sending formation coordinates.
// Two columns fit through the main hall. At a doorway each column folds in
// as needed. In the theatre use the open gallery behind the back row.
function formation(leader, t, room) {
  const ids = [profile?.id || ''];
  for (const v of peers.values()) if (v.following === leader.id) ids.push(v.id);
  if (ids.length === 1 && !room) return null;
  ids.sort();
  const n = ids.indexOf(profile?.id || ''),
    s = n % 2 ? 1 : -1;
  if (room) {
    const level = Math.floor(n / 8),
      column = Math.floor((n % 8) / 2);
    const seat = room.at(s * (1.08 + 1.04 * column), 3.0 - level * 0.98);
    if (world.open(seat.x, seat.z)) return seat;
  }
  const back = 1.45 + 1.38 * Math.floor(n / 2);
  const sin = Math.sin(t.yaw),
    cos = Math.cos(t.yaw);
  for (const lateral of [0.88, 0.53, 0.31, 0]) {
    const q = { x: t.x - back * sin + s * lateral * cos, z: t.z + back * cos + s * lateral * sin };
    if (world.visible(t, q)) return q;
  }
  return null;
}
function autoMove(dt) {
  const p = hero.p;
  let speed = running || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.9 : 2.24;
  if (inside) speed *= 0.81;
  if (trip.kind === 'peer') {
    const peer = trip.peer,
      portal = school.portal(space, zoneOf(peer.target));
    const target = peer.actor.p;
    if (trip.settle && (portal || world.distance(trip.settle.goal, target) > 1.42)) {
      trip.settle = null;
      trip.route = null;
    }
    // Let followers clear a doorway and stop beside the host rather than
    // stacking up just outside the theatre.
    if (!portal && inside && !trip.settle && target.speed === 0) {
      const room = world.roomAt(target);
      if (room && world.distance(room.goal, target) < 0.48 && world.distance(p, target) < 8) trip.settle = room;
    }
    const slot = !portal && formation(peer, target, trip.settle);
    const q = portal?.at || slot || target;
    const gap = world.distance(p, q);
    const aim = peer.guide,
      destination = guideLabel(peer.to);
    const subtitle = destination ? ' · ' + destination : '';
    const location = peer.target.space
      ? spaceLabel(school.floors.get(peer.target.space), peer.target)
      : W('Campus', '室外');
    put(
      'wMetres',
      trip.paused
        ? W('Paused', '已暂停')
        : portal
          ? W('Following to ', '跟随前往 ') + location
          : Math.round(world.distance(p, target)) + ' m' + subtitle,
    );
    if (!portal && aim && destination && isHere(aim) && world.open(aim.x, aim.z)) {
      if (!trip.actor) {
        trip.actor = cast.actor(4, 'guide', W('Guide', '校园向导'));
        Object.assign(trip.actor.p, aim);
      }
      const g = trip.actor.p;
      const f = 1 - Math.exp(-dt * 13),
        next = { x: g.x + (aim.x - g.x) * f, z: g.z + (aim.z - g.z) * f };
      Object.assign(g, world.visible(g, next) ? next : aim, {
        speed: now - peer.updated > 520 ? 0 : aim.speed,
        yaw: aim.yaw,
      });
    } else if (trip.actor) {
      trip.actor.remove();
      trip.actor = null;
    }
    if (trip.paused) {
      p.speed = 0;
      return;
    }
    if (portal && gap < 0.33) {
      crossDoor(portal);
      trip.route = null;
      trip.metres = 0;
      trip.nextPlan = 0;
      return;
    }
    if (!portal && gap < (slot ? 0.14 : 1.84) && world.visible(p, q)) {
      p.speed = 0;
      if (trip.settle) {
        p.yaw = trip.settle.yaw;
      } else if (slot) p.yaw = target.yaw;
      else if (gap > 0.4) p.yaw = facePoint(p, q);
      return;
    }
    if (!trip.route || now >= trip.nextPlan || trip.metres >= trip.route.distance) {
      trip.nextPlan = now + (gap > 45 ? 1400 : 380);
      trip.route = world.visible(p, q)
        ? world.itinerary([
            { x: p.x, z: p.z },
            { x: q.x, z: q.z },
          ])
        : world.route(p, q);
      trip.metres = 0;
    }
    if (!trip.route) {
      p.speed = 0;
      return;
    }
    speed = portal
      ? Math.min(5.3, 2.6 + 0.5 * gap)
      : slot
        ? clamp(gap * 2.6 + target.speed * 0.84, 0.58, 5.35)
        : clamp((gap - 1.52) * 1.64 + target.speed * 0.64, 0.55, 5.35);
  } else {
    const remaining =
      trip.route.distance - trip.metres + (trip.legs?.slice(1).reduce((n, l) => n + l.route.distance, 0) || 0);
    const next = trip.next;
    const action = trip.waiting
      ? W('Ready', '准备出发')
      : trip.paused
        ? W('Paused', '已暂停')
        : next?.action === 'lift'
          ? W('Lift → ', '电梯 → ') + spaceLabel(school.floors.get(next.space))
          : next?.action === 'enter'
            ? W('To entrance', '前往楼门')
            : next?.action === 'exit'
              ? W('Exit', '出楼')
              : inside
                ? spaceLabel(world)
                : W('Remaining', '还剩');
    put('wMetres', action + ' · ' + Math.ceil(remaining) + ' m');
    if (trip.paused) {
      p.speed = 0;
      return;
    }
  }
  const { route, actor, room } = trip;
  trip.metres = Math.min(route.distance, trip.metres + dt * speed);
  const d = trip.metres,
    here = route.at(d),
    ahead = route.at(d + 0.95);
  p.speed = speed;
  if (world.distance(here, ahead) > 0.02) p.yaw = facePoint(here, ahead);
  Object.assign(p, here);
  if (actor && trip.kind === 'guide') {
    const lead = Math.min(route.distance, d + (inside ? 2.9 : 3.5)),
      spot = route.at(lead);
    Object.assign(actor.p, spot, {
      space,
      speed: lead < route.distance ? speed : 0,
      yaw: lead < route.distance ? facePoint(spot, route.at(lead + 0.72)) : facePoint(spot, p),
    });
    if (route.distance - d < 2.4 && !trip.next) {
      const side = room
        ? room.at(1.94, 3.7)
        : arriveNear(
            !inside && anchors[trip.mi] ? anchors[trip.mi] : route.at(route.distance),
            route.at(route.distance),
          );
      const f = smooth(0, 2.4, 2.4 - route.distance + d);
      actor.p.x += (side.x - actor.p.x) * f;
      actor.p.z += (side.z - actor.p.z) * f;
      actor.p.yaw = facePoint(actor.p, p);
    }
  }
  if (d >= route.distance && trip.kind !== 'peer') arrived();
}
