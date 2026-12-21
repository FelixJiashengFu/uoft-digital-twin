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
    hero = cast.actor(selected, 'local', '');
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
    clearInput();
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
    if (pending >= 0)
      put('wSubtitle', W('Your guide will take you to ', '向导将带你前往') + comparisonName(meta[pending]));
    choose(mode);
    setSkin(selected);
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
  async function enter(mi = -1) {
    if (stage || opening) return;
    savedFocus = document.activeElement;
    const id = ++generation;
    opening = id;
    pending = meta[mi]?.cp && anchors[mi] ? mi : -1;
    $('#walkBtn').setAttribute('aria-busy', 'true');
    try {
      cast = await loadCampusCast();
      if (id !== generation) return;
      world ??= createWalkWorld(D);
      drawMap ??= walkRadar(D);
      rig = enterWalkScene(world);
      $('#walkBtn').setAttribute('aria-pressed', 'true');
      root.hidden = false;
      app.classList.add('walking');
      lobby();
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
    root.hidden = true;
    root.replaceChildren();
    app.classList.remove('walking', 'walk-lobby');
    $('#walkBtn').setAttribute('aria-pressed', 'false');
    canvas.setAttribute('aria-label', tr('canvasAria'));
    rig?.leave();
    rig = null;
    if (location.hash.startsWith('#room=') || new URLSearchParams(location.search).has('walk')) {
      const url = new URL(location.href);
      url.hash = '';
      url.searchParams.delete('walk');
      url.searchParams.delete('to');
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
    hero = cast.actor(selected, 'local', '');
    Object.assign(hero.p, world.spawn, { yaw: -0.16, speed: 0 });
    Object.assign(rig.view, { yaw: -0.16, pitch: 0.255, zoom: 4.7 });
    lastMap = lastRoster = crewTick = turnHold = 0;
    bindGame();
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
        () => ({ name: nickname, avatar: selected, ...roomPose(hero.p) }),
        packet,
        updateConnection,
      );
      updateConnection('connecting');
    } else {
      updateConnection('solo');
      if (pending >= 0) guideTo(pending);
    }
    primeCrowd();
    hintTimer = setTimeout(() => {
      $('#wHints')?.classList.add('gone');
    }, 11000);
  }
  function restore() {
    const q = new URLSearchParams(location.search);
    if (q.get('walk') === '1' || invited) enter(meta.findIndex((m) => m.id === q.get('to')));
  }
  function toggleSheet(id) {
    const next = id && byId(id).hidden;
    for (const el of root.querySelectorAll('.w-sheet')) el.hidden = true;
    if (!next) {
      canvas.focus({ preventScroll: true });
      return;
    }
    clearInput();
    show(id);
    if (id === 'wAtlas') {
      atlas ??= walkAtlas(
        drawMap.base,
        world,
        peers,
        hero.p,
        (pick) => {
          if (pick.mi !== undefined) guideTo(pick.mi);
          else {
            toggleSheet();
            walkTo(pick.goal);
          }
        },
        () => toggleSheet('wPlaces'),
      );
      atlas.reset();
      atlas.draw(trip?.route);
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
      if (trip?.kind === 'peer') stopTrip();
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
    const actor = cast.actor(player.avatar, 'peer', player.name);
    const pos = world.nearest(player, 5) || world.spawn;
    Object.assign(actor.p, player, pos);
    const target = { ...actor.p };
    const peer = { ...player, actor, target, updated: performance.now() };
    peers.set(player.id, peer);
    actor.tag.addEventListener('click', () => toggleSheet('wRoster'));
  }
  function beside(peer) {
    const p = peer.target;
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
        world.open(point.x, point.z) &&
        world.visible(point, p) &&
        ![...peers.values()].some((v) => world.distance(point, v.actor.p) < 0.85)
      )
        return point;
    }
    return world.nearest(p, 3) || { x: p.x, z: p.z };
  }
  function meet(peer) {
    stopTrip();
    const pos = beside(peer);
    const next = { ...pos, speed: 0, yaw: facePoint(pos, peer.target) };
    if (net?.send({ type: 'meet', id: peer.id, ...roomPose(next) })) {
      aimAt = { id: peer.id, at: performance.now() };
    }
  }
  function packet(m) {
    if (stage !== 'game') return;
    const peer = peers.get(m.id);
    switch (m.type) {
      case 'welcome': {
        profile = m.you;
        for (const player of m.others) addPeer(player);
        updateConnection('online');
        if (!reconnect) noticeLine(profile.name + W(' joined', ' 已加入'), true);
        if (reconnect) message(W('Reconnected', '已重新连接'));
        else if (code !== 'PLAZA')
          message(W('Room ', '房间 ') + code + W(' · Invite friends above', ' · 点右上角邀请朋友'), 4400);
        if (firstJoin && m.others.length && pending < 0) {
          const friend = peers.get(m.others[0].id);
          if (code !== 'PLAZA' || world.distance(friend.actor.p, hero.p) < 3) meet(friend);
        }
        if (pending >= 0) guideTo(pending);
        else if (trip?.mi >= 0) net.send({ type: 'route', to: meta[trip.mi].id });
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
            stopTrip();
            message(W('Your friend left the room.', '同伴已离开房间。'));
          }
          peer.actor.remove();
          peers.delete(m.id);
          noticeLine(peer.name + W(' left', ' 已离开'));
          updateConnection('online');
        }
        break;
      case 'correct': {
        const pos = world.nearest(m, 5);
        if (pos) {
          stopTrip();
          Object.assign(hero.p, pos, { speed: 0 });
        }
        break;
      }
      case 'miss':
        aimAt = null;
        message(W('Your friend moved. Try meeting again.', '同伴已经走远，请重新集合。'));
        break;
      case 'meet':
      case 'move':
        if (m.type === 'meet' && m.id === profile?.id) {
          const friend = peers.get(aimAt?.id);
          Object.assign(hero.p, { x: m.x, z: m.z, yaw: m.yaw, speed: 0 });
          rig.view.yaw = friend ? facePoint(hero.p, friend.target) + 0.46 : m.yaw;
          aimAt = null;
        } else if (peer) {
          const pos = world.nearest(m, 4);
          if (!pos) break;
          Object.assign(peer.target, pos, { speed: m.speed, yaw: m.yaw });
          peer.guide = m.guide;
          peer.updated = performance.now();
          if (m.type === 'meet' || world.distance(peer.actor.p, pos) > 10) Object.assign(peer.actor.p, peer.target);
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
        line(sender.name, m.text, m.id === profile?.id);
        (peer?.actor || hero).say(m.text);
        break;
      }
      case 'route':
        if (peer) {
          const mi = meta.findIndex((v) => v.id === m.arrived && v.cp);
          if (
            trip?.peer === peer &&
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
          const place = meta.find((v) => v.id === m.to && v.cp);
          if (place && !muted.has(m.id)) noticeLine(peer.name + ' → ' + comparisonName(place));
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
    if (!net?.send({ type: 'chat', text: text.trim().slice(0, 180) })) {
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
    $('#wReconnect').hidden = solo || online || connection === 'connecting';
    result.replaceChildren();
    const items = [profile || { name: nickname, avatar: selected }, ...peers.values()];
    items.forEach((item, i) => {
      const self = i === 0;
      const row = document.createElement('div');
      row.className = 'w-person';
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
        action(muted.has(item.id) ? W('Unmute', '取消屏蔽') : W('Mute', '屏蔽'), () => {
          if (muted.has(item.id)) muted.delete(item.id);
          else {
            muted.add(item.id);
            item.actor.say('', 0);
          }
          roster();
        });
        const target = meta.findIndex((v) => v.id === item.to && v.cp);
        if (target >= 0) action('→ ' + comparisonName(meta[target]), () => guideTo(target));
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
      el.textContent = peer ? Math.round(world.distance(hero.p, peer.actor.p)) + ' m' : '';
    }
  }
  function results() {
    const q = destinationQuery($('#wFind').value);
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
    const list = campusIdx
      .filter((i) => anchors[i])
      .map((i) => {
        const m = meta[i],
          name = comparisonName(m);
        const keys = normalizeSearch(
          [m.n, m.z, m.a, m.id, m.lm?.al, name, roomCodes[m.id], campusAliases[m.id]].join(' '),
        );
        const rank = suggested.indexOf(m.n);
        return {
          i,
          m,
          name,
          keys,
          rank: rank >= 0 ? rank : m.n ? 20 : m.a ? 40 : 60,
          dist: world.wallDistance(hero.p, i),
        };
      })
      .filter((row) => !q || q.split(' ').every((k) => row.keys.includes(k)));
    list.sort((a, b) => a.rank - b.rank || a.dist - b.dist);
    const out = $('#wResults');
    out.replaceChildren();
    if (!list.length) {
      out.textContent = W('No match. Try “Robarts” or “Lash”.', '没有匹配结果。试试“化学”或“Robarts”。');
      return;
    }
    for (const { i, m, name, dist } of list) {
      const button = document.createElement('button');
      const small =
        (roomCodes[m.id] ? roomCodes[m.id] + ' · ' : '') +
        (lang === 'zh' && m.n && m.n !== name ? m.n : m.a || m.id);
      button.type = 'button';
      button.dataset.place = m.id;
      button.innerHTML = `<div><b>${esc(name)}</b><small>${esc(small)}</small></div><span>~${Math.round(dist)} m</span>${icon('next')}`;
      button.onclick = () => guideTo(i);
      out.append(button);
    }
    out.scrollTop = 0;
  }
  function resetArrival() {
    arrival?.actor.remove();
    arrival = null;
  }
  function stopTrip(completed = false) {
    resetArrival();
    if (!trip) return;
    trip.dispose?.();
    trip.actor?.remove();
    if (trip.mi >= 0) net?.send({ type: 'route', to: '', arrived: completed === true });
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
    if (!value && trip.manual && trip.mi >= 0) {
      guideTo(trip.mi);
      return;
    }
    trip.paused = value;
    const el = $('#wPause');
    const label = value ? W('Continue', '继续') : W('Pause', '暂停');
    el.setAttribute('aria-label', label);
    el.title = label;
    el.innerHTML = icon(value ? 'play' : 'pause');
    if (value) {
      hero.p.speed = 0;
      if (trip.actor) {
        trip.actor.p.speed = 0;
        trip.actor.p.yaw = facePoint(trip.actor.p, hero.p);
      }
    }
  }
  function guideTo(mi) {
    if (!meta[mi]?.cp || !anchors[mi]) return;
    pending = -1;
    const goal = world.approach(hero.p, mi, anchors[mi]);
    const route = world.route(hero.p, goal);
    if (!route) {
      message(W('No outdoor route from here.', '这里没有可走的室外路线。'));
      return;
    }
    stopTrip();
    const actor = cast.actor(4, 'guide', W('Guide', '校园向导'));
    trip = { kind: 'guide', route, actor, mi, metres: 0, dispose: walkTrail(route) };
    const title = comparisonName(meta[mi]);
    showTrip(title, 4);
    net?.send({ type: 'route', to: meta[mi].id });
    const lead = route.at(Math.min(3.5, route.distance));
    Object.assign(actor.p, lead, { yaw: facePoint(hero.p, lead), speed: 0 });
    actor.say(W('This way!', '跟我来！'), 2300);
    turnHold = 0;
    if (route.distance < 0.6) arrived();
  }
  function arriveNear(centre, p) {
    const angle = facePoint(p, centre);
    for (const a of [angle - 0.67, angle + 0.67, angle, angle - 1.57, angle + 1.57]) {
      const q = { x: p.x + 1.85 * Math.sin(a), z: p.z - 1.85 * Math.cos(a) };
      if (world.visible(p, q)) return q;
    }
    return p;
  }
  function arrived() {
    const { actor, mi } = trip;
    trip.actor = null;
    stopTrip(true);
    if (!actor) return;
    const target = anchors[mi];
    const at = arriveNear(target, hero.p);
    Object.assign(actor.p, at, { yaw: facePoint(at, hero.p), speed: 0 });
    actor.say(W('Here we are!', '我们到了！'), 3600);
    actor.wave();
    arrival = { actor, until: performance.now() + 7600, mi };
    hero.p.yaw = facePoint(hero.p, target);
    turnHold = 0;
    message(W('Arrived near ', '已到达 ') + comparisonName(meta[mi]) + W('', ' 附近'), 5900);
  }
  function walkTo(point) {
    const goal = world.nearest(point, 3);
    if (!goal) return;
    const route = world.route(hero.p, goal);
    if (!route || route.distance < 0.4) return;
    stopTrip();
    trip = { kind: 'tap', route, metres: 0, dispose: walkTrail(route) };
    showTrip(W('Walk here', '走到此处'), selected);
    turnHold = 0;
  }
  function followFriend(peer) {
    stopTrip();
    trip = { kind: 'peer', peer, nextPlan: 0, metres: 0 };
    turnHold = 0;
    showTrip(W('Following ', '正在跟随 ') + peer.name, peer.avatar);
    if (world.distance(hero.p, peer.actor.p) > 65)
      message(
        W(
          'Walking to your friend. Use Meet for an instant reunion.',
          '正在走向同伴。也可在玩家列表点“去身边”直接集合。',
        ),
        4200,
      );
  }
  function autoMove(dt) {
    const p = hero.p;
    let speed = running || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.9 : 2.24;
    if (trip.kind === 'peer') {
      const q = trip.peer.actor.p;
      const gap = world.distance(p, q);
      const aim = trip.peer.guide;
      const destination = trip.peer.to && meta.find((v) => v.id === trip.peer.to && v.cp);
      const subtitle = destination ? ' · ' + comparisonName(destination) : '';
      put('wMetres', trip.paused ? W('Paused', '已暂停') : Math.round(gap) + ' m' + subtitle);
      if (aim && destination && world.open(aim.x, aim.z)) {
        if (!trip.actor) {
          trip.actor = cast.actor(4, 'guide', W('Guide', '校园向导'));
          Object.assign(trip.actor.p, aim);
        }
        const g = trip.actor.p;
        const f = 1 - Math.exp(-dt * 13);
        const next = { x: g.x + (aim.x - g.x) * f, z: g.z + (aim.z - g.z) * f };
        Object.assign(g, world.visible(g, next) ? next : aim, {
          speed: now - trip.peer.updated > 520 ? 0 : aim.speed,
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
      if (gap < 1.84 && world.visible(p, q)) {
        p.speed = 0;
        if (gap > 0.4) p.yaw = facePoint(p, q);
        return;
      }
      if (!trip.route || now >= trip.nextPlan || trip.metres >= trip.route.distance) {
        trip.nextPlan = now + (gap > 45 ? 1400 : 380);
        trip.route = world.visible(p, q) ? world.itinerary([{ ...p }, { ...q }]) : world.route(p, q);
        trip.metres = 0;
      }
      if (!trip.route) {
        p.speed = 0;
        return;
      }
      speed = clamp((gap - 1.52) * 1.64 + q.speed * 0.64, 0.55, 5.35);
    } else {
      put(
        'wMetres',
        (trip.paused ? W('Paused • ', '已暂停 · ') : W('Remaining • ', '还剩 ')) +
          Math.ceil(trip.route.distance - trip.metres) +
          ' m',
      );
      if (trip.paused) {
        p.speed = 0;
        return;
      }
    }
    const { route, actor } = trip;
    trip.metres = Math.min(route.distance, trip.metres + dt * speed);
    const d = trip.metres;
    const here = route.at(d),
      ahead = route.at(d + 1.1);
    p.speed = speed;
    if (world.distance(here, ahead) > 0.02) p.yaw = facePoint(here, ahead);
    Object.assign(p, here);
    if (actor && trip.kind === 'guide') {
      const lead = Math.min(route.distance, d + 3.5);
      const spot = route.at(lead);
      Object.assign(actor.p, spot, {
        speed: lead < route.distance ? speed : 0,
        yaw: lead < route.distance ? facePoint(spot, route.at(lead + 0.85)) : facePoint(spot, p),
      });
      if (route.distance - d < 2.3) {
        const side = arriveNear(anchors[trip.mi], route.at(route.distance));
        const f = smooth(0, 2.3, 2.3 - route.distance + d);
        actor.p.x += (side.x - actor.p.x) * f;
        actor.p.z += (side.z - actor.p.z) * f;
        actor.p.yaw = facePoint(actor.p, p);
      }
    }
    if (d >= route.distance && trip.kind !== 'peer') arrived();
  }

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
    const seeds = nearby.filter((q) => world.distance(q, p) > 6);
    if (seeds.length < 2) return;
    for (let i = 0; i < 5; i++) {
      const start =
        i === 0
          ? world.nearest({ x: p.x + Math.sin(rig.view.yaw) * 11, z: p.z - Math.cos(rig.view.yaw) * 11 }, 4)
          : seeds[Math.min(seeds.length - 1, Math.floor(i * 0.127 * seeds.length))];
      if (!start) continue;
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
    on('wExit', leave);
    on('wDestination', () => toggleSheet('wPlaces'));
    on('wRadar', () => toggleSheet('wAtlas'));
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
        $('#wResults button')?.click();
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
      bottom.set(p.x, 0.26, p.z);
      top.set(p.x, 1.64, p.z);
      const d = ray.origin.distanceToSquared(top);
      if (d < closest && d < 36 * 36 && ray.distanceSqToSegment(bottom, top) < 0.36 * 0.36) {
        closest = d;
        action = fn;
      }
    }
    for (const person of crowd) hitPerson(person.actor, () => askStudent(person));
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
    if (stage === 'lobby') hero.p.yaw -= dx * 0.011;
    else {
      rig.view.yaw += dx * 0.0062;
      rig.view.pitch = clamp(rig.view.pitch + dy * 0.004, 0.035, 1.07);
      turnHold = performance.now() + 2900;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!stage || drag?.id !== e.pointerId) return;
    if (stage === 'game' && !drag.moved && e.button === 0) tap(e);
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
    if (!stage || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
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
    } else if (!e.repeat && e.code === 'KeyG') greet();
    else if (!e.repeat && e.code === 'KeyM') toggleSheet('wAtlas');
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
    if (aimAt && now - aimAt.at < 2100) {
      p.speed = 0;
      return;
    }
    aimAt = null;
    if (mag > 0.08) {
      if (trip?.kind === 'guide') {
        if (!trip.paused) pause(true);
        trip.manual = true;
      } else if (trip) stopTrip();
      const speed = running || keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.9 : 2.24;
      p.yaw = view.yaw + Math.atan2(x, z);
      const d = dt * speed * Math.min(1, mag);
      const x0 = p.x,
        z0 = p.z;
      world.move(p, d * Math.sin(p.yaw), -d * Math.cos(p.yaw));
      p.speed = dt ? Math.min(speed, Math.hypot(p.x - x0, p.z - z0) / dt) : 0;
    } else if (trip) autoMove(dt);
    else p.speed = 0;
    if (!drag && turnHold < now && ((trip && !trip.paused) || (arrival && p.speed === 0))) {
      const look = trip?.route ? trip.route.at(trip.metres + 4) : null;
      // Frame the leader over one shoulder instead of directly behind the head.
      const offset = trip?.kind === 'tap' ? 0 : arrival ? 0.48 : 0.35;
      const yaw = (look && world.distance(p, look) > 0.3 ? facePoint(p, look) : p.yaw) + offset;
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
      const smoothing = 1 - Math.exp(-dt * 13);
      const pos = { x: p.x + (q.x - p.x) * smoothing, z: p.z + (q.z - p.z) * smoothing };
      if (world.visible(p, pos)) Object.assign(p, pos);
      else if (world.open(q.x, q.z)) Object.assign(p, { x: q.x, z: q.z });
      p.yaw = q.yaw;
      p.speed = now - peer.updated > 520 ? 0 : q.speed;
      a.update(dt, now, hero.p, world.distance(hero.p, p) < 36 && world.sight(p, hero.p));
    }
  }
  function frame(dt, time) {
    now = time;
    if (!hero) return;
    if (stage === 'game') step(dt);
    rig.follow(hero.p, stage === 'lobby', dt);
    hero.update(dt, time, hero.p, stage === 'game' && hero.speaking);
    if (stage === 'game') {
      updatePeers(dt);
      tickCrowd(dt);
      const guide = trip?.actor || arrival?.actor;
      if (guide) guide.update(dt, time, hero.p, world.sight(hero.p, guide.p));
      if (time - lastMap > 88) {
        drawMap($('#wPlan'), hero.p, rig.view.yaw, peers, trip?.route, guide);
        if (atlas && !$('#wAtlas').hidden) atlas.draw(trip?.route);
        lastMap = time;
      }
      if (time - lastRoster > 450) {
        if (!$('#wRoster').hidden) peerDistances();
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
        lastRoster = time;
      }
    }
    renderer.render(scene, camera);
  }
  function report() {
    if (!stage) return { stage: 'map' };
    return {
      stage,
      connection,
      room: net?.code,
      avatar: selected,
      name: profile?.name || nickname,
      ...roomPose(hero.p),
      camera: turnDelta(0, rig.view.yaw),
      motion: hero.motion,
      npcs: crowd.length,
      peers: [...peers.values()].map((v) => ({
        name: v.name,
        avatar: v.avatar,
        ...roomPose(v.actor.p),
        motion: v.actor.motion,
        to: v.to,
      })),
      trip: trip
        ? {
            kind: trip.kind,
            paused: trip.paused,
            remaining: trip.route?.distance - trip.metres,
            to: meta[trip.mi]?.id,
            guide: trip.actor ? roomPose(trip.actor.p) : null,
          }
        : null,
      arrived: meta[arrival?.mi]?.id,
      open: world.open(hero.p.x, hero.p.z),
    };
  }
  on('walkBtn', () => enter());
  return {
    enter,
    restore,
    frame,
    resize,
    report,
    get active() {
      return !!stage;
    },
  };
})();
