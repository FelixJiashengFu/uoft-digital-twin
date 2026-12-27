// User-facing map tools. OSM ids keep shared selections stable across data rebuilds.
const extraStrings = {
  interiors: ['Interiors', '室内漫游'],
  walk: ['Walk together', '一起走'], walkTo: ['Walk here with a guide', '让向导带我去这里'],
  location: ['St. George Campus · Toronto', '圣乔治校区 · 多伦多'],
  searchPh: ['Find a building, room or artwork', '搜索建筑、房间或艺术品'],
  searchAria: ['Search buildings, rooms and art', '搜索建筑、房间和艺术品'],
  preview: ['Preview', '预览'], pathProgress: ['Path progress', '步道进度'],
  paths: ['Paths', '步道'], compare: ['Compare', '对比'],
  share: ['Copy view link', '复制当前视图链接'], copied: ['View link copied', '已复制视图链接'],
  home: ['Return to campus', '回到校园全景'], top: ['Switch between overhead and 3D view', '切换俯视和三维视角'],
  options: ['Map options', '地图选项'], hidePanel: ['Hide panel', '收起面板'],
  zoomIn: ['Zoom in', '放大'], zoomOut: ['Zoom out', '缩小'],
  light: ['Time presets', '时段预设'], noon: ['Solar noon', '太阳正午'], night: ['Night', '夜景'],
  pathTitle: ['Explore campus paths', '校园步道预览'], swap: ['Swap endpoints', '交换起点和终点'],
  start: ['From', '起点'], endPoint: ['To', '终点'], stations: ['Subway stations', '地铁站'],
  buildings: ['Campus buildings', '校园建筑'], fitPath: ['Show full path', '查看完整步道'],
  length: ['Path length', '步道长度'], duration: ['Estimated walk', '估算步行时间'],
  pathNote: ['For exploration only. Paths may include stairs, cycleways or restricted sections. Entrances, current closures and accessible routes are unverified. Gaps in the map can cause detours.', '仅供探索。路径可能包含台阶、自行车道或受限路段，未核实出入口、临时封闭和无障碍条件。路网缺失可能导致绕行。'],
  unavailable: ['No connected path nearby. Try another place.', '附近没有合适的连通步道，请换一个地点。'],
  routeMap: ['North-up path preview', '步道示意图，北向上'],
  noMatch: ['No match. Try “Robarts”, “Con Hall” or “Queen Victoria”.', '未找到匹配项。试试“化学”“会议厅”或“Queen Victoria”。'],
  pathFrom: ['Paths from here', '从此处出发'],
  live: ['Now', '当前'], replay: ['Replay', '回放'],
};
for (const [key, [en, zh]] of Object.entries(extraStrings)) {
  STR.en[key] = en;
  STR.zh[key] = zh;
}
const osmCredit = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
STR.en.credit = (d) => `${osmCredit} contributors · ODbL · ${esc(d)}<span class="extra"> · Unofficial · Simulated readings</span>`;
STR.zh.credit = (d) => `${osmCredit} 贡献者 · ODbL · ${esc(d)}<span class="extra"> · 非官方 · 模拟读数</span>`;

