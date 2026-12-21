// Photograph just the canvas. Chat, names, room codes and the rest of the HUD
// are never rasterised. Poses and the temporary lens do not move other users.
let photo = null;
function photoActors() {
  const people = [hero];
  for (const peer of peers.values())
    if (isHere(peer.target) && world.distance(peer.actor.p, hero.p) < 7.8 && world.sight(peer.actor.p, hero.p))
      people.push(peer.actor);
  return people;
}
function photoAim() {
  const subjects = photoActors();
  const centre = new THREE.Vector3();
  for (const a of subjects) {
    const p = a.p.seated || a.p;
    const h = inside ? world.elevation(p) : 0;
    centre.add(new THREE.Vector3(p.x, h + (a.p.seated ? 0.991 : 1.038), p.z));
  }
  centre.divideScalar(subjects.length);
  return { subjects, centre };
}
function portraitAngle(subjects, c, d, preferred) {
  if (subjects.length < 2) return preferred;
  const spots = subjects.map((a) => a.p.seated || a.p);
  let best = -Infinity,
    winner = preferred;
  for (let k = 0; k < 48; k++) {
    const yaw = preferred + (k * Math.PI) / 24,
      dx = -Math.sin(yaw),
      dz = Math.cos(yaw);
    const eye = { x: c.x + dx * d, z: c.z + dz * d };
    const angles = [];
    let quality = 0.1 * Math.cos(yaw - preferred);
    for (const q of spots) {
      if (!world.sight(q, eye)) quality -= 6;
      const x = q.x - c.x,
        z = q.z - c.z,
        depth = d - x * dx - z * dz;
      if (depth < 2) {
        quality -= 8;
        continue;
      }
      const u = (x * dz - z * dx) / depth;
      for (const a of angles) quality += Math.min(0.52, Math.abs(a - u));
      quality -= 0.26 * Math.abs(depth - d);
      if (q.index !== undefined) quality += 1.45 * Math.cos(yaw - q.yaw - Math.PI);
      angles.push(u);
      if (inside) continue;
      for (const tree of crowns.userData.base) {
        const vx = tree.x - q.x,
          vz = tree.z - q.z;
        if (Math.abs(vx) > d + 4 || Math.abs(vz) > d + 4) continue;
        const t = (vx * (eye.x - q.x) + vz * (eye.z - q.z)) / (depth * depth);
        if (t > 0.01 && t < 1.04 && Math.abs(vx * (eye.z - q.z) - vz * (eye.x - q.x)) < 0.67 * depth) quality -= 2;
      }
    }
    if (quality > best) {
      best = quality;
      winner = yaw;
    }
  }
  return winner;
}
function openPhoto() {
  if (photo) return;
  if (root.querySelector('.w-sheet:not([hidden])')) toggleSheet();
  clearInput();
  const { subjects, centre } = photoAim();
  const span = Math.max(
    ...subjects.map((a) => Math.hypot(a.root.position.x - centre.x, a.root.position.z - centre.z)),
  );
  const aspect = canvas.clientWidth / canvas.clientHeight;
  const distance = clamp(3.36 + span * Math.max(0.76, 1.75 / aspect), 3.5, 13);
  const yaw = portraitAngle(subjects, centre, distance, (hero.p.seated?.yaw ?? hero.p.yaw) + Math.PI);
  photo = {
    yaw,
    pitch: 0.094,
    focus: centre,
    distance,
    savedFov: camera.fov,
    request: 0,
    delay: false,
    flash: false,
    pose: 0,
  };
  app.classList.add('w-shooting');
  show('wPhotoUi');
  hide('wNotice');
  hide('wTimer');
  $('#wDelay').setAttribute('aria-pressed', 'false');
  canvas.focus({ preventScroll: true });
  net?.move({ ...hero.p, speed: 0 }, now, true);
}
function closePhoto() {
  if (!photo) return;
  for (const a of photoActors()) a.root.rotation.y = Math.PI - a.p.yaw;
  camera.fov = photo.savedFov;
  camera.updateProjectionMatrix();
  photo = null;
  drag = null;
  app.classList.remove('w-shooting');
  hide('wPhotoUi');
}
function photoCamera(dt) {
  const { subjects, centre } = photoAim();
  const c = photo.focus;
  c.lerp(centre, 1 - Math.exp(-dt * 5.2));
  const aspect = canvas.clientWidth / canvas.clientHeight;
  camera.fov = aspect < 1 ? 51 : 40;
  const dx = -Math.sin(photo.yaw),
    dz = Math.cos(photo.yaw);
  let d = photo.distance;
  const horizontal = Math.cos(photo.pitch);
  for (let r = 0.2; r < d; r += 0.09) {
    if (world.wall(c.x + dx * horizontal * r, c.z + dz * horizontal * r)) {
      d = Math.max(0.7, r - 0.215);
      break;
    }
  }
  const y = clamp(c.y + d * Math.sin(photo.pitch), inside ? -0.4 : 0.33, inside ? 4.15 : 14);
  camera.position.set(c.x + d * horizontal * dx, y, c.z + d * horizontal * dz);
  camera.lookAt(c);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  for (const a of subjects) {
    a.root.visible = true;
    if (!a.p.seated) a.root.rotation.y = Math.atan2(camera.position.x - a.p.x, camera.position.z - a.p.z);
  }
  for (const v of crowd) v.actor.root.visible = false;
  if (photo.request) {
    const remaining = photo.request - performance.now();
    if (remaining > 0) {
      put('wTimer', String(Math.ceil(remaining / 1000)));
      show('wTimer');
    } else {
      hide('wTimer');
      photo.flash = true;
      photo.request = 0;
    }
  }
}
function savePhoto() {
  if (!photo?.flash) return;
  photo.flash = false;
  // Render at least 1800 px on the long edge where the device allows it.
  const old = renderer.getPixelRatio();
  const ratio = Math.min(3, Math.max(old, 1800 / Math.max(canvas.clientWidth, canvas.clientHeight)));
  const image = document.createElement('canvas');
  try {
    if (ratio > old + 0.05) {
      renderer.setPixelRatio(ratio);
      renderer.render(inWorld(), camera);
    }
    image.width = canvas.width;
    image.height = canvas.height;
    const c = image.getContext('2d');
    c.drawImage(canvas, 0, 0);
    const size = Math.max(14, Math.round(image.width / 97));
    const title =
      (currentClass() ? classroomName(currentClass()) : inside ? world.building.name : 'St. George') +
      '   /   U of T Digital Twin';
    const credit = '© OpenStreetMap contributors · ODbL';
    const shade = c.createLinearGradient(0, image.height - size * 7, 0, image.height);
    shade.addColorStop(0, '#08172a00');
    shade.addColorStop(1, '#06162ba8');
    c.fillStyle = shade;
    c.fillRect(0, image.height - size * 7, image.width, size * 7);
    c.fillStyle = 'white';
    c.font = '600 ' + Math.round(size * 1.28) + 'px system-ui';
    c.fillText(title, size * 1.6, image.height - size * 2.6, image.width - size * 3.2);
    c.font = size + 'px system-ui';
    c.fillText(credit, size * 1.6, image.height - size * 1.18);
    image.toBlob((blob) => {
      if (!blob) {
        if (photo) message(W('Unable to save image.', '图片保存失败。'));
        return;
      }
      const href = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = href;
      a.download = 'UofT-Walk-' + new Date().toISOString().slice(0, 19).replaceAll(':', '-') + '.png';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 15000);
      if (photo) message(W('Photo ready', '合影已生成'), 1950);
    }, 'image/png');
  } finally {
    if (renderer.getPixelRatio() !== old) renderer.setPixelRatio(old);
  }
}
function bindPhotos() {
  on('wPhoto', openPhoto);
  on('wPhotoClose', closePhoto);
  on('wFlip', () => {
    photo.yaw += Math.PI;
  });
  on('wPhotoIn', () => {
    photo.distance = clamp(photo.distance - 0.55, 2.15, 13);
  });
  on('wPhotoOut', () => {
    photo.distance = clamp(photo.distance + 0.55, 2.15, 13);
  });
  on('wPhotoPose', () => {
    photo.pose++;
    for (const a of photoActors()) a.wave(['Clap', 'Wave', 'Cheer'][photo.pose % 3]);
  });
  on('wDelay', () => {
    photo.delay = !photo.delay;
    $('#wDelay').setAttribute('aria-pressed', String(photo.delay));
  });
  on('wShutter', () => {
    if (!photo.request) photo.request = performance.now() + (photo.delay ? 3000 : 0);
  });
}
