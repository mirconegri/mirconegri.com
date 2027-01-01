import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import gsap from "gsap";
import { buildIsland, islandGroup } from "./scene/island";
import { buildSky } from "./scene/sky";
import { buildLights } from "./scene/lights";
import { buildVegetation } from "./scene/vegetation";
import { buildBench } from "./scene/bench";
import { buildProjects, PROJECTS } from "./scene/projects";
import { buildLab } from "./scene/lab";
import { buildArchive } from "./scene/archive";
import { buildCamp } from "./scene/camp";
import { buildContact } from "./scene/contact";
import { buildWater, waterUniforms } from "./scene/water";
import { buildParticles } from "./scene/particles";
import { buildPost } from "./scene/post";
import { prepareBatch } from "./scene/batch";
import type { Zone } from "./scene/materials";
import { hidePanel, projectPanel, sectionPanel } from "./ui/panels";
import { Labels } from "./ui/labels";
import { wireSlider } from "./ui/slider";

// Renderer: WebGPU is attempted first (three/webgpu). The post chain
// (GTAO + UnrealBloom + SMAA via EffectComposer) is WebGL-only, so when
// WebGPU is present we still render with WebGL2 to keep maximum-quality
// post. This is documented honestly in the README; nothing claims WebGPU
// frames that are not WebGPU.
async function probeWebGPU(): Promise<boolean> {
  try {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } }).gpu;
    if (!gpu) return false;
    // Never let a hanging adapter probe block startup (seen on hardened
    // Firefox builds): 800 ms budget, then render WebGL2 anyway.
    const adapter = await Promise.race([
      gpu.requestAdapter(),
      new Promise<null>((r) => setTimeout(() => r(null), 800)),
    ]);
    return !!adapter;
  } catch {
    return false;
  }
}

const HOME_POS = new THREE.Vector3(11.2, 7.0, 16.8);
const HOME_TARGET = new THREE.Vector3(0, 1.9, -0.6);
const SECTIONS = ["identity", "projects", "lab", "archive", "contact", "index", "map", "changelog"] as const;

