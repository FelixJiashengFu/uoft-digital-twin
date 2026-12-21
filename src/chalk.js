// Vector strokes at nine bits per axis. No bitmap, markup or file can be
// received from another client. A stroke is one pen colour and 1–64 points.
const chalkPalette = ['#f6f5ea', '#77e9da', '#ffd166', '#ff9783', '#99bfff'];
const chalkAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function encodeStroke(colour, points) {
  const size = Math.min(points.length, 64);
  const axis = (n) => Math.max(0, Math.min(511, Math.round(n * 511)));
  let value = String(colour);
  for (let i = 0; i < size; i++) {
    const p = points[Math.round((i * (points.length - 1)) / Math.max(1, size - 1))];
    const xy = (axis(p.x) << 9) + axis(p.y);
    value += chalkAlphabet[xy >> 12] + chalkAlphabet[(xy >> 6) & 63] + chalkAlphabet[xy & 63];
  }
  return value;
}
function decodeStroke(s) {
  if (typeof s !== 'string' || !/^[0-4](?:[A-Za-z0-9_-]{3}){1,64}$/.test(s)) return;
  const points = [];
  for (let j = 1; j < s.length; j += 3) {
    const pair =
      (chalkAlphabet.indexOf(s[j]) << 12) +
      (chalkAlphabet.indexOf(s[j + 1]) << 6) +
      chalkAlphabet.indexOf(s[j + 2]);
    points.push({ x: (pair >> 9) / 511, y: (pair & 511) / 511 });
  }
  return { colour: +s[0], points };
}
function boardSurface(ctx, w, h, marks) {
  ctx.save();
  ctx.fillStyle = '#123938';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffffff16';
  ctx.lineWidth = w / 1450;
  ctx.beginPath();
  for (let i = 0; i < 32; i++) {
    const x = (w * i) / 32;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let i = 0; i < 18; i++) {
    const y = (h * i) / 18;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  if (!marks.length) {
    ctx.font = '600 ' + Math.round(w / 23) + 'px system-ui';
    ctx.fillStyle = '#c4eade';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(wt('Draw together', '一起在黑板上画图'), w * 0.5, h * 0.495);
  }
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.006;
  for (const { points, colour } of marks) {
    if (!points.length) continue;
    ctx.beginPath();
    ctx.strokeStyle = chalkPalette[colour];
    ctx.moveTo(points[0].x * w, points[0].y * h);
    if (points.length === 1) ctx.lineTo(points[0].x * w + 0.1, points[0].y * h);
    for (const p of points) ctx.lineTo(p.x * w, p.y * h);
    ctx.stroke();
  }
  ctx.restore();
}
