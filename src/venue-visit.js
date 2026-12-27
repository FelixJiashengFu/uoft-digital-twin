// Included in the walk controller. A detail view only changes the lens. It
// never teleports the avatar, changes a reservation, or moves a remote peer.
let focusRoom = null,
  focusIndex = 0,
  detailZoom = 1,
  detailYaw = 0,
  detailPitch = 0;
function zoomInspection(scale) {
  detailZoom = clamp(detailZoom * scale, 0.83, 3.3);
  $('#wFocusIn').disabled = detailZoom >= 3.3;
  $('#wFocusOut').disabled = detailZoom <= 0.83;
}
// A shortcut cycles through the themed rooms in floor order without
// dropping the guide or splitting a multiplayer party.
let guidedVisits = false;
function stepInterior(delta = 1) {
  if (!inside || photo || focusRoom || trip || root.querySelector('.w-sheet:not([hidden])')) return;
  const room = world.roomAt(hero.p);
  if (!room?.venue) return;
  const local = venueEntries.filter((e) => e.b === world.building && e.venue);
  const i = local.findIndex((e) => e.key === room.key);
  if (i < 0 || local.length < 2) return;
  const next = local[(i + local.length + delta) % local.length];
  if (net || guidedVisits) guideRoom(next.key);
  else visitRoom(next.key);
}
function browseInteriors(code, level) {
  if (photo || stage === 'lobby' || opening || $('#interiorsDialog').open) return;
  if (stage) {
    endInspection();
    if (root.querySelector('.w-sheet:not([hidden])')) toggleSheet();
    clearInput();
  } else {
    dismissSearch();
    if (tour) stopTour();
  }
  showInteriors({
    online: !!net || !!invited,
    walk: !!stage && guidedVisits,
    current: inside && world.roomAt(hero.p)?.key,
    building: typeof code === 'string' ? code : inside ? world.building.code : undefined,
    level,
    visit({ b, key }, guided) {
      guidedVisits = guided;
      if (!stage) enter(miOf(b), key, b.code, !guided);
      else if (guided || net) guideRoom(key);
      else visitRoom(key);
    },
  });
}

