const walkGestures = {
  heart: { icon: '💙', en: 'Heart', zh: '比心', clip: 'Cheer' },
  clap: { icon: '👏', en: 'Applaud', zh: '鼓掌', clip: 'Clap' },
  cheer: { icon: '🙌', en: 'Cheer', zh: '欢呼', clip: 'Cheer' },
  laugh: { icon: '😄', en: 'Laugh', zh: '开心', clip: 'Clap' },
  idea: { icon: '💡', en: 'Idea', zh: '有想法', clip: 'Wave' },
  thanks: { icon: '✨', en: 'Thanks', zh: '谢谢', clip: 'Wave' },
};
function seatLabel(index) {
  return 'HGFEDCBA'[Math.floor(index / 12)] + String((index % 12) + 1).padStart(2, '0');
}
function seatPoint(room, index) {
  const row = Math.floor(index / 12),
    col = index % 12;
  const shift = col < 6 ? -(1.66 + (5 - col) * 0.675) : 1.66 + (col - 6) * 0.675;
  const depth = 4.538 + row * 0.94;
  return {
    ...room.at(shift, depth + 0.044),
    yaw: room.yaw,
    height: -(row + 1) * 0.155,
    aim: room.at(Math.sign(shift) * 0.6, depth),
    space: room.space,
    index,
    room: room.key,
  };
}

const seals = {
  CIRCLE:
    'M-24 17h48M-12 16V-11L0-22l12 11v27M-17-10L0-26l17 16M-4 16V6a4 4 0 0 1 8 0v10M0-11v5M-17-1h-6v17M17-1h6v17',
  UC179: 'M-22 17v-29h8V-23h6v8h5v-8h6v8h5v-8h6v11h8v29H-22M-9 17V7q0-10 9-13 9 3 9 13v10M-16-4v9M16-4v9',
  SS2102: 'M0-12Q-9-22-23-17v30Q-9 8 0 17q9-9 23-4v-30Q9-22 0-12v29M-17-9l10 2M-17-2l10 2M17-9 7-7M17-2 7 0',
  LM162: 'M0-23 19-12v22L0 21-19 10v-22ZM-12-9l12-7M13-9V6M-13 7l12 7',
  BA1130: 'M-12-12l-12 12 12 12M12-12 24 0 12 12M6-21-6 21',
  TRAM: 'M-19 11v-21q0-6 6-6h26q6 0 6 6v21q0 4-4 4h-30q-4 0-4-4ZM-19 2h38M0-16V2M-13 9h3M13 9h-3M-11 16l-4 6M11 16l4 6M-7-23H7M0-23v6',
  GB304: 'M0-22 22-10v22L0 23-22 12v-22ZM0 23V1l-22-11M0 1l22-11M-11-16 11-4V7',
  CHHALL: 'M-24 17h48M-21 11h42M-21-6h42l-21-7zM-16-9a16 14 0 0 1 32 0M-16-5v16M-6-5v16M6-5v16M16-5v16',
};
