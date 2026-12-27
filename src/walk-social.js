// Room activities, seat reservation and team invitations. An invite is
// always opt-in. The remote participant cannot move another player.
let clothing = 0,
  inviter = null,
  invitationTimer,
  seatPending = null,
  seatMemory = null,
  rememberedFollow = null;
const selfSeat = () => hero?.p.seated;
function chooseDye(i) {
  clothing = i;
  for (const b of root.querySelectorAll('[data-dye]')) b.setAttribute('aria-pressed', String(+b.dataset.dye === i));
  const angle = hero.p.yaw;
  setSkin(selected);
  hero.p.yaw = angle;
}
function forgetSocial() {
  resetBoard();
  forgetStamps();
  nearChat = false;
  watchRoom = '';
  inviter = null;
  clearTimeout(invitationTimer);
  rememberedFollow = null;
  seatMemory = seatPending = null;
}
function dismissInvite() {
  clearTimeout(invitationTimer);
  inviter = null;
  hide('wTeamToast');
}
function requestFollow(id) {
  if (!net?.send({ type: 'invite', id })) return;
  message(W('Invitation sent', '已发出同行邀请'));
}
function offerInvite(peer, suggestion = false) {
  if (!peer || muted.has(peer.id) || trip?.peer === peer) return;
  inviter = peer;
  clearTimeout(invitationTimer);
  put(
    'wInvitation',
    peer.name +
      (suggestion
        ? W(' is heading to ', ' 的目的地是 ')
        : W(' invited you to follow', ' 邀请你同行') + (peer.to ? ' · ' : '')) +
      (peer.to ? guideLabel(peer.to) : ''),
  );
  show('wTeamToast');
  invitationTimer = setTimeout(dismissInvite, 18000);
}
function updateTeam() {
  let count = 0,
    waiting = 0;
  for (const v of peers.values())
    if (v.following === profile?.id && profile) {
      count++;
      if (!isHere(v.target) || world.distance(hero.p, v.actor.p) > 9) waiting++;
    }
  $('#wFollowers').hidden = !count;
  const waitingForTeam = !!trip?.waiting;
  $('#wDepart').hidden = !waitingForTeam;
  if (waitingForTeam) {
    put(
      'wReadyCount',
      count
        ? count + W(' following', ' 人跟随')
        : peers.size
          ? W('Friends here', '朋友已到')
          : W('Ready to go', '等待同伴'),
    );
    const button = $('#wWaitInvite'),
      busy = !!peers.size && count === peers.size;
    button.hidden = busy || !net?.online;
    put('wWaitInvite', peers.size ? W('Ask to follow', '邀大家同行') : W('Invite', '邀请朋友'));
  }
  if (count)
    put(
      'wFollowers',
      count + W(' following', ' 人同行') + (waiting ? ' · ' + waiting + W(' catching up', ' 人正在赶来') : ''),
    );
}
function restoreFollow(peer) {
  if (!rememberedFollow || !peer || rememberedFollow.id !== peer.id || !net?.online) return;
  const allow = performance.now() < rememberedFollow.until && !trip && !selfSeat();
  rememberedFollow = null;
  if (allow) {
    followFriend(peer);
    message(W('Back together with ', '已恢复跟随 ') + peer.name);
  }
}
function pauseForReconnect() {
  if (trip?.kind !== 'peer') return;
  const id = trip.peer.id;
  stopTrip();
  rememberedFollow = { id, until: performance.now() + 24000 };
}
function reaction(actor, key) {
  const g = walkGestures[key];
  if (!g || !actor) return;
  actor.wave(g.clip);
  actor.say(g.icon, 2400, true);
}
function sendGesture(key) {
  reaction(hero, key);
  net?.send({ type: 'react', gesture: key });
  if (!$('#wToolsSheet').hidden) toggleSheet();
}
function currentClass() {
  const room = inside && world.roomAt(hero.p);
  return room?.venue ? null : room || null;
}
function sitAs(actor, seat) {
  if (!actor) return;
  const room = school.rooms.get(seat?.room);
  actor.p.seated = room && !room.venue ? seatPoint(room, seat.index) : null;
  if (room) actor.p.speed = 0;
}
function stand(announce = true) {
  seatPending = seatMemory = null;
  if (!selfSeat()) return;
  sitAs(hero, null);
  if (announce) net?.send({ type: 'sit', index: -1 });
  if (stage === 'game') syncClassUi();
}
function seated(seat) {
  seatPending = null;
  if (!seat) {
    stand(false);
    return;
  }
  const room = school.rooms.get(seat.room);
  if (!room || room.venue || room.space !== space || world.distance(hero.p, seatPoint(room, seat.index).aim) > 1.51) {
    net?.send({ type: 'sit', index: -1 });
    return;
  }
  seatMemory = seat;
  sitAs(hero, seat);
  hero.p.yaw = room.yaw;
  rig.view.yaw = room.yaw;
  rig.view.pitch = 0.126;
  syncClassUi();
  message(classroomName(room) + ' · ' + W('Seat ', '座位 ') + seatLabel(seat.index), 2400);
}
function reserve(seat) {
  if (net) {
    if (!net.online) {
      message(W('Reconnect to reserve a seat.', '请重新连接后选座。'));
      return;
    }
    net.move(hero.p, performance.now(), true);
    seatPending = seat;
    if (!net.send({ type: 'sit', ...seat })) seatPending = null;
  } else seated(seat);
}
function occupied(room, index) {
  return Array.from(peers.values()).find((peer) => peer.seat?.room === room.key && peer.seat.index === index);
}
function sitNextTo(peer, room) {
  if (!room || peer.seat?.room !== room.key || muted.has(peer.id)) return;
  const n = peer.seat.index;
  for (const i of [n - 1, n + 1]) {
    if (Math.floor(i / 6) !== Math.floor(n / 6) || occupied(room, i) || selfSeat()?.index === i) continue;
    return { peer, index: i };
  }
}
function walkToSeat(room, index) {
  if (!room || room.space !== space || !Number.isInteger(index) || index < 0 || index >= 96) return;
  if (occupied(room, index)) {
    message(W('This seat is occupied.', '这个座位有人了。'));
    return;
  }
  const seat = { room: room.key, index },
    aim = seatPoint(room, index).aim;
  if (!$('#wSeats').hidden) toggleSheet();
  stand();
  stopTrip();
  const route = world.route(hero.p, aim);
  if (!route) {
    message(W('Cannot reach this row.', '暂时无法走到这排。'));
    return;
  }
  if (route.distance < 0.23) {
    reserve(seat);
    return;
  }
  trip = { kind: 'tap', route, metres: 0, seat, dispose: walkTrail(route, inWorld(), world) };
  showTrip(classroomName(room) + ' · ' + seatLabel(index), selected);
  turnHold = 0;
}
function drawSeats() {
  const room = currentClass();
  if (!room) return;
  put('wSeatHeading', classroomName(room) + ' · ' + W('Seats', '选座'));
  const friend = [trip?.peer, ...peers.values()]
    .filter(Boolean)
    .map((p) => sitNextTo(p, room))
    .find(Boolean);
  const beside = $('#wSitBeside');
  beside.hidden = !friend;
  if (friend) {
    beside.textContent =
      W('Sit beside ', '坐到 ') + friend.peer.name + W('', ' 旁边') + ' · ' + seatLabel(friend.index);
    beside.onclick = () => walkToSeat(room, friend.index);
  }
  const el = $('#wSeatMap');
  el.replaceChildren();
  let count = 0;
  for (let k = 7; k >= 0; k--)
    for (let col = 0; col < 12; col++) {
      const index = k * 12 + col,
        peer = occupied(room, index);
      if (col === 6) {
        const label = document.createElement('b');
        label.textContent = seatLabel(index)[0];
        el.append(label);
      }
      const b = document.createElement('button');
      const mine = selfSeat()?.index === index && selfSeat()?.room === room.key;
      b.type = 'button';
      b.dataset.seat = index;
      b.textContent = peer ? '●' : mine ? '✓' : String(col + 1);
      b.classList.toggle('mine', !!mine);
      b.disabled = !!peer || mine;
      b.title = seatLabel(index) + (peer ? ' · ' + peer.name : mine ? W(' · you', ' · 你') : '');
      b.setAttribute('aria-label', b.title);
      if (peer || mine) count++;
      b.onclick = () => walkToSeat(room, index);
      el.append(b);
    }
  put(
    'wOccupied',
    count +
      W(' of 96 seats occupied. Choose a seat to walk to its row.', ' / 96 个座位已占用。选座后自动走到所在排。'),
  );
}
function syncClassUi() {
  syncScreen();
  const room = currentClass(),
    seat = selfSeat();
  const venue = inside && world.roomAt(hero.p)?.venue;
  $('#wClassTools').hidden = !(room || venue) || !!(trip?.kind === 'guide' && trip.room) || !!trip?.seat || !!(venue && trip && trip.kind !== 'peer');
  $('#wSeat').hidden = $('#wScreen').hidden = !room;
  $('#wInspect').hidden = $('#wNextInterior').hidden = !venue;
  $('#wInteriors').hidden = !(room||venue);
  if (room) {
    const title = seat ? W('Stand up', '起身') + ' · ' + seatLabel(seat.index) : W('Choose seat', '选座');
    if ($('#wSeat span').textContent !== title) {
      $('#wSeat span').textContent = title;
      $('#wSeat').setAttribute('aria-label', title);
    }
  } else if (!$('#wSeats').hidden) toggleSheet();
}
function changeSeat() {
  if (selfSeat()) {
    stand();
    return;
  }
  if (currentClass()) toggleSheet('wSeats');
  else message(W('Enter a classroom to choose a seat.', '进入教室后就可以选座。'));
}
function pickSeat(ray) {
  const room = currentClass();
  if (!room) return false;
  let hit = null,
    best = Infinity;
  const centre = new THREE.Vector3();
  for (let i = 0; i < 96; i++) {
    const s = seatPoint(room, i);
    centre.set(s.x, s.height + 0.77, s.z);
    const d = centre.distanceToSquared(ray.origin);
    if (d > best || d > 190 || ray.distanceSqToPoint(centre) > 0.315 ** 2) continue;
    best = d;
    hit = i;
  }
  if (hit === null) return false;
  walkToSeat(room, hit);
  return true;
}
function toggleEye() {
  rig.view.first = !rig.view.first;
  $('#wEye').setAttribute('aria-pressed', String(rig.view.first));
  if (!$('#wToolsSheet').hidden) toggleSheet();
  message(rig.view.first ? W('First person · V', '第一人称 · V') : W('Third person · V', '第三人称 · V'), 1500);
}
function bindSocial() {
  on('wWaitInvite', () => (peers.size ? requestFollow('all') : invite()));
  on('wStartTogether', () => {
    if (trip?.waiting) pause(false);
  });
  bindBoard();
  bindPassport();
  on('wWeather', () => {
    refreshSeason();
    toggleSheet('wSeasons');
  });
  for (const b of root.querySelectorAll('[data-weather]')) b.onclick = () => pickSeason(b.dataset.weather);
  on('wScreen', () => {
    toggleSheet('wProjection');
    updateScreen();
  });
  for (const b of root.querySelectorAll('[data-slide]')) b.onclick = () => chooseSlide('show', +b.dataset.slide);
  for (const b of root.querySelectorAll('[data-channel]')) b.onclick = () => channel(b.dataset.channel === 'near');
  on('wTools', () => toggleSheet('wToolsSheet'));
  on('wEye', toggleEye);
  on('wSeat', changeSeat);
  on('wGather', () => requestFollow('all'));
  on('wIgnore', dismissInvite);
  on('wAccept', () => {
    const which = inviter;
    dismissInvite();
    if (which && peers.has(which.id)) followFriend(which);
  });
  for (const b of root.querySelectorAll('[data-gesture]')) b.onclick = () => sendGesture(b.dataset.gesture);
}
function socialEvent(m, peer) {
  boardEvent(m);
  passportEvent(m, peer);
  weatherEvent(m);
  switch (m.type) {
    case 'projection':
      if (m.room === currentClass()?.key) {
        slide = { page: m.page, counts: m.counts, choice: m.choice };
        updateScreen();
      }
      break;
    case 'sit': {
      if (m.id === profile?.id) seated(m.seat);
      else if (peer) {
        peer.seat = m.seat;
        sitAs(peer.actor, m.seat);
      }
      if (!$('#wSeats').hidden) drawSeats();
      break;
    }
    case 'seatBusy':
      seatPending = null;
      message(W('Someone took this seat. Choose a free one.', '座位刚被占用，请重新选座。'));
      if ($('#wSeats').hidden && currentClass()) toggleSheet('wSeats');
      break;
    case 'react':
      if (peer && !muted.has(peer.id)) reaction(peer.actor, m.gesture);
      break;
    case 'invite':
      offerInvite(peer);
      break;
    case 'follow':
      if (peer) peer.following = m.following;
      updateTeam();
      if (!$('#wRoster').hidden) roster();
      break;
    case 'cycle':
      if (trip?.kind === 'peer') stopTrip();
      message(W('That player already follows you.', '对方已经在跟随你，不能循环跟随。'));
      break;
  }
}