// Each shot has an eye and a subject in local room coordinates (x, height,
// depth). Sampling them through room.at keeps left and right wings consistent.
const venueViews = {
  RLREAD: [
    ['Study carrels', '阅读隔间', 1.42, 1.74, 5.29, 3.64, 1.1, 7.72],
    ['Concrete lattice', '三角格构天花', 0, 2.36, 4, 5.64, 6.61, 9.4],
  ],
  RLCOMMONS: [
    ['Round tables', '小组学习桌', 0, 1.68, 4, 2.98, 0.81, 5.89],
    ['Window lounge', '窗边休息区', -1.23, 1.85, 12.91, -4.1, 1.08, 15.53],
  ],
  HHGREAT: [
    ['Concert grand', '三角钢琴', -0.16, 1.68, 10.62, -2.28, 1.06, 13.28],
    ['Leaded windows', '菱格铅条窗', 0.04, 3.79, 11.74, 0, 5.48, 16.49],
  ],
  HHART: [
    ['Sculpture', '环形雕塑', 0, 1.46, 8.47, -2.35, 1.99, 10.42],
    ['Triptych', '风景三联画', 0, 2.44, 8.56, 0, 2.67, 16.39],
  ],
  RBBOOKS: [
    ['Open folios', '善本展柜', -1.59, 2.51, 4.39, -2.31, 1.21, 5.83],
    ['Upper galleries', '上层书廊', 0, 3.42, 5.54, 4.66, 5.95, 14.33],
  ],
  SMQUIET: [
    ['Reading lamps', '绿罩台灯', -1.6, 1.47, 4.23, -2.89, 1.05, 5.88],
    ['Heritage wing', '拱窗与藏书', -0.1, 2.08, 9.3, 2.09, 3.17, 16.02],
  ],
  DASTUDIO: [
    ['Drafting board', '倾斜制图板', 0.67, 1.94, 4.27, 2.31, 1.12, 5.92],
    ['Folded roof', '折板屋顶', 0, 2.34, 4.28, -2.56, 6.07, 11.63],
  ],
  DAMODELS: [
    ['City blocks', '街区模型', -3.79, 2.85, 6.19, -0.62, 1.34, 9.42],
    ['Pin-up wall', '设计图墙', -2.93, 2.67, 6.62, -6.45, 1.88, 8.25],
  ],
  EJRECITAL: [
    ['At the keyboard', '琴键与踏板', -3.43, 2.36, 11.72, -0.52, 1.79, 13.95],
    ['From the stage', '从台上看观众席', 3.26, 2.48, 13.38, 0, 1.24, 6.31],
  ],
  EJENSEMBLE: [
    ['Strings', '弦乐声部', 0, 1.92, 7.12, 1.94, 0.94, 9.79],
    ['Timpani', '定音鼓', -2.34, 2.04, 11.87, -4.71, 1.01, 13.59],
  ],
  GOCOURT: [
    ['At the rim', '篮筐与球网', -2.19, 3.41, 11.08, 0, 3.27, 13.64],
    ['Baseline', '底线视角', 2.08, 1.81, 14.52, -1.41, 1.74, 5.49],
  ],
  TCFEAST: [
    ['Table setting', '餐具与烛台', 0.94, 1.81, 6.16, 3.42, 0.91, 7.66],
    ['Hammer beams', '木构屋顶', 0, 2.97, 5.08, 0, 6.31, 13.81],
  ],
  LWMOOT: [
    ['Counsel tables', '律师席', 0.46, 1.82, 7.84, 3.36, 0.991, 10.45],
    ['Bench', '审判席', -1.51, 1.61, 10.67, 0, 2.23, 15.79],
  ],
  RTTRADE: [
    ['Dual screens', '双屏终端', 0.49, 1.75, 4.45, 1.88, 1.14, 6.02],
    ['Simulation wall', '模拟行情墙', 0, 1.83, 10.16, 0, 2.37, 15.91],
  ],
  ABSKY: [
    ['Planetary model', '天体仪', -1.98, 2.98, 6.72, 0, 2.19, 9.99],
    ['Star dome', '星空穹顶', 1.12, 1.33, 5.16, 0, 6.63, 10.21],
  ],
  KXCOURT: [
    ['Along the arcade', '石拱回廊', 5.89, 1.63, 3.65, 5.28, 2.16, 11.05],
    ['Garden fountain', '庭院喷泉', 0, 1.47, 11.18, 0, 1.31, 14.79],
  ],
  MSBONES: [
    ['Skeletal model', '骨架模型', 1.18, 1.71, 8.33, 0, 1.64, 11.18],
    ['Study collection', '教学展柜', -1.58, 1.85, 5.01, -3.59, 1.46, 6.36],
  ],
  EXHALL: [
    ['Writing desk', '考试桌', 0.46, 1.63, 4.11, 1.69, 0.77, 5.18],
    ['Invigilator view', '从讲台看考场', 0, 2.19, 14.52, 0, 0.99, 6.29],
  ],
  FIMATH: [
    ['Icosahedron', '正二十面体', 1.86, 2.48, 10.91, 0, 2.42, 13.87],
    ['Chalk sketches', '黑板几何图', 1.18, 2.47, 8.28, 6.46, 1.93, 8.78],
  ],
  PBATRIUM: [
    ['Suspended pods', '悬挂舱体', 0, 1.51, 1.94, 0, 6.44, 9.51],
    ['Across the atrium', '中庭全景', -4.84, 2.32, 15.08, 0.74, 4.69, 7.29],
  ],
  SUCAFE: [
    ['Coffee counter', '咖啡吧台', -0.56, 1.74, 7.92, -5.74, 1.61, 8.4],
    ['Window seat', '靠窗座位', 0.29, 1.62, 8.24, 3.26, 1.06, 9.56],
  ],
  VCLOUNGE: [
    ['By the fire', '壁炉边', 0, 1.39, 12.01, 0, 1.23, 15.91],
    ['Reading nook', '沙发与茶几', -0.04, 1.75, 6.64, -3.62, 0.81, 9.13],
  ],
  BTSTAGE: [
    ['Stage set', '舞台布景', -2.63, 1.96, 9.94, 0, 3.01, 14.62],
    ['Inside the curtains', '从幕布后望向观众席', 2.86, 2.48, 14.35, 0, 0.87, 6.49],
  ],
  INSCREEN: [
    ['On screen', '银幕', 0, 1.72, 8.17, 0, 2.99, 15.77],
    ['Side aisle', '侧面过道', 5.87, 1.93, 3.18, 0, 1.17, 8.44],
  ],
  VAICE: [
    ['Goal mouth', '球门', 1.26, 1.01, 11.79, 0, 0.58, 14.51],
    ['Rinkside', '场边视角', -5.04, 1.46, 4.89, 0, 1.62, 11.41],
  ],
  PRPOETRY: [
    ['Open book', '翻开的书', 1.51, 1.32, 4.68, 2.43, 0.53, 5.81],
    ['Garden windows', '树影窗景', -0.49, 1.61, 8.53, -5.66, 1.81, 12.57],
  ],
  LMSTUDIO: [
    ['Lab bench', '玻璃器皿与试剂架', -1.58, 1.72, 4.33, -2.89, 1.35, 5.76],
    ['Molecular mobile', '苯环悬挂模型', -0.61, 3.29, 5.83, 0, 3.59, 10.37],
  ],
  BASYSTEMS: [
    ['Workstation', '计算机工位', 0.65, 1.81, 4.19, 1.76, 1.06, 5.87],
    ['Server racks', '服务器机柜', 1.75, 1.86, 12.14, 4.52, 1.36, 15.43],
  ],
  SSFOLIO: [
    ['Cartography', '制图工作台', -0.36, 2.71, 5.16, -3.32, 0.93, 7.22],
    ['Globe', '地球仪', 1.46, 1.67, 12.62, 0, 1.61, 14.32],
  ],
  MPOPTICS: [
    ['Beam paths', '光束路径', -1.02, 2.26, 4.72, -3.33, 1.6, 8.49],
    ['Waveforms', '波形显示', 0.57, 1.7, 12.02, 2.47, 1.43, 14.1],
  ],
  UCARCH: [
    ['Stone arches', '石拱细部', -5.61, 1.95, 3.73, -4.41, 3.82, 9.96],
    ['Scale model', '建筑模型', 1.77, 2.13, 11.47, 0, 1.66, 14.97],
  ],
  MYMAKER: [
    ['Print bed', '打印平台', 0.48, 1.88, 4.92, 2.23, 1.59, 5.98],
    ['Tool rack', '工具墙', 1.37, 2.06, 12.24, 3.36, 1.91, 15.59],
  ],
  ESROCKS: [
    ['Crystal habit', '晶体形态', -0.12, 1.97, 3.62, -3.14, 1.81, 5.82],
    ['Rock strata', '岩层剖面', 0.43, 2.65, 9.63, 0, 2.46, 15.81],
  ],
  GBBRIDGE: [
    ['Truss details', '桁架节点', -4.67, 2.04, 6.48, -1.77, 1.87, 10.04],
    ['Deck level', '桥面视角', -5.68, 1.91, 9.9, 2.96, 1.84, 10.04],
  ],
  SFPOWER: [
    ['Meshing wheels', '啮合齿轮', 0, 1.914, 5.67, 3.36, 1.55, 7.74],
    ['Drive assembly', '传动装置', 1.22, 2.56, 9.26, 0, 2.17, 13.36],
  ],
  CHGALLERY: [
    ['Organ console', '管风琴键盘', 0.81, 2.03, 10.72, 0, 1.354, 13.49],
    ['Organ pipes', '风琴管阵列', -2.71, 2.74, 8.36, 0.89, 4.54, 15.63],
  ],
};
function inspectVenue(index) {
  const room = inside && world.roomAt(hero.p);
  if (!room?.venue || (trip && trip.kind !== 'peer') || photo || root.querySelector('.w-sheet:not([hidden])'))
    return;
  const views = room.views || venueViews[room.key];
  focusIndex = (index + views.length) % views.length;
  focusRoom = room;
  detailZoom = 1;
  detailPitch = detailYaw = 0;
  zoomInspection(1);
  clearInput();
  hero.p.speed = 0;
  app.classList.add('inspecting');
  show('wFocusControls');
  const [en, zh] = views[focusIndex];
  put('wFocusCaption', W(en, zh) + '  ·  ' + (focusIndex + 1) + ' / ' + views.length);
  $('#wFocusNext').focus({ preventScroll: true });
}
function endInspection() {
  if (!focusRoom) return;
  focusRoom = null;
  clearInput();
  app.classList.remove('inspecting');
  hide('wFocusControls');
  canvas.focus({ preventScroll: true });
}
function walkToDetail() {
  if (!focusRoom || world.roomAt(hero.p) !== focusRoom) return;
  const [en, zh, x, , d, u, h, t] = (focusRoom.views || venueViews[focusRoom.key])[focusIndex];
  const destination = world.nearest(focusRoom.at(x, d), 4);
  const view = { target: focusRoom.at(u, t), height: h };
  if (!destination || world.roomAt(destination) !== focusRoom) return;
  endInspection();
  stopTrip();
  if (world.distance(hero.p, destination) < 0.4) {
    faceDetail(view);
    return;
  }
  walkTo(destination);
  if (trip) {
    trip.detail = view;
    put('wTarget', W(en, zh));
  }
}
function faceDetail({ target, height }) {
  const yaw = facePoint(hero.p, target);
  const pitch = 0.125 - Math.atan2(height - 1.608, world.distance(hero.p, target));
  hero.p.yaw = yaw;
  Object.assign(rig.view, { yaw, pitch, first: true });
  $('#wEye').setAttribute('aria-pressed', 'true');
  turnHold = now + 2700;
}
function detailCamera() {
  if (!inside || world.roomAt(hero.p) !== focusRoom) {
    endInspection();
    return;
  }
  const [, , x, y, d, u, h, t] = (focusRoom.views || venueViews[focusRoom.key])[focusIndex];
  const eye = focusRoom.at(x, d),
    aim = focusRoom.at(u, t);
  camera.position.set(eye.x, y, eye.z);
  camera.lookAt(aim.x, h, aim.z);
  camera.rotateY(detailYaw);
  camera.rotateX(detailPitch);
  camera.fov = (canvas.clientWidth < canvas.clientHeight ? 78 : 56) / detailZoom;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