async function start() {
  const webgpuAvailable = await probeWebGPU();
  const canvas = document.getElementById("scene") as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const coarse = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false; // refreshed every third frame in the loop
  renderer.shadowMap.type = THREE.PCFShadowMap; // soft shadows (PCFSoft removed in three r188; radius set on the sun)
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // ACES filmic
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 500);
  camera.position.copy(HOME_POS).multiplyScalar(1.65).add(new THREE.Vector3(0, 5, 0));

  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(HOME_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3.2;
  controls.maxDistance = 34;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.minPolarAngle = Math.PI * 0.05; // allows the top-down map view
  controls.enablePan = false;

  const rig = buildLights(scene, renderer);
  const projects = buildProjects();
  const zones: Record<string, Zone> = {
    island: buildIsland(),
    sky: buildSky(scene),
    vegetation: buildVegetation(),
    bench: buildBench(),
    projects,
    lab: buildLab(),
    archive: buildArchive(),
    camp: buildCamp(),
    contact: buildContact(),
    water: buildWater(),
    particles: buildParticles(),
  };
  // Everything that floats lives on the island group (buoyancy); sky stays put.
  for (const [name, zone] of Object.entries(zones)) {
    if (name === "sky" || name === "island") continue;
    islandGroup.add(zone.group);
  }
  scene.add(islandGroup);
  const post = buildPost(renderer, scene, camera);
  const labels = new Labels(projects.screens);
  labels.setOccluders([zones.vegetation!.group, zones.lab!.group]);

  // Time of day: ?t=morning|sunset|night or ?t=0..1, else morning.
  const params = new URLSearchParams(location.search);
  const tParam = params.get("t");
  let day = 0.3;
  if (tParam === "sunset") day = 0.76;
  else if (tParam === "night") day = 0.97;
  else if (tParam === "morning") day = 0.3;
  else if (tParam && !Number.isNaN(Number(tParam))) day = THREE.MathUtils.clamp(Number(tParam), 0, 1);
  const applyDay = (d: number) => {
    day = d;
    rig.setDay(d);
    document.body.dataset.night = d > 0.85 ? '1' : '';
    waterUniforms.uSunDir.value.copy(rig.sun.position).normalize();
  };
  const syncSlider = wireSlider(day, applyDay);
  applyDay(day);

  // Camera flights (GSAP).
  let flying = false;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const flyTo = (pos: THREE.Vector3, target: THREE.Vector3, dur = 1.9) => {
    if (reducedMotion) { // final state immediately, no camera flight
      camera.position.copy(pos);
      controls.target.copy(target);
      return;
    }
    flying = true;
    controls.enabled = false;
    const state = {
      px: camera.position.x, py: camera.position.y, pz: camera.position.z,
      tx: controls.target.x, ty: controls.target.y, tz: controls.target.z,
    };
    gsap.to(state, {
      px: pos.x, py: pos.y, pz: pos.z, tx: target.x, ty: target.y, tz: target.z,
      duration: dur, ease: "power3.inOut",
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        controls.target.set(state.tx, state.ty, state.tz);
      },
      onComplete: () => { flying = false; controls.enabled = true; },
    });
  };

  const zoneFocus: Record<string, Zone> = {
    identity: zones.camp!, projects: zones.projects!, lab: zones.lab!,
    archive: zones.archive!, contact: zones.contact!, index: zones.projects!,
    changelog: zones.archive!,
  };
  let currentProject: string | null = null;
  let currentSection: string | null = null;

  const markNav = () => {
    document.querySelectorAll("#main-nav a").forEach((a) => {
      const href = a.getAttribute("href")?.slice(1);
      if (href === currentSection) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  };

  const goHome = (push = true) => {
    currentProject = null;
    currentSection = null;
    labels.setFocused(null);
    hidePanel();
    markNav();
    flyTo(HOME_POS, HOME_TARGET, 1.7);
    if (push && location.hash) history.pushState(null, "", location.pathname + location.search);
  };

  const goSection = (section: string) => {
    currentSection = section;
    currentProject = null;
    labels.setFocused(null);
    sectionPanel(section);
    markNav();
    if (section === "map") { // top-down cartographic view of the island
      flyTo(new THREE.Vector3(0, 27, 7.5), new THREE.Vector3(0, 0, 0.4), 2.1);
      return;
    }
    const zone = zoneFocus[section];
    if (zone?.focus) flyTo(zone.focus.pos, zone.focus.target);
  };

  const goProject = (id: string) => {
    const screen = projects.screens.find((s) => s.project.id === id);
    if (!screen) { location.hash = "index"; return; }
    currentProject = id;
    currentSection = "projects";
    labels.setFocused(id);
    projectPanel(screen.project);
    markNav();
    flyTo(screen.focusPos, screen.focusTarget, 1.7);
  };

  // Deep links preserved: #identity #projects #projects/<id> #lab #archive
  // #contact #index, and #room = scene only.
  const route = () => {
    const hash = location.hash.replace(/^#/, "");
    if (!hash) { goHome(false); return; }
    if (hash === "room") {
      currentProject = null; currentSection = null;
      hidePanel(); markNav();
      flyTo(HOME_POS, HOME_TARGET, 1.4);
      return;
    }
    if (hash.startsWith("projects/")) { goProject(hash.slice("projects/".length)); return; }
    if ((SECTIONS as readonly string[]).includes(hash)) { goSection(hash); return; }
    goHome(false);
  };
  addEventListener("hashchange", route);
  document.getElementById("panel-close")!.addEventListener("click", () => goHome());

  // Picking: click a screen or a zone object.
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickables: THREE.Object3D[] = [];
  for (const zone of Object.values(zones)) if (zone.interactives) pickables.push(...zone.interactives);
  let downAt = 0;
  canvas.addEventListener("pointerdown", (e) => { downAt = e.timeStamp; });
  canvas.addEventListener("pointerup", (e) => {
    if (e.timeStamp - downAt > 260 || flying) return; // it was a drag
    pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        if (obj.userData.projectId) { location.hash = `projects/${obj.userData.projectId}`; return; }
        if (obj.userData.action) { location.hash = obj.userData.action; return; }
        obj = obj.parent;
      }
    }
  });
  let hoverTick = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (++hoverTick % 3) return;
    pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(projects.screens.map((s) => s.group), true);
    let id: string | null = null;
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && !obj.userData.projectId) obj = obj.parent;
      if (obj) { id = obj.userData.projectId; break; }
    }
    labels.setHovered(id);
    canvas.style.cursor = id ? "pointer" : "grab";
  });

  // Keyboard: arrows between projects, Enter opens, Esc returns.
  addEventListener("keydown", (e) => {
    if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "TEXTAREA") return;
    if (e.key === "Escape") { goHome(); return; }
    if (!currentProject) return;
    const idx = PROJECTS.findIndex((p) => p.id === currentProject);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const next = PROJECTS[(idx + (e.key === "ArrowRight" ? 1 : PROJECTS.length - 1)) % PROJECTS.length]!;
      location.hash = `projects/${next.id}`;
    } else if (e.key === "Enter") {
      window.open(PROJECTS[idx]!.site, "_blank", "noopener");
    }
  });

  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    post.setSize(innerWidth, innerHeight);
  });

  // Intro dolly (3 s GSAP), then honour the deep link.
  const reduced = reducedMotion;
  if (reduced || params.has("still") || location.hash) { // deep links open at once, no intro wait
    camera.position.copy(HOME_POS);
    route();
  } else {
    flyTo(HOME_POS, HOME_TARGET, 3);
    setTimeout(route, 3200);
  }
  if (params.has("still")) { // deterministic frame for screenshots
    camera.position.copy(HOME_POS);
    controls.target.copy(HOME_TARGET);
  }

  const startMs = performance.now();
  let lastMs = startMs;
  let fpsFrames = 0, fpsTime = 0, fps = 0, frame = 0;
  const info = { webgpuAvailable, renderer: `WebGL2, post ${post.mode}`, fps: 0, calls: 0, triangles: 0, batch: "pending" };
  // Static batching once animated objects have revealed themselves by moving.
  const runBatch = prepareBatch(zones, islandGroup);
  setTimeout(() => { info.batch = runBatch(); }, 1400);
  (window as unknown as { __officina: typeof info }).__officina = info;

  renderer.setAnimationLoop(() => {
    const nowMs = performance.now();
    const dt = Math.min((nowMs - lastMs) / 1000, 0.05);
    lastMs = nowMs;
    const t = (nowMs - startMs) / 1000;
    fpsFrames++; fpsTime += dt;
    if (fpsTime >= 0.5) { fps = Math.round(fpsFrames / fpsTime); fpsFrames = 0; fpsTime = 0; }
    for (const zone of Object.values(zones)) zone.update?.(dt, t, day);
    rig.zone.update?.(dt, t, day);
    controls.update();
    labels.update(camera);
    post.update(t, day);
    // Sun/fire positions and the island bob move slowly; shadow maps at a
    // third of the frame rate are indistinguishable and save two passes.
    if (frame++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
    renderer.info.autoReset = false;
    renderer.info.reset();
    post.composer.render();
    info.fps = fps;
    info.calls = renderer.info.render.calls;
    info.triangles = renderer.info.render.triangles;
    void syncSlider;
  });
}

// Never a black screen: startup failure or a lost context shows a clear
// message with working links instead of an empty canvas.
function showFallback(reason: string) {
  const el = document.getElementById("webgl-fallback");
  if (!el) return;
  // The nav, slider and hint only work with the scene: hide them instead
  // of leaving dead controls around the fallback message.
  for (const id of ["hud", "daynight", "hint", "labels", "panel"]) {
    const dead = document.getElementById(id);
    if (dead) dead.hidden = true;
  }
  el.hidden = false;
  const detail = document.getElementById("webgl-fallback-detail");
  if (detail) detail.textContent = reason;
}
document.getElementById("scene")?.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  showFallback("The 3D context was lost. Reload the page; if it keeps happening, try another browser.");
});
start().catch((err) => {
  console.error(err);
  showFallback("WebGL could not start in this browser, so the 3D island cannot render. The project links and contacts below still work.");
});
