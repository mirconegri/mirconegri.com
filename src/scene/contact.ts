import * as THREE from "three";
import { MAT, box, contactDisc, cyl, type Zone } from "./materials";

// Contact corner: mailbox with animated flag, paper planes orbiting on the
// air currents (buoyancy), telescope, antenna with blinking beacon.
export function buildContact(): Zone {
  const group = new THREE.Group();
  group.position.set(6.2, 0, 5.0);
  const interactives: THREE.Object3D[] = [];

  // Mailbox on a post.
  const mailbox = new THREE.Group();
  mailbox.position.set(-0.6, 0, 0.4);
  mailbox.rotation.y = -0.45;
  mailbox.add(box(0.09, 1.05, 0.09, MAT.darkWood, 0, 0.52, 0));
  const boxBody = box(0.52, 0.34, 0.36, new THREE.MeshStandardMaterial({
    color: 0x3f6b8a, roughness: 0.38, metalness: 0.55,
  }), 0, 1.22, 0);
  mailbox.add(boxBody);
  const roof = cyl(0.19, 0.19, 0.54, boxBody.material as THREE.Material, 0, 1.39, 0, 18);
  roof.rotation.z = Math.PI / 2;
  roof.scale.y = 1;
  mailbox.add(roof);
  const door = cyl(0.165, 0.165, 0.03, new THREE.MeshStandardMaterial({
    color: 0x355a73, roughness: 0.42, metalness: 0.55,
  }), 0.28, 1.3, 0, 20);
  door.rotation.z = Math.PI / 2;
  mailbox.add(door);
  // Flag that waves when "mail arrives" (periodic), emissive tip.
  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.1, 1.18, 0.2);
  const flagArm = box(0.035, 0.42, 0.035, MAT.metal, 0, 0.21, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xd94f3d, roughness: 0.5, emissive: 0xd94f3d, emissiveIntensity: 0.25,
  });
  const flag = box(0.2, 0.13, 0.02, flagMat, 0.1, 0.4, 0);
  flagPivot.add(flagArm, flag);
  mailbox.add(flagPivot);
  // Letters peeking out.
  for (let i = 0; i < 3; i++) {
    const letter = box(0.3, 0.02, 0.2, MAT.paper, 0.3, 1.32 + i * 0.035, -0.05 + i * 0.06);
    letter.rotation.z = 0.35 + i * 0.14;
    mailbox.add(letter);
  }
  mailbox.userData.action = "contact";
  group.add(mailbox);
  interactives.push(mailbox);

  // Paper planes orbiting with fading trails (buoyancy on air currents).
  const planeGeo = new THREE.BufferGeometry();
  planeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([
    0.34, 0, 0, -0.3, 0.02, 0.2, -0.18, 0, 0,
    0.34, 0, 0, -0.18, 0, 0, -0.3, 0.02, -0.2,
    0.34, 0, 0, -0.3, -0.12, 0, -0.18, 0, 0,
  ]), 3));
  planeGeo.computeVertexNormals();
  const planeMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e2, roughness: 0.85, side: THREE.DoubleSide });
  const planes: { mesh: THREE.Mesh; trail: THREE.Line; history: THREE.Vector3[]; phase: number; radius: number; height: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const mesh = new THREE.Mesh(planeGeo, planeMat);
    mesh.castShadow = true;
    const trailGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 18 }, () => new THREE.Vector3()));
    const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({
      color: 0xf2ead2, transparent: true, opacity: 0.18,
    }));
    group.add(mesh, trail);
    planes.push({ mesh, trail, history: [], phase: i * 1.7, radius: 1.55 + i * 0.42, height: 2.6 + i * 0.5 });
  }

  // Telescope on a tripod, aimed at the sky.
  const scope = new THREE.Group();
  scope.position.set(1.35, 0, -0.7);
  scope.rotation.y = 0.8;
  for (let i = 0; i < 3; i++) {
    const leg = cyl(0.025, 0.03, 1.25, MAT.darkWood, Math.cos(i * 2.1) * 0.32, 0.55, Math.sin(i * 2.1) * 0.32, 8);
    leg.rotation.set(Math.sin(i * 2.1) * 0.42, 0, -Math.cos(i * 2.1) * 0.42);
    scope.add(leg);
  }
  const tube = new THREE.Group();
  tube.position.y = 1.22;
  tube.rotation.z = -0.62;
  const mainTube = cyl(0.09, 0.11, 1.15, new THREE.MeshStandardMaterial({
    color: 0x8a5a33, roughness: 0.3, metalness: 0.75,
  }), 0.1, 0, 0, 20);
  mainTube.rotation.z = Math.PI / 2;
  const rim = cyl(0.115, 0.115, 0.07, MAT.metal, 0.68, 0, 0, 20);
  rim.rotation.z = Math.PI / 2;
  const lens = cyl(0.095, 0.095, 0.015, new THREE.MeshPhysicalMaterial({
    color: 0x9fd0e8, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.75, envMapIntensity: 2,
  }), 0.72, 0, 0, 20);
  lens.rotation.z = Math.PI / 2;
  const eyepiece = cyl(0.035, 0.045, 0.22, MAT.darkMetal, -0.55, 0, 0, 12);
  eyepiece.rotation.z = Math.PI / 2;
  tube.add(mainTube, rim, lens, eyepiece);
  scope.add(tube);
  scope.userData.action = "contact";
  group.add(scope);
  interactives.push(scope);

  // Antenna mast with blinking beacon (emissive bloom at night).
  const antenna = new THREE.Group();
  antenna.position.set(2.1, 0, 1.15);
  antenna.add(cyl(0.03, 0.05, 3.6, MAT.metal, 0, 1.8, 0, 10));
  for (let i = 0; i < 3; i++) {
    const bar = cyl(0.014, 0.014, 0.85 - i * 0.2, MAT.metal, 0, 2.7 + i * 0.34, 0, 6);
    bar.rotation.z = Math.PI / 2;
    bar.rotation.y = i * 0.6;
    antenna.add(bar);
  }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 10, 0, Math.PI * 2, 0, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }));
  dish.position.set(-0.35, 1.7, 0);
  dish.rotation.z = 1.9;
  dish.castShadow = true;
  antenna.add(dish);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x441111, emissive: 0xff3b30, emissiveIntensity: 0.4, roughness: 0.4,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), beaconMat);
  beacon.position.y = 3.68;
  antenna.add(beacon);
  group.add(antenna);
  group.add(contactDisc(0.7, -0.6, 0.4));
  group.add(contactDisc(0.8, 1.35, -0.7));

  return {
    group, interactives,
    focus: { pos: new THREE.Vector3(2.4, 2.8, 9.8), target: new THREE.Vector3(6.2, 1.5, 5.0) },
    update: (_dt, t, day) => {
      // Mail flag: up and waving for a few seconds every ~14 s.
      const cycle = t % 14;
      const up = cycle < 4 ? Math.min(cycle * 2.2, 1) : Math.max(0, 1 - (cycle - 4) * 1.6);
      flagPivot.rotation.z = -1.35 + up * 1.35 + Math.sin(t * 6) * 0.06 * up;
      flagMat.emissiveIntensity = 0.25 + up * 1.4;
      // Paper planes ride the currents; trail follows.
      for (const p of planes) {
        const a = t * 0.32 + p.phase;
        const pos = new THREE.Vector3(
          Math.cos(a) * p.radius,
          p.height + Math.sin(t * 0.9 + p.phase * 2) * 0.34, // buoyancy bob
          Math.sin(a) * p.radius);
        const ahead = new THREE.Vector3(
          Math.cos(a + 0.05) * p.radius,
          p.height + Math.sin((t + 0.15) * 0.9 + p.phase * 2) * 0.34,
          Math.sin(a + 0.05) * p.radius);
        p.mesh.position.copy(pos);
        p.mesh.lookAt(group.localToWorld(ahead.clone()));
        p.mesh.rotateY(-Math.PI / 2);
        p.mesh.rotateX(Math.sin(t * 1.3 + p.phase) * 0.35); // banking
        p.history.unshift(pos.clone());
        if (p.history.length > 18) p.history.pop();
        const attr = p.trail.geometry.attributes.position!;
        for (let i = 0; i < 18; i++) {
          const h = p.history[Math.min(i, p.history.length - 1)] ?? pos;
          attr.setXYZ(i, h.x, h.y, h.z);
        }
        attr.needsUpdate = true;
      }
      tube.rotation.y = Math.sin(t * 0.14) * 0.3;
      const blink = Math.sin(t * 2.4) > 0.55 ? 1 : 0;
      beaconMat.emissiveIntensity = 0.25 + blink * (1.2 + Math.max(0, day - 0.65) * 6);
    },
  };
}
