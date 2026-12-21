// Only decode Blender's skinned GLB when the walker is opened. Each clone
// shares geometry/materials but has its own skeleton, bones and animation time.
const walkPortraits = __CAMPUS_PORTRAITS__;
const castNames = ['Kai', 'Mina', 'Jules', 'Robin', 'Guide'];
const turnDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const facePoint = (a, b) => Math.atan2(b.x - a.x, a.z - b.z);
let castPromise;
function loadCampusCast() {
  if (castPromise) return castPromise;
  castPromise = new Promise((resolve, reject) => {
    const bytes = Uint8Array.from(atob('__CAMPUS_CAST__'), (v) => v.charCodeAt(0));
    new THREE.GLTFLoader().parse(bytes.buffer, '', resolve, reject);
  }).then(({ scene: template, animations }) => {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 96;
    const c = sheet.getContext('2d'),
      falloff = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    falloff.addColorStop(0, '#1525368a');
    falloff.addColorStop(0.46, '#1c263d4d');
    falloff.addColorStop(1, '#121c2a00');
    c.fillStyle = falloff;
    c.fillRect(0, 0, 96, 96);
    const disc = new THREE.PlaneGeometry(1.22, 0.86).rotateX(-Math.PI / 2);
    const shadow = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(sheet),
      transparent: true,
      depthWrite: false,
    });
    const colours = ['#387fc4', '#d8874c', '#bf506c', '#218677', '#faa138'];
    const speechPoint = new THREE.Vector3();
    template.traverse((obj) => {
      if (obj.isSkinnedMesh) {
        obj.material.side = THREE.FrontSide;
        obj.material.roughness = 0.93;
      }
    });
    function actor(avatar, kind, name) {
      const root = THREE.SkeletonUtils.clone(template);
      const skin = root.getObjectByName(castNames[avatar]);
      for (const n of castNames) {
        const mesh = root.getObjectByName(n);
        if (mesh !== skin) mesh.removeFromParent();
      }
      skin.frustumCulled = false;
      skin.castShadow = true;
      skin.receiveShadow = true;
      const mixer = new THREE.AnimationMixer(root);
      const actions = Object.fromEntries(animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
      // Use the authored arm keys as an upper-body layer so waving never
      // interrupts foot placement, even in the middle of a run.
      const gesture = animations.find((clip) => clip.name === 'Wave');
      const arm = gesture.tracks
        .filter((t) => /^(UpperArmR|ForearmR|HandR)\.quaternion$/.test(t.name))
        .map((t) => ({ bone: root.getObjectByName(t.name.split('.')[0]), keys: t.createInterpolant() }));
      const rotation = new THREE.Quaternion();
      const blob = new THREE.Mesh(disc, shadow);
      blob.position.y = 0.027;
      root.add(blob);
      scene.add(root);
      const tag = document.createElement('div'),
        bubble = document.createElement('span'),
        label = document.createElement('b');
      tag.className = 'walk-tag ' + kind;
      tag.style.setProperty('--tag-color', colours[avatar]);
      bubble.hidden = true;
      label.textContent = name;
      label.dir = bubble.dir = 'auto';
      tag.append(bubble, label);
      $('#walkTags').append(tag);
      const p = { x: 0, z: 0, yaw: 0, speed: 0 };
      let waveUntil = 0,
        hideSpeech = 0,
        bearing = 0,
        motion = '',
        first = true;
      function play(next) {
        if (next === motion) return;
        const old = actions[motion],
          action = actions[next];
        if (old) old.fadeOut(0.15);
        action.reset();
        if (old) action.fadeIn(0.15);
        if (next === 'Idle') action.time = ((hash(name) % 997) / 997) * 2.8;
        action.play();
        motion = next;
      }
      function update(dt, now, focus, showTag = true) {
        const range = Math.hypot(focus.x - p.x, focus.z - p.z);
        root.visible = range < 95;
        if (!root.visible) {
          tag.hidden = true;
          first = true;
          return;
        }
        if (!bubble.hidden && now > hideSpeech) bubble.hidden = true;
        const activeWave = waveUntil > now;
        const next = p.speed > 3.12 ? 'Run' : p.speed > 0.1 ? 'Walk' : 'Idle';
        play(next);
        if (next === 'Walk') actions.Walk.timeScale = clamp(p.speed / 1.3, 0.65, 1.85);
        if (next === 'Run') actions.Run.timeScale = clamp(p.speed / 3.24, 0.85, 1.65);
        bearing = first ? p.yaw : bearing + turnDelta(bearing, p.yaw) * (1 - Math.exp(-dt * 14));
        first = false;
        root.rotation.y = Math.PI - bearing;
        root.position.set(p.x, 0, p.z);
        if (range < 48 || showTag) {
          mixer.update(dt);
          if (activeWave) {
            const t = 1 - (waveUntil - now) / 1633;
            const weight = smooth(0, 0.12, t) * smooth(0, 0.14, 1 - t);
            for (const { bone, keys } of arm)
              bone.quaternion.slerp(rotation.fromArray(keys.evaluate(t * gesture.duration)), weight);
          }
        }
        if (!root.visible || !showTag || range > 36 || (!name && bubble.hidden)) {
          tag.hidden = true;
          return;
        }
        speechPoint.set(p.x, 2.03, p.z).project(camera);
        const x = ((speechPoint.x + 1) * canvas.clientWidth) / 2;
        const y = ((1 - speechPoint.y) * canvas.clientHeight) / 2;
        tag.hidden =
          speechPoint.z > 1 ||
          speechPoint.z < -1 ||
          x < -2 ||
          x > canvas.clientWidth + 2 ||
          y < -1 ||
          y > canvas.clientHeight;
        if (!tag.hidden) {
          const edge = bubble.hidden ? 32 : Math.min(112, canvas.clientWidth * 0.35);
          tag.style.left = clamp(x, edge, canvas.clientWidth - edge).toFixed(1) + 'px';
          tag.style.top = Math.max(bubble.hidden ? 32 : 79, y).toFixed(1) + 'px';
          tag.style.zIndex = String(100 - Math.round(range));
          label.hidden = !name;
        }
      }
      function say(text, ms = 4600) {
        bubble.textContent = text;
        bubble.hidden = false;
        hideSpeech = performance.now() + ms;
      }
      function wave() {
        waveUntil = performance.now() + 1633;
      }
      function remove() {
        mixer.stopAllAction();
        mixer.uncacheRoot(root);
        skin.skeleton.dispose();
        root.removeFromParent();
        tag.remove();
      }
      return {
        p,
        root,
        tag,
        update,
        wave,
        say,
        remove,
        avatar,
        kind,
        get motion() {
          return performance.now() < waveUntil ? 'Wave' : motion;
        },
        get speaking() {
          return !bubble.hidden;
        },
      };
    }
    return { actor };
  });
  return castPromise;
}
