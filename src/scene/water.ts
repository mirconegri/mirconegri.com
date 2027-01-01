import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { MAT, contactDisc, type Zone } from "./materials";

// Waterfall from the island rim into a basin:
// - Gerstner waves displace the basin surface in the vertex shader
// - depth absorption tints deeper water darker teal
// - Jacobian foam approximation: foam where wave crests compress + at impact
// - planar reflection (Reflector) under the translucent surface
// - water caustics shader on the submerged rocks
export const waterUniforms = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.3) },
};

export function buildWater(): Zone {
  const group = new THREE.Group();
  // Basin at the front-right rim, waterfall spilling from a rock lip.
  const basinPos = new THREE.Vector3(3.4, 0, 8.6);
  const basin = new THREE.Group();
  basin.position.copy(basinPos);

  // Stone rim ring.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + (i % 3) * 0.07, 0), MAT.stone);
    stone.position.set(Math.cos(a) * 1.55, 0.12, Math.sin(a) * 1.55);
    stone.rotation.set(a * 1.3, a, 0);
    stone.castShadow = stone.receiveShadow = true;
    basin.add(stone);
  }
  // Submerged rocks with animated caustics.
  const causticMat = new THREE.MeshStandardMaterial({ color: 0x6d7a72, roughness: 0.85, flatShading: true });
  causticMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = waterUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;")
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vWPos; uniform float uTime;
        float caustic(vec2 p, float t){
          vec2 k = p; float c = 1.0; float inten = 0.005;
          for (int n = 0; n < 4; n++) {
            float tt = t * (1.0 - (3.5 / float(n + 1)));
            k = p + vec2(cos(tt - k.x) + sin(tt + k.y), sin(tt - k.y) + cos(tt + k.x));
            c += 1.0 / max(length(vec2(p.x / ((sin(k.x + tt) + 0.001) / inten), p.y / ((cos(k.y + tt) + 0.001) / inten))), 0.001);
          }
          c /= 4.0; c = 1.17 - pow(c, 1.4);
          return clamp(pow(abs(c), 7.0), 0.0, 1.6);
        }`)
      .replace("#include <opaque_fragment>", `
        outgoingLight += vec3(0.75, 0.95, 1.0) * caustic(vWPos.xz * 1.6, uTime * 0.55) * 0.3; // water caustics
        #include <opaque_fragment>`);
  };
  for (const [x, z, s] of [[-0.7, 0.4, 0.55], [0.5, -0.6, 0.7], [0.9, 0.7, 0.42], [-0.2, -1.0, 0.5]] as const) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 1), causticMat);
    rock.position.set(x, -0.18, z);
    rock.rotation.set(x * 3, z * 2, 0);
    rock.receiveShadow = true;
    basin.add(rock);
  }

  // Planar reflection under the surface.
  const reflector = new Reflector(new THREE.CircleGeometry(1.5, 40), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 1024,
    color: 0x6f96a6,
  });
  // Planar reflection at a third of the frame rate: the basin is small and
  // the surface shader animates over it, so nobody sees the cadence, but
  // the reflection pass re-renders the whole scene.
  const renderReflection = reflector.onBeforeRender.bind(reflector);
  let reflectionTick = 1; // offset from the shadow refresh frame
  reflector.onBeforeRender = (...args: Parameters<typeof renderReflection>) => {
    if (reflectionTick++ % 3 === 0) renderReflection(...args);
  };
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.y = 0.1;
  basin.add(reflector);

  // Basin surface: Gerstner waves + depth absorption + Jacobian foam.
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(1.52, 64),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: waterUniforms,
      vertexShader: `
        uniform float uTime;
        varying vec3 vPos; varying float vFoam; varying vec3 vNormalW; varying vec3 vWorld;
        // Gerstner wave sum (3 waves) with analytic jacobian for foam
        vec3 gerstner(vec2 p, vec2 dir, float steep, float len, float speed, inout float jac) {
          float k = 6.28318 / len;
          float f = k * (dot(dir, p) - speed * uTime);
          float a = steep / k;
          jac += steep * k * a * sin(f) * 0.5;
          return vec3(dir.x * a * cos(f), a * sin(f), dir.y * a * cos(f));
        }
        void main() {
          vec3 pos = position;
          float jac = 0.0;
          pos += gerstner(pos.xy, normalize(vec2(1.0, 0.35)), 0.16, 1.15, 0.55, jac);
          pos += gerstner(pos.xy, normalize(vec2(-0.6, 1.0)), 0.11, 0.62, 0.8, jac);
          pos += gerstner(pos.xy, normalize(vec2(0.2, -1.0)), 0.07, 0.34, 1.15, jac);
          vFoam = clamp(jac * 2.4 - 0.32, 0.0, 1.0); // jacobian foam on compressing crests
          vPos = pos;
          vNormalW = normalize(normalMatrix * vec3(jac * 0.6, 1.0, jac * 0.4));
          vWorld = (modelMatrix * vec4(pos, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }`,
      fragmentShader: `
        uniform float uTime, uNight; uniform vec3 uSunDir;
        varying vec3 vPos; varying float vFoam; varying vec3 vNormalW; varying vec3 vWorld;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
        void main() {
          float r = length(vPos.xy) / 1.52;
          // depth absorption: centre deep teal, edges pale
          vec3 shallow = vec3(0.62, 0.82, 0.84);
          vec3 deep = vec3(0.05, 0.32, 0.42);
          vec3 col = mix(deep, shallow, pow(r, 1.6));
          // impact foam ring where the waterfall lands (offset toward the fall)
          float impact = smoothstep(0.55, 0.0, length(vPos.xy - vec2(-0.55, 0.75)));
          float foamN = noise(vPos.xy * 14.0 + uTime * 1.4) * noise(vPos.xy * 26.0 - uTime * 2.1);
          float foam = clamp(vFoam + impact * smoothstep(0.18, 0.5, foamN + impact * 0.35), 0.0, 1.0);
          col = mix(col, vec3(0.97, 0.99, 0.98), foam * 0.9);
          // sun glint
          vec3 viewDir = normalize(cameraPosition - vWorld);
          float spec = pow(max(dot(reflect(-normalize(uSunDir), normalize(vNormalW)), viewDir), 0.0), 90.0);
          col += vec3(1.0, 0.92, 0.78) * spec * 0.9;
          col *= 1.0 - uNight * 0.62;
          gl_FragColor = vec4(col, 0.85 + foam * 0.14);
        }`,
    }));
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 0.16;
  surface.renderOrder = 4;
  basin.add(surface);
  group.add(basin);
  group.add(contactDisc(1.9, basinPos.x, basinPos.z));

  // Waterfall sheet from a rock lip above the basin, scrolling foam shader.
  const lip = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), MAT.stone);
  lip.position.set(2.55, 1.62, 9.75);
  lip.scale.set(0.92, 0.58, 0.8);
  lip.castShadow = lip.receiveShadow = true;
  group.add(lip);
  const fall = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 1.95, 1, 24),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: waterUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv;
        vec3 p = position; p.z += sin(uv.y * 3.14159) * 0.22;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `
        uniform float uTime, uNight; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
        void main(){
          float streaks = noise(vec2(vUv.x * 22.0, vUv.y * 3.0 + uTime * 2.6));
          float body = noise(vec2(vUv.x * 7.0, vUv.y * 2.0 + uTime * 1.7));
          float edge = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
          float alpha = edge * (0.34 + streaks * 0.4 + body * 0.3);
          vec3 col = mix(vec3(0.55, 0.78, 0.85), vec3(0.97, 0.99, 0.98), streaks);
          col *= 1.0 - uNight * 0.6;
          gl_FragColor = vec4(col, alpha);
        }`,
    }));
  fall.position.set(2.85, 1.05, 9.35);
  fall.rotation.y = 0.5;
  fall.renderOrder = 5;
  group.add(fall);

  // Stream ribbon from the basin toward the rim.
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x4d8fa3, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.85 }));
  stream.rotation.x = -Math.PI / 2;
  stream.rotation.z = 0.5;
  stream.position.set(4.6, 0.05, 9.9);
  stream.receiveShadow = true;
  group.add(stream);

  return {
    group,
    update: (_dt, t, day) => {
      waterUniforms.uTime.value = t;
      waterUniforms.uNight.value = Math.max(0, (day - 0.82) / 0.18);
    },
  };
}
