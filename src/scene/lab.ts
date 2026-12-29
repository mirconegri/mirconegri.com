import * as THREE from "three";
import { MAT, box, contactDisc, cyl, sssMaterial, type Zone } from "./materials";

// Glass dome greenhouse: terracotta plants, hanging lamps, a two-segment
// robot arm solved with inverse kinematics reaching for the plants,
// and a whiteboard with a hand-drawn chart.
export function buildLab(): Zone {
  const group = new THREE.Group();
  group.position.set(-6.6, 0, -1.6);
  const interactives: THREE.Object3D[] = [];

  const base = cyl(2.55, 2.75, 0.28, MAT.stone, 0, 0.14, 0, 36);
  group.add(base);
  // Dome glass with environment reflection (planar-reflection family:
  // env map + fresnel from MeshPhysicalMaterial) and metal ribs.
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.45, 40, 22, 0, Math.PI * 2, 0, Math.PI / 2), MAT.glass);
  dome.position.y = 0.28;
  dome.userData.action = "lab";
  group.add(dome);
  interactives.push(dome);
  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.028, 8, 40, Math.PI), MAT.metal);
    rib.position.y = 0.28;
    rib.rotation.y = (i / 8) * Math.PI;
    rib.castShadow = true;
    group.add(rib);
  }
  for (const [r, y] of [[2.45, 0.3], [2.12, 1.5], [1.28, 2.35]] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 8, 48), MAT.metal);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    group.add(ring);
  }

  // Plant benches with terracotta pots.
  const leafMat = sssMaterial(0x3d7a34, 0x8fce62);
  const plantAt = (x: number, z: number, s: number) => {
    const holder = new THREE.Group();
    holder.position.set(x, 0.28, z);
    holder.add(cyl(0.17 * s, 0.13 * s, 0.26 * s, MAT.terracotta, 0, 0.13 * s, 0));
    holder.add(cyl(0.185 * s, 0.185 * s, 0.05 * s, MAT.terracotta, 0, 0.27 * s, 0));
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.07 * s, 0.55 * s, 5), leafMat);
      const a = (i / 7) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.08 * s, 0.52 * s, Math.sin(a) * 0.08 * s);
      leaf.rotation.set(Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5);
      leaf.castShadow = true;
      holder.add(leaf);
    }
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.05 * s, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xd94f3d, roughness: 0.35 }));
    fruit.position.set(0.12 * s, 0.55 * s, 0.08 * s);
    holder.add(fruit);
    group.add(holder);
    return new THREE.Vector3(x, 0.28 + 0.62 * s, z);
  };
  const plantTargets = [
    plantAt(-1.35, 0.7, 1.15), plantAt(-0.7, 1.35, 0.95), plantAt(0.75, 1.3, 1.05),
    plantAt(1.45, 0.55, 0.9), plantAt(-1.5, -0.75, 0.9), plantAt(1.5, -0.85, 1.1),
    plantAt(0, -1.55, 1.0),
  ];
  group.add(box(2.6, 0.07, 0.55, MAT.oak, 0, 0.55, 1.55));
  group.add(box(0.07, 0.55, 0.5, MAT.darkWood, -1.2, 0.28, 1.55));
  group.add(box(0.07, 0.55, 0.5, MAT.darkWood, 1.2, 0.28, 1.55));

  // Hanging grow lamps, emissive.
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d0, emissive: 0xffd9a0, emissiveIntensity: 2.2, roughness: 0.4,
  });
  const hanging: THREE.Group[] = [];
  for (const [x, z] of [[-1.1, 0.4], [0.15, -0.5], [1.15, 0.5]] as const) {
    const holder = new THREE.Group();
    holder.position.set(x, 2.55, z);
    holder.add(cyl(0.008, 0.008, 0.55, MAT.darkMetal, 0, -0.27, 0, 6));
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }));
    shade.position.y = -0.6;
    shade.castShadow = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), lampMat);
    bulb.position.y = -0.68;
    holder.add(shade, bulb);
    group.add(holder);
    hanging.push(holder);
  }

  // Robot arm: two segments, analytic inverse kinematics (law of cosines).
  const armBase = new THREE.Group();
  armBase.position.set(0, 0.28, 0.15);
  armBase.add(cyl(0.24, 0.3, 0.22, MAT.darkMetal, 0, 0.11, 0));
  const shoulder = new THREE.Group();
  shoulder.position.y = 0.24;
  armBase.add(shoulder);
  const L1 = 0.95, L2 = 0.85;
  const upper = box(0.13, L1, 0.13, new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.35, metalness: 0.4 }), 0, L1 / 2, 0);
  const shoulderJoint = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), MAT.metal);
  shoulderJoint.castShadow = true;
  shoulder.add(upper, shoulderJoint);
  const elbow = new THREE.Group();
  elbow.position.y = L1;
  shoulder.add(elbow);
  const fore = box(0.1, L2, 0.1, upper.material as THREE.Material, 0, L2 / 2, 0);
  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.4, metalness: 0.4 }));
  elbowJoint.castShadow = true;
  elbow.add(fore, elbowJoint);
  const wrist = new THREE.Group();
  wrist.position.y = L2;
  elbow.add(wrist);
  const gripMat = MAT.darkMetal;
  const fingerL = box(0.03, 0.2, 0.03, gripMat, -0.05, 0.1, 0);
  const fingerR = box(0.03, 0.2, 0.03, gripMat, 0.05, 0.1, 0);
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x5ec8e6, emissiveIntensity: 3 });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), eyeMat);
  eye.position.set(0, 0.05, 0.07);
  wrist.add(fingerL, fingerR, eye);
  group.add(armBase);

  // Whiteboard with a chart, leaning by the dome.
  const boardCanvas = document.createElement("canvas");
  boardCanvas.width = 512; boardCanvas.height = 340;
  const bg = boardCanvas.getContext("2d")!;
  bg.fillStyle = "#f7f5ee"; bg.fillRect(0, 0, 512, 340);
  bg.strokeStyle = "#c8c4b8";
  for (let i = 1; i < 6; i++) { bg.beginPath(); bg.moveTo(50, i * 48); bg.lineTo(480, i * 48); bg.stroke(); }
  bg.strokeStyle = "#2e5d3a"; bg.lineWidth = 4; bg.beginPath();
  const pts = [250, 225, 235, 185, 195, 140, 120, 92];
  pts.forEach((y, i) => { const x = 60 + i * 58; i ? bg.lineTo(x, y) : bg.moveTo(x, y); });
  bg.stroke();
  bg.fillStyle = "#b4552d";
  pts.forEach((y, i) => { bg.beginPath(); bg.arc(60 + i * 58, y, 6, 0, 7); bg.fill(); });
  bg.fillStyle = "#33452f"; bg.font = "600 26px system-ui, sans-serif";
  bg.fillText("energy saved / budget", 56, 40);
  bg.font = "20px system-ui, sans-serif"; bg.fillStyle = "#6b6f66";
  bg.fillText("TEPO solver, synthetic data", 56, 322);
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Group();
  board.position.set(2.15, 0, 1.7);
  board.rotation.y = -0.65;
  board.add(box(1.35, 0.92, 0.05, MAT.metal, 0, 1.05, 0));
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.84),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.35 }));
  boardFace.position.set(0, 1.05, 0.03);
  board.add(boardFace);
  board.add(box(0.05, 1.1, 0.05, MAT.darkWood, -0.55, 0.55, -0.06));
  board.add(box(0.05, 1.1, 0.05, MAT.darkWood, 0.55, 0.55, -0.06));
  board.userData.action = "lab";
  group.add(board);
  interactives.push(board);
  group.add(contactDisc(2.9, 0, 0, 0.015));

  return {
    group, interactives,
    focus: { pos: new THREE.Vector3(-2.6, 3.4, 4.6), target: new THREE.Vector3(-6.6, 1.5, -1.6) },
    update: (_dt, t, day) => {
      hanging.forEach((h, i) => { h.rotation.z = Math.sin(t * 0.9 + i * 2.1) * 0.045; });
      lampMat.emissiveIntensity = 1.4 + Math.max(0, day - 0.62) * 4.5;
      // Inverse kinematics: reach each plant in turn, ease between targets.
      const cycle = 4.2;
      const idx = Math.floor(t / cycle) % plantTargets.length;
      const next = plantTargets[(idx + 1) % plantTargets.length]!;
      const cur = plantTargets[idx]!;
      const phase = (t % cycle) / cycle;
      const ease = phase < 0.55 ? 0 : THREE.MathUtils.smoothstep(phase, 0.55, 0.95);
      const target = cur.clone().lerp(next, ease);
      target.y += Math.sin(Math.min(phase / 0.55, 1) * Math.PI) * 0.12; // dip to inspect
      const local = target.clone().sub(armBase.position).sub(new THREE.Vector3(0, 0.24, 0));
      armBase.rotation.y = Math.atan2(local.x, local.z);
      const planar = Math.hypot(local.x, local.z);
      const dist = THREE.MathUtils.clamp(Math.hypot(planar, local.y), 0.3, L1 + L2 - 0.02);
      const elbowAngle = Math.acos(THREE.MathUtils.clamp(
        (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1));
      const shoulderAngle = Math.atan2(local.y, planar) +
        Math.acos(THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1));
      shoulder.rotation.x = Math.PI / 2 - shoulderAngle;
      elbow.rotation.x = -(Math.PI - elbowAngle);
      const grip = 0.05 + Math.sin(t * 1.6) * 0.018;
      fingerL.position.x = -grip;
      fingerR.position.x = grip;
    },
  };
}
