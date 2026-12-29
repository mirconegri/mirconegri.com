import * as THREE from "three";
import { fbm, rng, type Zone } from "./materials";

// Sky dome, alpine valley backdrop, sea of clouds below the island.
// The cloud sea is a raymarched fbm volume in the fragment shader
// (raymarched clouds), kept cheap: 18 steps on one large disc.
export const skyUniforms = {
  uTop: { value: new THREE.Color(0x5f9fd6) },
  uHorizon: { value: new THREE.Color(0xdcecf2) },
  uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.3) },
  uSunColor: { value: new THREE.Color(0xfff2d8) },
  uNight: { value: 0 },
  uTime: { value: 0 },
};
export const cloudUniforms = {
  uTime: { value: 0 },
  uSunDir: skyUniforms.uSunDir,
  uSunColor: { value: new THREE.Color(0xffffff) },
  uShadow: { value: new THREE.Color(0x9db8cc) },
  uNight: skyUniforms.uNight,
};

export function buildSky(scene: THREE.Scene): Zone {
  const group = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(220, 40, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: skyUniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 uTop, uHorizon, uSunColor; uniform vec3 uSunDir;
        uniform float uNight, uTime;
        float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
        void main(){
          float h = clamp(vDir.y, -0.12, 1.0);
          vec3 col = mix(uHorizon, uTop, pow(max(h, 0.0), 0.55));
          float sun = max(dot(vDir, normalize(uSunDir)), 0.0);
          col += uSunColor * (pow(sun, 350.0) * 3.2 + pow(sun, 24.0) * 0.35); // sun disc + glow
          // stars fade in at night
          vec3 cell = floor(vDir * 160.0);
          float star = step(0.9985, hash(cell)) * uNight * smoothstep(0.02, 0.3, vDir.y);
          col += vec3(0.9, 0.95, 1.0) * star * (0.6 + 0.4 * sin(uTime * 3.0 + hash(cell + 1.0) * 40.0));
          gl_FragColor = vec4(col, 1.0);
        }`,
    }));
  group.add(dome);

  // Alpine valley far below/behind: layered ridges in fog colours.
  const rand = rng(99);
  const ridgeMat = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true });
  const ridges: [number, number, number][] = [[0x7d9a86, 118, -38], [0x68846e, 96, -32], [0x55755c, 78, -27]];
  for (const [color, dist, baseY] of ridges) {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + rand() * 0.14;
      if (Math.sin(a) > 0.55) continue; // keep the front open
      const h = 12 + rand() * 17;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(10 + rand() * 13, h, 6), ridgeMat(color));
      peak.position.set(Math.cos(a) * dist, baseY + h / 2, Math.sin(a) * dist);
      peak.rotation.y = rand() * Math.PI;
      group.add(peak);
      if (h > 25) { // snow cap
        const cap = new THREE.Mesh(new THREE.ConeGeometry(3.4, h * 0.2, 6),
          new THREE.MeshStandardMaterial({ color: 0xf2f5f7, roughness: 0.65, flatShading: true }));
        cap.position.copy(peak.position); cap.position.y += h * 0.4;
        cap.rotation.y = peak.rotation.y;
        group.add(cap);
      }
    }
  }
  // Valley floor patchwork far below, mostly hidden by clouds.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(150, 48),
    new THREE.MeshStandardMaterial({ color: 0x7d9a68, roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -34;
  group.add(floor);
  for (let i = 0; i < 60; i++) {
    const field = new THREE.Mesh(new THREE.PlaneGeometry(6 + rand() * 12, 5 + rand() * 9),
      new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.26 + rand() * 0.08, 0.42, 0.3 + rand() * 0.22), roughness: 1 }));
    field.rotation.x = -Math.PI / 2;
    field.rotation.z = rand() * Math.PI;
    const a = rand() * Math.PI * 2, r = 26 + rand() * 95;
    field.position.set(Math.cos(a) * r, -33.8 + rand() * 0.3, Math.sin(a) * r);
    group.add(field);
  }

  // Raymarched cloud sea: fbm density marched through a slab below the island.
  const clouds = new THREE.Mesh(
    new THREE.CircleGeometry(160, 64),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: cloudUniforms,
      vertexShader: `varying vec3 vWorld; void main(){
        vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
        varying vec3 vWorld;
        uniform float uTime, uNight; uniform vec3 uSunDir, uSunColor, uShadow;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
        void main(){
          // raymarch a thin slab: sample density along the view ray
          vec3 ro = cameraPosition;
          vec3 rd = normalize(vWorld - ro);
          float alpha = 0.0; vec3 col = vec3(0.0);
          vec2 drift = vec2(uTime * 0.008, uTime * 0.003);
          for (int i = 0; i < 18; i++) {
            float t = float(i) / 18.0;
            vec3 p = ro + rd * (length(vWorld - ro) * (0.82 + t * 0.36));
            float d = fbm(p.xz * 0.028 + drift + t * 0.7);
            d = smoothstep(0.42, 0.78, d) * (1.0 - abs(t - 0.5) * 1.5);
            float light = 0.55 + 0.45 * clamp(uSunDir.y + 0.25, 0.0, 1.0);
            vec3 c = mix(uShadow, uSunColor, clamp(d * 1.3, 0.0, 1.0) * light);
            float a = d * 0.075 * (1.0 - alpha);
            col += c * a; alpha += a;
            if (alpha > 0.97) break;
          }
          float edge = smoothstep(160.0, 90.0, length(vWorld.xz));
          gl_FragColor = vec4(col / max(alpha, 0.001), alpha * edge);
        }`,
    }));
  clouds.rotation.x = -Math.PI / 2;
  clouds.position.y = -16;
  clouds.renderOrder = 2;
  group.add(clouds);

  // Translucent fog layers between the pines (volumetric fog approximation,
  // together with FogExp2 set in main).
  const fogMat = new THREE.MeshBasicMaterial({
    color: 0xe8f0ee, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide,
  });
  const fogLayers: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const layer = new THREE.Mesh(new THREE.CircleGeometry(13 + i * 2.2, 40), fogMat.clone());
    layer.rotation.x = -Math.PI / 2;
    layer.position.y = -3.2 - i * 2.0;
    layer.renderOrder = 3;
    fogLayers.push(layer);
    group.add(layer);
  }
  scene.add(group);
  void fbm;
  return {
    group,
    update: (_dt, t, day) => {
      skyUniforms.uTime.value = t;
      cloudUniforms.uTime.value = t;
      fogLayers.forEach((l, i) => {
        l.rotation.z = t * 0.004 * (i % 2 ? -1 : 1);
        (l.material as THREE.MeshBasicMaterial).opacity = 0.018 + 0.03 * (1 - Math.abs(day - 0.72) * 2.4 > 0 ? 1 - Math.abs(day - 0.72) * 2.4 : 0.25);
      });
    },
  };
}
