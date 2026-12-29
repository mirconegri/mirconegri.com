import * as THREE from "three";
import type { ScreenRef } from "../scene/projects";

// Projected HTML labels: the three main screens always, the rest on
// hover/focus only.
export class Labels {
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
      el.style.opacity = "1";
      el.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
      el.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    }
  }
}
