// Static controls only. Every player-supplied name and message is inserted
// with textContent. The game's views are scoped to #walk.
const wt = (en, zh) => (lang === 'zh' ? zh : en);
Object.assign(icons, {
  people:
    'M14 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM16 4a3.5 3.5 0 0 1 0 6.9M17 14c3 0 5 2 5 5v1',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  chat: 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM7 9h10M7 13h6',
  send: 'm21 3-7 18-4-7-7-4zM10 14 21 3',
  wave: 'M8 11 5 5a1.4 1.4 0 0 1 2.6-1.1L11 10 8.6 3a1.4 1.4 0 1 1 2.7-.8l2.5 7.1-1-5.4a1.4 1.4 0 1 1 2.7-.6l1.7 9 1.9-3a1.6 1.6 0 0 1 2.8 1.6l-3.5 7.4a7 7 0 0 1-10.7 2L2 13a1.55 1.55 0 0 1 2.3-2l3.5 3.8M2 3l-1 3M20 2l2 3',
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  pause: 'M8 5v14M16 5v14',
  run: 'M15 4a2 2 0 1 0 0-.01M5 10l3-3h5l3 5 5 1M12 7l-3 8-5 1m5-1 6 1 2 6M3 20h4',
  focus: 'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  check: 'm4 12 5 5L20 6',
  key: 'M13 10a5 5 0 1 1 3 3l-4 4H8v4H3v-5zM17 7h.01',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5zm6-2v16m6-14v16',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
});
function walkMarkup() {
  const button = (id, key, title, show = false) =>
    `<button type="button" id="${id}" aria-label="${title}" title="${title}">${icon(key)}${show ? `<span>${title}</span>` : ''}</button>`;
  const close = (title = tr('close')) =>
    `<button class="w-close" type="button" data-dismiss aria-label="${title}">${icon('close')}</button>`;
  const map = wt('Back to map', '返回地图'),
    wave = wt('Wave', '挥手'),
    invite = wt('Invite', '邀请');
  const name = wt('Your nickname', '你的昵称'),
    chat = wt('Room chat', '房间聊天');
  const place = wt('Where to?', '想去哪栋楼？'),
    room = wt('Walk together', '一起走');
  const online = location.protocol !== 'file:' && (walkLocal || location.origin === new URL(walkPublicURL).origin);
  return `
    <div id="walkTags"></div>
    <div id="wLobby">
      <div class="w-corner">${button('wMap', 'back', map, true)}<button type="button" id="wLanguage">${tr('langBtn')}</button></div>
      <div id="wStage" aria-hidden="true"><span class="w-line"></span><b>ST. GEORGE</b><span class="w-line"></span></div>
      <form id="wJoin" class="w-paper" aria-label="${room}">
        <div class="w-campus">${icon('people')} U OF T <i></i> ST. GEORGE</div>
        <h2>${room}</h2>
        <p id="wSubtitle">${wt('Choose a look and meet on campus.', '选一个角色，去校园里和朋友碰面。')}</p>
        <div id="wSkins" role="group" aria-label="${wt('Choose your avatar', '选择角色')}">
          ${castNames
            .slice(0, 4)
            .map(
              (n, i) =>
                `<button type="button" data-skin="${i}" aria-pressed="false"><span><img src="${walkPortraits[i]}" alt=""></span><strong>${n}</strong></button>`,
            )
            .join('')}
        </div>
        <label class="w-field"><span>${name}</span><input id="wName" dir="auto" maxlength="18" autocomplete="off" placeholder="${name}" required></label>
        ${
          online
            ? `<div id="wChoice" role="group" aria-label="${wt('Choose a room', '选择房间')}">
          <button data-type="public" type="button">${wt('Plaza', '公共广场')}</button>
          <button data-type="create" type="button">${wt('Create room', '创建房间')}</button>
          <button data-type="code" type="button">${wt('Join by code', '输入房间码')}</button>
        </div>
        <input type="text" id="wCode" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" hidden aria-label="${wt('Room code', '房间码')}" placeholder="${wt('10-character room code', '10 位房间码')}">
        <p id="wNote"></p>
        <button id="wConnect" class="w-primary" type="submit"><span></span>${icon('next')}</button>`
            : `<a class="w-primary" href="${walkPublicURL}?walk=1&lang=${lang}">${wt('Open online multiplayer', '打开在线联机版')}${icon('next')}</a>`
        }
        <button type="button" id="wSolo">${wt('Walk solo', '单人漫游')}</button>
      </form>
    </div>
    <div id="wGame" hidden>
      <button type="button" id="wRadar" aria-label="${wt('Expand campus map', '展开校园地图')}" title="${wt('Campus map (M)', '校园地图 (M)')}"><canvas id="wPlan" width="320" height="320"></canvas><b>N</b></button>
      <div id="wNear"></div>
      <div id="wTop">
        <button id="wDestination" type="button">${icon('pin')}<span>${place}</span>${icon('search')}</button>
        <div id="wTrip" hidden>
          <img id="wLeader" alt=""><div><b id="wTarget"></b><small id="wMetres"></small></div>
          ${button('wPause', 'pause', wt('Pause', '暂停'))}
          ${button('wStop', 'close', wt('Stop following', '结束跟随'))}
        </div>
      </div>
      <div id="wActions">
        <button id="wRoom" type="button" aria-label="${room}"><i></i>${icon('people')}<span></span></button>
        ${button('wInvite', 'link', invite, true)}
        ${button('wExit', 'map', map)}
      </div>
      <div id="wHints"><kbd>WASD</kbd> ${wt('Move', '移动')}<kbd>Shift</kbd> ${wt('Run', '跑步')}<span></span>${wt('Drag to look • Tap to walk', '拖动转向 · 点地面行走')}</div>
      <div id="wStick"><span></span></div>
      <div id="wSocial">
        <div id="wRecent" aria-hidden="true"></div>
        <button type="button" id="wTalk">${icon('chat')}<span>${chat}</span><kbd>Enter</kbd><i hidden></i></button>
      </div>
      <div id="wMoves">
        ${button('wHelp', 'help', wt('Controls', '操作说明'))}
        ${button('wReset', 'focus', wt('Face forward', '视角回正'))}
        ${button('wWave', 'wave', wave, true)}
        ${button('wRun', 'run', wt('Run', '跑步'))}
      </div>
      <aside class="w-sheet w-paper" id="wAtlas" hidden>
        <div class="w-heading"><h3>${wt('Campus map', '校园地图')}</h3>
          <div>${button('wMapSearch', 'search', wt('Find a building', '找教学楼'), true)}${close()}</div>
        </div>
        <div id="wAtlasView">
          <canvas id="wChart" role="img" aria-label="${wt('North-up map with buildings, route and people', '北向上地图，显示建筑、路线和玩家')}"></canvas>
          <div id="wZoom">${button('wCentre', 'focus', wt('Centre on me', '定位到我'))}${button('wPlus', 'plus', tr('zoomIn'))}${button('wMinus', 'minus', tr('zoomOut'))}</div>
        </div>
        <div id="wAtlasChoice"><div><b id="wMapName"></b><small id="wMapNote"></small></div><button type="button" class="w-primary" id="wMapGo" hidden></button></div>
      </aside>
      <aside class="w-sheet w-paper" id="wPlaces" hidden>
        <div class="w-heading"><h3>${wt('Campus guide', '校园向导')}</h3>${close()}</div>
        <label class="w-filter">${icon('search')}<input type="search" id="wFind" autocomplete="off" aria-label="${place}" placeholder="${wt('Try “LM 162” or “Robarts”', '试试“带我去化学楼”或“LM 162”')}"></label>
        <div id="wResults"></div>
        <p class="w-fine">${wt('Walk to an outdoor stop near the building. Entrances and real-world access are unverified.', '向导会带你走到楼外附近。未核实真实入口和通行条件。')}</p>
      </aside>
      <aside class="w-sheet w-paper" id="wRoster" hidden>
        <div class="w-heading"><h3>${wt('People here', '同行玩家')}</h3>${close()}</div>
        <div id="wRoomId"></div>
        <div id="wMembers"></div>
        <button id="wReconnect" type="button" class="w-primary" hidden>${wt('Reconnect', '重新连接')}</button>
        <button id="wCopy" type="button" class="w-primary">${icon('link')}${wt('Copy invite link', '复制邀请链接')}</button>
        <input id="wInviteLink" readonly hidden aria-label="${wt('Invite link', '邀请链接')}">
        <button type="button" id="wChange">${wt('Change room or avatar', '换房间或角色')}</button>
      </aside>
      <aside class="w-sheet w-paper" id="wChat" hidden>
        <div class="w-heading"><h3>${chat}</h3>${close()}</div>
        <p class="w-fine" id="wChatNote">${wt('Visible to everyone here. No chat history for new arrivals.', '房间里的人都能看到。新入场的人看不到之前的消息。')}</p>
        <div id="wLog" role="log" aria-live="polite" aria-relevant="additions"></div>
        <div id="wQuick">${[wt('Hi!', '你好！'), wt('Follow me', '跟我走'), wt('Wait for me!', '等等我！')].map((t) => `<button type="button" data-phrase="${t}">${t}</button>`).join('')}</div>
        <form id="wWrite"><input id="wMessage" maxlength="180" dir="auto" autocomplete="off" aria-label="${chat}" placeholder="${wt('Say hello…', '聊点什么…')}"><button type="submit" aria-label="${wt('Send', '发送')}">${icon('send')}</button></form>
      </aside>
      <aside class="w-sheet w-paper" id="wManual" hidden>
        <div class="w-heading"><h3>${wt('Controls', '操作说明')}</h3>${close()}</div>
        <dl>
          <dt>W A S D / ↑ ← ↓ →</dt><dd>${wt('Move or use the thumbstick. Tap open ground to walk.', '移动，也可以用摇杆或点击地面行走。')}</dd>
          <dt>Q / E</dt><dd>${wt('Turn the view, or drag to look around. Scroll to zoom.', '转动视角，也可以拖动画面。滚轮可缩放。')}</dd>
          <dt>M</dt><dd>${wt('Open the map, then select a building or meeting point.', '展开小地图，选择一栋楼或一个集合点。')}</dd>
          <dt>Shift / G / Enter</dt><dd>${wt('Run, wave, or chat. Wave near a student for a greeting.', '跑步、挥手、聊天。靠近校园路人挥手，他们也会回应。')}</dd>
          <dt>${wt('Campus guide', '校园向导')}</dt><dd>${wt('Tap an NPC to ask directions, search by building code or tap a facade. Move manually to take over.', '点 NPC 问路、按楼号搜索，或点楼体选目的地。自己移动即可接管方向。')}</dd>
          <dt>${room}</dt><dd>${wt('Open People to meet or follow a friend. Dots on the map show their direction.', '点在线人数，去朋友身边或跟随对方。小地图上的紫色圆点表示队友方向。')}</dd>
        </dl>
        <p class="w-fine">${wt('Shared scene • October afternoon. Students labelled NPC are simulated.', '统一场景 · 十月午后。标有 NPC 的路人由程序控制。')}</p>
      </aside>
    </div>
    <div id="wNotice" role="status" hidden></div>
    <div id="wCredit"><a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">© OpenStreetMap</a> · ODbL</div>`;
}
