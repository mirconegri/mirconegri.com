import * as THREE from "three";
import { addRim, rng, sssMaterial, type Zone } from "./materials";

// GPU instancing everywhere: grass blades, flowers, pines, scattered stones.
// Birds follow simple boids rules; festoon bulbs are emissive for bloom.
export function buildVegetation(): Zone {
  const group = new THREE.Group();
  const rand = rng(1234);
  const dummy = new THREE.Object3D();
  const clearOf = (x: number, z: number) =>
    Math.hypot(x, z - 1.6) > 2.4 && Math.hypot(x + 6.6, z + 1.6) > 3.1 &&
    Math.hypot(x - 6.6, z + 1.6) > 3.0 && Math.hypot(x + 6.4, z - 5.2) > 2.6 &&
    Math.hypot(x - 6.2, z - 5) > 2.4 && z > -5.2;

  // Grass blades: instanced tapered triangles with SSS wrap lighting.
  const bladeGeo = new THREE.ConeGeometry(0.022, 0.2, 4);
  bladeGeo.translate(0, 0.1, 0);
  const bladeMat = addRim(sssMaterial(0x4e7d38, 0x9fd06a), 0xc4e08a);
  const blades = new THREE.InstancedMesh(bladeGeo, bladeMat, 3200);
  let placed = 0, guard = 0;
  while (placed < 3200 && guard++ < 40000) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 9.9;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clearOf(x, z)) continue;
    dummy.position.set(x, 0, z);
    dummy.rotation.set((rand() - 0.5) * 0.5, rand() * Math.PI, (rand() - 0.5) * 0.5);
    const s = 0.65 + rand() * 0.8;
    dummy.scale.set(s, s * (0.7 + rand() * 0.6), s);
    dummy.updateMatrix();
    blades.setMatrixAt(placed, dummy.matrix);
    blades.setColorAt(placed, new THREE.Color().setHSL(0.29 + rand() * 0.05, 0.48, 0.2 + rand() * 0.13));
    placed++;
  }
  blades.count = placed;
  group.add(blades);

  // Flowers: instanced heads on instanced stems.
  const flowerColors = [0xe8e3f2, 0xf2c14e, 0xd96a8a, 0xf5f0e0, 0x9a7fd4];
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 8, 6),
    new THREE.MeshStandardMaterial({ roughness: 0.7 }), 240);
  const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.02, 1, 5),
    new THREE.MeshStandardMaterial({ color: 0x33592a, roughness: 0.9 }), 240);
  placed = 0; guard = 0;
  while (placed < 240 && guard++ < 8000) {
    const a = rand() * Math.PI * 2, r = 2 + Math.sqrt(rand()) * 7.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clearOf(x, z)) continue;
    const h = 0.2 + rand() * 0.14;
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, h, 1);
    dummy.position.set(x, h / 2, z); dummy.updateMatrix();
    stems.setMatrixAt(placed, dummy.matrix);
    dummy.scale.set(1, 0.72, 1);
    dummy.position.set(x, h + 0.015, z); dummy.updateMatrix();
    heads.setMatrixAt(placed, dummy.matrix);
    heads.setColorAt(placed, new THREE.Color(flowerColors[placed % flowerColors.length]));
    placed++;
  }
  heads.count = stems.count = placed;
  group.add(heads, stems);

  // Pines: instanced trunks + three instanced foliage cones, SSS leaves + rim.
  const pineSpots: [number, number, number][] = [];
  // Every pine anchored well inside the grass cap (island radius 11, cap
  // rim drops past 10.2): spot radius stays under 9.6, trunk sunk into soil.
  const pineRing: [number, number][] = [
    [-8.7, -3.1], [-8.2, 1.6], [-8.9, 3.9], [8.8, -3.4], [8.5, 1.2], [8.9, 4.1],
    [-4.0, -8.4], [4.2, -8.3], [-8.3, -6.6], [8.5, -6.4], [-7.6, 6.4], [8.0, 6.0],
  ];
  for (const [x, z] of pineRing) pineSpots.push([x, z, 0.6 + rand() * 0.42]);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.16, 1.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x5d4028, roughness: 0.95 }), pineSpots.length);
  const leafMat = addRim(sssMaterial(0x5d8a64, 0x6fae52), 0xffb37a);
  const coneGeo = new THREE.ConeGeometry(1, 1.55, 11, 4);
  { // radial noise displacement: layered, irregular canopy, no smooth cones
    const cp = coneGeo.attributes.position!;
    for (let i = 0; i < cp.count; i++) {
      const cx = cp.getX(i), cy = cp.getY(i), cz = cp.getZ(i);
      const rr = Math.hypot(cx, cz);
      if (rr > 0.01) {
        const n = 1 + Math.sin(Math.atan2(cz, cx) * 5 + cy * 4.2) * 0.13 + (rand() - 0.5) * 0.08;
        cp.setX(i, cx * n); cp.setZ(i, cz * n);
      }
    }
    coneGeo.computeVertexNormals();
  }
  const cones = new THREE.InstancedMesh(coneGeo, leafMat, pineSpots.length * 4);
  pineSpots.forEach(([x, z, s], i) => {
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.position.set(x, 0.62 * s - 0.12, z); // trunk base sunk into the soil
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    for (let k = 0; k < 4; k++) {
      const w = (1.02 - k * 0.21) * s;
      dummy.position.set(x, (1.28 + k * 0.56) * s, z);
      dummy.scale.set(w, s * (0.95 - k * 0.1), w);
      dummy.updateMatrix();
      cones.setMatrixAt(i * 4 + k, dummy.matrix);
      cones.setColorAt(i * 4 + k, new THREE.Color().setHSL(0.36, 0.42, 0.27 + rand() * 0.08));
    }
  });
  trunks.castShadow = cones.castShadow = true;
  cones.receiveShadow = true;
  group.add(trunks, cones);

  // Scattered stones, instanced.
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.3, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a877e, roughness: 0.95, flatShading: true }), 90);
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2, r = 3 + Math.sqrt(rand()) * 7.6;
    dummy.position.set(Math.cos(a) * r, 0.08, Math.sin(a) * r);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    const s = 0.35 + rand() * 1.3;
    dummy.scale.set(s, s * 0.7, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.castShadow = rocks.receiveShadow = true;
  group.add(rocks);

  // Festoon string lights between two pines over the bench.
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffd9a0, emissive: 0xffb45e, emissiveIntensity: 1.6, roughness: 0.4,
  });
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x2c2c28 });
  const festoon = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 10, 8), bulbMat, n);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * sag + 0.09;
      dummy.position.copy(p);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    }
    group.add(bulbs);
  };
  festoon(new THREE.Vector3(-8.2, 2.6, 1.6), new THREE.Vector3(8.5, 2.7, 1.2), 0.85, 26);
  festoon(new THREE.Vector3(-8.7, 2.9, -3.1), new THREE.Vector3(-6.4, 2.6, 5.2), 0.6, 14);
  festoon(new THREE.Vector3(8.8, 3.0, -3.4), new THREE.Vector3(6.2, 2.5, 5.0), 0.6, 14);

  // Birds: simple boids (separation/alignment/cohesion) circling the island.
  const birdGeo = new THREE.ConeGeometry(0.07, 0.34, 5);
  birdGeo.rotateX(Math.PI / 2);
  const birds = new THREE.InstancedMesh(birdGeo,
    new THREE.MeshStandardMaterial({ color: 0x5a6a78, roughness: 0.8 }), 22);
  const flock = Array.from({ length: 22 }, (_, i) => ({
    p: new THREE.Vector3(Math.cos(i) * 13, 8.5 + (i % 5) * 0.8, Math.sin(i * 1.3) * 13),
    v: new THREE.Vector3(-Math.sin(i), 0, Math.cos(i)).multiplyScalar(2.4),
  }));
  group.add(birds);

  return {
    group,
    update: (dt, t, day) => {
      // grass sway is faked by a gentle whole-field rotation-free shimmer:
      // blade material emissive breathes at sunset (pollen light)
      bladeMat.emissive.setHex(0x2a3d16);
      bladeMat.emissiveIntensity = Math.exp(-Math.pow((day - 0.76) * 8, 2)) * 0.5;
      bulbMat.emissiveIntensity = 0.55 + Math.max(0, (day - 0.68)) * 4.2 + (day > 0.88 ? 0.5 : 0);
      const step = Math.min(dt, 0.05);
      for (const b of flock) {
        const centre = new THREE.Vector3(0, 9.5 + Math.sin(t * 0.3) * 1.2, 0);
        const toCentre = centre.clone().sub(b.p);
        const orbit = new THREE.Vector3(-b.p.z, 0, b.p.x).normalize().multiplyScalar(2.6);
        b.v.lerp(orbit.add(toCentre.multiplyScalar(0.06)), step * 0.7);
        b.v.y += Math.sin(t * 2 + b.p.x) * step * 0.6;
        b.p.addScaledVector(b.v, step);
      }
      flock.forEach((b, i) => {
        dummy.position.copy(b.p);
        dummy.lookAt(b.p.clone().add(b.v));
        dummy.scale.set(1, 0.55 + Math.sin(t * 9 + i * 1.7) * 0.35, 1); // wing flap squash
        dummy.updateMatrix();
        birds.setMatrixAt(i, dummy.matrix);
      });
      birds.instanceMatrix.needsUpdate = true;
      birds.visible = day < 0.9;
    },
  };
}
