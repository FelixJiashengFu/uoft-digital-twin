const campusWalk = (() => {
  const root = $('#walk'),
    app = $('#app'),
    peers = new Map(),
    muted = new Set(),
    keys = new Set();
  const byId = (id) => $('#' + id);
  const on = (id, fn) => byId(id)?.addEventListener('click', fn);
  const hide = (id) => {
    byId(id).hidden = true;
  };
  const show = (id) => {
    byId(id).hidden = false;
  };
  const put = (id, text) => {
    const el = byId(id);
    if (el.textContent !== text) el.textContent = text;
  };
  const W = wt;
  let voice, ambience;
  let outdoor,
    school,
    inside,
    theatre,
    gates,
    floorSheet,
    scope = 'all',
    pendingRoom = '',
    startAt = '';
  let space = '',
    doorAction = null,
    lastCross = 0;
  const inWorld = () => inside?.host || scene;
  const isHere = (p) => zoneOf(p) === space;
  const onlinePeers = () => Array.from(peers.values()).filter((peer) => isHere(peer.target));
  const miOf = (b) => meta.findIndex((m) => m.id === b.id);
  const stick = { x: 0, y: 0 };
  const codeInURL = () => new URLSearchParams(location.hash.slice(1)).get('room')?.toUpperCase();
  const invited = walkRoomPattern.test(codeInURL()) ? codeInURL() : '';
  let stage = '',
    world,
    cast,
    rig,
    hero,
    profile,
    mode = invited && invited !== 'PLAZA' ? 'code' : 'public',
    code = invited;
  let selected = 0,
    nickname = '',
    pending = -1,
    drawMap,
    lastMap = 0,
    now = 0,
    lastRoster = 0;
  let net,
    atlas,
    connection = 'solo',
    firstJoin = false,
    reconnect = false;
  let turnHold = 0,
    drag,
    running = false,
    trip,
    arrival,
    aimAt,
    generation = 0;
  let crowd = [],
    hintTimer,
    noticeTimer,
    crewTick = 0,
    savedFocus,
    opening;
  function message(text, duration = 3000) {
    put('wNotice', text);
    show('wNotice');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      if ($('#wNotice')) hide('wNotice');
    }, duration);
  }

  function resize(w, h) {
    rig?.resize(w, h, stage === 'lobby');
  }
  function fitKeyboard() {
    if (!stage || !window.visualViewport) return;
    // A phone keyboard may reduce the visual viewport without changing the
    // WebGL canvas size. Keep the compose field and submit button reachable.
    const view = window.visualViewport;
    const bottom = Math.max(0, innerHeight - view.height - view.offsetTop);
    root.style.setProperty('--keyboard', bottom + 'px');
  }
  window.visualViewport?.addEventListener('resize', fitKeyboard);
  window.visualViewport?.addEventListener('scroll', fitKeyboard);
  function clearInput() {
    keys.clear();
    stick.x = stick.y = 0;
    stick.id = null;
    drag = null;
    if ($('#wStick span')) $('#wStick span').style.transform = '';
  }
  function setSkin(i) {
    const field = $('#wName');
    if (!field.value || castNames.includes(field.value)) field.value = castNames[i];
    selected = i;
    for (const b of root.querySelectorAll('[data-skin]'))
      b.setAttribute('aria-pressed', String(+b.dataset.skin === selected));
    hero?.remove();
    hero = cast.actor(selected, 'local', '', clothing);
    Object.assign(hero.p, world.spawn, { yaw: Math.PI - 0.2, speed: 0 });
    if (!reduceMotion) hero.wave();
  }
  function choose(value) {
    mode = value;
    if (!$('#wChoice')) return;
    for (const b of root.querySelectorAll('[data-type]'))
      b.setAttribute('aria-pressed', String(b.dataset.type === mode));
    $('#wCode').hidden = mode !== 'code';
    $('#wCode').required = mode === 'code';
    const titles = {
      public: W('Enter the plaza', '进入公共广场'),
      create: W('Create a room', '创建好友房间'),
      code: W('Join room', '加入房间'),
    };
    const notes = {
      public: W(
        'Everyone in the plaza can see your nickname, avatar, movement and messages.',
        '广场里的玩家都能看到你的昵称、角色、移动和聊天。',
      ),
      create: W(
        'Share your link or code with friends. Anyone with it can join.',
        '把链接或房间码分享给朋友。拿到邀请的人都能加入。',
      ),
      code: W(
        'Enter a code from a friend. Your nickname, movement and chat are visible to the room.',
        '输入朋友的房间码。房间内的玩家能看到你的昵称、位置和聊天。',
      ),
    };
    put('wNote', notes[mode]);
    $('#wConnect span').textContent = titles[mode];
  }
  function resetPlay() {
    endInspection();
    if ($('#interiorsDialog').open) $('#interiorsDialog').close();
    closePhoto();
    clearInput();
    voice?.dispose();
    voice = null;
    ambience?.close();
    ambience = null;
    forgetSocial();
    clearTimeout(hintTimer);
    clearTimeout(noticeTimer);
    net?.close();
    net = null;
    for (const peer of peers.values()) peer.actor.remove();
    peers.clear();
    muted.clear();
    for (const person of crowd) person.actor.remove();
    crowd = [];
    stopTrip();
    if (inside) {
      inside.dispose();
      inside = null;
    }
    space = '';
    world = outdoor;
    doorAction = null;
    floorSheet = null;
    app.classList.remove('walk-indoor');
    hero?.remove();
    hero = null;
    running = false;
    connection = 'solo';
    profile = null;
    aimAt = null;
    opening = null;
    firstJoin = false;
    reconnect = false;
    atlas = null;
  }
  function lobby() {
    resetPlay();
    stage = 'lobby';
    app.classList.add('walk-lobby');
    root.innerHTML = walkMarkup();
    fitKeyboard();
    root.setAttribute('aria-label', tr('walk'));
    $('#wName').value = nickname;
    if ($('#wCode')) $('#wCode').value = code === 'PLAZA' ? '' : code;
    $('#wStart').value = startAt;
    $('#wStart').onchange = (e) => {
      startAt = e.target.value;
    };
    if (pendingRoom && school.rooms.has(pendingRoom)) {
      const r = school.rooms.get(pendingRoom);
      put(
        'wSubtitle',
        W('Guide to ', '向导带你去 ') +
          classroomName(r) +
          ' · ' +
          (r.building.legacy && !r.venue
            ? W('Pre-renovation model', '改建前的历史示意场景')
            : W('Illustrative interior', '室内示意场景')),
      );
    } else if (pending >= 0)
      put('wSubtitle', W('Your guide will take you to ', '向导将带你前往') + comparisonName(meta[pending]));
    choose(mode);
    setSkin(selected);
    for (const button of root.querySelectorAll('[data-dye]')) {
      button.setAttribute('aria-pressed', String(+button.dataset.dye === clothing));
      button.onclick = () => chooseDye(+button.dataset.dye);
    }
    on('wMap', leave);
    on('wLanguage', () => {
      nickname = $('#wName').value;
      code = $('#wCode')?.value || '';
      setLang(lang === 'zh' ? 'en' : 'zh');
      lobby();
    });
    for (const b of root.querySelectorAll('[data-skin]')) b.onclick = () => setSkin(+b.dataset.skin);
    for (const b of root.querySelectorAll('[data-type]'))
      b.onclick = () => {
        choose(b.dataset.type);
        if (mode === 'code') $('#wCode').focus();
      };
    $('#wJoin').onsubmit = (e) => {
      e.preventDefault();
      if (!$('#wChoice')) {
        play('');
        return;
      }
      code =
        mode === 'public'
          ? 'PLAZA'
          : mode === 'create'
            ? newWalkRoom()
            : $('#wCode').value.trim().toUpperCase().replace(/[-\s]/g, '');
      if (!walkRoomPattern.test(code)) {
        message(W('Use the 10-character code from your invitation.', '请填写邀请中的 10 位房间码。'));
        $('#wCode').focus();
        return;
      }
      play(code);
    };
    on('wSolo', () => play(''));
    layout();
    canvas.setAttribute('aria-label', W('Avatar preview. Drag to rotate.', '角色预览，拖动旋转。'));
    canvas.focus({ preventScroll: true });
  }
  async function enter(mi = -1, classroom = '', start = '', instant = false) {
    if (stage || opening) return;
    if (tour) stopTour();
    savedFocus = document.activeElement;
    const id = ++generation;
    opening = id;
    guidedVisits=!!classroom&&!instant;
    pending = meta[mi]?.cp && anchors[mi] ? mi : -1;
    $('#walkBtn').setAttribute('aria-busy', 'true');
    try {
      [cast, theatre] = await Promise.all([loadCampusCast(), loadTheatre()]);
      if (id !== generation) return;
      outdoor ??= createWalkWorld(D);
      world = outdoor;
      school ??= teachingDirectory(outdoor);
      pendingRoom = school.rooms.has(classroom) ? classroom : '';
      startAt = school.buildings.has(start) || start === 'TRAM' ? start : '';
      drawMap ??= walkRadar(D);
      rig = enterWalkScene(world);
      gates = buildingEntrances(school);
      $('#walkBtn').setAttribute('aria-pressed', 'true');
      root.hidden = false;
      app.classList.add('walking');
      lobby();
      if (instant && pendingRoom && !invited) {
        const target = pendingRoom;
        pendingRoom = '';
        pending = -1;
        play('');
        visitRoom(target);
      }
    } catch (e) {
      console.error(e);
      if (rig) leave();
      $('#status').textContent = W(
        'Unable to load the avatars. Please reopen the map.',
        '角色加载失败，请重新打开地图。',
      );
      $('#status').hidden = false;
      setTimeout(() => {
        $('#status').hidden = true;
      }, 4100);
    } finally {
      opening = null;
      $('#walkBtn').removeAttribute('aria-busy');
    }
  }
  function leave() {
    generation++;
    resetPlay();
    stage = '';
    pending = -1;
    pendingRoom = startAt = '';
    gates?.dispose();
    gates = null;
    root.hidden = true;
    root.replaceChildren();
    app.classList.remove('walking', 'walk-lobby');
    $('#walkBtn').setAttribute('aria-pressed', 'false');
    canvas.setAttribute('aria-label', tr('canvasAria'));
    rig?.leave();
    rig = null;
    if (location.hash.startsWith('#room=') || new URLSearchParams(location.search).has('walk') || new URLSearchParams(location.search).has('visit')) {
      const url = new URL(location.href);
      url.hash = '';
      url.searchParams.delete('walk');
      url.searchParams.delete('visit');
      url.searchParams.delete('to');
      url.searchParams.delete('start');
      try {
        history.replaceState(null, '', url.href);
      } catch {
        /* standalone sandbox */
      }
    }
    const focus = savedFocus && savedFocus.isConnected && savedFocus !== document.body ? savedFocus : $('#walkBtn');
    focus.focus({ preventScroll: true });
  }
  function play(key) {
    nickname = $('#wName').value.trim().slice(0, 18) || castNames[selected];
    stage = 'game';
    hide('wLobby');
    show('wGame');
    app.classList.remove('walk-lobby');
    hero.remove();
    hero = cast.actor(selected, 'local', '', clothing);
    const startBuilding = school.buildings.get(startAt);
    const station = startAt === 'TRAM';
    const startPoint = startBuilding ? nearEntrance(startBuilding) : station ? stampPoint('TRAM') : world.spawn;
    Object.assign(hero.p, startPoint, { yaw: startBuilding?.yaw ?? (station ? 2.54 : -0.16), speed: 0, space: '' });
    Object.assign(rig.view, { yaw: hero.p.yaw, pitch: startBuilding ? 0.152 : 0.255, zoom: 4.7, first: false });
    scope = 'all';
    lastCross = 0;
    lastMap = lastRoster = crewTick = turnHold = 0;
    ambience = campusSound();
    bindGame();
    voice = roomVoice({
      key,
      localId: () => profile?.id,
      peers,
      muted,
      send: (m) => net?.send(m),
      notify: message,
      online: () => net?.online,
    });
    canvas.setAttribute(
      'aria-label',
      W('Walk with WASD, drag to turn, press Enter to chat.', '用 WASD 行走，拖动转向，按回车聊天。'),
    );
    layout();
    canvas.focus({ preventScroll: true });
    if (key) {
      code = key;
      firstJoin = true;
      net = openWalkRoom(
        key,
        () => ({ name: nickname, avatar: selected, badge: clothing, ...roomPose(hero.p) }),
        packet,
        updateConnection,
      );
      updateConnection('connecting');
    } else {
      updateConnection('solo');
      startPending();
    }
    primeCrowd();
    hintTimer = setTimeout(() => {
      $('#wHints')?.classList.add('gone');
    }, 11000);
  }
  // Quick visits are intentionally local. Shared rooms always use the
  // existing door and lift route so the other players can follow on foot.
  function visitRoom(key) {
    const room = school.rooms.get(key);
    if (!room) return;
    if (net) { guideRoom(key); return; }
    stand();
    stopTrip();
    toggleSheet();
    if (!changeSpace(room.space, room.goal, room.yaw, false)) return;
    Object.assign(rig.view, { first: true, pitch: venueEntryPitch(room) });
    $('#wEye').setAttribute('aria-pressed', String(rig.view.first));
    turnHold = now + 3000;
    $('#wHints').classList.add('gone');
    lastMap = 0;
  }
  function restore() {
    const q = new URLSearchParams(location.search);
    if (q.get('interiors') === '1' && !invited) {
      browseInteriors(q.get('building')?.toUpperCase(), q.get('floor'));
      return;
    }
    const visit = q.get('visit')?.toUpperCase();
    if (visit && venueEntries.some((e) => e.key === visit) && !invited) {
      enter(-1, visit, visit.slice(0, 2), true);
      return;
    }
    const to = q.get('to') || '',
      room = roomFromText(to);
    if (q.get('walk') === '1' || invited)
      enter(
        meta.findIndex((m) => m.id === (room?.id || destinationQuery(to))),
        room?.key || '',
        q.get('start')?.toUpperCase() || '',
      );
  }
  function toggleSheet(id) {
    const next = id && byId(id).hidden;
    for (const el of root.querySelectorAll('.w-sheet')) el.hidden = true;
    if (!next) {
      canvas.focus({ preventScroll: true });
      return;
    }
    clearInput();
    // A confirmation from the previous activity must not cover the next
    // sheet's classroom buttons on a phone.
    clearTimeout(noticeTimer);
    hide('wNotice');
    show(id);
    if (id === 'wPassportSheet') drawPassport();
    if (id === 'wSeats') drawSeats();
    if (id === 'wFloorSheet' && inside) {
      floorSheet = indoorSheet(school, world, guideRoom, guideLevel, guideOutside, () => toggleSheet('wAtlas'));
      floorSheet.draw(hero.p, peers, trip?.route, trip?.actor, trip?.room?.key);
    }
    if (id === 'wAtlas') {
      atlas ??= walkAtlas(
        drawMap.base,
        outdoor,
        peersOnCampus,
        campusPosition,
        (pick) => {
          if (pick.mi !== undefined) guideTo(pick.mi);
          else {
            toggleSheet();
            if (inside) guidePoint(pick.goal, '');
            else walkTo(pick.goal);
          }
        },
        () => toggleSheet('wPlaces'),
      );
      atlas.reset();
      syncCampusMap();
      atlas.draw(inside ? null : trip?.route);
    }
    if (id === 'wChat') {
      hide('wRecent');
      $('#wTalk i').hidden = true;
      $('#wLog').scrollTop = $('#wLog').scrollHeight;
      $('#wMessage').focus();
    } else if (id === 'wPlaces') {
      $('#wFind').value = '';
      results();
      $('#wFind').focus();
    } else {
      if (id === 'wRoster') roster();
      byId(id).querySelector('.w-close').focus({ preventScroll: true });
    }
  }
  function updateConnection(state) {
    if (state !== 'online') voice?.leave(false);
    else voice?.draw();
    connection = state;
    const solo = state === 'solo',
      online = state === 'online';
    const modes = {
      solo: W('Solo', '单人'),
      connecting: W('Connecting', '连接中'),
      offline: W('Offline', '离线'),
      retry: W('Reconnecting', '重连中'),
      online: peers.size + 1 + W(' online', ' 人在线'),
      full: W('Room full', '房间已满'),
      invalid: W('Rename', '换个昵称'),
    };
    put(
      'wChatNote',
      W('Everyone here sees new messages. No history on entry.', '房间里的人都能看到。新入场的人看不到先前消息。'),
    );
    channel(nearChat);
    const badge = $('#wRoom');
    badge.dataset.state = state;
    badge.querySelector('span').textContent = modes[state];
    badge.setAttribute('aria-label', W('People • ', '玩家 · ') + modes[state]);
    $('#wInvite').hidden = !online;
    $('#wSocial').hidden = solo;
    $('#wTalk').disabled = !online;
    $('#wWrite button').disabled = $('#wMessage').disabled = !online;
    if (!online && peers.size) {
      for (const peer of peers.values()) peer.actor.remove();
      peers.clear();
      if (trip?.kind === 'peer') pauseForReconnect();
      if (!$('#wChat').hidden) toggleSheet();
    }
    if (!online && !solo && state !== 'connecting') {
      reconnect = true;
      message(
        state === 'full'
          ? W('This room is full. Open People to choose another room.', '房间已满，点右上角玩家按钮换房间。')
          : state === 'invalid'
            ? W('Please choose a different nickname.', '请更换昵称后加入。')
            : state === 'retry'
              ? W('Connection lost. Retrying…', '连接中断，正在重连…')
              : W(
                  'No connection. Open People to retry or walk solo.',
                  '未能联机。点右上角玩家按钮重试或改为单人。',
                ),
        4800,
      );
    }
    if (!$('#wRoster').hidden) roster();
  }
  function addPeer(player) {
    if (peers.has(player.id)) return;
    const actor = cast.actor(player.avatar, 'peer', player.name, player.badge);
    const otherWorld = school.worldFor(zoneOf(player));
    const pos = otherWorld.nearest(player, 5) || (player.space ? school.entry : outdoor.spawn);
    Object.assign(actor.p, player, pos);
    const target = { ...actor.p };
    sitAs(actor, player.seat);
    const peer = { ...player, actor, target, updated: performance.now() };
    peers.set(player.id, peer);
    actor.tag.addEventListener('click', () => toggleSheet('wRoster'));
    restoreFollow(peer);
  }
  function beside(peer) {
    const p = peer.target;
    const place = school.worldFor(zoneOf(p));
    for (const [right, ahead] of [
      [1.55, 1.75],
      [-1.55, 1.75],
      [1.6, 0],
      [-1.6, 0],
      [0, -1.8],
      [0, 1.5],
      [2.7, 1],
    ]) {
      const point = {
        x: p.x + right * Math.cos(p.yaw) + ahead * Math.sin(p.yaw),
        z: p.z + right * Math.sin(p.yaw) - ahead * Math.cos(p.yaw),
      };
      if (
        place.open(point.x, point.z) &&
        place.visible(point, p) &&
        ![...peers.values()].some((v) => zoneOf(v.target) === zoneOf(p) && place.distance(point, v.actor.p) < 0.85)
      )
        return point;
    }
    return place.nearest(p, 3) || { x: p.x, z: p.z };
  }
  function meet(peer) {
    stand();
    stopTrip();
    const pos = beside(peer);
    const next = { ...pos, speed: 0, yaw: facePoint(pos, peer.target), space: zoneOf(peer.target) };
    if (net?.send({ type: 'meet', id: peer.id, ...roomPose(next) })) {
      aimAt = { id: peer.id, at: performance.now() };
    }
  }
  function packet(m) {
    if (stage !== 'game') return;
    const peer = peers.get(m.id);
    voice?.event(m, peer);
    socialEvent(m, peer);
    switch (m.type) {
      case 'welcome': {
        profile = m.you;
        for (const player of m.others) addPeer(player);
        updateConnection('online');
        if (seatMemory && inside) reserve(seatMemory);
        watchRoom = '';
        if (!reconnect) noticeLine(profile.name + W(' joined', ' 已加入'), true);
        if (reconnect) message(W('Reconnected', '已重新连接'));
        else if (code !== 'PLAZA')
          message(W('Room ', '房间 ') + code + W(' · Invite friends above', ' · 点右上角邀请朋友'), 4400);
        if (firstJoin && m.others.length && pending < 0 && !pendingRoom && !startAt) {
          const friend = peers.get(m.others[0].id);
          if (code !== 'PLAZA' || (isHere(friend.target) && world.distance(friend.actor.p, hero.p) < 3))
            meet(friend);
        }
        if (pending >= 0 || pendingRoom) {
          startPending();
          if (firstJoin && !m.others.length && mode === 'create' && trip?.kind === 'guide') {
            trip.waiting = true;
            pause(true);
            updateTeam();
            rig.view.yaw = hero.p.yaw + 0.34;
            trip.actor.say(W('Ready when you are!', '等大家到齐再走！'), 3900);
            message(W('Invite friends or start when ready.', '可等朋友到齐再点“出发”，也可以自己先走。'), 3800);
          }
        } else if (trip?.destination) net.send({ type: 'route', to: trip.destination });
        firstJoin = reconnect = false;
        break;
      }
      case 'join':
        addPeer(m.player);
        updateConnection('online');
        noticeLine(m.player.name + W(' joined', ' 已加入'));
        break;
      case 'leave':
        if (peer) {
          if (trip?.peer === peer) {
            pauseForReconnect();
            message(W('Your friend left the room.', '同伴已离开房间。'));
          }
          peer.actor.remove();
          peers.delete(m.id);
          if (inviter === peer) dismissInvite();
          if (!$('#wSeats').hidden) drawSeats();
          noticeLine(peer.name + W(' left', ' 已离开'));
          updateConnection('online');
        }
        break;
      case 'correct':
        reconcilePosition(m);
        break;
      case 'miss':
        aimAt = null;
        message(W('Your friend moved. Try meeting again.', '同伴已经走远，请重新集合。'));
        break;
      case 'meet':
      case 'portal':
      case 'move':
        if (m.type === 'meet' && m.id === profile?.id) {
          const friend = peers.get(aimAt?.id);
          changeSpace(zoneOf(m), m, m.yaw, false);
          rig.view.yaw = friend ? facePoint(hero.p, friend.target) + 0.46 : m.yaw;
          aimAt = null;
          if (friend?.to && code !== 'PLAZA' && !muted.has(friend.id) && !trip) offerInvite(friend, true);
        } else if (peer) {
          const pos = school.worldFor(zoneOf(m)).nearest(m, 4);
          if (!pos) break;
          const crossed = zoneOf(peer.target) !== zoneOf(m);
          if (crossed || m.type === 'meet') {
            peer.seat = null;
            sitAs(peer.actor, null);
          }
          Object.assign(peer.target, pos, { speed: m.speed, yaw: m.yaw, space: zoneOf(m) });
          peer.guide = m.guide;
          peer.updated = performance.now();
          if (crossed || m.type === 'meet' || world.distance(peer.actor.p, pos) > 10)
            Object.assign(peer.actor.p, peer.target);
          if (crossed && trip?.peer === peer) {
            trip.route = null;
            trip.metres = 0;
            trip.actor?.remove();
            trip.actor = null;
          }
        }
        break;
      case 'wave':
        if (peer && !muted.has(m.id)) {
          peer.actor.wave();
          peer.actor.say(W('Hey!', '你好！'), 2050);
        }
        break;
      case 'chat': {
        if (muted.has(m.id)) return;
        const sender = m.id === profile?.id ? profile : peer;
        if (!sender) return;
        line((m.nearby ? W('[Nearby] ', '[附近] ') : '') + sender.name, m.text, m.id === profile?.id);
        (peer?.actor || hero).say(m.text);
        break;
      }
      case 'route':
        if (peer) {
          const mi = meta.findIndex((v) => v.id === m.arrived && v.cp);
          const room = school.rooms.get(m.arrived);
          if (
            room &&
            trip?.peer === peer &&
            room.space === space &&
            isHere(peer.target) &&
            world.distance(hero.p, room.goal) < 10
          ) {
            const actor = trip.actor;
            trip.actor = null;
            resetArrival();
            welcomeAtRoom(room, actor || cast.actor(4, 'guide', W('Guide', '校园向导')), peer);
          }
          if (
            trip?.peer === peer &&
            !inside &&
            isHere(peer.target) &&
            mi >= 0 &&
            world.wallDistance(peer.target, mi) < 22 &&
            world.distance(hero.p, peer.target) < 9
          ) {
            const actor = trip.actor;
            trip.actor = null;
            if (actor) {
              resetArrival();
              Object.assign(actor.p, arriveNear(anchors[mi], peer.target), { speed: 0 });
              actor.p.yaw = facePoint(actor.p, hero.p);
              actor.wave();
              actor.say(W('Here we are!', '我们到了！'), 3600);
              arrival = { actor, until: performance.now() + 7600, mi, peer };
            }
            message(W('Arrived near ', '已到达 ') + comparisonName(meta[mi]) + W('', ' 附近'), 5500);
          }
          peer.to = m.to;
          peer.guide = null;
          const place = guideLabel(m.to);
          if (place && !muted.has(m.id)) noticeLine(peer.name + ' → ' + place);
          if (!$('#wRoster').hidden) roster();
        }
        break;
      case 'slow':
        message(W('Give it a second before sending again.', '稍等一秒再发送。'));
        break;
    }
  }

  function line(name, text, own = false, historyOnly = false) {
    const row = document.createElement('p');
    row.className = own ? 'w-own' : name ? 'w-other' : 'w-system';
    if (name) {
      const b = document.createElement('b');
      b.textContent = name;
      b.dir = 'auto';
      row.append(b);
    }
    const value = document.createElement('span');
    value.textContent = text;
    value.dir = 'auto';
    row.append(value);
    const log = $('#wLog'),
      recent = $('#wRecent');
    const stickBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
    log.append(row);
    while (log.childElementCount > 80) log.firstChild.remove();
    if (stickBottom || own) log.scrollTop = log.scrollHeight;
    if (!historyOnly && $('#wChat').hidden) {
      const copy = row.cloneNode(true);
      recent.hidden = false;
      recent.append(copy);
      if (name && !own) $('#wTalk i').hidden = false;
      while (recent.childElementCount > 3) recent.firstChild.remove();
      setTimeout(() => copy.remove(), name ? 8100 : 4200);
    }
  }
  function noticeLine(text, historyOnly = false) {
    line('', text, false, historyOnly);
  }
  function chat(text) {
    if (!text.trim()) return;
    if (!net?.send({ type: 'chat', text: text.trim().slice(0, 180), nearby: nearChat })) {
      message(W('Not connected', '尚未连接'));
      return;
    }
    $('#wMessage').value = '';
    $('#wMessage').focus();
  }
  async function invite() {
    if (!net) return;
    const url = walkInvite(net.code);
    try {
      await navigator.clipboard.writeText(url);
      if (stage === 'game') message(W('Invite link copied', '邀请链接已复制'));
    } catch {
      if (stage !== 'game') return;
      if ($('#wRoster').hidden) toggleSheet('wRoster');
      const field = $('#wInviteLink');
      field.hidden = false;
      field.value = url;
      field.focus();
      field.select();
      message(W('Copy the selected invitation link.', '请复制选中的邀请链接。'));
    }
  }
  function roster() {
    const result = $('#wMembers');
    const online = net?.online;
    const solo = connection === 'solo';
    put(
      'wRoomId',
      solo
        ? W('Solo walk • only you', '单人漫游 · 仅自己')
        : code === 'PLAZA'
          ? W('Public plaza', '公共广场')
          : W('Room ', '房间 ') + code,
    );
    $('#wCopy').hidden = !online;
    $('#wGather').hidden = !online || code === 'PLAZA' || peers.size === 0;
    $('#wReconnect').hidden = solo || online || connection === 'connecting';
    result.replaceChildren();
    const items = [profile || { name: nickname, avatar: selected }, ...peers.values()];
    items.forEach((item, i) => {
      const self = i === 0;
      const row = document.createElement('div');
      row.className = 'w-person';
      if (!self && item.following === profile?.id) row.classList.add('is-leading');
      const image = document.createElement('img');
      image.src = walkPortraits[item.avatar];
      image.alt = '';
      const title = document.createElement('b');
      title.textContent = item.name;
      title.dir = 'auto';
      const caption = document.createElement('small');
      if (self) caption.textContent = W('You', '你');
      else caption.dataset.peer = item.id;
      row.append(image, title, caption);
      if (!self) {
        const actions = document.createElement('div');
        const action = (label, fn) => {
          const b = document.createElement('button');
          b.textContent = label;
          b.type = 'button';
          b.addEventListener('click', fn);
          actions.append(b);
        };
        action(W('Meet', '去身边'), () => {
          toggleSheet();
          meet(item);
        });
        action(W('Follow', '跟随'), () => {
          toggleSheet();
          followFriend(item);
        });
        action(item.following === profile?.id ? W('Walking together', '已同行') : W('Invite', '邀同行'), () =>
          requestFollow(item.id),
        );
        action(muted.has(item.id) ? W('Unmute', '取消屏蔽') : W('Mute', '屏蔽'), () => {
          if (muted.has(item.id)) muted.delete(item.id);
          else {
            muted.add(item.id);
            item.actor.say('', 0);
          }
          voice?.syncMute();
          paintBoard();
          item.actor.tag.classList.toggle('speaking', item.voice && item.mic && !muted.has(item.id));
          roster();
        });
        const target = guideLabel(item.to);
        const seat = sitNextTo(item, currentClass());
        if (seat)
          action(W('Sit beside', '坐到旁边'), () => {
            toggleSheet();
            walkToSeat(currentClass(), seat.index);
          });
        if (target) action('→ ' + target, () => followDestination(item.to));
        row.append(actions);
      }
      result.append(row);
    });
    peerDistances();
    if (!peers.size) {
      const note = document.createElement('p');
      note.className = 'w-fine';
      note.textContent = solo
        ? W('Switch to multiplayer to invite friends and chat.', '切换到多人模式，就可以邀请朋友、一起聊天。')
        : W('Invite a friend to meet, chat, or walk together.', '邀请朋友加入，就能在这里集合、聊天或跟随。');
      result.append(note);
    }
  }
  function peerDistances() {
    for (const el of root.querySelectorAll('[data-peer]')) {
      const peer = peers.get(el.dataset.peer);
      el.textContent = peer
        ? (isHere(peer.target) ? Math.round(world.distance(hero.p, peer.actor.p)) + ' m · ' : '') +
          spaceLabel(school.floors.get(zoneOf(peer.target)), peer.target)
        : '';
    }
  }
  /* @include venue-visit.js */
  /* @include walk-guide.js */
  /* @include walk-social.js */
  /* @include walk-photo.js */
  /* @include walk-passport.js */
  /* @include walk-board.js */

  // Local extras never take a multiplayer slot. They walk between nearby
  // mapped paths in small groups and return a greeting when waved to.
  let pathPoints;
  function primeCrowd() {
    pathPoints ??= D.roads.path.flatMap((line) => {
      const pts = [];
      for (let j = 0; j < line.length; j += 2) {
        const x = line[j] / 10,
          z = -line[j + 1] / 10;
        if (world.open(x, z)) pts.push({ x, z });
      }
      return pts;
    });
    for (const person of crowd) person.actor.remove();
    crowd = [];
    const p = hero.p;
    const nearby = pathPoints.filter((q) => Math.abs(p.x - q.x) < 80 && Math.abs(p.z - q.z) < 80);
    if (nearby.length < 3) return;
    nearby.sort((a, b) => world.distance(a, p) - world.distance(b, p));
    const nearGate = (q) => Array.from(school.buildings.values()).some((b) => world.distance(q, b.door) < 4.8);
    const seeds = nearby.filter((q) => world.distance(q, p) > 6 && !nearGate(q));
    if (seeds.length < 2) return;
    for (let i = 0; i < 5; i++) {
      const start =
        i === 0
          ? world.nearest({ x: p.x + Math.sin(rig.view.yaw) * 11, z: p.z - Math.cos(rig.view.yaw) * 11 }, 4)
          : seeds[Math.min(seeds.length - 1, Math.floor(i * 0.127 * seeds.length))];
      if (!start || nearGate(start)) continue;
      const candidates = seeds.filter((v) => world.distance(start, v) > 24 && world.distance(start, v) < 72);
      if (!candidates.length) continue;
      const outbound = i === 0 ? candidates.filter((v) => world.distance(p, v) > world.distance(start, v) + 8) : [];
      const end = outbound[0] || candidates[(i * 23 + 7) % candidates.length];
      const route = world.route(start, end);
      if (!route || route.distance > 135 || (i > 0 && route.points.some((q) => world.distance(q, p) < 7))) continue;
      for (let k = 0; k < (i % 3 === 0 ? 2 : 1); k++) {
        const actor = cast.actor((i + k + 2) % 4, 'npc', 'NPC');
        const extra = {
          actor,
          route,
          group: i,
          side: i % 3 === 0 ? (k ? 1 : -1) : 0,
          d: 0,
          sign: 1,
          speed: 1.18 + (i % 3) * 0.13,
          wait: 0,
          reply: 0,
        };
        actor.tag.addEventListener('click', () => askStudent(extra));
        Object.assign(actor.p, start);
        crowd.push(extra);
      }
    }
  }
  function tickCrowd(dt) {
    if (now - crewTick > 3000) {
      crewTick = now;
      if (!crowd.some((v) => world.distance(v.actor.p, hero.p) < 49)) primeCrowd();
    }
    for (const a of crowd) {
      const { actor, route } = a,
        p = actor.p;
      const near = world.distance(hero.p, p);
      if (a.reply > now) {
        p.speed = 0;
        p.yaw = facePoint(p, hero.p);
      } else if (now > a.wait) {
        a.d = clamp(a.d + dt * a.sign * a.speed, 0, route.distance);
        if (a.d === 0 || a.d === route.distance) {
          a.sign *= -1;
          a.wait = now + 2800;
          if (a.side && near < 17) {
            p.yaw += a.side > 0 ? -Math.PI / 2 : Math.PI / 2;
            actor.say(
              a.side > 0 ? W('Coffee after class?', '下课去喝咖啡？') : W('See you at the café!', '咖啡馆见！'),
              2400,
            );
          }
        }
        const centre = route.at(a.d);
        const yaw = facePoint(centre, route.at(a.d + a.sign * 1.8));
        const offset = {
          x: centre.x + Math.cos(yaw) * 0.52 * a.side * a.sign,
          z: centre.z + Math.sin(yaw) * 0.52 * a.side * a.sign,
        };
        const spot = world.visible(centre, offset) ? offset : centre;
        Object.assign(p, spot, { speed: a.speed, yaw });
      } else p.speed = 0;
      // Yield to people in the room and keep the route legible. The extras
      // never push the local player or modify any shared network position.
      let blocked = false;
      function avoid(q) {
        const d = world.distance(p, q);
        if (d >= 1.22) return;
        const dx = (p.x - q.x) / (d || 1),
          dz = (p.z - q.z) / (d || 1);
        const sidestep = { x: q.x + dx * 1.22, z: q.z + dz * 1.22 };
        if (d > 0.05 && world.visible(p, sidestep)) Object.assign(p, sidestep);
        else if (d < 0.78) blocked = true;
      }
      avoid(hero.p);
      if (trip?.actor) avoid(trip.actor.p);
      for (const peer of peers.values()) avoid(peer.actor.p);
      const inFront = (p.x - hero.p.x) * Math.sin(rig.view.yaw) - (p.z - hero.p.z) * Math.cos(rig.view.yaw);
      if (near < rig.view.zoom + 1 && inFront < -0.4) blocked = true;
      if (blocked) {
        actor.root.visible = false;
        actor.tag.hidden = true;
        continue;
      }
      actor.update(dt, now, hero.p, near < 15 && world.sight(hero.p, p));
      if (a.side > 0 && !actor.speaking && !actor.tag.hidden) {
        const other = crowd.find((v) => v.group === a.group && v.side < 0);
        if (
          other &&
          !other.actor.tag.hidden &&
          Math.abs(parseFloat(actor.tag.style.left) - parseFloat(other.actor.tag.style.left)) < 36
        )
          actor.tag.hidden = true;
      }
    }
  }
  function greet() {
    hero.wave();
    hero.say(W('Hey!', '你好！'), 1700);
    net?.send({ type: 'wave' });
    if (inside) return;
    let best = 14,
      person;
    for (const a of crowd) {
      const gap = world.distance(hero.p, a.actor.p);
      if (gap < best && a.actor.root.visible && world.sight(hero.p, a.actor.p)) {
        best = gap;
        person = a;
      }
    }
    if (person) {
      person.reply = performance.now() + 3100;
      person.actor.wave();
      person.actor.say(W('Hi! Enjoy your walk.', '你好呀，逛得开心！'), 3000);
    }
  }
  function askStudent(person) {
    person.reply = performance.now() + 4700;
    person.actor.p.yaw = facePoint(person.actor.p, hero.p);
    person.actor.wave();
    person.actor.say(W('Where are you headed?', '你想去哪栋楼？'), 3800);
    if ($('#wPlaces').hidden) toggleSheet('wPlaces');
  }
  function bindGame() {
    $('#wSound').disabled = !ambience.supported;
    $('#wSound').setAttribute('aria-pressed', 'false');
    on('wSound', async () => {
      const effects = ambience;
      try {
        await effects.toggle();
        if (ambience !== effects) return;
        $('#wSound').setAttribute('aria-pressed', String(effects.enabled));
        putSoundLabel(effects.enabled);
      } catch {
        message(W('Unable to play ambient sound.', '无法播放环境音效。'));
      }
    });
    function putSoundLabel(on) {
      $('#wSound span').textContent = on ? W('Sound on', '音效已开') : W('Ambient sound', '环境音效');
    }
    bindSocial();
    bindPhotos();
    on('wExit', leave);
    on('wInteriors', browseInteriors);
    on('wNextInterior', () => stepInterior());
    on('wOpenInteriors', browseInteriors);
    on('wInspect', () => inspectVenue(0));
    on('wFocusDone', endInspection);
    on('wFocusWalk', walkToDetail);
    on('wFocusIn', () => zoomInspection(1.3));
    on('wFocusOut', () => zoomInspection(1 / 1.3));
    on('wFocusPrev', () => inspectVenue(focusIndex - 1));
    on('wFocusNext', () => inspectVenue(focusIndex + 1));
    on('wDestination', () => toggleSheet('wPlaces'));
    on('wRadar', () => toggleSheet(inside ? 'wFloorSheet' : 'wAtlas'));
    on('wDoorAction', useDoor);
    for (const b of root.querySelectorAll('[data-scope]'))
      b.onclick = () => {
        scope = b.dataset.scope;
        results();
      };
    on('wRoom', () => toggleSheet('wRoster'));
    on('wTalk', () => toggleSheet('wChat'));
    on('wHelp', () => toggleSheet('wManual'));
    on('wRun', () => {
      running = !running;
      $('#wRun').setAttribute('aria-pressed', String(running));
    });
    $('#wRun').setAttribute('aria-pressed', 'false');
    on('wWave', greet);
    on('wReset', () => {
      rig.view.yaw = hero.p.yaw;
      rig.view.pitch = 0.255;
      rig.view.zoom = 4.7;
      turnHold = 0;
    });
    on('wStop', stopTrip);
    on('wPause', () => pause(!trip.paused));
    for (const el of root.querySelectorAll('[data-dismiss]')) el.onclick = () => toggleSheet();
    on('wInvite', invite);
    on('wCopy', invite);
    on('wChange', () => {
      if (code && code !== 'PLAZA') mode = 'code';
      lobby();
    });
    on('wReconnect', () => net?.retry());
    $('#wFind').oninput = results;
    $('#wFind').onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        if (!$('#wResults .w-no-room')) $('#wResults button')?.click();
      }
    };
    $('#wWrite').onsubmit = (e) => {
      e.preventDefault();
      chat($('#wMessage').value);
    };
    for (const b of root.querySelectorAll('[data-phrase]')) b.onclick = () => chat(b.dataset.phrase);
    const joystick = $('#wStick');
    const push = (e) => {
      if (stick.id !== e.pointerId) return;
      const r = joystick.getBoundingClientRect();
      const x = e.clientX - r.x - r.width / 2,
        y = e.clientY - r.y - r.height / 2;
      const norm = Math.max(r.width * 0.32, Math.hypot(x, y));
      stick.x = x / norm;
      stick.y = y / norm;
      joystick.firstChild.style.transform = `translate(${stick.x * r.width * 0.27}px,${stick.y * r.width * 0.27}px)`;
    };
    joystick.onpointerdown = (e) => {
      stick.id = e.pointerId;
      joystick.setPointerCapture(e.pointerId);
      push(e);
    };
    joystick.onpointermove = push;
    joystick.onlostpointercapture =
      joystick.onpointercancel =
      joystick.onpointerup =
        (e) => {
          if (e.pointerId !== stick.id) return;
          stick.x = stick.y = 0;
          stick.id = null;
          joystick.firstChild.style.transform = '';
        };
  }
  function tap(e) {
    const ray = controls.rayAt(e.clientX, e.clientY);
    // Select a person before testing the facade or the ground behind them.
    // The standing capsule also covers a moving arm on small touch screens.
    let closest = Infinity,
      action;
    const bottom = new THREE.Vector3(),
      top = new THREE.Vector3();
    function hitPerson(actor, fn) {
      if (!actor?.root.visible || !world.sight(hero.p, actor.p)) return;
      const p = actor.p;
      if (!isHere(p)) return;
      const h = inside ? world.elevation(p) : 0;
      bottom.set(p.x, h + 0.26, p.z);
      top.set(p.x, h + 1.64, p.z);
      const d = ray.origin.distanceToSquared(top);
      if (d < closest && d < 36 * 36 && ray.distanceSqToSegment(bottom, top) < 0.36 * 0.36) {
        closest = d;
        action = fn;
      }
    }
    if (!inside) for (const person of crowd) hitPerson(person.actor, () => askStudent(person));
    for (const peer of peers.values())
      hitPerson(peer.actor, () => {
        toggleSheet('wRoster');
        root
          .querySelector('[data-peer="' + peer.id + '"]')
          ?.closest('.w-person')
          .scrollIntoView({ block: 'nearest' });
      });
    hitPerson(trip?.actor, () => pause(!trip.paused));
    if (action) {
      action();
      return;
    }
    if (inside) {
      if (pickSeat(ray)) return;
      const hit = inside.pick(ray, hero.p);
      if (hit?.feature) guideRoom(hit.feature);
      else if (hit?.room) guideRoom(hit.room.key);
      else if (hit?.point && world.sight(hero.p, hit.point)) walkTo(hit.point);
      return;
    }
    const hit = castRay(ray.origin, ray.direction);
    if (!hit) return;
    if (hit.point.y > 0.07) {
      const mi = pick(e.clientX, e.clientY);
      if (meta[mi]?.cp && anchors[mi]) guideTo(mi);
    } else if (world.distance(hero.p, hit.point) < 225) walkTo(hit.point);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!stage || drag) return;
    if (root.querySelector('.w-sheet:not([hidden])')) {
      toggleSheet();
      return;
    }
    if (stage === 'game') canvas.focus({ preventScroll: true });
    drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!stage || drag?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 5) drag.moved = true;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (focusRoom) {
      detailYaw = clamp(detailYaw + dx * 0.0035 / detailZoom, -1.25, 1.25);
      detailPitch = clamp(detailPitch + dy * 0.0035 / detailZoom, -0.83, 0.83);
    } else if (photo) {
      photo.yaw += dx * 0.006;
      photo.pitch = clamp(photo.pitch + dy * 0.003, -0.19, 0.99);
    } else if (stage === 'lobby') hero.p.yaw -= dx * 0.011;
    else {
      rig.view.yaw += dx * 0.0062;
      rig.view.pitch = clamp(rig.view.pitch + dy * 0.004, inside && rig.view.first ? -0.96 : 0.035, 1.07);
      turnHold = performance.now() + 2900;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!stage || drag?.id !== e.pointerId) return;
    if (!photo && !focusRoom && stage === 'game' && !drag.moved && e.button === 0) tap(e);
    drag = null;
  });
  canvas.addEventListener('lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) drag = null;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (stage !== 'game') return;
      e.preventDefault();
      if (focusRoom) { zoomInspection(Math.exp(clamp(-e.deltaY * 0.0015, -0.25, 0.25))); return; }
      if (photo) {
        photo.distance = clamp(photo.distance * Math.exp(e.deltaY * 0.0015), 2.15, 13);
        return;
      }
      rig.view.zoom = clamp(rig.view.zoom * Math.exp(clamp(e.deltaY * 0.0015, -0.35, 0.35)), 3, 9);
    },
    { passive: false },
  );
  const walkKeys = [
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'KeyQ',
    'KeyE',
    'ArrowUp',
    'ArrowLeft',
    'ArrowRight',
    'ArrowDown',
    'ShiftLeft',
    'ShiftRight',
  ];
  window.addEventListener('keydown', (e) => {
    if ($('#interiorsDialog').open) return;
    if (focusRoom) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (e.key === '+' || e.key === '=') zoomInspection(1.25);
      else if (e.key === '-') zoomInspection(0.8);
      else if (e.key === 'Escape' || e.code === 'KeyN') endInspection();
      else if (e.key === 'ArrowLeft') inspectVenue(focusIndex - 1);
      else if (e.key === 'ArrowRight') inspectVenue(focusIndex + 1);
      else if (e.code === 'KeyI') browseInteriors();
      else return;
      e.preventDefault();
      return;
    }
    if (!stage || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (photo) {
      if (e.key === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        closePhoto();
      } else if (e.code === 'Space' && !e.repeat && !e.target.closest('button')) {
        e.preventDefault();
        $('#wShutter').click();
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      if (stage === 'lobby') leave();
      else if (root.querySelector('.w-sheet:not([hidden])')) toggleSheet();
      else if (trip) stopTrip();
      else toggleSheet('wRoster');
      return;
    }
    if (stage !== 'game' || e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (walkKeys.includes(e.code)) {
      e.preventDefault();
      keys.add(e.code);
    } else if (!e.repeat && e.key === 'Enter' && !e.target.closest('button') && net?.online) {
      e.preventDefault();
      toggleSheet('wChat');
    } else if (!e.repeat && e.code === 'KeyI') browseInteriors();
    else if (!e.repeat && e.code === 'KeyN') inspectVenue(0);
    else if (!e.repeat && e.code === 'BracketRight') stepInterior(1);
    else if (!e.repeat && e.code === 'BracketLeft') stepInterior(-1);
    else if (!e.repeat && e.code === 'KeyG') greet();
    else if (!e.repeat && e.code === 'KeyM') toggleSheet(inside ? 'wFloorSheet' : 'wAtlas');
    else if (!e.repeat && e.code === 'KeyF') useDoor();
    else if (!e.repeat && e.code === 'KeyC') changeSeat();
    else if (!e.repeat && e.code === 'KeyR') toggleSheet('wToolsSheet');
    else if (!e.repeat && e.code === 'KeyV') toggleEye();
    else if (!e.repeat && e.code === 'KeyP') openPhoto();
    else if (!e.repeat && e.key === '/') {
      e.preventDefault();
      toggleSheet('wPlaces');
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && stage === 'game') {
      clearInput();
      hero.p.speed = 0;
      net?.move(hero.p, performance.now(), true);
    }
  });
  function step(dt) {
    const view = rig.view,
      p = hero.p;
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    const x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + stick.x;
    const z = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') - stick.y;
    const turn = Number(keys.has('KeyE')) - Number(keys.has('KeyQ'));
    if (turn) {
      view.yaw += turn * dt * 2.18;
      turnHold = now + 2700;
    }
    const mag = Math.hypot(x, z);
    if (now < correctionUntil || net?.delayed() || (aimAt && now - aimAt.at < 2100)) {
      p.speed = 0;
      return;
    }
    aimAt = null;
    if (mag > 0.08) {
      if (selfSeat() || seatPending) stand();
      rememberedFollow = null;
      if (trip?.kind === 'guide') {
        if (!trip.paused) pause(true);
        trip.manual = true;
      } else if (trip) stopTrip();
      const speed = running || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.9 : 2.24;
      p.yaw = view.yaw + Math.atan2(x, z);
      const d = dt * speed * Math.min(1, mag) * (inside ? 0.81 : 1);
      const x0 = p.x,
        z0 = p.z;
      world.move(p, d * Math.sin(p.yaw), -d * Math.cos(p.yaw));
      p.speed = dt ? Math.min(speed, Math.hypot(p.x - x0, p.z - z0) / dt) : 0;
      if (doorAction && now - lastCross > 850) {
        if (inside && world.level === 1 && p.z > 8.36 && Math.abs(p.x) < 1.36 && p.z > z0) useDoor();
        else if (!inside) {
          for (const b of school.buildings.values())
            if (world.distance(p, b.door) < 0.88 && Math.cos(b.yaw - p.yaw) > 0.45) {
              useDoor();
              break;
            }
        }
      }
    } else if (trip) autoMove(dt);
    else p.speed = 0;
    if (!drag && turnHold < now && ((trip && !trip.paused) || (arrival && p.speed === 0))) {
      const look = trip?.route ? trip.route.at(trip.metres + 4) : null;
      // Frame the leader over one shoulder instead of directly behind the head.
      const offset = trip?.kind === 'tap' ? 0 : inside ? 0.215 : arrival ? 0.48 : 0.35;
      const yaw =
        trip?.settle && world.distance(p, trip.settle.goal) < 2.65
          ? trip.settle.yaw
          : (look && world.distance(p, look) > 0.3 ? facePoint(p, look) : p.yaw) + offset;
      view.yaw += turnDelta(view.yaw, yaw) * (1 - Math.exp(-dt * 4.4));
    }
    if (
      arrival &&
      (arrival.until < now || (p.speed > 0 && !arrival.peer) || world.distance(arrival.actor.p, p) > 9)
    )
      resetArrival();
    net?.move(p, now, false, trip?.kind === 'guide' ? trip.actor.p : null);
  }
  function updatePeers(dt) {
    for (const peer of peers.values()) {
      const a = peer.actor,
        p = a.p,
        q = peer.target;
      if (!isHere(q)) {
        a.root.visible = false;
        a.tag.hidden = true;
        continue;
      }
      const smoothing = 1 - Math.exp(-dt * 13);
      const pos = { x: p.x + (q.x - p.x) * smoothing, z: p.z + (q.z - p.z) * smoothing };
      if (world.visible(p, pos)) Object.assign(p, pos);
      else if (world.open(q.x, q.z)) Object.assign(p, { x: q.x, z: q.z });
      p.yaw = q.yaw;
      p.speed = now - peer.updated > 520 ? 0 : q.speed;
      a.update(
        dt,
        now,
        hero.p,
        world.distance(hero.p, p) < 36 && world.sight(p, hero.p),
        inWorld(),
        inside ? world.elevation(p) : 0,
      );
    }
  }
  function frame(dt, time) {
    now = time;
    if (!hero) return;
    if (stage === 'game' && !photo && !focusRoom) step(dt);
    if (photo) hero.p.speed = 0;
    const guide = trip?.actor || arrival?.actor;
    const walkers = [hero.p, ...onlinePeers().map((peer) => peer.actor.p)];
    if (guide) walkers.push(guide.p);
    let eye = false;
    if (inside) eye = inside.follow(hero.p, rig.view, dt, walkers, rig.weather);
    else {
      rig.follow(hero.p, stage === 'lobby', dt, serverDelta);
      gates.animate(walkers, dt);
    }
    hero.update(
      dt,
      time,
      hero.p,
      stage === 'game' && hero.speaking,
      inWorld(),
      inside ? world.elevation(hero.p) : 0,
    );
    if (eye || rig.view.first || focusRoom) {
      hero.root.visible = false;
      hero.tag.hidden = true;
    }
    if (stage === 'game') {
      ambience?.update(hero.p, rig.weather, space, rig.tram);
      updatePeers(dt);
      if (!inside) tickCrowd(dt);
      if (guide)
        guide.update(
          dt,
          time,
          hero.p,
          world.sight(hero.p, guide.p),
          inWorld(),
          inside ? world.elevation(guide.p) : 0,
        );
      if (time - lastMap > 88) {
        portalHint();
        syncClassUi();
        updateTeam();
        stampControls();
        syncCampusMap();
        if (inside) {
          indoorMap($('#wPlan'), world, hero.p, peers, trip?.route, guide, {
            yaw: rig.view.yaw,
            target: trip?.room?.key,
          });
          if (floorSheet && !$('#wFloorSheet').hidden)
            floorSheet.draw(hero.p, peers, trip?.route, guide, trip?.room?.key);
        } else drawMap($('#wPlan'), hero.p, rig.view.yaw, peersOnCampus, trip?.route, guide);
        if (atlas && !$('#wAtlas').hidden) atlas.draw(inside ? null : trip?.route);
        lastMap = time;
      }
      if (time - lastRoster > 450) {
        const lagging = !!net?.delayed();
        $('#wRoom').classList.toggle('w-lag', lagging);
        $('#wRoom').title = lagging
          ? W('Waiting for connection', '等待位置同步')
          : net?.latency
            ? net.latency + ' ms'
            : '';
        if (!$('#wRoster').hidden) peerDistances();
        if (!inside) {
          let best = Infinity,
            nearest;
          for (const i of campusIdx) {
            const a = anchors[i];
            if (!a || !meta[i].n) continue;
            const d = world.wallDistance(hero.p, i);
            if (d < best) {
              best = d;
              nearest = i;
            }
          }
          const circle = best > 9 && hero.p.x > -20 && hero.p.x < 98 && hero.p.z > 78 && hero.p.z < 213;
          put(
            'wNear',
            arrival
              ? comparisonName(meta[arrival.mi])
              : circle
                ? W('King’s College Circle', '国王学院圈')
                : best < 95
                  ? comparisonName(meta[nearest])
                  : W('St. George', '圣乔治校区'),
          );
        }
        lastRoster = time;
      }
    }
    if (photo) photoCamera(dt);
    if (focusRoom) detailCamera();
    renderer.render(inWorld(), camera);
    if (photo) savePhoto();
  }
  function report() {
    if (!stage) return { stage: 'map' };
    return {
      stage,
      connection,
      room: net?.code,
      latency: net?.latency,
      avatar: selected,
      voice: voice?.report(),
      slide: watchRoom ? { page: slide.page, counts: slide.counts, lines: activeStrokes().length } : null,
      dye: clothing,
      seat: selfSeat()?.index,
      firstPerson: rig.view.first,
      detail: focusRoom ? focusIndex : null,
      detailCount: focusRoom ? (focusRoom.views || venueViews[focusRoom.key]).length : 0,
      detailZoom: focusRoom ? detailZoom : null,
      venue: inside && world.roomAt(hero.p)?.venue ? world.roomAt(hero.p).key : null,
      weather: rig.weather,
      host: !!profile && profile.id === hostId,
      streetcar: inside ? null : Math.round(rig.tram),
      photo: !!photo,
      stamps: Array.from(stamps),
      rally,
      sound: !!ambience?.enabled,
      space,
      classroom: inside ? world.roomAt(hero.p)?.key || '' : '',
      floor: inside ? world.level : 0,
      name: profile?.name || nickname,
      ...roomPose(hero.p),
      camera: turnDelta(0, rig.view.yaw),
      motion: hero.motion,
      npcs: inside ? 0 : crowd.length,
      peers: [...peers.values()].map((v) => ({
        name: v.name,
        avatar: v.avatar,
        dye: v.badge,
        seat: v.seat?.index,
        following: !!v.following,
        ...roomPose(v.actor.p),
        motion: v.actor.motion,
        to: v.to,
      })),
      trip: trip
        ? {
            kind: trip.kind,
            paused: trip.paused,
            remaining: trip.route ? trip.route.distance - trip.metres : 0,
            to: trip.destination,
            next: trip.next?.action,
            zone: trip.request?.to,
            guide: trip.actor ? roomPose(trip.actor.p) : null,
          }
        : null,
      arrived: arrival?.room?.key || meta[arrival?.mi]?.id,
      open: world.open(hero.p.x, hero.p.z),
    };
  }
  on('walkBtn', () => enter());
  on('interiorsBtn', browseInteriors);
  return {
    enter,
    browseInteriors,
    restore,
    frame,
    resize,
    report,
    get active() {
      return !!stage;
    },
  };
})();