let nearChat = false,
  watchRoom = '',
  slide = { page: 0, counts: [0, 0, 0], choice: -1 };
function channel(local) {
  nearChat = local;
  for (const b of root.querySelectorAll('[data-channel]'))
    b.setAttribute('aria-pressed', String((b.dataset.channel === 'near') === local));
  put(
    'wChatNote',
    local
      ? W(
          'Classmates in this classroom or people within 30 m on the same level.',
          '发给同一间教室的玩家，或同层公共区域 30 米内的玩家。',
        )
      : W(
          'Everyone here sees new messages. No history on entry.',
          '房间里的人都能看到。新入场的人看不到先前消息。',
        ),
  );
}
function chooseSlide(action, value) {
  const room = currentClass();
  if (!room) return;
  if (net) {
    if (!net.online) {
      message(W('Reconnect to use the screen.', '请重新连接后操作投影。'));
      return;
    }
    net.move(hero.p, performance.now(), true);
    net.send({ type: 'projection', room: room.key, action, [action === 'show' ? 'page' : 'vote']: value });
  } else {
    if (action === 'show') slide.page = value;
    else if (action === 'vote') {
      slide.choice = value;
      slide.counts = [0, 0, 0];
      slide.counts[value] = 1;
    }
    updateScreen();
  }
}
function syncScreen() {
  const room = currentClass();
  if (watchRoom === (room?.key || '')) return;
  if (watchRoom) inside?.screens.get(watchRoom)?.show(0, [0, 0, 0]);
  watchRoom = room?.key || '';
  resetBoard();
  slide = { page: 0, counts: [0, 0, 0], choice: -1 };
  if (watchRoom) chooseSlide('watch', -1);
  if (!$('#wProjection').hidden) toggleSheet();
}
function updateScreen() {
  const room = currentClass();
  if (!room) return;
  if (slide.page === 3) paintBoard();
  else inside.screens.get(room.key)?.show(slide.page, slide.counts);
  if ($('#wProjection').hidden) return;
  put('wProjectionTitle', classroomName(room) + W(' • Screen', ' · 投影'));
  for (const b of root.querySelectorAll('[data-slide]'))
    b.setAttribute('aria-pressed', String(+b.dataset.slide === slide.page));
  const stats = $('#wSlidesInfo');
  stats.replaceChildren();
  hide('wVisitWinner');
  $('#wBoardBox').hidden = slide.page !== 3;
  $('#wProjection').classList.toggle('writing', slide.page === 3);
  $('#wShowSlide [data-slide="3"]').hidden = !!net && code === 'PLAZA';
  stats.hidden = slide.page === 3;
  if (slide.page === 3) return;
  if (slide.page !== 2) {
    stats.textContent =
      slide.page === 0
        ? W(
            'Select 3D model to put a rotating object on stage, or start a poll for the next stop.',
            '选「三维模型」在讲台展示旋转模型，或投票决定下一站。',
          )
        : lectureTopic(room.building.code)[3];
    return;
  }
  const title = document.createElement('b');
  title.textContent = W('Where should we meet next?', '下一站想去哪里？');
  stats.append(title);
  const nextClassrooms = pollDestinations(room);
  for (let i = 0; i < nextClassrooms.length; i++) {
    const dest = school.rooms.get(nextClassrooms[i]);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.vote = i;
    button.textContent = classroomName(dest) + '  ·  ' + dest.building.name + '   (' + slide.counts[i] + ')';
    button.setAttribute('aria-pressed', String(slide.choice === i));
    button.onclick = () => chooseSlide('vote', i);
    stats.append(button);
  }
  const peak = Math.max(...slide.counts);
  if (peak > 0 && slide.counts.filter((n) => n === peak).length === 1) {
    const key = nextClassrooms[slide.counts.indexOf(peak)];
    show('wVisitWinner');
    put('wVisitWinner', W('Walk to ', '跟向导去 ') + classroomName(school.rooms.get(key)));
    $('#wVisitWinner').onclick = () => guideRoom(key);
  }
}

