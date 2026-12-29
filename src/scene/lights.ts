import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { rimUniform, type Zone } from "./materials";
import { cloudUniforms, skyUniforms } from "./sky";

// Maximum-quality lighting: 4096 PCFSoft sun shadows, hemisphere fill,
// PMREM environment from a procedural sky, lamp/fire points, RectArea screens.
export interface Rig {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  lamp: THREE.PointLight;
  fire: THREE.PointLight;
  screenGlow: THREE.RectAreaLight;
  setDay: (day: number) => void;
}

const stops = [
  // day: 0 sunrise, 0.5 noon, 0.75 sunset, 0.88 dusk, 1 midnight
  { d: 0.0, top: 0x7fa8cf, hor: 0xf6c99b, sun: 0xffb877, sunI: 2.2, hemiI: 0.55, fog: 0xe9d9c4, night: 0 },
  { d: 0.3, top: 0x5f9fd6, hor: 0xdcecf2, sun: 0xfff1da, sunI: 3.4, hemiI: 0.85, fog: 0xd8e6ea, night: 0 },
  { d: 0.55, top: 0x4f96d8, hor: 0xe4f0f2, sun: 0xffffff, sunI: 3.8, hemiI: 0.95, fog: 0xdcebee, night: 0 },
  { d: 0.75, top: 0x5d7fb8, hor: 0xffb37a, sun: 0xff8f4d, sunI: 2.6, hemiI: 0.5, fog: 0xe8c4a8, night: 0.08 },
  { d: 0.88, top: 0x2c3d63, hor: 0x9a6470, sun: 0xff7a45, sunI: 0.5, hemiI: 0.28, fog: 0x8a7a80, night: 0.65 },
  { d: 0.94, top: 0x16263f, hor: 0x3d4a63, sun: 0xaFC4e8, sunI: 0.55, hemiI: 0.24, fog: 0x27344a, night: 0.9 },
  { d: 1.0, top: 0x0b1626, hor: 0x1c2a42, sun: 0xaFC4e8, sunI: 0.55, hemiI: 0.22, fog: 0x1a2739, night: 1 },
];
const cA = new THREE.Color(), cB = new THREE.Color();
function mixStop(day: number, key: "top" | "hor" | "sun" | "fog", out: THREE.Color) {
  let i = 0;
  while (i < stops.length - 2 && day > stops[i + 1]!.d) i++;
  const a = stops[i]!, b = stops[i + 1]!;
  const t = THREE.MathUtils.clamp((day - a.d) / (b.d - a.d), 0, 1);
  out.copy(cA.setHex(a[key])).lerp(cB.setHex(b[key]), t);
  return THREE.MathUtils.lerp(a.sunI, b.sunI, t);
}
function numAt(day: number, key: "sunI" | "hemiI" | "night") {
  let i = 0;
  while (i < stops.length - 2 && day > stops[i + 1]!.d) i++;
  const a = stops[i]!, b = stops[i + 1]!;
  return THREE.MathUtils.lerp(a[key], b[key], THREE.MathUtils.clamp((day - a.d) / (b.d - a.d), 0, 1));
}

export function buildLights(scene: THREE.Scene, renderer: THREE.WebGLRenderer): Rig & { zone: Zone } {
  RectAreaLightUniformsLib.init();
  const group = new THREE.Group();

  const hemi = new THREE.HemisphereLight(0xbcd9ee, 0x5d7a4a, 0.85);
  group.add(hemi);

  // Sun: soft directional shadows, 4096 map, tight frustum on the island.
  const sun = new THREE.DirectionalLight(0xffffff, 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.left = -17; sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 17; sun.shadow.camera.bottom = -17;
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  group.add(sun, sun.target);

  const lamp = new THREE.PointLight(0xffc98a, 14, 9, 1.8); // bench lamp
  lamp.position.set(-1.15, 2.15, 1.2);
  group.add(lamp);

  const fire = new THREE.PointLight(0xff8a3d, 10, 10, 1.7); // camp fire, casts shadows
  fire.position.set(-5.2, 0.9, 6.4);
  fire.castShadow = true;
  fire.shadow.mapSize.set(1024, 1024);
  fire.shadow.bias = -0.004;
  group.add(fire);

  const screenGlow = new THREE.RectAreaLight(0xdfeaf2, 2.4, 7, 2.6); // main screens wash
  screenGlow.position.set(0, 3.1, -6.4);
  screenGlow.lookAt(0, 1.4, 2);
  group.add(screenGlow);

  // PMREM environment generated from the procedural sky colours.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envDome = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uTop: { value: new THREE.Color(0x5f9fd6) }, uHor: { value: new THREE.Color(0xdcecf2) } },
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: `varying vec3 vP; uniform vec3 uTop, uHor;
        void main(){ float h = clamp(normalize(vP).y, 0.0, 1.0);
          gl_FragColor = vec4(mix(uHor, uTop, pow(h, 0.6)), 1.0); }`,
    }));
  envScene.add(envDome);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;

  const fog = new THREE.FogExp2(0xd8e6ea, 0.0055); // volumetric fog base
  scene.fog = fog;

  const setDay = (day: number) => {
    const night = numAt(day, "night");
    // Sun path: east at sunrise, west at sunset, moonlight after.
    const ang = Math.PI * (day / 0.82); // 0..~1.22π
    const elev = Math.sin(Math.min(ang, Math.PI)) * 0.95 + 0.06;
    const sunDir = new THREE.Vector3(Math.cos(ang) * 0.9, Math.max(elev, -0.25), 0.42).normalize();
    if (night > 0.6) sunDir.set(-0.45, 0.72, -0.3).normalize(); // moon
    sun.position.copy(sunDir).multiplyScalar(42);
    sun.intensity = numAt(day, "sunI");
    mixStop(day, "sun", sun.color);
    hemi.intensity = numAt(day, "hemiI");
    mixStop(day, "top", hemi.color);
    mixStop(day, "top", skyUniforms.uTop.value);
    mixStop(day, "hor", skyUniforms.uHorizon.value);
    mixStop(day, "sun", skyUniforms.uSunColor.value);
    skyUniforms.uSunDir.value.copy(sunDir);
    skyUniforms.uNight.value = night;
    mixStop(day, "fog", fog.color);
    fog.density = 0.0026 + night * 0.0016 + Math.exp(-Math.pow((day - 0.75) * 9, 2)) * 0.0028;
    cloudUniforms.uShadow.value.copy(fog.color).multiplyScalar(0.82);
    mixStop(day, "hor", cloudUniforms.uSunColor.value);
    cloudUniforms.uSunColor.value.lerp(cA.setHex(0xffffff), 0.55);
    // Lamps and fire take over as daylight fades; emissive bloom picks them up.
    lamp.intensity = 3 + night * 22 + Math.exp(-Math.pow((day - 0.78) * 8, 2)) * 8;
    fire.intensity = 4 + night * 16;
    screenGlow.intensity = 1.2 + night * 3.4;
    scene.environmentIntensity = 0.55 - night * 0.34;
    // Fresnel rim peaks around sunset.
    rimUniform.value = Math.exp(-Math.pow((day - 0.76) * 7.5, 2)) * 0.55;
  };
  setDay(0.3);
  scene.add(group);
  return { sun, hemi, lamp, fire, screenGlow, setDay, zone: { group } };
}
