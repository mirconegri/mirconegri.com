import * as THREE from "three";
import { Cloth, MAT, box, contactDisc, cyl, sssMaterial, type Zone } from "./materials";

// The work bench at the centre: oak top 2.2 x 0.9, laptop with scrolling code,
// lit lamp, mug, notebook, plant, empty chair with a jacket, Homedroid rack.
const CODE_LINES = [
  "const island = buildWorkshop();",
  "for (const p of projects) p.mount(screen);",
  "await form.listen({ telegram: true });",
  "if (spam.score > 0.8) quarantine(msg);",
  "solver.plan(budget, buildings); // TEPO",
  "expo run:android --device",
  "ocr.read(receipt).then(save);",
  "cube.onFlip(face => timer.start(face));",
  "bot.book('laundry', slot);",
  "git commit -m 'Add sixteen screens'",
  "renderer.setAnimationLoop(tick);",
  "sun.shadow.mapSize.set(4096, 4096);",
];

export function buildBench(): Zone {
  const group = new THREE.Group();
  group.position.set(0, 0, 1.6);
  const interactives: THREE.Object3D[] = [];

  const top = box(2.2, 0.09, 0.9, MAT.oak, 0, 1.02, 0);
  group.add(top);
  for (const [x, z] of [[-1.0, -0.36], [1.0, -0.36], [-1.0, 0.36], [1.0, 0.36]] as const)
    group.add(box(0.09, 1.0, 0.09, MAT.darkWood, x, 0.5, z));
  group.add(box(2.0, 0.07, 0.7, MAT.darkWood, 0, 0.16, 0)); // lower shelf
  group.add(box(0.62, 0.16, 0.78, MAT.darkWood, 0.72, 0.86, 0)); // drawer block
  group.add(cyl(0.025, 0.025, 0.05, MAT.metal, 0.72, 0.86, 0.42));

  // Laptop with a live canvas texture: code scrolling line by line.
  const codeCanvas = document.createElement("canvas");
  codeCanvas.width = 512; codeCanvas.height = 320;
  const codeTex = new THREE.CanvasTexture(codeCanvas);
  codeTex.colorSpace = THREE.SRGBColorSpace;
  codeTex.anisotropy = 16;
  const laptop = new THREE.Group();
  laptop.position.set(-0.18, 1.07, -0.05);
  laptop.rotation.y = 0.16;
  const base = box(0.62, 0.03, 0.42, MAT.darkMetal, 0, 0.015, 0);
  // Keyboard deck + trackpad sitting on the base, clear of the desk top.
  const deck = box(0.54, 0.006, 0.2, new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.6 }), 0, 0.033, -0.07);
  const pad = box(0.2, 0.005, 0.12, new THREE.MeshStandardMaterial({ color: 0x3c4147, roughness: 0.4 }), 0, 0.032, 0.12);
  laptop.add(deck, pad);
  const hinge = cyl(0.016, 0.016, 0.5, MAT.metal, 0, 0.035, -0.205, 12);
  hinge.rotation.z = Math.PI / 2;
  laptop.add(hinge);
  const lid = new THREE.Group();
  lid.position.set(0, 0.035, -0.21);
  lid.rotation.x = -0.16; // open, near vertical, slight recline away from the chair
  const lidBack = box(0.62, 0.42, 0.02, MAT.darkMetal, 0, 0.21, 0);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 0.37),
    new THREE.MeshBasicMaterial({ map: codeTex }));
  screen.position.set(0, 0.21, 0.012);
  lid.add(lidBack, screen);
  laptop.add(base, lid);
  laptop.userData.action = "projects";
  group.add(laptop);
  interactives.push(laptop);

  // Desk lamp, emissive bulb for bloom + the point light in lights.ts.
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.92, 1.07, -0.28);
  lampGroup.add(cyl(0.11, 0.13, 0.03, MAT.darkMetal, 0, 0.015, 0));
  const arm = cyl(0.018, 0.018, 0.62, MAT.metal, 0.1, 0.3, 0);
  arm.rotation.z = -0.34;
  lampGroup.add(arm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x2e5d3a, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide }));
  shade.position.set(0.22, 0.62, 0);
  shade.rotation.z = 0.5;
  shade.castShadow = true;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe2b0, emissive: 0xffc478, emissiveIntensity: 3.4, roughness: 0.3,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), bulbMat);
  bulb.position.set(0.26, 0.56, 0);
  lampGroup.add(shade, bulb);
  group.add(lampGroup);

  // Mug with steam handled by particles; notebook + pencil; small plant.
  const mug = cyl(0.05, 0.042, 0.11, new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.35 }), 0.34, 1.12, 0.18);
  const coffee = cyl(0.045, 0.045, 0.005, new THREE.MeshStandardMaterial({ color: 0x3a2415, roughness: 0.15 }), 0.34, 1.172, 0.18);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 18),
    mug.material as THREE.Material);
  handle.position.set(0.395, 1.12, 0.18);
  group.add(mug, coffee, handle);

  const notebook = box(0.3, 0.025, 0.42, MAT.paper, 0.62, 1.08, 0.05);
  notebook.rotation.y = -0.3;
  const pencil = cyl(0.008, 0.008, 0.18, new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.6 }), 0.5, 1.1, 0.22, 6);
  pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.5;
  group.add(notebook, pencil);

  const pot = cyl(0.07, 0.055, 0.11, MAT.terracotta, -0.62, 1.12, 0.24);
  group.add(pot);
  const leafMat = sssMaterial(0x3f7a3a, 0x8fce62);
  for (let i = 0; i < 9; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.24, 5), leafMat);
    const a = (i / 9) * Math.PI * 2;
    leaf.position.set(-0.62 + Math.cos(a) * 0.035, 1.28, 0.24 + Math.sin(a) * 0.035);
    leaf.rotation.set(Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55);
    leaf.castShadow = true;
    group.add(leaf);
  }

  // Empty chair with a jacket over the back (cloth simulation, pinned at top).
  const chair = new THREE.Group();
  chair.position.set(-0.1, 0, 0.95);
  chair.rotation.y = Math.PI + 0.22;
  chair.add(box(0.48, 0.05, 0.46, MAT.oak, 0, 0.52, 0));
  for (const [x, z] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]] as const)
    chair.add(box(0.045, 0.52, 0.045, MAT.darkWood, x, 0.26, z));
  chair.add(box(0.045, 0.62, 0.045, MAT.darkWood, -0.2, 0.85, -0.2));
  chair.add(box(0.045, 0.62, 0.045, MAT.darkWood, 0.2, 0.85, -0.2));
  chair.add(box(0.46, 0.09, 0.04, MAT.oak, 0, 1.12, -0.2));
  chair.add(box(0.46, 0.07, 0.04, MAT.oak, 0, 0.88, -0.2));
  const jacket = new Cloth(0.44, 0.66, 10, 12,
    sssMaterial(0x51606e, 0x8fa5b5, { roughness: 0.95 }),
    (_ix, iy) => iy === 0);
  jacket.mesh.position.set(0, 0.84, -0.26);
  chair.add(jacket.mesh);
  group.add(chair);
  group.add(contactDisc(0.55, -0.1, 0.95));

  // Homedroid rack beside the bench: blinking LEDs, emissive for bloom.
  const rack = new THREE.Group();
  rack.position.set(1.55, 0, 0.1);
  rack.rotation.y = -0.35;
  rack.add(box(0.62, 1.5, 0.5, MAT.darkMetal, 0, 0.75, 0));
  const ledMats: THREE.MeshStandardMaterial[] = [];
  const ledColors = [0x62e08a, 0xffc14e, 0x5ec8e6, 0x62e08a, 0xe66a5e];
  for (let shelf = 0; shelf < 5; shelf++) {
    rack.add(box(0.54, 0.2, 0.03, new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.5, metalness: 0.6 }),
      0, 0.28 + shelf * 0.27, 0.26));
    for (let led = 0; led < 6; led++) {
      const m = new THREE.MeshStandardMaterial({
        color: 0x111111, emissive: ledColors[(shelf + led) % ledColors.length],
        emissiveIntensity: 2, roughness: 0.4,
      });
      ledMats.push(m);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), m);
      dot.position.set(-0.2 + led * 0.08, 0.28 + shelf * 0.27, 0.285);
      rack.add(dot);
    }
  }
  rack.userData.action = "lab";
  group.add(rack);
  interactives.push(rack);
  group.add(contactDisc(0.6, 1.55, 0.1));

  let codeOffset = 0, codeTimer = 0;
  const drawCode = () => {
    const g = codeCanvas.getContext("2d")!;
    g.fillStyle = "#1d2620"; g.fillRect(0, 0, 512, 320);
    g.fillStyle = "#2e3d33"; g.fillRect(0, 0, 512, 30);
    for (const [i, c] of ["#e66a5e", "#f2c14e", "#62e08a"].entries()) {
      g.fillStyle = c; g.beginPath(); g.arc(18 + i * 22, 15, 6, 0, 7); g.fill();
    }
    g.font = "15px ui-monospace, monospace";
    for (let row = 0; row < 13; row++) {
      const line = CODE_LINES[(row + codeOffset) % CODE_LINES.length]!;
      g.fillStyle = "#5d7a68";
      g.fillText(String(row + codeOffset + 1).padStart(2, " "), 12, 58 + row * 20);
      g.fillStyle = row % 3 === 0 ? "#a8d8a0" : "#d8e6d2";
      g.fillText(line, 48, 58 + row * 20);
    }
    g.fillStyle = "#f2c14e";
    g.fillRect(48 + (codeTimer % 1) * 300, 44 + 12 * 20, 8, 15);
    codeTex.needsUpdate = true;
  };
  drawCode();

  return {
    group, interactives,
    focus: { pos: new THREE.Vector3(3.4, 2.6, 6.4), target: new THREE.Vector3(0, 1.3, 1.4) },
    update: (dt, t, day) => {
      codeTimer += dt;
      if (codeTimer > 0.9) { codeTimer = 0; codeOffset++; drawCode(); }
      ledMats.forEach((m, i) => {
        m.emissiveIntensity = (Math.sin(t * (2 + (i % 5)) + i * 2.4) > 0.1 ? 2.6 : 0.25) * (0.7 + day * 0.3);
      });
      bulbMat.emissiveIntensity = 1.6 + Math.max(0, day - 0.6) * 5;
      jacket.update(dt, t, 0.55); // cloth simulation: jacket in the breeze
    },
  };
}