let hostId = '';
function refreshSeason() {
  const together = net?.online && code !== 'PLAZA';
  const host = hostId === profile?.id;
  for (const button of root.querySelectorAll('[data-weather]')) {
    button.setAttribute('aria-pressed', String(button.dataset.weather === rig.weather));
    button.disabled = !!(together && !host);
  }
  const note = together
    ? host
      ? W('As host, your choice sets the weather for this room.', '你是房主，天气会同步到室外和特色空间。')
      : W('The room host sets the campus weather.', '房主选择天气，室内外同步显示。')
    : W('Changes your campus weather and room lighting.', '改变你看到的校园天气和特色空间的光线。');
  put('wSeasonInfo', note);
}
function weatherEvent(m) {
  if (m.host) hostId = m.host;
  if ((m.type === 'welcome' || m.type === 'scene') && m.preset && code !== 'PLAZA') {
    if (rig.weather !== m.preset) rig.season(m.preset);
    if (m.type === 'scene')
      message(
        W('Room weather • ', '房间天气 · ') + W(campusWeather[m.preset].en, campusWeather[m.preset].zh),
        2200,
      );
  }
  if (m.host || m.type === 'scene') refreshSeason();
}
function pickSeason(id) {
  if (!Object.hasOwn(campusWeather, id)) return;
  if (net?.online && code !== 'PLAZA') {
    if (hostId === profile?.id) net.send({ type: 'scene', preset: id });
  } else rig.season(id);
  refreshSeason();
  toggleSheet();
}
