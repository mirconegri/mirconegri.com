import * as THREE from "three";
import type { ScreenRef } from "../scene/projects";

// Projected HTML labels: the three main screens always, the rest on
// hover/focus only.
export class Labels {
  private ray = new THREE.Raycaster();
  private occluders: THREE.Object3D[] = [];
  private els = new Map<string, HTMLDivElement>();
  private hovered: string | null = null;
  private focused: string | null = null;
  constructor(private screens: ScreenRef[]) {
    const root = document.getElementById("labels")!;
    for (const s of screens) {
      const el = document.createElement("div");
      el.className = "screen-label";
      el.textContent = s.project.name;
      el.style.opacity = s.main ? "1" : "0";
      root.appendChild(el);
      this.els.set(s.project.id, el);
    }
  }
  setOccluders(objs: THREE.Object3D[]) { this.occluders = objs; }
  setHovered(id: string | null) { this.hovered = id; }
  setFocused(id: string | null) { this.focused = id; }
  update(camera: THREE.PerspectiveCamera) {
    const v = new THREE.Vector3();
    for (const s of this.screens) {
      const el = this.els.get(s.project.id)!;
      const visible = s.main || this.hovered === s.project.id || this.focused === s.project.id;
      if (!visible) { el.style.opacity = "0"; continue; }
      v.copy(s.labelAnchor).project(camera);
      if (v.z > 1) { el.style.opacity = "0"; continue; }
      // Occlusion fade: a pine or panel in front dims the label.
      const dir = s.labelAnchor.clone().sub(camera.position);
      const dist = dir.length();
      this.ray.set(camera.position, dir.normalize());
      this.ray.far = dist - 0.6;
      const blocked = this.occluders.length > 0 &&
        this.ray.intersectObjects(this.occluders, true).length > 0;
      el.style.opacity = blocked ? "0.18" : "1";
      el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
      el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    }
  }
}