const icons = {
  interiors: 'M3 21h18M5 20V4h14v16M5 4l9-2v20l-9-2M10 12h.4',
  walk: 'M11 5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 13l2-5 5-1 4 5 4 1M11 7l-1 7-5 7m5-7 5 2 2 6M18 5h5m-2.5-2.5v5',
  path: 'M5 9a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm14 12a3 3 0 1 0 0-6 3 3 0 1 0 0 6ZM8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7',
  compare: 'M3 20h18M5 16V9h5v7M14 16V4h5v12',
  play: 'M4 3l16 9-16 9z',
  link: 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 1 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 1 0 7 7l2-2',
  plus: 'M5 12h14M12 5v14', minus: 'M5 12h14',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  panel: 'M3 4h18v16H3zM14 4v16M6 8h5M6 12h3',
  hide: 'M6 9l6 6 6-6', close: 'M6 6l12 12M6 18 18 6',
  swap: 'M7 20V4l-4 4M7 4l4 4m6-4v16l4-4m-4 4-4-4',
  sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
};
const icon = (name) => `<svg viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));

// The camera pivot sits at the centre of the unobscured rectangle. Moving the
// projection instead of the model preserves ray picking and wheel anchors.
let visibleMap;
function updateViewport(app, w, h) {
  if (!w || !h) return;
  const mobile = narrow();
  const open = !panelEl.classList.contains('collapsed');
  app.classList.toggle('sheet-open', mobile && open);
  app.classList.toggle('expanded', mobile || !open);
  $('#overviewBtn').hidden = open;
  const panelName = tr(workspace || (state.sel >= 0 || state.poi >= 0 ? 'details' : 'overview'));
  $('#overviewBtn span').textContent = panelName;
  $('#overviewBtn').title = panelName;
  $('#overviewBtn').setAttribute('aria-label', panelName);
  $('#overviewBtn').setAttribute('aria-expanded', String(open));
  app.style.setProperty('--dock-h', $('#dock').offsetHeight + 'px');
  const origin = app.getBoundingClientRect();
  const boundsOf = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left - origin.left, r.top - origin.top, r.right - origin.left, r.bottom - origin.top];
  };
  const top = boundsOf(mobile && open ? $('#brand') : $('#layers'))[3];
  const bottom = boundsOf(mobile && open ? panelEl : $('#dock'))[1];
  const right = open && !mobile ? boundsOf(panelEl)[0] : w;
  const cx = right / 2, cy = (top + bottom) / 2;
  visibleMap = { width: right, height: Math.max(70, bottom - top) };
  camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
  labelObstacles = [...document.querySelectorAll('#brand,#overviewBtn,#panel,#mapTools,#layers,#legend,#toggles,#dock,#foot')]
    .filter((el) => el.offsetWidth).map(boundsOf);
}
const resizeObserver = new ResizeObserver(() => { if (window.twin) layout(); });
for (const el of document.querySelectorAll('#panel,#legend,#dock,#layers,#toggles')) resizeObserver.observe(el);

function hidePanel() {
  stopTour();
  panelEl.classList.add('collapsed');
  layout();
  if (workspace === 'paths') fitRoute();
  if (workspace === 'compare') fitComparison();
  $('#overviewBtn').focus({ preventScroll: true });
}
$('#overviewBtn').addEventListener('click', () => {
  panelEl.classList.remove('collapsed');
  if (!workspace) renderPanel();
  layout();
  if (workspace === 'paths') fitRoute();
  if (workspace === 'compare') fitComparison();
});
$('#collapsePanel').addEventListener('click', hidePanel);
$('#zoomIn').addEventListener('click', () => controls.zoomBy(-0.48));
$('#zoomOut').addEventListener('click', () => controls.zoomBy(0.48));
$('#homeBtn').addEventListener('click', () => {
  stopTour();
  select(-1);
  flyTo(new THREE.Vector3(20, 0, 170), new THREE.Vector3(-430, 520, 820), 1100);
});
function goToView(view) {
  if (reduceMotion) controls.jumpTo(view);
  else controls.flyTo(view, 0.85);
  dirty = true;
}
$('#topBtn').addEventListener('click', () => {
  const overhead = controls.pitch > 1.48;
  goToView({ pitch: overhead ? 0.65 : controls.maxPitch, yaw: overhead ? 0.52 : 0 });
});

const menus = [[$('#layerBtn'), $('#toggles')], [$('#lightBtn'), $('#lightMenu')]];
function closeMenus() {
  let closed = false;
  for (const [btn, menu] of menus) {
    if (menu.hidden) continue;
    closed = menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (menu.contains(document.activeElement)) btn.focus();
  }
  legendEl.hidden = state.mode === 'real';
  return closed;
}
for (const [btn, menu] of menus) {
  btn.addEventListener('click', () => {
    const open = menu.hidden;
    closeMenus();
    if (open) {
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      if (btn.id === 'layerBtn') legendEl.hidden = true;
    }
    layout();
  });
}
document.addEventListener('pointerdown', (e) => {
  if (!menus.some(([b,m]) => b.contains(e.target) || m.contains(e.target))) closeMenus();
});
for (const btn of document.querySelectorAll('[data-sun]')) {
  btn.addEventListener('click', () => {
    const p = tor(state.t), value = sunDay(p)[btn.dataset.sun] ?? 1320;
    setLive(false);
    setPlaying(false);
    setTime(torToUTC(p.y, p.mo, p.d, Math.floor(value / 60), value % 60), true);
    closeMenus();
  });
}

// Paths and comparisons share a single details panel, including on touch screens.
let workspace = '';
let network, overlay, activeRoute, endpoints;
function leaveWorkspace() {
  if (workspace === 'paths') {
    stopPreview();
    overlay?.clear();
    activeRoute = null;
    dirty = true;
  }
  for (const pin of comparisonPins) pin.hidden = true;
  workspace = '';
  $('#pathsBtn').setAttribute('aria-pressed', 'false');
  $('#compareBtn').setAttribute('aria-pressed', 'false');
}
function closeComparison() {
  const trigger = $('#' + workspace + 'Btn');
  leaveWorkspace();
  select(-1);
  trigger?.focus({ preventScroll: true });
}
function openWorkspace(name, first, second, fit = true) {
  stopTour();
  closeMenus();
  leaveWorkspace();
  const old = state.sel;
  state.sel = state.poi = -1;
  paintMeta(old);
  flushColors();
  setOutline(-1);
  workspace = name;
  if (name === 'compare') initComparison(first, second);
  else {
    network ??= createPathNetwork(D.roads);
    overlay ??= createRouteOverlay(scene);
    endpoints = [first, second];
  }
  $('#' + name + 'Btn').setAttribute('aria-pressed', 'true');
  panelEl.classList.remove('collapsed');
  panelBody.scrollTop = 0;
  renderPanel();
  layout();
  if (fit && name === 'paths') fitRoute();
  if (fit && name === 'compare') fitComparison();
}
function buildingActions(mi) {
  if (!meta[mi].cp || !anchors[mi]) return '';
  const interior=teachingData.buildings.find(b=>b.id===meta[mi].id);
  const classrooms=interior?`<div class="model-rooms">
    <p>${interior.legacy?wt('From entrance • pre-renovation model','从门口出发 · 改建前历史示意'):wt('From entrance • illustrated interiors','从门口出发 · 室内示意')}</p>
    <button class="model-browse" type="button" data-inside="${interior.code}">${icon('interiors')}${wt('Browse all floors','查看各楼层与房间')}${icon('next')}</button>
    ${interior.floors.map(f=>`<section><strong>${f.level}${wt('F',' 楼')}</strong><div>${Object.values(f.rooms).map(n=>
      `<button type="button" data-class-in="${mi}" data-class-key="${roomKey(interior.code,n)}" data-entry="${interior.code}">${esc(roomTitle(interior.code,n))}</button>`).join('')}</div></section>`).join('')}
    </div>`:'';
  return `<div class="action-row"><button class="btn primary" data-action="paths" type="button">${icon('path')}${tr('pathFrom')}</button><button class="btn" data-action="compare" type="button">${icon('compare')}${tr('compare')}</button></div>
    <div class="action-row"><button class="btn walk-here" type="button" data-walk-to="${mi}">${icon('walk')}${tr('walkTo')}</button></div>${classrooms}`;
}
function openTool(name) {
  if (workspace === name) {
    if (panelEl.classList.contains('collapsed')) $('#overviewBtn').click();
    else closeComparison();
    return;
  }
  const selected = state.sel >= 0 && meta[state.sel].cp ? state.sel : undefined;
  if (name === 'compare') {
    const [a,b] = getComparisonPair();
    openWorkspace('compare', selected ?? a, b);
  } else {
    const from = meta[selected]?.id ?? endpoints?.[0] ?? meta[lmIndex['Robarts Library']]?.id;
    const to = endpoints?.[1] ?? meta[lmIndex['Convocation Hall']]?.id;
    openWorkspace('paths', from, to);
  }
}
for (const name of ['paths', 'compare']) $('#' + name + 'Btn').addEventListener('click', () => openTool(name));
panelBody.addEventListener('click', (e) => {
  const walk = e.target.closest('[data-walk-to]');
  if (walk) { campusWalk.enter(+walk.dataset.walkTo); return; }
  const interior = e.target.closest('[data-inside]');
  if (interior) { campusWalk.browseInteriors(interior.dataset.inside); return; }
  const classroom = e.target.closest('[data-class-in]');
  if (classroom) {
    const {classIn,classKey,entry} = classroom.dataset;
    campusWalk.enter(+classIn,classKey,entry);
    return;
  }
  const action = e.target.closest('[data-action]');
  if (action) openTool(action.dataset.action);
});

function routePlaces() {
  const stations = D.stations.map(([name,x,y]) => ({
    id: 'station-' + name, label: stationName(name), point: { x: x/10, z: -y/10 },
  }));
  const buildings = campusIdx.filter((i) => anchors[i]).map((i) => ({
    id: meta[i].id, label: comparisonName(meta[i]), point: anchors[i], named: !!meta[i].n,
  }));
  const counts = new Map();
  for (const p of buildings) counts.set(p.label, (counts.get(p.label) ?? 0) + 1);
  for (const p of buildings) if (counts.get(p.label) > 1) p.label += ' · ' + p.id;
  const collator = new Intl.Collator(lang, { numeric: true });
  buildings.sort((a,b) => Number(b.named) - Number(a.named) || collator.compare(a.label,b.label));
  return [stations, buildings];
}
function renderPaths() {
  const groups = routePlaces(), places = new Map(groups.flat().map((p) => [p.id,p]));
  if (!places.has(endpoints[0])) endpoints[0] = groups[1][0]?.id;
  if (!places.has(endpoints[1]) || endpoints[1] === endpoints[0]) {
    endpoints[1] = groups[1].find((p) => p.id === meta[lmIndex['University College']]?.id && p.id !== endpoints[0])?.id ??
      groups[1].find((p) => p.id !== endpoints[0])?.id;
  }
  const options = groups.map((group,i) => `<optgroup label="${tr(i ? 'buildings' : 'stations')}">${group.map((p) =>
    `<option value="${esc(p.id)}">${esc(p.label)}</option>`).join('')}</optgroup>`).join('');
  panelBody.innerHTML = `<div class="panel-head"><div class="grow"><h2 class="ttl-zh">${tr('pathTitle')}</h2></div>
    <button id="pathClose" class="icon-btn" type="button" aria-label="${tr('close')}">${icon('close')}</button></div>
    <div id="pathFields">
      ${['A','B'].map((tag,i) => `<label><span>${tag}</span><select aria-label="${tr(i ? 'endPoint' : 'start')}" id="path${tag}">${options}</select></label>`).join('')}
      <button id="pathSwap" class="icon-btn" aria-label="${tr('swap')}" title="${tr('swap')}" type="button">${icon('swap')}</button>
    </div>
    <div id="pathResult" aria-live="polite"></div><p class="note">${tr('pathNote')}</p>`;
  const fields = [$('#pathA'),$('#pathB')];
  function update(fit) {
    fields.forEach((el, i) => {
      el.value = endpoints[i];
      el.title = places.get(endpoints[i]).label;
      for (const opt of el.options) opt.disabled = opt.value === endpoints[1-i];
    });
    const [a,b] = endpoints.map((id) => places.get(id).point);
    stopPreview();
    activeRoute = network.route(a,b);
    overlay.show(activeRoute);
    dirty = true;
    if (!activeRoute) {
      $('#pathResult').textContent = tr('unavailable');
      return;
    }
    const {distance, startGap, endGap} = activeRoute;
    const gap = `A ${Math.round(startGap)} m · B ${Math.round(endGap)} m`;
    $('#pathResult').innerHTML = `<div class="metrics">
      <div class="metric"><div class="k">${tr('length')}</div><div class="v">${fmtInt(distance)}<small>m</small></div></div>
      <div class="metric"><div class="k">${tr('duration')}</div><div class="v">${Math.ceil(distance/75)}<small>${lang === 'zh' ? '分钟' : 'min'}</small></div></div>
      </div>
      <p class="note">${lang === 'zh' ? '按 75 米/分钟。未计入中心点到步道的距离' : 'At 75 m/min. Excludes centre-to-path gaps'} · ${gap}</p>
      <div class="action-row"><button id="playPath" type="button" class="btn primary"></button>
        <button id="fitPath" type="button" class="btn">${tr('fitPath')}</button></div>
      <div class="action-row"><input id="progressPath" type="range" min="0" max="1000" value="0" aria-label="${tr('pathProgress')}">
        <output id="metresPath" for="progressPath">0 m</output></div>
      ${routeDiagram(activeRoute.points)}`;
    mountPreview(activeRoute);
    $('#fitPath').addEventListener('click', () => narrow() ? hidePanel() : fitRoute());
    if (fit) { layout(); fitRoute(); }
  }
  fields.forEach((el, i) => el.addEventListener('change', () => { endpoints[i] = el.value; update(true); }));
  $('#pathSwap').addEventListener('click', () => { endpoints.reverse(); update(true); });
  $('#pathClose').addEventListener('click', closeComparison);
  update(false);
}

function routeBounds(points) {
  const xs = points.map((p) => p.x), zs = points.map((p) => p.z);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return { x: (x0+x1)/2, z: (z0+z1)/2, width: x1-x0, height: z1-z0 };
}
function fitRoute() {
  if (!activeRoute) return;
  const box = routeBounds(activeRoute.points);
  const px = Math.max(box.width / Math.max(70, visibleMap.width-100), box.height / Math.max(70, visibleMap.height-84));
  const dist = px * canvas.clientHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
  goToView({target: new THREE.Vector3(box.x,0,box.z), dist: Math.max(145, dist * 1.08), yaw: 0, pitch: controls.maxPitch});
}
// A separate, always north-up plan preserves context during rotation and zoom.
function routeDiagram(points) {
  const box = routeBounds(points);
  const scale = Math.min(254/Math.max(140,box.width), 165/Math.max(100,box.height));
  const map = (x,z) => [149 + (x-box.x)*scale, 106 + (z-box.z)*scale];
  const pair = ([x,y]) => x.toFixed(1) + ' ' + y.toFixed(1);
  const paths = (lines) => {
    let output = '';
    for (const line of lines) {
      let d = '', inside = false;
      for (let i=0; i<line.length; i+=2) {
        const pt = map(line[i]/10, -line[i+1]/10);
        if (pt[0]>-60 && pt[0]<360 && pt[1]>-60 && pt[1]<270) inside = true;
        d += (i ? 'L' : 'M') + pair(pt);
      }
      if (inside) output += d;
    }
    return output;
  };
  const route = points.map((p) => pair(map(p.x,p.z))).join(' ');
  return `<svg role="img" aria-label="${tr('routeMap')}" viewBox="0 0 298 212">
    <rect width="298" height="212" fill="#ecf1f5"/>
    <path d="${paths(geo.filter((g)=>!g.x).map(g=>g.o))}" fill="#c8d4df"/>
    <path d="${paths([...D.roads.major,...D.roads.minor])}" fill="none" stroke="white" stroke-width="5"/>
    <path d="${paths(D.roads.path)}" fill="none" stroke="#aebfce" stroke-width=".75"/>
    <polyline points="${route}" fill="none" stroke="white" stroke-width="6" stroke-linejoin="round"/>
    <polyline id="mapTrace" points="${route}" fill="none" stroke="#1462cc" stroke-width="3.4" stroke-linejoin="round"/>
    ${[points[0], points.at(-1)].map((p,i) => `<g transform="translate(${pair(map(p.x,p.z))})"><circle r="10" fill="${i?'#c74407':'#0a50cc'}" stroke="white" stroke-width="1.5"/><text y="4" fill="white" font-size="11" font-weight="bold" text-anchor="middle">${'AB'[i]}</text></g>`).join('')}
    <circle id="mapMarker" visibility="hidden" fill="#007666" r="5" stroke="white" stroke-width="2"/>
    <path d="M277 30l5-17 5 17-5-4z" fill="#102d4e"/><text x="282" y="42" text-anchor="middle" font-size="10" fill="#102d4e">N</text>
  </svg>`;
}

// Share explicit snapshots. A normal visit still opens in English at Toronto's
// current time. File URLs are converted to the project's public Pages URL.
const visibilityIds = ['tgContext','tgTrees','tgSubway','tgLabels'];
function viewLink() {
  const url = new URL(location.protocol === 'file:' ? 'https://felixjiashengfu.github.io/uoft-digital-twin/' : location.href);
  url.search = url.hash = '';
  const q = url.searchParams;
  if (lang === 'zh') q.set('lang', lang);
  q.set('at', new Date(state.t).toISOString());
  q.set('mode', state.mode);
  if (state.mode === 'func' && state.iso) q.set('category', state.iso);
  if (workspace) {
    q.set('tool', workspace);
    const [from, to] = workspace === 'paths' ? endpoints : getComparisonPair().map((i) => meta[i].id);
    q.set('a', from);
    q.set('b', to);
  } else if (state.sel >= 0 || state.poi >= 0) {
    q.set('place', (meta[state.sel] || pois[state.poi]).id);
  }
  if (panelEl.classList.contains('collapsed')) q.set('panel', 'hide');
  const bits = visibilityIds.map((id) => +$('#' + id).checked).join('');
  if (bits !== '1111') q.set('show', bits);
  q.set('view', [...controls.target.toArray(), controls.dist, controls.yaw, controls.pitch].map((x,i) => +x.toFixed(i < 4 ? 2 : 5)).join(','));
  return url.href;
}
function restoreView() {
  const q = new URLSearchParams(location.search);
  const at = q.get('at');
  if (/^\d{4}-\d\d-\d\dT/.test(at) && Number.isFinite(Date.parse(at))) {
    setLive(false);
    setTime(Date.parse(at), true);
  }
  const mode = q.get('mode');
  if (['real','func','height','occ','energy'].includes(mode)) {
    if (mode === 'func' && Object.hasOwn(CATS, q.get('category'))) state.iso = q.get('category');
    setMode(mode);
  }
  const bits = q.get('show');
  if (/^[01]{4}$/.test(bits)) visibilityIds.forEach((id,i) => {
    const el = $('#' + id);
    el.checked = bits[i] === '1';
    el.dispatchEvent(new Event('change'));
  });
  const values = (q.get('view') || '').split(',').map(Number);
  const hasView = values.length === 6 && values.every(Number.isFinite);
  const index = (key) => meta.findIndex((m) => m.id === q.get(key));
  if (q.get('tool') === 'compare') openWorkspace('compare', index('a'), index('b'), !hasView);
  else if (q.get('tool') === 'paths') openWorkspace('paths', q.get('a'), q.get('b'), !hasView);
  else if (q.has('place')) {
    const mi = index('place'), pi = pois.findIndex((p) => p.id === q.get('place'));
    if (mi >= 0) select(mi, !hasView);
    else if (pi >= 0) selectPoi(pi, !hasView);
  }
  if (q.get('panel') === 'hide') {
    panelEl.classList.add('collapsed');
    layout();
    if (!hasView && workspace === 'paths') fitRoute();
    if (!hasView && workspace === 'compare') fitComparison();
  }
  if (hasView) {
    const [x,y,z,dist,yaw,pitch] = values;
    controls.jumpTo({target: new THREE.Vector3(clamp(x,B[0],B[2]),clamp(y,0,500),clamp(z,-B[3],-B[1])),dist,yaw,pitch});
    dirty = true;
  }
}
let statusTimer;
$('#shareBtn').addEventListener('click', async () => {
  const url = viewLink();
  try {
    await navigator.clipboard.writeText(url);
    $('#status').textContent = tr('copied');
    $('#status').hidden = false;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { $('#status').hidden = true; }, 2200);
  } catch {
    $('#shareField').value = url;
    $('#shareDialog').showModal();
    $('#shareField').select();
  }
});

// Interactive path preview. Interpolate metres along each segment rather
// than advancing one vertex per frame, which would vary the speed by density.
let preview;
const tracker = document.createElement('div');
tracker.id = 'tracker';
tracker.hidden = true;
labelsEl.append(tracker);
function stopPreview() {
  tracker.hidden = true;
  preview = null;
}
function mountPreview(route) {
  const points = route.points, offsets = [0];
  for (let i=1; i<points.length; i++) {
    const a = points[i-1], b = points[i];
    offsets.push(offsets.at(-1) + Math.hypot(b.x-a.x, b.z-a.z));
  }
  const range = $('#progressPath'), btn = $('#playPath'), output = $('#metresPath');
  const marker = $('#mapMarker'), line = $('#mapTrace');
  const position = new THREE.Vector3();
  const traceLength = line.getTotalLength();
  let running = false, fraction = 0;
  const play = (on) => {
    running = on;
    btn.textContent = on ? tr('pause') : tr('preview');
    btn.setAttribute('aria-pressed', String(on));
  };
  const move = (value) => {
    fraction = clamp(value,0,1);
    const metres = route.distance * fraction;
    let j = 1;
    while (j < points.length - 1 && offsets[j] < metres) j++;
    const a = points[j-1], b = points[j];
    const u = (metres - offsets[j-1]) / (offsets[j] - offsets[j-1]);
    position.set(a.x + u*(b.x-a.x), 0.25, a.z + u*(b.z-a.z));
    range.value = Math.round(1000 * fraction);
    output.textContent = Math.round(metres) + ' m';
    range.setAttribute('aria-valuetext', output.textContent);
    const dot = line.getPointAtLength(fraction * traceLength);
    marker.setAttribute('cx', dot.x);
    marker.setAttribute('cy', dot.y);
    tracker.hidden = false;
    marker.removeAttribute('visibility');
    if (fraction === 1) play(false);
    dirty = true;
  };
  play(false);
  btn.addEventListener('click', () => {
    if (!running && fraction === 1) move(0);
    play(!running);
  });
  range.addEventListener('input', () => { play(false); move(+range.value / 1000); });
  preview = {
    update(dt) {
      if (running) move(fraction + dt / clamp(route.distance / 40, 6, 30));
    },
    project() {
      if (fraction === 0 && marker.hasAttribute('visibility')) return;
      const p = tmpV.copy(position).project(camera);
      tracker.hidden = p.z > 1 || p.z < -1;
      tracker.style.transform = 'translate(' + (p.x+1)*canvas.clientWidth/2 + 'px,' + (1-p.y)*canvas.clientHeight/2 + 'px)';
    },
  };
}

// Highlight both comparison subjects without changing a layer's colour scale.
const comparisonPins = ['A','B'].map((letter) => {
  const badge = document.createElement('div');
  badge.className = 'pair-pin pin-' + letter;
  badge.textContent = letter;
  badge.hidden = true;
  labelsEl.append(badge);
  return badge;
});
function projectComparison(placed) {
  if (workspace !== 'compare') return;
  const positions = [];
  getComparisonPair().forEach((mi,i) => {
    const a = anchors[mi], el = comparisonPins[i];
    if (!a) { el.hidden = true; return; }
    const p = tmpV.set(a.x,a.h+1,a.z).project(camera);
    const x = (1+p.x)*canvas.clientWidth/2;
    let y = (1-p.y)*canvas.clientHeight/2;
    if (i && Math.abs(x-positions[0]?.x)<32 && Math.abs(y-positions[0]?.y)<34) y = positions[0].y - 36;
    positions.push({x,y});
    el.hidden = p.z > 1 || p.z < -1;
    el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    placed.push([x-16,y-36,x+16,y+5]);
  });
}
function fitComparison() {
  const targets = getComparisonPair().map((mi)=>anchors[mi]).filter(Boolean);
  if (!targets.length) return;
  const box = routeBounds(targets);
  const height = Math.max(...targets.map((a)=>a.h));
  const width = Math.max(...targets.map((a)=>Math.max(a.sx,a.sz)));
  const px = Math.max((box.width+width)/Math.max(120,visibleMap.width-110),
    (box.height+width+height)/Math.max(80,visibleMap.height-70));
  const distance = px * canvas.clientHeight / (2*Math.tan(camera.fov*Math.PI/360));
  goToView({target:new THREE.Vector3(box.x,height*0.3,box.z), dist:Math.max(230,distance*1.1), yaw:0, pitch:1.05});
}
panelBody.addEventListener('change', (e) => {
  if (e.target.matches('#compareA, #compareB')) fitComparison();
});
