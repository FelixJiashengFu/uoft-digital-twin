// Room-local clearances in metres. Every furnishing is created from its
// occupied rectangle so the map, camera obstruction test and route agree.
function galleryPlan(venue) {
  const {
    size: [w, d],
    layout,
    focus,
    side,
  } = venue;
  const a = w / 2,
    far = d - 0.47,
    bank = a - 1.57,
    x = a / 2 + 0.376,
    fixtures = [];
  const sides = [-1, 1];
  function put(kind, u, v, width, length, turn = 0, variant = 0) {
    const model = galleryObjects[kind];
    if (!model) throw new Error('Missing exhibit ' + kind);
    let scale = 1;
    if (model[2]) {
      scale = Math.min(1, width / model[2], length / model[3]);
      width = model[2] * scale;
      length = model[3] * scale;
    }
    const half = (turn % 2 ? length : width) / 2;
    const border = a - Math.abs(u) - half;
    if (u && border > 0.654 && border < 1.033) {
      // Side walls do not accept narrow blind alleys. Pull a fixed specimen
      // inward where it has room, or mount the case flush to the wall.
      const inset = Math.abs(u) - half > 1.21 && turn === 0 ? 1.044 : 0.539;
      u = Math.sign(u) * (a - half - inset);
    }
    fixtures.push({ kind, x: u, d: v, w: width, l: length, turn, variant, scale });
  }
  const both = (kind, u, v, width, length, turn = 0, j = 0) => {
    for (const s of sides) put(kind, s * u, v, width, length, turn * s, j + (s > 0 ? 1 : 0));
  };
  // A display with a fixed native footprint should actually touch the back
  // mounting strip. Leave an aisle at both ends, never a body-width pocket.
  function rear(kind, len = 1.08, span = w - 2.25) {
    const maxSpan =
      ['rinkView', 'pitGallery', 'naveLibrary', 'organ', 'podHall', 'curtains', 'sunLounge', 'trussHall'].includes(
        kind,
      ) || w < 10
        ? w - 1.028
        : w - 2.222;
    const width = span > w - 2.021 ? maxSpan : span;
    put(kind, 0, far - len / 2, width, len);
    const placed = fixtures.at(-1);
    placed.d = far - placed.l / 2;
  }
  const flank = (kind, sign, at, span, deep) => put(kind, sign * (a - 0.51 - deep / 2), at, span, deep, -sign);
  const axis = (kind, len, span, depth) => put(kind, 0, depth, span, len);
  function desks(kind, rows, start, finish, length) {
    for (let i = 0; i < rows; i++)
      both(kind, x, start + ((finish - start) * i) / Math.max(1, rows - 1), bank, length, 0, i * 2);
  }
  switch (layout) {
    case 'passage':
      flank(focus, -1, 8.12, 7.48, 1.42);
      flank(side, 1, 8.51, 6.64, 1.32);
      rear('galleryBench', 0.78, 4.24);
      break;
    case 'atrium': {
      const stairs = ['cascade', 'spiral', 'pinkStair', 'whiteStair', 'redStair'].includes(focus);
      if (stairs) {
        const arc = focus === 'spiral';
        put(focus, arc ? -1.44 : 0, far - 4.89, arc ? 7.36 : w - 2.36, 9.43);
        for (const s of sides) put(side, s * 3.79, 5.59, 4.13, 2.51, 0, s > 0 ? 1 : 0);
      } else if (focus === 'ribVault') {
        both('columns', 4.32, 9.48, 1.02, 9.74);
        rear(side, 4.22, 6.57);
        both(focus, 5.86, 9.15, 8.39, 0.91, -1);
      } else if (focus === 'brickLane') {
        flank(focus, -1, d / 2, d - 1.141, 0.98);
        flank('columns', 1, d / 2, d - 1.14, 1.48);
        both('galleryBench', 3.94, 8.71, 6.23, 0.85, -1);
        rear(side, 1.52, w - 6.45);
      } else {
        const pit = focus === 'pitGallery';
        if (focus === 'curveGallery') {
          flank(focus, -1, 8.68, 13.18, 1.44);
          rear(side, 1.1, w - 3.41);
          both('armchair', 3.19, 7.19, 1.58, 1.54, -1);
          both('sofa', 3.54, 12.67, 3.26, 1.05);
        } else {
          rear(focus, 1.34, w - 1.73);
          for (const s of sides) {
            flank(pit ? 'booth' : 'sofa', s, 9.57, 8.67, 1.37);
            for (const p of [5.63, 9.82, 13.642])
              put(side, (pit ? 3.051 : 3.293) * s, p, pit ? 2.81 : 3.85, pit ? 2.61 : 2.1, 0, p > 7 ? 1 : 0);
          }
        }
      }
      break;
    }
    case 'nave':
    case 'round':
    case 'galleryStudy': {
      const chapel = layout === 'nave' && focus !== 'naveLibrary';
      const reading = focus === 'naveLibrary' || focus === 'trussHall';
      const target = side === 'organ' ? side : focus;
      rear(target, reading ? 1.76 : 3.63, w - 1.9);
      if (reading) {
        for (const s of sides) flank(side, s, 9.04, d - 6.74, 0.57);
        for (const v of [5.72, 9.474, 13.125]) both('longStudy', 3.27, v, 4.15, 2.48);
      } else {
        for (const s of sides) flank(side === 'organ' ? focus : side, s, 8.31, 7.45, 1.369);
        for (let j = 0; j < 5; j++) both(chapel ? 'choir' : 'baderSeats', 3.07, 5.03 + j * 1.68, 3.98, 1.16, 0, j);
      }
      break;
    }
    case 'arena':
      if (focus === 'drone') {
        axis(focus, d - 7.26, w - 6.41, d / 2 + 1.03);
        both(side, a - 1.389, d / 2 + 0.23, d - 1.96, 1.86, -1);
      } else {
        rear(focus, 5.07, w - 1.53);
        both(side, 3.622, 8.44, 5.23, 6.12, 2);
      }
      break;
    case 'instrument':
      axis(focus, 4.67, w - 6.59, 9.53);
      rear(side, 2.67, w - 1.74);
      both('studyBar', a - 0.94, 8.31, 6.61, 1.19, -1);
      break;
    case 'long':
      if (focus === 'studyBar') {
        flank(focus, 1, d / 2, 13.167, 1.78);
        for (const depth of [5.58, 9.57, 13.58]) put(side, -2.97, depth, 1.89, 1.62, 1);
        rear('journals', 0.781, 5.815);
      } else if (['flume', 'podBridge'].includes(focus)) {
        if (focus === 'podBridge') {
          both('podBridge', 1.547, 9.44, 10.491, 0.222, -1);
          rear('podDoor', 2.41, 5.972);
        } else axis(focus, d - 7.112, 3.66, d / 2 + 0.929);
        flank(side, -1, 9.6, 8.93, 1.48);
        flank(side, 1, 9.421, 9.89, 1.48);
      } else {
        flank(side, -1, 8.97, 7.85, 2.61);
        flank(side, 1, 8.97, 7.85, 2.61);
        rear(focus, 3.21, w - 1.8);
        if (focus === 'moon') both('galleryBench', 1.91, 7.82, 3.49, 0.721, -1);
      }
      break;
    case 'display':
      if (['telescope', 'polyhedron', 'sculpture', 'trussModel', 'crystal'].includes(focus)) {
        for (const dep of [5.91, 10.01]) both(focus, x, dep, bank, 3.12, 0, dep > 8 ? 2 : 0);
        rear(side, 2.57, w - 2.78);
      } else if (focus === 'earthCut' || focus === 'wavebench' || focus === 'press') {
        axis(focus, 3.51, w - 5.55, 9.98);
        both(side, 3.48, 5.29, bank, 1.78);
        rear('galleryBench', 0.746, 3.66);
      } else {
        both(focus, x, 6.202, bank, 2.55);
        both(side, x, 10.41, bank, 2.53);
        rear(focus, 1.313, w - 1.885);
      }
      break;
    case 'archive':
      both(focus, x, 6.26, bank, 2.47);
      both(side, x, w < 10 ? 9.458 : 10.62, bank, w < 10 ? 2.326 : 3.36);
      rear(focus, 0.876, w - 2.51);
      break;
    case 'workstation':
      desks(focus === 'displayWall' || focus === 'server' ? side : focus, 3, 5.72, 11.31, 2.29);
      if (focus === 'server') {
        rear('server', 1.56, 3.15);
      } else rear(focus === 'displayWall' ? focus : side, 1.81, w - 2.37);
      break;
    case 'islands':
      for (const p of [5.77, 9.3, 12.85]) both(focus, x, p, bank, 2.56, 0, Math.floor(p) % 3);
      rear(side, 1.19, w - 2.06);
      break;
    case 'workshop':
      both(focus, x, 6.39, bank, 3.28);
      both(side, x, 11.29, bank, 2.83);
      rear(focus === 'skateShop' ? 'lockers' : 'materialWall', 0.87, w - 2.02);
      break;
    case 'studio':
    case 'project':
    case 'drafting': {
      const wall = ['whiteboard', 'pinup', 'lightingRig'].includes(focus);
      if (wall) {
        const middle = side === 'glassPod' ? 'longStudy' : side;
        if (side === 'glassPod') {
          put(side, -x, 7.47, bank, 5.7);
          put(middle, x, 7.37, bank, 2.88);
        } else if (side === 'city') axis(side, 4.99, w - 3.41, 7.72);
        else if (side === 'curtains') {
          rear(side, 1.78, w - 1.81);
          both(focus, x, 7.31, bank, 3.76);
          break;
        } else both(middle, x, 7.61, bank, 3.01);
        rear(focus, 1.123, w - 2.61);
      } else {
        both(focus, x, 5.925, bank, 2.92);
        if (side === 'city') axis(side, 4.98, w - 3, 11.54);
        else if (side === 'whiteboard') rear(side, 0.79, w - 1.93);
        else both(side, x, 10.569, bank, 2.7);
      }
      break;
    }
    case 'library': {
      const arc = focus === 'curvedStacks' || focus === 'curvedDesk';
      if (arc) {
        rear(focus, 3.273, w - 1.45);
        desks(side, 2, 5.86, 10.18, 2.65);
        break;
      }
      const ref = ['journals', 'manuscript'].includes(focus);
      for (const s of sides) flank(ref ? focus : 'shelves', s, d / 2 - 0.362, 11.963, 0.67);
      for (const v of [5.66, 9.23, 12.78])
        both(
          ref ? (side === 'chalk' || side === 'flatFile' ? 'readingDesk' : side) : focus,
          side === 'vitrine' ? 2.936 : 3.283,
          v,
          3.966,
          2.612,
        );
      rear(ref && side === 'studyTable' ? focus : side, 1.12, w - 2.02);
      break;
    }
    case 'stacks':
      for (const s of sides) {
        for (const u of [1.63, a - 1.998]) put(focus, s * u, 8.637, 8.524, 0.768, -s);
      }
      rear(side, 1.75, w - 2);
      break;
    case 'study':
      if (focus === 'oakPods') {
        for (const s of sides) flank(focus, s, 7.83, 6.89, 2.07);
        axis('longStudy', 2.45, 2.65, 8.255);
      } else desks(focus, 2, 5.69, 9.98, 2.76);
      rear(side, 1.23, w - 1.91);
      break;
    case 'lounge':
      if (focus === 'physicsPod') {
        put(focus, -3.439, 9.24, 4.81, 6.61);
        put(side, 4.15, 8.71, 7.59, 3.441, -1);
        put('armchair', -0.372, 5.02, 1.5, 1.409);
      } else {
        const depth = focus === 'hearth' ? 1.68 : focus === 'bleachers' ? 2.48 : 1.526;
        both(focus, a - 0.41 - depth / 2, 7.35, 5.38, depth, -1);
        rear(side, 1.944, w - 1.783);
        if (['hearth', 'studyBar', 'sofa', 'slatAlcove'].includes(focus)) {
          both('coffeeTable', a - 2.846, 7.066, 1.028, 1.055);
        }
      }
      break;
    case 'fitness':
    case 'movement':
      for (const p of [5.84, 9.71]) both(focus, x, p, bank, 2.93, 0, p > 7 ? 1 : 0);
      rear(side, side === 'mirror' ? 1.32 : 2.877, w - 2.36);
      break;
    case 'team':
    case 'games':
      if (layout === 'team') {
        both(focus, a - 1.061, 8.01, 8.72, 1.14, -1);
        rear(side, 1.3, w - 1.42);
        both('galleryBench', 2.11, 8.69, 5.46, 0.738, -1);
      } else {
        put(focus, -x, 8.66, bank, 3.18);
        put(side, x, 8.66, bank, 3.18);
        rear('sofa', 1.198, w - 3.237);
        both('cafeTable', 2.96, 5.24, 2.211, 1.863);
      }
      break;
    case 'examination':
      for (const p of [5, 7.14, 9.28, 11.42, 13.56]) {
        both(focus, 1.63, p, 1.2, 1.36);
        both(focus, 3.52, p, 1.2, 1.36);
        both(focus, 5.47, p, 1.2, 1.36);
      }
      if (side === 'columns') both(side, 2.572, d / 2, 0.52, 5.1);
      else rear(side, 1.66, w - 2.39);
      break;
    case 'stage':
      rear(focus, 2.2, w - 1.32);
      put(side, 1.56, 12.08, 2.23, 2.35);
      put('piano', -3.49, 12.21, 3.62, 3.62);
      desks('foldSeats', 2, 5.24, 7.51, 1.13);
      break;
    case 'cafe':
      if (w < 10) {
        flank(focus, -1, 8.34, 7.887, 3.232);
        put(side, 2.26, 5.86, 2.71, 2.64);
        put(side, 2.26, 10.53, 2.71, 2.64);
        break;
      }
      flank(focus, -1, 8.84, 8.73, 3.73);
      for (const p of [5.99, 9.42, 12.81]) put(side, 2.51, p, 3.91, side === 'booth' ? 2.196 : 2.69);
      if (side !== 'booth') flank('booth', 1, 9.36, 9.62, 1.06);
      break;
    case 'council':
      if (focus === 'benchBar') {
        rear(focus, 2.9, w - 2.225);
        both('counsel', 3.461, 8.861, 4.1, 2.372);
        both(side, 3.174, 5.184, 4.1, 0.76);
      } else {
        axis(focus === 'whiteboard' ? side : focus, 4.127, w - 4.137, 8.621);
        rear(focus === 'whiteboard' ? focus : side, 1.24, w - 2.22);
        both('galleryBench', 3.633, 4.79, 3.73, 0.704);
      }
      break;
    case 'seminar':
      if (focus === 'glassPod') {
        both(focus, x, 7.19, bank, 4.78);
        rear(side, 0.86, w - 1.73);
      } else {
        const isPanel = ['whiteboard', 'chalk', 'smartBoard'].includes(focus);
        const work =
          isPanel && side !== 'displayWall'
            ? side
            : focus === 'journals' || focus === 'foldSeats' || side === 'displayWall'
              ? 'seminar'
              : focus;
        if (focus === 'foldSeats') desks(focus, 3, 5.17, 9.91, 1.147);
        else if (focus === 'journals') {
          both('seminar', x, 6.57, bank, 2.54);
          both(focus, x, 9.85, bank, 1.648);
        } else desks(work, 2, 5.84, 9.42, 2.62);
        if (side === 'displayWall' && isPanel) {
          put(focus, -2.615, 11.926, 4.575, 0.76);
          put(side, 2.615, 11.926, 4.575, 0.76);
        } else rear(isPanel ? focus : side, 1.19, w - 1.817);
      }
      break;
    case 'forum':
      if (focus === 'lectern' || focus === 'podHall') {
        desks(focus === 'podHall' ? 'podRow' : 'foldSeats', 3, 4.95, 9.48, focus === 'podHall' ? 1.708 : 1.1);
        put('lectern', -1.8, d - 3.31, 1.25, 1);
        rear(focus === 'podHall' ? focus : side, 1.21, w - 1.51);
      } else {
        axis(focus, 4.796, w - 7.56, 9.056);
        both('galleryBench', 4.954, 8.72, 4.38, 0.945, -1);
        rear(side, 1.866, w - 2.94);
      }
      break;
    case 'media': {
      const technical = ['mixing', 'broadcast', 'headphones', 'enlarger', 'filmReel'].includes(focus);
      if (technical) {
        if (focus === 'headphones') desks(focus, 2, 5.604, 8.713, 2.05);
        else axis(focus, 2.545, Math.min(5.37, w - 3.26), 6.946);
        rear(side, side === 'glassBooth' ? 3.271 : 2.221, w - 2.439);
        if (focus !== 'headphones') both('armchair', a - 1.951, 5.069, 1.648, 1.489, -1);
      } else {
        desks(side, 3, 5.01, 9.187, 1.084);
        rear(focus, 1.209, w - 2.66);
      }
      break;
    }
    case 'bench':
      if (focus === 'lectern') {
        desks('lectureRows', 4, 5.07, 10.31, 1.255);
        put(focus, 0, 12.48, 1.223, 1);
        rear(side, 0.68, 6.89);
      } else {
        desks(focus, 5, 5.04, 11.72, 1.214);
        rear(side, 1.88, w - 2.683);
      }
      break;
    case 'practice':
      put(focus, -2.489, 8.33, 4.102, 3.76);
      put(side, 2.463, 8.21, 4.059, 3.74);
      rear('galleryBench', 0.867, 5.687);
      break;
    case 'reception':
      axis(focus, 2.223, w - 3.378, 8.203);
      rear(side, 1.657, w - 2.657);
      both('armchair', x, 5.047, 1.56, 1.47);
      break;
    case 'commons':
      if (focus === 'glassPod') {
        flank(focus, -1, 9.36, 8.66, 3.78);
        put(side, 2.985, 6.59, 5.14, 2.833);
        put(side, 2.985, 11.25, 5.14, 2.833);
      } else {
        desks(focus, 2, 5.958, 10.31, 3.051);
      }
      rear(side, 1.64, w - 2.137);
      break;
    case 'feast':
      both(focus, x, 9.28, d - 7.24, 3.131, -1);
      rear(side, 2.289, w - 4.397);
      break;
    case 'green':
    case 'garden':
      both(focus, 3.372, 9.215, d - 7.847, 4.109, -1);
      rear(side, 2.173, w - 2.279);
      break;
    default:
      throw Error('Missing room layout ' + layout);
  }
  return fixtures;
}
