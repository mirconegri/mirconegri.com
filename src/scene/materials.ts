import * as THREE from "three";

// Shared scene contract: every zone builds a group and ticks per frame.
export interface Zone {
  group: THREE.Group;
  update?: (dt: number, t: number, day: number) => void;
  focus?: { pos: THREE.Vector3; target: THREE.Vector3 };
  interactives?: THREE.Object3D[];
}
export interface Ctx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
}

// Seeded random so the island is the same on every load.
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
// Procedural noise (value noise + fbm) for rock, path and grass.
export function noise2(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const h = (a: number, b: number) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(h(xi, yi), h(xi + 1, yi), u),
    THREE.MathUtils.lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
export function fbm(x: number, y: number, oct = 4) {
  let a = 0.5, f = 1, sum = 0;
  for (let i = 0; i < oct; i++) { sum += a * noise2(x * f, y * f); a *= 0.5; f *= 2.03; }
  return sum;
}

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 16; // anisotropy 16 on every generated map
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// Normal mapping: height field -> tangent-space normal map, canvas generated.
function normalFromHeight(size: number, height: (x: number, y: number) => number, strength = 2) {
  return canvasTex(size, (g, s) => {
    const img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const dx = (height((x + 1) / s, y / s) - height((x - 1) / s, y / s)) * strength;
      const dy = (height(x / s, (y + 1) / s) - height(x / s, (y - 1) / s)) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * s + x) * 4;
      img.data[i] = (-dx * inv * 0.5 + 0.5) * 255;
      img.data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      img.data[i + 2] = inv * 255;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
}
// Roughness map: grey value per texel, separates polished metal from matte wood/stone.
function roughnessTex(size: number, base: number, vary: (x: number, y: number) => number) {
  return canvasTex(size, (g, s) => {
    const img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const v = THREE.MathUtils.clamp(base + vary(x / s, y / s), 0, 1) * 255;
      const i = (y * s + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
}

const woodHeight = (x: number, y: number) => fbm(x * 3, y * 40, 3) * 0.7 + Math.sin(y * 90 + fbm(x * 6, y * 6) * 8) * 0.15;
const rockHeight = (x: number, y: number) => fbm(x * 9, y * 9, 5);
const clothHeight = (x: number, y: number) => (Math.sin(x * 90) + Math.sin(y * 90)) * 0.02 + fbm(x * 10, y * 10) * 0.35;

export const MAT = {
  // Oak bench wood: grain normal map + matte roughness map, no plastic shine.
  oak: new THREE.MeshStandardMaterial({
    map: canvasTex(512, (g, s) => {
      g.fillStyle = "#9a6a3d"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) {
        g.strokeStyle = `rgba(${90 + Math.random() * 60},${55 + Math.random() * 35},25,${0.12 + Math.random() * 0.25})`;
        g.lineWidth = 1 + Math.random() * 2.4;
        const y = Math.random() * s;
        g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(s * 0.3, y + (Math.random() - 0.5) * 14, s * 0.7, y + (Math.random() - 0.5) * 14, s, y);
        g.stroke();
      }
    }),
    normalMap: normalFromHeight(256, woodHeight, 1.4),
    roughnessMap: roughnessTex(256, 0.78, (x, y) => (fbm(x * 8, y * 8) - 0.5) * 0.25),
    roughness: 1,
  }),
  darkWood: new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.85, normalMap: normalFromHeight(256, woodHeight, 1.2) }),
  // Island rock: crack normal map + high roughness, vertex-colour baked AO on top.
  rock: new THREE.MeshStandardMaterial({
    map: canvasTex(512, (g, s) => {
      g.fillStyle = "#7d7a72"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 9000; i++) {
        const v = 95 + Math.random() * 70;
        g.fillStyle = `rgba(${v},${v - 4},${v - 14},0.5)`;
        g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 5, 2 + Math.random() * 5);
      }
      g.strokeStyle = "rgba(48,46,42,0.55)";
      for (let i = 0; i < 46; i++) { // cracks
        let x = Math.random() * s, y = Math.random() * s;
        g.lineWidth = 0.8 + Math.random();
        g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 7; k++) { x += (Math.random() - 0.5) * 70; y += Math.random() * 46; g.lineTo(x, y); }
        g.stroke();
      }
    }),
    normalMap: normalFromHeight(256, rockHeight, 3.2),
    roughnessMap: roughnessTex(256, 0.94, (x, y) => (fbm(x * 10, y * 10) - 0.5) * 0.12),
    roughness: 1, vertexColors: true, flatShading: true,
  }),
  stone: new THREE.MeshStandardMaterial({
    color: 0x8f8c82, roughness: 0.95, flatShading: true,
    normalMap: normalFromHeight(256, rockHeight, 2.4),
  }),
  grassGround: new THREE.MeshStandardMaterial({
    map: canvasTex(512, (g, s) => {
      g.fillStyle = "#5d8a46"; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 16000; i++) {
        const gr = 105 + Math.random() * 80;
        g.fillStyle = `rgba(${gr * 0.55},${gr},${gr * 0.42},0.55)`;
        g.fillRect(Math.random() * s, Math.random() * s, 1.6, 3 + Math.random() * 4);
      }
    }),
    roughness: 1, vertexColors: true,
  }),
  // Polished metal: low roughness map so it reads against matte wood/stone.
  metal: new THREE.MeshStandardMaterial({
    color: 0xb9bec4, metalness: 0.92, roughness: 1,
    roughnessMap: roughnessTex(256, 0.24, (x, y) => (fbm(x * 16, y * 16) - 0.5) * 0.18),
  }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x3c4147, metalness: 0.85, roughness: 0.42 }),
  terracotta: new THREE.MeshStandardMaterial({ color: 0xb0603c, roughness: 0.92, normalMap: normalFromHeight(128, rockHeight, 0.8) }),
  paper: new THREE.MeshStandardMaterial({ color: 0xf5eedb, roughness: 0.9, side: THREE.DoubleSide }),
  // Tent canvas: woven normal map.
  tentCanvas: new THREE.MeshStandardMaterial({
    color: 0xc9a86a, roughness: 0.94, side: THREE.DoubleSide,
    normalMap: normalFromHeight(256, clothHeight, 0.7),
  }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xcfe4e2, metalness: 0, roughness: 0.06, transparent: true, opacity: 0.22,
    envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false,
  }),
};

