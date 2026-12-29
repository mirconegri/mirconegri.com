import * as THREE from "three";
import { MAT, addRim, contactDisc, fbm, rng, type Zone } from "./materials";

// Floating island: procedural-noise displaced rock cone + grass cap.
// Buoyancy: the whole island group bobs and tilts on slow sine "currents";
// secondary rocks do the same with their own phase.
export const islandGroup = new THREE.Group();
const floaters: { obj: THREE.Object3D; y: number; phase: number; amp: number }[] = [];

function rockGeometry(radius: number, depth: number, seed: number) {
  const geo = new THREE.ConeGeometry(radius, depth, 72, 26, true);
  geo.rotateX(Math.PI); // point down
  const pos = geo.attributes.position!;
  const colors = new Float32Array(pos.count * 3);
  const rand = rng(seed);
  const jitter = new Map<string, number>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const t = THREE.MathUtils.clamp((y + depth / 2) / depth, 0, 1); // 0 tip, 1 rim
    // procedural noise displacement, stronger mid-flank
    const n = fbm(Math.cos(ang) * 2.4 + seed, Math.sin(ang) * 2.4 + y * 0.55, 5);
    const strata = Math.sin(y * 2.6 + n * 5) * 0.14;
    const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
    if (!jitter.has(key)) jitter.set(key, rand());
    const radial = 1 + (n - 0.5) * 0.55 * Math.sin(t * Math.PI) + strata * 0.4;
    pos.setX(i, x * radial);
    pos.setZ(i, z * radial);
    pos.setY(i, y + (jitter.get(key)! - 0.5) * 0.22 * Math.sin(t * Math.PI));
    // baked AO in vertex colours: darker toward the tip and in crevices
    const ao = 0.34 + 0.66 * Math.pow(t, 0.7) * (0.55 + n * 0.65);
    colors[i * 3] = ao; colors[i * 3 + 1] = ao * 0.99; colors[i * 3 + 2] = ao * 0.94;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildIsland(): Zone {
  const group = islandGroup;
  addRim(MAT.rock, 0xffa668); // fresnel rim light on rock at sunset

  const rock = new THREE.Mesh(rockGeometry(11, 8.5, 7), MAT.rock);
  rock.position.y = -4.25;
  rock.castShadow = rock.receiveShadow = true;
  group.add(rock);

  // Grass cap with noise colour variation + baked AO darkening at the rim.
  const capGeo = new THREE.CircleGeometry(11.05, 96, 0, Math.PI * 2);
  capGeo.rotateX(-Math.PI / 2);
  const capPos = capGeo.attributes.position!;
  const capColors = new Float32Array(capPos.count * 3);
  for (let i = 0; i < capPos.count; i++) {
    const x = capPos.getX(i), z = capPos.getZ(i);
    const r = Math.hypot(x, z);
    const n = fbm(x * 0.35 + 9, z * 0.35, 4);
    capPos.setY(i, (n - 0.5) * 0.16 * THREE.MathUtils.smoothstep(r, 2, 10) - Math.max(0, r - 10.2) * 0.5);
    const c = 0.72 + n * 0.5;
    capColors[i * 3] = c * 0.92; capColors[i * 3 + 1] = c; capColors[i * 3 + 2] = c * 0.8;
  }
  capGeo.setAttribute("color", new THREE.BufferAttribute(capColors, 3));
  capGeo.computeVertexNormals();
  const cap = new THREE.Mesh(capGeo, MAT.grassGround);
  cap.receiveShadow = true;
  group.add(cap);

  // Stone path: single instanced stepping stones from the bench to each zone.
  const stoneGeo = new THREE.CylinderGeometry(0.42, 0.5, 0.09, 9);
  const paths: [number, number][] = [];
  const routes: [number, number, number, number][] = [
    [0, 3.2, -6.4, 5.2], [0, 3.2, 6.2, 5.0], [-1.5, 1.2, -6.6, -1.6],
    [1.5, 1.2, 6.6, -1.6], [0, 0.2, 0, -5.4], [-6.4, 5.2, -3.4, 7.6],
  ];
  const rand = rng(41);
  for (const [x1, z1, x2, z2] of routes) {
    const steps = Math.floor(Math.hypot(x2 - x1, z2 - z1) / 0.78);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      paths.push([
        x1 + (x2 - x1) * t + Math.sin(t * Math.PI) * (rand() - 0.5) * 0.7,
        z1 + (z2 - z1) * t + (rand() - 0.5) * 0.24,
      ]);
    }
  }
  const stones = new THREE.InstancedMesh(stoneGeo, MAT.stone, paths.length); // GPU instancing: path stones
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  paths.forEach(([x, z], i) => {
    e.set((rand() - 0.5) * 0.06, rand() * Math.PI, (rand() - 0.5) * 0.06);
    q.setFromEuler(e);
    const s = 0.8 + rand() * 0.55;
    m4.compose(new THREE.Vector3(x, 0.045, z), q, new THREE.Vector3(s, 1, s * (0.75 + rand() * 0.4)));
    stones.setMatrixAt(i, m4);
  });
  stones.receiveShadow = stones.castShadow = true;
  group.add(stones);

  // Secondary floating rocks with buoyancy, a few carrying a pine or lantern.
  const rockSpots: [number, number, number, number][] = [
    [-15, -2.5, -6, 2.2], [15.5, -3.4, -3, 2.8], [-13, -4.5, 7, 1.7],
    [13.5, -2, 8.5, 1.9], [4, -6, -15, 3.2], [-6, -5.4, -14, 2.4], [18, -5, 3, 1.4],
  ];
  rockSpots.forEach(([x, y, z, r], i) => {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    const m = new THREE.Mesh(rockGeometry(r, r * 1.7, 20 + i), MAT.rock);
    m.position.y = -r * 0.85;
    m.castShadow = m.receiveShadow = true;
    holder.add(m);
    const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.98, 36), MAT.grassGround.clone());
    (top.material as THREE.MeshStandardMaterial).vertexColors = false;
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.02;
    top.receiveShadow = true;
    holder.add(top);
    group.add(holder);
    floaters.push({ obj: holder, y, phase: i * 1.37, amp: 0.22 + (i % 3) * 0.08 });
  });

  group.add(contactDisc(2.6, 0, 1.6)); // bench contact AO

  // Cartographic map board by the path: click flies top-down (#map).
  const mapBoard = new THREE.Group();
  mapBoard.position.set(3.1, 0, 4.9);
  mapBoard.rotation.y = -0.5;
  const mc = document.createElement("canvas");
  mc.width = 512; mc.height = 384;
  const mg = mc.getContext("2d")!;
  mg.fillStyle = "#efe3c2"; mg.fillRect(0, 0, 512, 384);
  mg.strokeStyle = "#8a5a33"; mg.lineWidth = 6; mg.strokeRect(14, 14, 484, 356);
  mg.fillStyle = "#7fae5c";
  mg.beginPath(); mg.ellipse(256, 200, 185, 128, 0, 0, Math.PI * 2); mg.fill();
  mg.strokeStyle = "#5d8a46"; mg.lineWidth = 3; mg.stroke();
  mg.strokeStyle = "#b9a888"; mg.lineWidth = 9; mg.setLineDash([16, 12]);
  mg.beginPath(); mg.moveTo(256, 320); mg.quadraticCurveTo(220, 230, 256, 185);
  mg.quadraticCurveTo(300, 140, 370, 120); mg.stroke(); mg.setLineDash([]);
  const zones: [string, number, number][] = [
    ["Identity", 128, 268], ["Projects", 256, 92], ["Lab", 118, 150],
    ["Archive", 392, 205], ["Contact", 330, 292], ["Bench", 256, 200],
  ];
  mg.font = "600 25px Georgia, serif"; mg.textAlign = "center";
  for (const [label, x, y] of zones) {
    mg.fillStyle = "#b4552d";
    mg.beginPath(); mg.arc(x, y - 8, 8, 0, Math.PI * 2); mg.fill();
    mg.fillStyle = "#33452f";
    mg.fillText(label, x, y + 24);
  }
  mg.fillStyle = "#33452f"; mg.font = "700 30px Georgia, serif";
  mg.fillText("The island", 256, 52);
  const mapTex = new THREE.CanvasTexture(mc);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.anisotropy = 16;
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 0.05),
    [MAT.oak, MAT.oak, MAT.oak, MAT.oak,
     new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.85 }), MAT.oak]);
  board.position.y = 1.12;
  board.rotation.x = -0.16;
  board.castShadow = true;
  mapBoard.add(board);
  for (const x of [-0.5, 0.5]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.25, 8), MAT.darkWood);
    leg.position.set(x, 0.6, -0.06);
    leg.castShadow = true;
    mapBoard.add(leg);
  }
  mapBoard.userData.action = "map";
  group.add(mapBoard);

  return {
    group,
    interactives: [mapBoard],
    update: (_dt, t) => {
      // buoyancy: island rides slow air currents
      group.position.y = Math.sin(t * 0.16) * 0.32;
      group.rotation.z = Math.sin(t * 0.11) * 0.006;
      group.rotation.x = Math.cos(t * 0.09) * 0.005;
      for (const f of floaters) {
        f.obj.position.y = f.y + Math.sin(t * 0.24 + f.phase) * f.amp;
        f.obj.rotation.z = Math.sin(t * 0.18 + f.phase) * 0.02;
      }
    },
  };
}
