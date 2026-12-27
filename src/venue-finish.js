// Material coordinates are room-local and measured in metres. Grain follows
// the wood across panel joints. The mipmapped noise stays quiet at a distance.
function venueFinish(own, width = 14, depth = 16.5) {
  const pixels = new Uint8Array(128 * 128 * 4);
  let seed = 7321;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
    pixels[i + 1] = (seed >>> 16) & 255;
    pixels[i + 2] = (seed >>> 8) & 255;
    pixels[i + 3] = 255;
  }
  const grain = own(new THREE.DataTexture(pixels, 128, 128));
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.magFilter = THREE.LinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  return (mat) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.venueNoise = { value: grain };
      shader.uniforms.roomSize = { value: new THREE.Vector2(width / 2, depth) };
      shader.vertexShader =
        'varying vec3 vRoomPoint;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vRoomPoint = (instanceMatrix * vec4(transformed, 1.0)).xyz;',
        );
      shader.fragmentShader =
        'uniform sampler2D venueNoise; uniform vec2 roomSize; varying vec3 vRoomPoint;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec3 p = vRoomPoint;
          vec2 plane = vec2(p.x + p.z * 0.7, p.y + p.z * 0.15);
          float warm = smoothstep(0.06, 0.23, diffuseColor.r - diffuseColor.b);
          vec2 coarse = texture2D(venueNoise, plane * 0.036).rg - 0.5;
          float detail = texture2D(venueNoise, plane * vec2(0.031,0.89) + coarse * 0.018).r - 0.5;
          float textureLight = 1.0 + 0.052 * coarse.g + warm * (0.18 * detail + 0.076 * coarse.r);
          float wallGap = min(roomSize.x-abs(p.x), min(-p.z, p.z+roomSize.y));
          float skirting = mix(0.67, 1.0, smoothstep(0.0, 0.63, p.y));
          float edges = mix(0.83, 1.0, smoothstep(0.0, 0.46, wallGap));
          diffuseColor.rgb *= textureLight * skirting * edges;
        `,
        );
    };
  };
}
