const campusWeather = {
  autumn: {
    en: 'October sun',
    zh: '秋日晴空',
    date: '2026-10-08T19:00:00Z',
    sky: '#3f83ca',
    horizon: '#e0ebef',
    cloud: '#fff9ee',
    key: '#fff0d8',
    light: 1.23,
    ambient: 0.72,
    bounce: 0.34,
    fog: 360,
  },
  sunset: {
    en: 'Golden hour',
    zh: '黄昏晚霞',
    date: '2026-10-08T22:21:00Z',
    sky: '#49559a',
    horizon: '#ffb474',
    cloud: '#ffdfbd',
    key: '#ffb15f',
    light: 1.57,
    ambient: 0.61,
    bounce: 0.44,
    fog: 260,
  },
  night: {
    en: 'After dark',
    zh: '月夜灯火',
    date: '2026-10-09T01:30:00Z',
    sky: '#06132e',
    horizon: '#263f69',
    cloud: '#4b5c7d',
    key: '#a6c3fc',
    light: 0.48,
    ambient: 0.4,
    bounce: 0.445,
    fog: 245,
  },
  spring: {
    en: 'Spring bloom',
    zh: '春日花开',
    date: '2026-05-15T17:30:00Z',
    sky: '#64a6cf',
    horizon: '#eee9d4',
    cloud: '#fff8ee',
    key: '#fff4da',
    light: 1.11,
    ambient: 0.81,
    bounce: 0.4,
    fog: 335,
  },
  rain: {
    en: 'Evening rain',
    zh: '雨中校园',
    date: '2026-07-10T23:55:00Z',
    sky: '#273f62',
    horizon: '#8ca0b1',
    cloud: '#bac2cb',
    key: '#b8c9e7',
    light: 0.37,
    ambient: 0.6,
    bounce: 0.32,
    fog: 153,
  },
  snow: {
    en: 'Winter snow',
    zh: '冬日飘雪',
    date: '2027-01-21T20:20:00Z',
    sky: '#8ba9c6',
    horizon: '#f4ebdf',
    cloud: '#f8fbff',
    key: '#ffebd8',
    light: 0.86,
    ambient: 0.78,
    bounce: 0.31,
    fog: 180,
  },
};
function campusAtmosphere(world, bounce, detail) {
  const group = new THREE.Group(),
    owned = [];
  scene.add(group);
  const own = (m) => {
    owned.push(m);
    return m;
  };
  const park = campusPark(world);
  const rim = own(new THREE.PointLight('#ffca7e', 0, 8.5, 1.85));
  group.add(rim);
  const uniforms = {
    zenith: { value: new THREE.Color() },
    haze: { value: new THREE.Color() },
    clouds: { value: new THREE.Color() },
    keyDir: { value: new THREE.Vector3() },
    time: { value: 0 },
    storm: { value: 0 },
    dark: { value: 0 },
    glow: { value: 0 },
  };
  const domeMat = own(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      uniforms,
      vertexShader: `varying vec3 skyRay;
      void main(){skyRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 skyRay;
    uniform vec3 zenith,haze,clouds,keyDir;
    uniform float time,storm,dark,glow;
    float h(vec2 p){vec3 s=fract(p.xyx*.1031);s+=dot(s,s.yzx+33.33);return fract((s.x+s.y)*s.z);}
    float noise(vec2 p){
      vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
      return mix(mix(h(a),h(a+vec2(1,0)),b.x),mix(h(a+vec2(0,1)),h(a+vec2(1,1)),b.x),b.y);}
    void main(){
      vec3 ray=normalize(skyRay);
      float hy=max(.0,ray.y);
      vec3 sky=mix(haze,zenith,pow(smoothstep(0.,.83,hy),.47));
      vec2 uv=ray.xz/(.13+hy)*2.72+vec2(time*.014,0.);
      float n=.53*noise(uv)+.271*noise(uv*2.2+7.5)+.129*noise(uv*4.53)+.07*noise(uv*9.22);
      float cover=smoothstep(.51-.24*storm,.73-.21*storm,n)*smoothstep(.022,.24,hy);
      float d=max(0.,dot(ray,keyDir));
      vec3 lit=mix(vec3(1.,.934,.74),vec3(1.,.464,.122),glow);
      sky+=lit*(.41*pow(d,11.)+.39*pow(d,240.))*(1.-storm)*mix(1.,.23,dark);
      sky=mix(sky,clouds,cover*.89);
      if(dark>.1){
        vec2 p=ray.xz/(.34+hy)*225.;
        float star=step(.993,h(floor(p)))*(1.-smoothstep(.015,.29,length(fract(p)-.5)));
        sky+=vec3(.92,.95,1.)*star*(1.-cover)*smoothstep(.0,.22,hy)*(.63+.22*sin(time*1.2+53.*n));
      }
      sky+=mix(lit,vec3(.88,.93,1.),dark)*smoothstep(.99914,.99922,d)*(1.-cover)*(1.-storm);
      gl_FragColor=vec4(sky,1.);
      #include <encodings_fragment>
    }`,
    }),
  );
  const dome = new THREE.Mesh(own(new THREE.SphereGeometry(530, 36, 18)), domeMat);
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  group.add(dome);
  const precip = campusParticles(group, own);
  const colours = groundGroup.children.map((m) => ({ m, base: m.material.color.clone(), k: m.renderOrder }));
  const win = winUniforms;
  let current = '';
  function set(key) {
    if (!Object.hasOwn(campusWeather, key) || current === key) return;
    current = key;
    const c = campusWeather[key];
    scene.userData.walkFog = c.fog;
    treeSeason = '';
    setTime(Date.parse(c.date), true);
    const night = key === 'night',
      sunset = key === 'sunset',
      rain = key === 'rain',
      snow = key === 'snow';
    sun.intensity = c.light;
    sun.color.set(c.key);
    rim.intensity = night ? 1.2 : rain ? 0.48 : sunset ? 0.37 : 0;
    hemi.intensity = c.ambient;
    hemi.color.set(night ? '#7b96c8' : rain ? '#bcc9d8' : '#deedff');
    hemi.groundColor.set(night ? '#705849' : snow ? '#e3ebf0' : '#bdad92');
    bounce.intensity = c.bounce;
    bounce.color.set(night ? '#d2def7' : rain ? '#d5eeff' : '#fff1e4');
    if (night) sunDir.set(-0.58, 0.38, -0.77).normalize();
    if (sunset) sunDir.y = Math.max(0.155, sunDir.y);
    sunDir.normalize();
    sun.castShadow = !rain;
    win.uSnow.value = snow ? 0.92 : 0;
    if (rain) win.uNight.value = 0.77;
    if (sunset) win.uNight.value = 0.57;
    scene.fog.color.set(c.horizon);
    uniforms.zenith.value.set(c.sky);
    uniforms.haze.value.set(c.horizon);
    uniforms.clouds.value.set(c.cloud);
    uniforms.keyDir.value.copy(sunDir);
    uniforms.dark.value = night ? 1 : 0;
    uniforms.glow.value = sunset ? 1 : 0;
    uniforms.storm.value = rain ? 1 : snow ? 0.63 : 0;
    for (const { m, base, k } of colours) {
      m.material.color.copy(base);
      const ground = k >= -39 && k <= -24;
      if (snow && ground) m.material.color.set(k === -39 ? '#c3cbd2' : '#d1e1ec');
      if (snow && k === -20) m.material.color.set('#b4ada2');
      if (rain && k < -16) m.material.color.multiplyScalar(0.68);
      if (night) m.material.color.multiplyScalar(k === -20 ? 0.72 : 0.62);
    }
    const temp = new THREE.Color(),
      blossom = new THREE.Color('#e97ea0'),
      frost = new THREE.Color('#e5f1fb');
    for (let i = 0; i < crowns.count; i++) {
      crowns.getColorAt(i, temp);
      if (snow) temp.lerp(frost, 0.72);
      if (key === 'spring' && i % 4 === 0) temp.lerp(blossom, 0.89);
      crowns.setColorAt(i, temp);
    }
    crowns.instanceColor.needsUpdate = true;
    detail.season(key);
    renderer.shadowMap.needsUpdate = true;
  }
  function update(p, t) {
    rim.position.set(p.x + 1.48, 3.67, p.z + 1.38);
    dome.position.copy(camera.position);
    uniforms.time.value = reduceMotion ? 0 : t / 1000;
    park.update(p, current);
    precip(p, t, current);
  }
  function dispose() {
    park.dispose();
    group.removeFromParent();
    for (const { m, base } of colours) m.material.color.copy(base);
    for (const m of owned) m.dispose();
    win.uSnow.value = 0;
    delete scene.userData.walkFog;
    treeSeason = '';
  }
  set('autumn');
  return {
    set,
    update,
    dispose,
    get current() {
      return current;
    },
  };
}

