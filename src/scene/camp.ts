import * as THREE from "three";
import { Cloth, MAT, box, contactDisc, cyl, sssMaterial, type Zone } from "./materials";

// Scout corner (identity): cloth tent, camp fire, backpack, neckerchief on a
// pole (cloth + SSS), wooden signpost.
export function buildCamp(): Zone {
  const group = new THREE.Group();
  group.position.set(-6.4, 0, 5.2);
  const interactives: THREE.Object3D[] = [];

  // Tent: solid A-frame prism, canvas slopes meeting at the ridge, dark
  // door opening with a cloth flap on the fire side.
  const tent = new THREE.Group();
  tent.rotation.y = 0.7;
  const tentMat = sssMaterial(0xb99c68, 0xffd9a0, {
    roughness: 0.94, normalMap: MAT.tentCanvas.normalMap ?? undefined,
  });
  for (const side of [-1, 1]) {
    // Quad from ridge (0, 1.5) down to the eave (side*0.95, 0), length 2.
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 1.5, -1,  side * 0.95, 0, -1,  side * 0.95, 0, 1,
      0, 1.5, -1,  side * 0.95, 0, 1,  0, 1.5, 1,
    ]);
    geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(
      [0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1]), 2));
    geo.computeVertexNormals();
    const slope = new THREE.Mesh(geo, tentMat);
    slope.castShadow = slope.receiveShadow = true;
    tent.add(slope);
  }
  const triShape = new THREE.Shape([new THREE.Vector2(-0.95, 0), new THREE.Vector2(0.95, 0), new THREE.Vector2(0, 1.5)]);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(triShape), tentMat);
  back.position.set(0, 0, -1.0);
  back.castShadow = true;
  tent.add(back);
  // Front gable with a triangular door cut out, dark inside, cloth flap.
  const gableShape = new THREE.Shape([new THREE.Vector2(-0.95, 0), new THREE.Vector2(0.95, 0), new THREE.Vector2(0, 1.5)]);
  const doorHole = new THREE.Path([new THREE.Vector2(-0.34, 0), new THREE.Vector2(0.34, 0), new THREE.Vector2(0, 1.05)]);
  gableShape.holes.push(doorHole);
  const gable = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), tentMat);
  gable.position.set(0, 0, 1.0);
  gable.castShadow = true;
  tent.add(gable);
  const inside = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(
    [new THREE.Vector2(-0.34, 0), new THREE.Vector2(0.34, 0), new THREE.Vector2(0, 1.05)])),
    new THREE.MeshStandardMaterial({ color: 0x2a2016, roughness: 1, side: THREE.DoubleSide }));
  inside.position.set(0, 0, 0.86);
  tent.add(inside);
  const flap = new Cloth(0.62, 0.95, 8, 8, tentMat, (_ix, iy) => iy === 0);
  flap.mesh.position.set(0.18, 0.62, 1.04);
  tent.add(flap.mesh);
  for (const z of [-1.02, 1.02]) {
    const pole = cyl(0.03, 0.035, 1.62, MAT.darkWood, 0, 0.81, z, 8);
    tent.add(pole);
  }
  const ridge = cyl(0.025, 0.025, 2.2, MAT.darkWood, 0, 1.54, 0, 8);
  ridge.rotation.x = Math.PI / 2;
  tent.add(ridge);
  // Guy ropes from the eaves to ground pegs.
  const ropeMat = new THREE.LineBasicMaterial({ color: 0xd8c9a8 });
  for (const [sx, sz] of [[-1.5, -0.9], [-1.5, 0.9], [1.5, -0.9], [1.5, 0.9]] as const) {
    const pts = [new THREE.Vector3(Math.sign(sx) * 0.92, 0.28, sz), new THREE.Vector3(sx, 0.02, sz * 1.25)];
    tent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ropeMat));
    tent.add(cyl(0.02, 0.03, 0.22, MAT.darkWood, sx, 0.08, sz * 1.25, 6));
  }
  tent.position.set(-0.9, 0, -0.6);
  tent.userData.action = "identity";
  group.add(tent);
  interactives.push(tent);

  // Fire pit: stone ring, logs, emissive flame cones (particles in particles.ts).
  const firePit = new THREE.Group();
  firePit.position.set(1.2, 0, 1.2);
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), MAT.stone);
    stone.position.set(Math.cos(a) * 0.52, 0.09, Math.sin(a) * 0.52);
    stone.rotation.set(a, a * 2, 0);
    stone.castShadow = stone.receiveShadow = true;
    firePit.add(stone);
  }
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x3a1c0d, emissive: 0xff6a26, emissiveIntensity: 1.8, roughness: 0.9,
  });
  const embers = cyl(0.34, 0.4, 0.1, emberMat, 0, 0.05, 0, 18);
  firePit.add(embers);
  for (let i = 0; i < 5; i++) {
    const log = cyl(0.05, 0.06, 0.72, MAT.darkWood, Math.cos(i * 2.4) * 0.14, 0.16, Math.sin(i * 2.4) * 0.14, 8);
    log.rotation.set(Math.sin(i * 2.4) * 0.9, 0, Math.cos(i * 2.4) * 0.9);
    firePit.add(log);
  }
  const flameMats = [0xff7a2e, 0xffa63d, 0xffd23d].map((c) => new THREE.MeshBasicMaterial({
    color: c, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  const flames: THREE.Mesh[] = [];
  flameMats.forEach((m, i) => {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26 - i * 0.06, 0.85 - i * 0.14, 10), m);
    flame.position.y = 0.5 - i * 0.04;
    firePit.add(flame);
    flames.push(flame);
  });
  // Log benches around the fire.
  for (const [x, z, ry] of [[-1.05, 0.2, 1.35], [0.25, 1.15, 0.1], [1.1, -0.35, -1.2]] as const) {
    const benchLog = cyl(0.17, 0.19, 1.5, MAT.oak, x, 0.19, z, 12);
    benchLog.rotation.z = Math.PI / 2;
    benchLog.rotation.y = ry;
    firePit.add(benchLog);
  }
  firePit.userData.action = "identity";
  group.add(firePit);
  interactives.push(firePit);

  // Backpack with rolled mat.
  const pack = new THREE.Group();
  pack.position.set(0.35, 0, -0.5);
  pack.rotation.y = -0.5;
  const packBody = box(0.46, 0.68, 0.3, new THREE.MeshStandardMaterial({ color: 0x4a6741, roughness: 0.9 }), 0, 0.36, 0);
  pack.add(packBody);
  pack.add(box(0.38, 0.3, 0.1, new THREE.MeshStandardMaterial({ color: 0x3c5535, roughness: 0.9 }), 0, 0.3, 0.19));
  pack.add(box(0.48, 0.14, 0.32, new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.85 }), 0, 0.74, 0));
  const roll = cyl(0.09, 0.09, 0.52, new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.85 }), 0, 0.9, 0, 14);
  roll.rotation.z = Math.PI / 2;
  pack.add(roll);
  group.add(pack);

  // Neckerchief on a pole: cloth simulation + SSS, scout colours.
  const poleGroup = new THREE.Group();
  poleGroup.position.set(1.9, 0, -1.15);
  poleGroup.add(cyl(0.035, 0.05, 2.7, MAT.darkWood, 0, 1.35, 0, 10));
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), MAT.metal);
  finial.position.y = 2.76;
  finial.castShadow = true;
  poleGroup.add(finial);
  const scarf = new Cloth(0.78, 0.62, 12, 9,
    sssMaterial(0x2e6b46, 0x7fd08a, { roughness: 0.9 }),
    (ix, iy) => iy === 0 && ix <= 2);
  scarf.mesh.position.set(0.42, 2.28, 0);
  poleGroup.add(scarf.mesh);
  // Woggle + a second smaller pennant.
  const pennant = new Cloth(0.55, 0.3, 10, 5,
    sssMaterial(0xf2c14e, 0xffe2a0, { roughness: 0.9 }),
    (ix, iy) => ix === 0);
  pennant.mesh.position.set(0.3, 1.95, 0);
  poleGroup.add(pennant.mesh);
  poleGroup.userData.action = "identity";
  group.add(poleGroup);
  interactives.push(poleGroup);

  // Signpost with carved direction boards.
  const sign = new THREE.Group();
  sign.position.set(2.5, 0, 0.9);
  sign.add(cyl(0.05, 0.065, 2.0, MAT.darkWood, 0, 1.0, 0, 10));
  const boardTexts: [string, number, number][] = [["Trento", 1.78, 0.5], ["Saarbrücken", 1.5, -0.7], ["Home", 1.24, 2.4]];
  for (const [text, y, ry] of boardTexts) {
    const c = document.createElement("canvas");
    c.width = 384; c.height = 72;
    const g = c.getContext("2d")!;
    g.fillStyle = "#8a5a33"; g.fillRect(0, 0, 384, 72);
    g.fillStyle = "#f7efdb"; g.font = "600 36px Georgia, serif"; g.textAlign = "left";
    g.fillText(text, 26, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.19, 0.04),
      [MAT.oak, MAT.oak, MAT.oak, MAT.oak,
       new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), MAT.oak]);
    // Board hangs off the pole: inner edge at the post, text never cut by it.
    boardMesh.position.set(Math.cos(ry) * 0.62, y, -Math.sin(ry) * 0.62);
    boardMesh.rotation.y = ry;
    boardMesh.castShadow = true;
    sign.add(boardMesh);
  }
  group.add(sign);
  group.add(contactDisc(1.7, -0.9, -0.6));
  group.add(contactDisc(0.95, 1.2, 1.2));

  return {
    group, interactives,
    focus: { pos: new THREE.Vector3(-1.8, 3.0, 9.6), target: new THREE.Vector3(-6.2, 1.1, 5.4) },
    update: (dt, t, day) => {
      // cloth simulation: tent slopes, neckerchief, pennant
      flap.update(dt, t, 0.5);
      scarf.update(dt, t, 1.15);
      pennant.update(dt, t + 1.3, 1.3);
      flames.forEach((f, i) => {
        const s = 1 + Math.sin(t * (7 + i * 2.3) + i * 2) * 0.16;
        f.scale.set(s, 1 + Math.sin(t * 9 + i * 3.1) * 0.22, s);
        f.rotation.y = t * (1.4 + i * 0.5);
        (f.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.max(0, day - 0.55) * 0.7;
      });
      emberMat.emissiveIntensity = 1.2 + Math.sin(t * 3.2) * 0.5 + Math.max(0, day - 0.7) * 1.6;
    },
  };
}
