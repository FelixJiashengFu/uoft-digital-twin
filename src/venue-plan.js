// Room coordinates in metres, looking away from the entrance. Every large prop
// has one footprint shared by the renderer, both maps and the routing grid.
// Keep the first four metres free for arrivals, groups and the sliding doors.
function venuePlan(key) {
  const fixtures = [];
  function put(kind, x, d, w, l, turn = 0, variant = 0) {
    // A quarter-turn rotates both the drawing and its clearance.
    fixtures.push({ kind, x, d, w, l, turn, variant });
  }
  const sides = [-1, 1];
  function pair(kind, x, d, w, l, turn = 0, variant = 0) {
    for (const s of sides) put(kind, x * s, d, w, l, turn * s, variant);
  }
  function rows(kind, x, depths, w, l) {
    depths.forEach((d, i) => pair(kind, x, d, w, l, 0, i));
  }
  function stacks(x, depths, kind = 'shelves') {
    for (const d of depths) pair(kind, x, d, 2.68, 0.55, -1);
  }
  function platform(kind, w, d) {
    put(kind, 0, 16.4 - d / 2, w, d);
  }
  switch (key) {
    case 'RLREAD':
      pair('carrel', 3.75, 8.95, 8.9, 3.22, -1);
      pair('column', 5.98, 8.8, 0.68, 0.68);
      pair('shelves', 3.45, 16.1, 5.32, 0.61);
      break;
    case 'RLCOMMONS':
      rows('groupTable', 2.93, [5.9, 10.45], 3.72, 3.46);
      stacks(6.55, [5.4, 8.35, 11.3], 'booth');
      pair('sofa', 3.45, 15.55, 4.1, 1.35);
      put('tree', 0, 15.53, 1.32, 1.32);
      break;
    case 'HHGREAT':
      pair('banquetBench', 5.27, 8.5, 7.4, 1.18, 1);
      put('piano', -2.3, 13.33, 3.45, 3.6);
      put('lectern', 2.55, 13.66, 1.18, 0.89);
      break;
    case 'HHART':
      for (const s of sides) {
        put('artWall', s * 3.9, 6.1 + s * 0.42, 3.36, 0.48, 0, s + 1);
        put('sculpture', s * 2.35, 10.46, 1.41, 1.41, 0, s);
        put('galleryBench', s * 3.35, 13.3, 2.9, 0.72);
      }
      break;
    case 'RBBOOKS':
      stacks(6.54, [3.65, 6.58, 9.51, 12.44]);
      rows('vitrine', 2.76, [5.8, 9.13, 12.46], 3.36, 1.43);
      platform('shelves', 12.84, 0.65);
      break;
    case 'SMQUIET':
      stacks(6.53, [3.95, 6.82, 9.69, 12.56]);
      rows('readingDesk', 3.1, [5.85, 9.4, 12.95], 3.99, 2.47);
      pair('shelves', 3.61, 16.08, 5.99, 0.58);
      break;
    case 'DASTUDIO':
      rows('drafting', 3.26, [5.9, 9.52, 13.14], 4.08, 2.57);
      pair('pinup', 3.41, 15.93, 5.42, 0.56);
      break;
    case 'DAMODELS':
      put('city', 0, 9.56, 6.8, 5.72);
      pair('pinup', 6.56, 8.25, 5.6, 0.56, -1);
      pair('buildingModel', 4.05, 14.67, 3.66, 1.93);
      break;
    case 'EJRECITAL':
      rows('velvet', 3.28, [4.94, 6.32, 7.7, 9.08, 10.46], 4.56, 0.95);
      platform('concert', 12.8, 4.43);
      break;
    case 'EJENSEMBLE':
      for (let i = 0; i < 3; i++) pair('stands', 3.1, 5.3 + i * 2.34, 4.48, 1.86, 0, i);
      put('conductor', 0, 12.47, 1.89, 1.7);
      put('piano', 4.689, 14.222, 3.6, 3.62);
      put('timpani', -4.139, 13.67, 3.52, 2.44);
      break;
    case 'GOCOURT':
      pair('bleachers', 5.98, 8.24, 14.67, 1.94, -1);
      put('hoop', 0, 15.9, 1.08, 1.12);
      break;
    case 'TCFEAST':
      pair('feast', 3.52, 8.76, 9.11, 3.32, -1);
      put('highTable', 0, 15.27, 9.89, 2.02);
      break;
    case 'LWMOOT':
      platform('benchBar', 11.8, 2.92);
      pair('counsel', 3.27, 10.51, 3.9, 2.28);
      rows('banquetBench', 3.42, [5.14, 6.99], 4.68, 1.12);
      put('lectern', 0, 9.36, 1.09, 0.83, 2);
      break;
    case 'RTTRADE':
      rows('terminals', 3.24, [5.97, 9.24, 12.51], 4.52, 2.27);
      platform('ticker', 11, 0.92);
      break;
    case 'ABSKY':
      put('orrery', 0, 9.95, 2.95, 2.95);
      for (const s of sides) {
        put('telescope', s * 4.61, 6.04, 2.22, 2.22, s);
        put('galleryBench', s * 4.58, 10.21, 3.74, 0.72, s);
      }
      pair('velvet', 2.67, 13.95, 3.99, 1.07, 2);
      break;
    case 'KXCOURT':
      pair('garden', 2.78, 9.4, 3.34, 7.7);
      for (const d of [4.51, 7.74, 10.97, 14.2]) pair('pier', 4.91, d, 0.66, 0.66);
      put('fountain', 0, 14.77, 1.85, 1.85);
      break;
    case 'MSBONES':
      pair('specimen', 3.57, 6.41, 3.12, 1.72);
      put('skeleton', 0, 11.16, 2.52, 2.52);
      pair('vitrine', 4.9, 11.64, 3.65, 1.42, -1);
      break;
    case 'EXHALL':
      for (let i = 0; i < 5; i++) {
        for (const x of [1.66, 3.52, 5.38]) pair('exam', x, 5.16 + i * 1.89, 1.19, 1.35, 0, i);
      }
      put('lectern', -4.56, 15.621, 1.2, 0.92);
      break;
    case 'FIMATH':
      pair('chalk', 6.53, 8.82, 7.88, 0.68, -1);
      rows('seminar', 3.11, [5.84, 9.67], 3.97, 2.49);
      put('polyhedron', 0, 13.88, 2.02, 2.02);
      break;
    case 'PBATRIUM':
      pair('tree', 4.94, 5.88, 1.68, 1.68);
      pair('sofa', 3.67, 9.78, 4.74, 1.21, -1);
      put('reception', 0, 14.41, 6.51, 1.68);
      break;
    case 'SUCAFE':
      put('coffeeBar', -4.82, 9.176, 9.21, 3.88, 1);
      for (let i = 0; i < 3; i++) {
        put('cafeTable', 2.82, 5.72 + i * 3.6, 2.88, 2.71, 0, i);
        put('booth', 6.41, 5.72 + i * 3.6, 2.91, 1, -1);
      }
      pair('tree', 3.473, 15.641, 1.44, 1.44);
      break;
    case 'VCLOUNGE':
      pair('sofa', 3.77, 9.72, 5.6, 1.39, -1);
      pair('coffeeTable', 1.42, 9.72, 0.92, 3.88);
      pair('shelves', 4.61, 15.97, 3.6, 0.76);
      put('hearth', 0, 15.58, 4.68, 1.63);
      pair('armchair', 4.57, 5.44, 1.69, 1.58, 2);
      break;
    case 'BTSTAGE':
      rows('velvet', 3.39, [4.97, 6.34, 7.71, 9.08], 4.75, 0.92);
      platform('stageSet', 13.42, 5.44);
      break;
    case 'INSCREEN':
      rows('cinema', 3.33, [5.25, 6.77, 8.29, 9.81, 11.33], 4.82, 1.05);
      platform('screen', 12.64, 1.5);
      break;
    case 'VAICE':
      pair('rinkSide', 6.23, 8.25, 16.24, 1.49, -1);
      put('goal', 0, 14.72, 2.2, 1.13);
      break;
    case 'PRPOETRY':
      for (const d of [5.84, 10.02]) {
        pair('armchair', 4.34, d, 1.73, 1.63, -1);
        pair('coffeeTable', 2.38, d, 1.15, 1.26);
      }
      pair('tree', 5.79, 13.04, 1.51, 1.51);
      platform('shelves', 12.28, 0.74);
      break;
    case 'LMSTUDIO':
      rows('labIsland', 3.27, [5.7, 9.32, 12.94], 4.52, 2.36);
      pair('hood', 3.34, 15.67, 4.56, 1.38);
      break;
    case 'BASYSTEMS':
      rows('computer', 3.22, [5.82, 9.13, 12.44], 4.4, 2.26);
      pair('server', 4.224, 15.41, 3.1, 1.53);
      break;
    case 'SSFOLIO':
      pair('mapTable', 3.29, 7.28, 4.36, 4.05);
      pair('flatFile', 3.29, 12.51, 4.68, 1.81);
      put('globe', 0, 14.34, 1.73, 1.73);
      break;
    case 'MPOPTICS':
      pair('optics', 3.4, 8.28, 6.91, 2.83, -1);
      pair('scope', 3.49, 14.12, 4.75, 1.42);
      break;
    case 'UCARCH':
      for (let i = 0; i < 4; i++) pair('pier', 4.4, 4.76 + i * 3.39, 0.78, 0.78);
      pair('vitrine', 2.5, 9.45, 4.3, 1.42, -1);
      put('buildingModel', 0, 14.94, 4.5, 2.08);
      break;
    case 'MYMAKER':
      rows('maker', 3.35, [5.92, 10.09], 4.39, 2.59);
      pair('toolWall', 3.31, 15.25, 4.92, 1.86);
      break;
    case 'ESROCKS':
      rows('crystal', 3.14, [5.78, 9.38, 12.98], 3.49, 1.87);
      platform('strata', 12.71, 0.98);
      break;
    case 'GBBRIDGE':
      put('bridge', 0, 10.03, 9.61, 2.39);
      pair('buildingModel', 4.3, 5.67, 3.39, 1.84);
      pair('drafting', 3.35, 14.819, 4.07, 2.52);
      break;
    case 'SFPOWER':
      pair('flywheel', 3.43, 7.89, 4.07, 4.29);
      put('engine', 0, 13.55, 7.73, 2.84);
      break;
    case 'CHGALLERY':
      rows('banquetBench', 3.44, [5.47, 7.41, 9.35], 4.58, 1.08);
      platform('organ', 12.943, 4.13);
      break;
    default:
      throw new Error('Missing interior plan for ' + key);
  }
  return fixtures;
}