// Wind, gravity and a wrapping field are evaluated in world coordinates.
// Rain forms short streaks and splashes. Petals and maple leaves tumble.
function campusParticles(group, own) {
  let seed = 22174;
  const rnd = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const seeds = Array.from({ length: 1740 }, () => ({
    x: rnd() * 38,
    z: rnd() * 38,
    phase: rnd() * 19,
    v: 0.76 + 1.06 * rnd(),
    spin: rnd() * 6.283,
  }));
  const buf = new Float32Array(seeds.length * 6);
  const drops = own(new THREE.BufferGeometry());
  drops.setAttribute('position', new THREE.BufferAttribute(buf, 3));
  const rain = new THREE.LineSegments(
    drops,
    own(new THREE.LineBasicMaterial({ color: '#b8d7ee', transparent: true, opacity: 0.46, depthWrite: false })),
  );
  const flakes = own(new THREE.BufferGeometry());
  const farray = new Float32Array(seeds.length * 3);
  flakes.setAttribute('position', new THREE.BufferAttribute(farray, 3));
  const snow = new THREE.Points(
    flakes,
    own(
      new THREE.PointsMaterial({
        color: '#fffefa',
        size: 0.06,
        transparent: true,
        opacity: 0.87,
        depthWrite: false,
      }),
    ),
  );
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 48;
  const c = sheet.getContext('2d'),
    fade = c.createRadialGradient(24, 24, 8, 24, 24, 23);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(1, '#ffffff00');
  c.fillStyle = fade;
  c.fillRect(0, 0, 48, 48);
  snow.material.map = own(new THREE.CanvasTexture(sheet));
  const shape = new THREE.Shape();
  shape.moveTo(0, -1);
  for (const [x, y] of [
    [0.2, -0.39],
    [0.5, -0.54],
    [0.42, -0.13],
    [0.96, 0.12],
    [0.64, 0.35],
    [0.72, 0.56],
    [0.16, 0.51],
    [0, 0.99],
    [-0.16, 0.51],
    [-0.72, 0.56],
    [-0.64, 0.35],
    [-0.96, 0.12],
    [-0.42, -0.13],
    [-0.5, -0.54],
    [-0.2, -0.39],
    [0, -1],
  ])
    shape.lineTo(x, y);
  const leaves = own(
    new THREE.InstancedMesh(
      own(new THREE.ShapeGeometry(shape)),
      own(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })),
      125,
    ),
  );
  const splashes = own(
    new THREE.InstancedMesh(
      own(new THREE.RingGeometry(0.9, 1, 16).rotateX(-Math.PI / 2)),
      own(new THREE.MeshBasicMaterial({ color: '#cce8f5', transparent: true, opacity: 0.36, depthWrite: false })),
      210,
    ),
  );
  // Subtle sky-reflecting wet rain puddles on paths during rain weather.
  const puddleSheet = document.createElement('canvas');
  puddleSheet.width = puddleSheet.height = 64;
  const pc = puddleSheet.getContext('2d');
  const pg = pc.createRadialGradient(32, 32, 4, 32, 32, 30);
  pg.addColorStop(0, 'rgba(130,172,202,0.52)');
  pg.addColorStop(0.62, 'rgba(110,148,178,0.34)');
  pg.addColorStop(1, 'rgba(110,148,178,0)');
  pc.fillStyle = pg;
  pc.fillRect(0, 0, 64, 64);
  const puddles = own(
    new THREE.InstancedMesh(
      own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
      own(
        new THREE.MeshBasicMaterial({
          map: own(new THREE.CanvasTexture(puddleSheet)),
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
      ),
      32,
    ),
  );
  puddles.renderOrder = -2;
  // Gliding campus birds wheeling high over St. George during calm daylight/dusk.
  const wingGeo = own(new THREE.BufferGeometry());
  wingGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0, 0, 0.22, -0.55, 0.12, -0.14, 0, 0, -0.1,
        0, 0, 0.22, 0, 0, -0.1, 0.55, 0.12, -0.14,
      ],
      3,
    ),
  );
  wingGeo.computeVertexNormals();
  const birds = own(
    new THREE.InstancedMesh(
      wingGeo,
      own(new THREE.MeshBasicMaterial({ color: '#273847', side: THREE.DoubleSide })),
      14,
    ),
  );
  // Warm golden dusk/night fireflies & soft ambient lantern motes near paths.
  const fireflies = own(
    new THREE.InstancedMesh(
      own(new THREE.SphereGeometry(0.036, 6, 5)),
      own(new THREE.MeshBasicMaterial({ color: '#ffe38c', toneMapped: false })),
      42,
    ),
  );
  for (const o of [rain, snow, leaves, splashes, puddles, birds, fireflies]) {
    o.frustumCulled = false;
    group.add(o);
  }
  const temp = new THREE.Object3D(),
    colour = new THREE.Color();
  let old = '',
    puddleCenter = null;
  const wrap = (x, r, w) => x - w * Math.floor((x - r + w * 0.5) / w);
  return (p, now, key) => {
    const t = now / 1000;
    rain.visible = splashes.visible = !reduceMotion && key === 'rain';
    puddles.visible = key === 'rain';
    snow.visible = !reduceMotion && key === 'snow';
    leaves.visible = !reduceMotion && ['spring', 'autumn', 'sunset'].includes(key);
    birds.visible = !reduceMotion && ['spring', 'autumn', 'sunset'].includes(key);
    fireflies.visible = !reduceMotion && ['sunset', 'night'].includes(key);
    if (puddles.visible && (!puddleCenter || Math.hypot(puddleCenter.x - p.x, puddleCenter.z - p.z) > 16)) {
      puddleCenter = { x: p.x, z: p.z };
      for (let i = 0; i < puddles.count; i++) {
        const s = seeds[i + 50];
        const rx = wrap(s.x * 1.1, p.x, 40), rz = wrap(s.z * 1.1, p.z, 40);
        temp.position.set(rx, 0.016, rz);
        temp.rotation.set(0, s.spin, 0);
        temp.scale.set(1.6 + s.v * 1.1, 1, 1.1 + (s.phase % 1.4));
        temp.updateMatrix();
        puddles.setMatrixAt(i, temp.matrix);
      }
      puddles.instanceMatrix.needsUpdate = true;
    }
    if (birds.visible) {
      for (let i = 0; i < birds.count; i++) {
        const s = seeds[i + 120];
        const a = t * (0.14 + 0.04 * s.v) + s.spin;
        const rad = 22 + (i % 5) * 9;
        const bx = p.x + Math.cos(a) * rad + Math.sin(t * 0.1 + i) * 6;
        const bz = p.z + Math.sin(a) * rad;
        const by = 22 + (i % 4) * 5.5 + Math.sin(t * 0.9 + s.phase) * 1.4;
        temp.position.set(bx, by, bz);
        temp.rotation.set(0, -a, Math.sin(t * 5.2 + s.phase) * 0.16);
        const flap = 0.65 + 0.55 * Math.sin(t * 7.5 + s.phase);
        temp.scale.set(0.95, flap, 0.95);
        temp.updateMatrix();
        birds.setMatrixAt(i, temp.matrix);
      }
      birds.instanceMatrix.needsUpdate = true;
    }
    if (fireflies.visible) {
      for (let i = 0; i < fireflies.count; i++) {
        const s = seeds[i + 200];
        const fx = wrap(s.x + Math.sin(t * 0.55 + s.phase) * 1.8, p.x, 30);
        const fz = wrap(s.z + Math.cos(t * 0.48 + s.spin) * 1.8, p.z, 30);
        const fy = 0.65 + 1.9 * (0.5 + 0.5 * Math.sin(t * 0.72 + s.phase));
        const pulse = 0.35 + 0.9 * Math.max(0, Math.sin(t * 2.4 + s.phase * 3));
        temp.position.set(fx, fy, fz);
        temp.rotation.set(0, 0, 0);
        temp.scale.setScalar(pulse);
        temp.updateMatrix();
        fireflies.setMatrixAt(i, temp.matrix);
      }
      fireflies.instanceMatrix.needsUpdate = true;
    }
    if (leaves.visible) {
      const blossom = key === 'spring';
      for (let i = 0; i < leaves.count; i++) {
        const s = seeds[i],
          a = s.spin + t * s.v;
        const x = wrap(s.x + t * 0.92 + Math.sin(a) * 0.89, p.x, 28),
          z = wrap(s.z + 0.33 * t + Math.cos(a * 0.83) * 0.59, p.z, 28);
        const y = wrap(s.phase - t * 0.594 * s.v, 5.5, 11);
        temp.position.set(x, y, z);
        temp.rotation.set(a * 1.36, a * 0.61, s.spin + Math.sin(t * 0.85 + s.phase));
        const radius = (blossom ? 0.023 : 0.05) * s.v * Math.min(1, y * 2, 11 - y);
        temp.scale.set(radius, radius, 1);
        temp.updateMatrix();
        leaves.setMatrixAt(i, temp.matrix);
        if (old !== key)
          leaves.setColorAt(
            i,
            colour.set((blossom ? ['#ffd0df', '#ffe3e7', '#fab6c7'] : ['#c7531e', '#ebb22a', '#bf6217'])[i % 3]),
          );
      }
      leaves.instanceMatrix.needsUpdate = true;
      if (old !== key) leaves.instanceColor.needsUpdate = true;
    }
    if (rain.visible || snow.visible) {
      let count = 0;
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i],
          flurry = snow.visible;
        const x = wrap(s.x + t * (flurry ? 0.51 : 2.88) + (flurry ? Math.sin(t + s.phase) : 0), p.x, 38);
        const z = wrap(s.z + 0.246 * t, p.z, 38);
        const y = wrap(s.phase - t * (flurry ? 0.706 : 8.4) * s.v, 6.5, 13);
        if (flurry) {
          farray[i * 3] = x;
          farray[i * 3 + 1] = y;
          farray[i * 3 + 2] = z;
        } else {
          const j = i * 6;
          buf[j] = x;
          buf[j + 1] = y;
          buf[j + 2] = z;
          buf[j + 3] = x - 0.064;
          buf[j + 4] = y + 0.31 * s.v;
          buf[j + 5] = z;
          if (y < 1.45 && count < 210) {
            temp.position.set(x, 0.029, z);
            temp.rotation.set(0, 0, 0);
            temp.scale.setScalar(0.12 * (1 - y / 1.45));
            temp.updateMatrix();
            splashes.setMatrixAt(count++, temp.matrix);
          }
        }
      }
      if (snow.visible) flakes.attributes.position.needsUpdate = true;
      else {
        drops.attributes.position.needsUpdate = true;
        splashes.count = count;
        splashes.instanceMatrix.needsUpdate = true;
      }
    }
    old = key;
  };
}
