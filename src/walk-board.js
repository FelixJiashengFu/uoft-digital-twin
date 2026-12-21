// A classroom blackboard is shared only while the authors stay in the room.
// Keep per-author undo and respect the local block list, even on replay.
const blackboard = new Map();
let pencil = 0,
  tool = 'free',
  mark = null,
  markedRoom = '';
const author = () => profile?.id || 'solo';
function resetBoard() {
  blackboard.clear();
  mark = null;
  markedRoom = '';
}
function activeStrokes() {
  const all = [];
  for (const [id, lines] of [...blackboard.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!muted.has(id)) all.push(...lines);
  }
  return all;
}
function paintBoard(project = true) {
  const pad = $('#wBoardCanvas');
  if (!pad || slide.page !== 3 || !watchRoom) return;
  const strokes = activeStrokes();
  if (project) inside?.screens.get(watchRoom)?.show(3, slide.counts, strokes);
  const mine = blackboard.get(author())?.length || 0;
  $('#wUndo').disabled = $('#wErase').disabled = !mine;
  $('#wBoardSave').disabled = !strokes.length;
  put('wInkCount', mine + ' / 28');
  if (mark?.points.length) strokes.push(mark);
  boardSurface(pad.getContext('2d'), pad.width, pad.height, strokes);
}
function boardEvent(m) {
  if (m.type === 'leave') {
    if (blackboard.delete(m.id)) paintBoard();
    return;
  }
  if (m.type !== 'ink' || m.room !== watchRoom || !m.id) return;
  let strokes = blackboard.get(m.id) || [];
  if (m.action === 'sync') strokes = (m.strokes || []).slice(-28).map(decodeStroke).filter(Boolean);
  if (m.action === 'draw') {
    const stroke = decodeStroke(m.stroke);
    if (!stroke) return;
    strokes.push(stroke);
    if (strokes.length > 28) strokes.shift();
  }
  if (m.action === 'undo') strokes.pop();
  if (m.action === 'clear') strokes = [];
  if (strokes.length) blackboard.set(m.id, strokes);
  else blackboard.delete(m.id);
  paintBoard();
}
function ink(action, stroke) {
  if (slide.page !== 3 || !watchRoom || !currentClass() || currentClass().key !== watchRoom) return;
  const packet = { type: 'ink', room: watchRoom, action, stroke };
  if (net) {
    if (!net.send(packet)) message(W('Reconnect to draw.', '请重新连接后画图。'));
  } else boardEvent({ ...packet, id: author() });
}
function bindBoard() {
  const panel = $('#wBoardBox'),
    pad = $('#wBoardCanvas');
  const colours = $('#wPens');
  for (const [i, c] of chalkPalette.entries()) {
    const pen = document.createElement('button');
    pen.type = 'button';
    pen.dataset.pen = i;
    pen.style.setProperty('--chalk', c);
    pen.setAttribute(
      'aria-label',
      W(['White', 'Mint', 'Yellow', 'Coral', 'Blue'][i], ['白色', '薄荷绿', '明黄', '珊瑚红', '蓝色'][i]),
    );
    pen.onclick = () => {
      pencil = i;
      selection();
    };
    colours.append(pen);
  }
  function selection() {
    for (const p of panel.querySelectorAll('[data-pen]'))
      p.setAttribute('aria-pressed', String(+p.dataset.pen === pencil));
    for (const p of panel.querySelectorAll('[data-ink]'))
      p.setAttribute('aria-pressed', String(p.dataset.ink === tool));
  }
  for (const p of panel.querySelectorAll('[data-ink]'))
    p.onclick = () => {
      tool = p.dataset.ink;
      selection();
    };
  selection();
  function point(e) {
    const r = pad.getBoundingClientRect();
    return { x: clamp((e.clientX - r.x) / r.width, 0, 1), y: clamp((e.clientY - r.y) / r.height, 0, 1) };
  }
  function drag(e) {
    if (!mark || e.pointerId !== mark.pointer || markedRoom !== watchRoom) return;
    const p = point(e),
      a = mark.start;
    if (mark.tool === 'line') mark.points = [a, p];
    else if (mark.tool === 'hex') {
      const r = Math.max(
        0.033,
        Math.min(Math.hypot(p.x - a.x, (p.y - a.y) * 0.5625), a.x, 1 - a.x, 0.56 * a.y, 0.56 * (1 - a.y)),
      );
      mark.points = Array.from({ length: 7 }, (_, i) => ({
        x: a.x + Math.cos((i * Math.PI) / 3) * r,
        y: a.y + (Math.sin((i * Math.PI) / 3) * r) / 0.5625,
      }));
    } else {
      const prev = mark.points.at(-1);
      if (prev && Math.hypot(p.x - prev.x, p.y - prev.y) < 0.0026) return;
      if (mark.points.length >= 512) mark.points = mark.points.filter((_, i) => i % 2 === 0);
      mark.points.push(p);
    }
    paintBoard(false);
  }
  pad.onpointerdown = (e) => {
    if (mark || e.button !== 0 || slide.page !== 3) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    const start = point(e);
    mark = { start, colour: pencil, pointer: e.pointerId, tool, points: [] };
    markedRoom = watchRoom;
    drag(e);
  };
  pad.onpointermove = drag;
  pad.onpointerup = (e) => {
    if (!mark || e.pointerId !== mark.pointer) return;
    drag(e);
    const done = mark;
    mark = null;
    if (markedRoom === watchRoom && done.points.length) ink('draw', encodeStroke(done.colour, done.points));
    paintBoard(false);
  };
  pad.onlostpointercapture = pad.onpointercancel = (e) => {
    if (mark?.pointer === e.pointerId) {
      mark = null;
      paintBoard(false);
    }
  };
  on('wUndo', () => ink('undo'));
  on('wErase', () => ink('clear'));
  on('wBoardSave', () => {
    const image = document.createElement('canvas');
    image.width = 1920;
    image.height = 1080;
    boardSurface(image.getContext('2d'), 1920, 1080, activeStrokes());
    const link = document.createElement('a');
    link.href = image.toDataURL('image/png');
    link.download = 'Blackboard-' + watchRoom + '-' + Date.now() + '.png';
    document.body.append(link);
    link.click();
    link.remove();
  });
}
