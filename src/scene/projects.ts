import * as THREE from "three";
import { MAT, addRim, box, cyl, type Zone } from "./materials";
import projectsData from "../data/projects.json";

export interface Project {
  id: string; name: string; stack: string; what: string;
  source: string; site: string; extra?: { label: string; href: string };
}
export const PROJECTS = projectsData as Project[];
export const MAIN_IDS = ["lifeos", "tepo", "my-form"];

export interface ScreenRef {
  project: Project;
  group: THREE.Group;
  frame: THREE.Mesh;
  face: THREE.Mesh;
  labelAnchor: THREE.Vector3;
  focusPos: THREE.Vector3;
  focusTarget: THREE.Vector3;
  main: boolean;
}

// Fallback face when a real screenshot is unavailable: name + stack, drawn.
function fallbackTexture(p: Project) {
  const c = document.createElement("canvas");
  c.width = 800; c.height = 500;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 800, 500);
  grad.addColorStop(0, "#22392c"); grad.addColorStop(1, "#16261d");
  g.fillStyle = grad; g.fillRect(0, 0, 800, 500);
  g.strokeStyle = "rgba(240,230,205,0.5)"; g.lineWidth = 4;
  g.strokeRect(24, 24, 752, 452);
  g.fillStyle = "#faf3dd";
  g.textAlign = "center";
  // Fit the longest word inside the face: long one-word names shrink.
  const words = p.name.split(" ");
  let size = 76;
  g.font = `700 ${size}px Georgia, serif`;
  while (size > 34 && words.some((w) => g.measureText(w).width > 690)) {
    size -= 6;
    g.font = `700 ${size}px Georgia, serif`;
  }
  const lineH = size * 1.18;
  words.forEach((w, i) => g.fillText(w, 400, 235 + i * lineH - (words.length - 1) * lineH / 2));
  g.font = "600 34px system-ui, sans-serif";
  g.fillStyle = "#d7e6c4";
  g.fillText(p.stack, 400, 235 + words.length * lineH - (words.length - 1) * lineH / 2 + 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

export function buildProjects(): Zone & { screens: ScreenRef[] } {
  const group = new THREE.Group();
  const screens: ScreenRef[] = [];
  const interactives: THREE.Object3D[] = [];
  const loader = new THREE.TextureLoader();

  const makeScreen = (p: Project, pos: THREE.Vector3, w: number, main: boolean) => {
    const h = w * 0.625;
    const holder = new THREE.Group();
    holder.position.copy(pos);
    holder.lookAt(pos.x * 0.25, pos.y - 0.15, 14); // face the bench/camera side
    const frame = box(w + 0.14, h + 0.14, 0.09,
      addRim(new THREE.MeshStandardMaterial({ color: 0x54402a, roughness: 0.55, metalness: 0.3 }), 0xffc98a));
    const faceMat = new THREE.MeshBasicMaterial({ map: fallbackTexture(p) });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
    face.position.z = 0.055;
    // Real screenshot texture replaces the fallback when it loads.
    loader.load(`public/textures/projects/${p.id}.jpg`, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 16;
      faceMat.map = tex;
      faceMat.needsUpdate = true;
    }, undefined, () => { /* keep drawn fallback */ });
    // Wooden posts down to the grass.
    const postH = pos.y - h / 2;
    const postL = cyl(0.045, 0.055, postH, MAT.darkWood, -w * 0.32, -(h / 2 + postH / 2) + 0.07, -0.05);
    const postR = cyl(0.045, 0.055, postH, MAT.darkWood, w * 0.32, -(h / 2 + postH / 2) + 0.07, -0.05);
    holder.add(frame, face, postL, postR);
    holder.userData.projectId = p.id;
    face.userData.projectId = p.id;
    frame.userData.projectId = p.id;
    group.add(holder);
    interactives.push(holder);
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(holder.quaternion);
    screens.push({
      project: p, group: holder, frame, face, main,
      labelAnchor: pos.clone().add(new THREE.Vector3(0, h / 2 + 0.32, 0)),
      focusPos: pos.clone().add(dir.multiplyScalar(main ? 4.6 : 3.6)).add(new THREE.Vector3(0, 0.35, 0)),
      focusTarget: pos.clone(),
    });
  };

  // Three main screens, large, directly behind the bench.
  const mains = PROJECTS.filter((p) => MAIN_IDS.includes(p.id));
  const mainPos: [number, number, number][] = [[-3.6, 2.75, -5.6], [0, 3.15, -6.3], [3.6, 2.75, -5.6]];
  mains.forEach((p, i) => {
    const [x, y, z] = mainPos[i]!;
    makeScreen(p, new THREE.Vector3(x, y, z), 2.9, true);
  });
  // The other thirteen in two curved rows behind.
  const rest = PROJECTS.filter((p) => !MAIN_IDS.includes(p.id));
  rest.forEach((p, i) => {
    const row = i < 7 ? 0 : 1;
    const idx = row === 0 ? i : i - 7;
    const count = row === 0 ? 7 : 6;
    const angle = THREE.MathUtils.lerp(-1.02, 1.02, idx / (count - 1));
    const radius = row === 0 ? 9.4 : 10.6;
    const x = Math.sin(angle) * radius;
    const z = -Math.cos(angle) * radius + 1.2;
    const y = row === 0 ? 2.5 : 4.15;
    makeScreen(p, new THREE.Vector3(x, y, z), row === 0 ? 1.85 : 1.7, false);
  });

  // Keep screens in project order for arrow-key navigation.
  screens.sort((a, b) => PROJECTS.indexOf(a.project) - PROJECTS.indexOf(b.project));

  return {
    group, interactives, screens,
    focus: { pos: new THREE.Vector3(0, 4.6, 10.5), target: new THREE.Vector3(0, 2.4, -5.5) },
    update: (_dt, t, day) => {
      // Screens glow a little stronger after dark (emissive bloom picks edges).
      for (const s of screens) {
        const mat = s.face.material as THREE.MeshBasicMaterial;
        const glow = 0.92 + Math.max(0, day - 0.7) * 0.5;
        mat.color.setScalar(glow + Math.sin(t * 0.8 + s.group.position.x) * 0.015);
      }
    },
  };
}