// Subsurface scattering approximation: wrap diffuse + backlight through thin
// surfaces (leaves, tent canvas, scout neckerchief, book pages).
export function sssMaterial(color: number, glow: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide, ...opts });
  m.userData.sssGlow = glow; // lets the static batcher merge SSS meshes by glow
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSssColor = { value: new THREE.Color(glow) };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSssColor;")
      .replace("#include <opaque_fragment>", `
        // wrap/backlight SSS approximation
        vec3 V = normalize(vViewPosition);
        float back = pow(clamp(dot(normalize(normal), -V) * 0.5 + 0.5, 0.0, 1.0), 2.0);
        outgoingLight += uSssColor * back * 0.35;
        #include <opaque_fragment>`);
  };
  return m;
}
// Fresnel rim light, strongest at sunset (uniform driven from main).
export const rimUniform = { value: 0 };
export function addRim(m: THREE.MeshStandardMaterial, color = 0xffb37a) {
  m.userData.rim = color;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev?.(sh, r);
    sh.uniforms.uRim = rimUniform;
    sh.uniforms.uRimColor = { value: new THREE.Color(color) };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uRim; uniform vec3 uRimColor;")
      .replace("#include <opaque_fragment>", `
        float fres = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
        outgoingLight += uRimColor * fres * uRim;
        #include <opaque_fragment>`);
  };
  return m;
}

