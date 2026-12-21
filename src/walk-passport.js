// An in-memory scavenger walk. No player names or room codes in the souvenir.
// The relay verifies the selected stop and head count for every shared stamp.
const stops = teachingData.stops,
  stamps = new Set();
let rally = '',
  chosenStamp = '',
  lastStampUi = '';
const stampByKey = (key) => stops.find((s) => s.key === key);
function stampPoint(key) {
  const point = stampByKey(key)?.point;
  return point ? teachingPoint(point) : school.rooms.get(key)?.goal;
}
const sharedPassport = () => !!net && code !== 'PLAZA';
function stampShort(s) {
  const room = school.rooms.get(s.key);
  return room ? classroomName(room) : s.key === 'TRAM' ? '506' : W('Circle', '学院圈');
}
function stampName(s) {
  return (s.point ? '' : stampShort(s) + ' · ') + W(s.en, s.zh);
}
function atStamp(s, p) {
  if (s.point) return !zoneOf(p) && outdoor.distance(p, stampPoint(s.key)) <= 10;
  const room = school.rooms.get(s.key);
  return room?.space === zoneOf(p) && school.floors.get(room.space).roomAt(p) === room;
}
function routeStamp(s) {
  if (s.point) startRoute({ goal: stampPoint(s.key), title: stampName(s) });
  else guideRoom(s.key);
}
function seal(c, s, cx, cy, r, done) {
  c.save();
  c.translate(cx, cy);
  c.scale(r / 50, r / 50);
  c.rotate(done ? (stops.indexOf(s) % 2 ? -0.105 : 0.08) : 0);
  c.fillStyle = done ? s.ink : '#728393';
  c.strokeStyle = c.fillStyle;
  c.lineWidth = 1.9;
  c.lineCap = c.lineJoin = 'round';
  if (!done) c.setLineDash([2, 5]);
  for (const a of done ? [48, 43] : [46]) {
    c.beginPath();
    c.arc(0, 0, a, 0, 2 * Math.PI);
    c.stroke();
  }
  c.setLineDash([]);
  c.lineWidth = 2.8;
  c.save();
  c.translate(0, -6);
  c.stroke(new Path2D(seals[s.key]));
  c.restore();
  c.font = 'bold 11px system-ui';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(stampShort(s), 0, 27, 54);
  if (done)
    for (const a of [-1, 1]) {
      c.beginPath();
      c.arc(a * 34, -5, 2.1, 0, Math.PI * 2);
      c.fill();
    }
  c.restore();
}
function saveCard() {
  const board = document.createElement('canvas');
  board.width = 1600;
  board.height = 1050;
  const c = board.getContext('2d');
  c.fillStyle = '#faf8ee';
  c.fillRect(0, 0, 1600, 1050);
  c.fillStyle = '#112e4f';
  c.fillRect(0, 0, 1600, 197);
  c.fillStyle = '#c1e9dc';
  c.font = '650 25px system-ui';
  c.fillText('U OF T    /    ST. GEORGE                               CAMPUS WALK', 80, 68);
  c.fillStyle = '#fffdf5';
  c.font = 'bold 62px system-ui';
  c.fillText(W('Campus passport', '校园集章明信片'), 78, 147);
  c.textAlign = 'right';
  c.font = '650 47px system-ui';
  c.fillText(stamps.size + ' / ' + stops.length, 1510, 106);
  c.font = '500 24px system-ui';
  c.fillText(new Date().toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-CA', { dateStyle: 'long' }), 1510, 148);
  c.textAlign = 'center';
  stops.forEach((s, i) => {
    const x = 252 + (i % 4) * 366,
      y = 364 + Math.floor(i / 4) * 345;
    const done = stamps.has(s.key);
    seal(c, s, x, y, 121, done);
    c.fillStyle = done ? s.ink : '#677685';
    c.font = '650 25px system-ui';
    c.fillText(W(s.en, s.zh), x, y + 166, 338);
  });
  c.strokeStyle = '#92a39d';
  c.lineWidth = 2;
  c.setLineDash([8, 6]);
  c.beginPath();
  c.moveTo(60, 936);
  c.lineTo(1540, 936);
  c.stroke();
  c.fillStyle = '#153c53';
  c.textAlign = 'left';
  c.font = '550 24px system-ui';
  c.fillText(
    sharedPassport() ? W('Our walk together', '和朋友一起走过') : W('My campus walk', '我的校园漫游'),
    80,
    998,
  );
  c.textAlign = 'right';
  c.fillText('ST. GEORGE   /   VIRTUAL CAMPUS   •   TORONTO', 1520, 998);
  const link = document.createElement('a');
  link.href = board.toDataURL('image/png');
  link.download = 'Campus-passport-' + Date.now() + '.png';
  document.body.append(link);
  link.click();
  link.remove();
}
function forgetStamps() {
  rally = chosenStamp = lastStampUi = '';
  stamps.clear();
}
function drawPassport() {
  const here = stops.find((s) => atStamp(s, hero.p));
  const pick =
    stampByKey(chosenStamp) || stampByKey(rally) || here || stops.find((s) => !stamps.has(s.key)) || stops[0];
  chosenStamp = pick.key;
  put('wStampScore', stamps.size + ' / ' + stops.length);
  put(
    'wStampNote',
    sharedPassport()
      ? W(
          'Bring a friend to the same stop. Your room shares the stamps until everyone leaves.',
          '和至少一位朋友到达同一站，一人盖章，全房共享。所有人离开后清空。',
        )
      : W(
          'Walk to each stop and stamp your card. This personal card lasts for this visit.',
          '前往每一站盖章。本次漫游结束时清空个人进度。',
        ),
  );
  const list = $('#wStamps');
  list.replaceChildren();
  for (const s of stops) {
    const done = stamps.has(s.key);
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.stop = s.key;
    b.setAttribute('aria-pressed', String(pick === s));
    b.classList.toggle('done', done);
    b.classList.toggle('rally', rally === s.key);
    b.title =
      stampName(s) +
      (done ? W(' · stamped', ' · 已盖章') : '') +
      (rally === s.key ? W(' · meet here', ' · 集合点') : '');
    b.setAttribute('aria-label', b.title);
    const icon = document.createElement('canvas');
    icon.width = icon.height = 216;
    seal(icon.getContext('2d'), s, 108, 108, 99, done);
    b.append(icon);
    b.onclick = () => {
      chosenStamp = s.key;
      drawPassport();
      b.parentElement || list.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
    };
    list.append(b);
  }
  $('#wCard').disabled = !stamps.size;
  lastStampUi = '';
  stampControls();
}
function stampControls() {
  if ($('#wPassportSheet').hidden) return;
  const s = stampByKey(chosenStamp);
  if (!s) return;
  const here = atStamp(s, hero.p);
  const present = (here ? 1 : 0) + Array.from(peers.values()).filter((p) => atStamp(s, p.target)).length;
  const team = sharedPassport(),
    done = stamps.has(s.key);
  const isRally = rally === s.key,
    online = net?.online;
  const key = [s.key, here, done, present, isRally, online].join('-');
  if (lastStampUi === key) return;
  lastStampUi = key;
  put('wStampName', stampName(s));
  const need = team && (present < 2 || !online);
  const action = $('#wStampButton');
  action.disabled = here && (done || need);
  put('wStampButton', !here ? W('Guide me', '带我去') : done ? W('Stamped', '已盖章') : W('Stamp', '盖章'));
  put(
    'wStampHint',
    (isRally ? W('Rally point · ', '集合点 · ') : '') +
      (team && !online
        ? W('Reconnect to sync stamps', '重新连接后同步')
        : team
          ? present +
            W(' here', ' 人已到') +
            (here && !done && need ? W(' · waiting for a friend', ' · 等待同伴') : '')
          : done
            ? W('Stamped', '已盖章')
            : here
              ? W('Here now', '已到达')
              : W('Unvisited', '待打卡')),
  );
  $('#wRally').hidden = !team || !online || isRally;
  action.onclick = () => {
    if (!atStamp(s, hero.p)) {
      routeStamp(s);
      return;
    }
    if (team) {
      net.move(hero.p, performance.now(), true);
      net.send({ type: 'stamp', to: s.key });
    } else {
      stamps.add(s.key);
      stamped(s);
    }
  };
  $('#wRally').onclick = () => net?.send({ type: 'rally', to: s.key });
}
function stamped(s) {
  ambience?.bell(784);
  if (rally === s.key) rally = '';
  if (!$('#wPassportSheet').hidden) drawPassport();
  hero.wave('Cheer');
  message(
    stamps.size === stops.length
      ? W('Passport complete! Save your postcard.', '八枚印章集齐！可以保存打卡明信片了。')
      : W('Stamped • ', '已盖章 · ') + stampShort(s) + '   ' + stamps.size + ' / ' + stops.length,
    3400,
  );
}
function passportEvent(m, peer) {
  if (m.type === 'welcome') {
    if (m.serverTime) serverDelta = m.serverTime - Date.now();
    if (!sharedPassport()) return;
    stamps.clear();
    for (const k of m.stamps || []) if (stampByKey(k)) stamps.add(k);
    rally = m.rally || '';
    if (!$('#wPassportSheet').hidden) drawPassport();
  } else if (m.type === 'passport') {
    for (const k of m.stamps || []) if (stampByKey(k)) stamps.add(k);
    const s = stampByKey(m.to);
    if (s) stamped(s);
  } else if (m.type === 'rally') {
    const s = stampByKey(m.to);
    if (!s || muted.has(m.id)) return;
    rally = s.key;
    if (!$('#wPassportSheet').hidden) drawPassport();
    const call = (peer?.name || W('You', '你')) + W(' set a meeting point • ', ' 约大家去 ') + stampName(s);
    noticeLine(call);
    const go = document.createElement('button');
    go.className = 'w-go-rally';
    go.type = 'button';
    go.textContent = W('Guide me', '带我去');
    go.onclick = () => routeStamp(s);
    $('#wLog').lastElementChild?.append(go);
    if (peer) message(call + W(' · Open Passport or Chat to go', ' · 在集章或聊天里点“带我去”'), 4400);
  } else if (m.type === 'missing') {
    message(W('Wait for one more friend at this stop.', '再等一位同伴到达这一站。'));
  }
}
function bindPassport() {
  on('wPassport', () => {
    chosenStamp = '';
    toggleSheet('wPassportSheet');
  });
  on('wCard', saveCard);
}
let serverDelta = 0;