// Small builders shared by zones.
export function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function cyl(rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
// Baked AO contact disc under props (in addition to GTAO in post).
const discTex = canvasTex(128, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  grad.addColorStop(0, "rgba(20,26,18,0.5)");
  grad.addColorStop(1, "rgba(20,26,18,0)");
  g.fillStyle = grad; g.fillRect(0, 0, s, s);
}, false);
export function contactDisc(r: number, x: number, z: number, y = 0.02) {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 28),
    new THREE.MeshBasicMaterial({ map: discTex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  return m;
}
// Cloth simulation: verlet grid pinned at chosen points, wind in update().
export class Cloth {
  mesh: THREE.Mesh;
  private pos: Float32Array;
  private prev: Float32Array;
  private pinned: Set<number>;
  private nx: number; private ny: number;
  private rest: number;
  constructor(w: number, h: number, nx: number, ny: number, mat: THREE.Material,
              pin: (ix: number, iy: number) => boolean) {
    this.nx = nx; this.ny = ny; this.rest = w / nx;
    const geo = new THREE.PlaneGeometry(w, h, nx, ny);
    this.pos = new Float32Array(geo.attributes.position!.array);
    this.prev = new Float32Array(this.pos);
    this.pinned = new Set();
    for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++)
      if (pin(ix, iy)) this.pinned.add(iy * (nx + 1) + ix);
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }
  update(dt: number, t: number, wind = 1) {
    const { nx, ny } = this;
    const step = Math.min(dt, 1 / 30);
    for (let i = 0; i < this.pos.length / 3; i++) {
      if (this.pinned.has(i)) continue;
      const j = i * 3;
      for (let k = 0; k < 3; k++) {
        const cur = this.pos[j + k]!, old = this.prev[j + k]!;
        this.prev[j + k] = cur;
        this.pos[j + k] = cur + (cur - old) * 0.96;
      }
      // gravity + gusting wind on z
      this.pos[j + 1]! -= 2.4 * step * step * 10;
      this.pos[j + 2]! += (Math.sin(t * 2.1 + this.pos[j]! * 2.4) * 0.5 + 0.7) * wind * step * step * 14;
    }
    // distance constraints, two relaxation passes
    for (let pass = 0; pass < 2; pass++)
      for (let iy = 0; iy <= ny; iy++) for (let ix = 0; ix <= nx; ix++) {
        const i = iy * (nx + 1) + ix;
        if (ix < nx) this.constrain(i, i + 1, this.rest);
        if (iy < ny) this.constrain(i, i + nx + 1, this.rest * (this.mesh.geometry as THREE.PlaneGeometry).parameters.height /
          (this.mesh.geometry as THREE.PlaneGeometry).parameters.width * (nx / ny));
      }
    const attr = this.mesh.geometry.attributes.position!;
    (attr.array as Float32Array).set(this.pos);
    attr.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
  private constrain(a: number, b: number, rest: number) {
    const ja = a * 3, jb = b * 3;
    const dx = this.pos[jb]! - this.pos[ja]!, dy = this.pos[jb + 1]! - this.pos[ja + 1]!, dz = this.pos[jb + 2]! - this.pos[ja + 2]!;
    const d = Math.hypot(dx, dy, dz) || 1e-5;
    const diff = (d - rest) / d;
    const wa = this.pinned.has(a) ? 0 : 1, wb = this.pinned.has(b) ? 0 : 1;
    const sum = wa + wb;
    if (!sum) return;
    this.pos[ja]! += dx * diff * (wa / sum); this.pos[ja + 1]! += dy * diff * (wa / sum); this.pos[ja + 2]! += dz * diff * (wa / sum);
    this.pos[jb]! -= dx * diff * (wb / sum); this.pos[jb + 1]! -= dy * diff * (wb / sum); this.pos[jb + 2]! -= dz * diff * (wb / sum);
  }
}
