import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { addRim, sssMaterial, type Zone } from "./materials";

// Static batching: after the scene has animated for a moment, meshes that
// have not moved (matrix or geometry) and are not interactive are merged
// per zone and material signature. This cuts draw calls in the main pass,
// both shadow passes and the planar-reflection pass at once, with the
// exact same geometry and materials, so nothing looks different.
interface Snap { mesh: THREE.Mesh; zone: Zone; parent: THREE.Object3D; matrix: number[]; checksum: number }

function checksum(mesh: THREE.Mesh): number {
  const pos = mesh.geometry.attributes.position;
  if (!pos) return 0;
  let sum = 0;
  const step = Math.max(1, Math.floor(pos.count / 24));
  for (let i = 0; i < pos.count; i += step) sum += pos.getX(i) + pos.getY(i) * 1.7 + pos.getZ(i) * 2.3;
  return sum;
}

function relMatrix(parent: THREE.Object3D, mesh: THREE.Mesh): THREE.Matrix4 {
  parent.updateWorldMatrix(true, false);
  mesh.updateWorldMatrix(true, false);
  return new THREE.Matrix4().copy(parent.matrixWorld).invert().multiply(mesh.matrixWorld);
}
function batchParent(mesh: THREE.Object3D, root: THREE.Object3D): THREE.Object3D {
  let obj: THREE.Object3D | null = mesh.parent;
  while (obj) {
    if (obj.userData.projectId || obj.userData.action) return obj;
    obj = obj.parent;
  }
  return root;
}

function isInteractive(mesh: THREE.Object3D): boolean {
  let obj: THREE.Object3D | null = mesh;
  while (obj) {
    if (obj.userData.projectId || obj.userData.action) return true;
    obj = obj.parent;
  }
  return false;
}

function materialKey(mat: THREE.Material): string | null {
  if ((mat as THREE.ShaderMaterial).isShaderMaterial) return null;
  // Custom shader injection (SSS, rim, caustics) does not survive cloning:
  // SSS meshes merge by glow with the shader reapplied; other custom
  // materials only merge with meshes sharing the exact same instance.
  if (mat.onBeforeCompile.toString().length > 40) {
    const m = mat as THREE.MeshStandardMaterial;
    if (mat.userData.sssGlow !== undefined)
      return `sss:${mat.userData.sssGlow}:${m.roughness}:${mat.side}:${mat.userData.rim ?? ""}`;
    return `mat:${mat.uuid}`;
  }
  const m = mat as THREE.MeshStandardMaterial;
  if (m.emissive && m.emissive.getHex() !== 0) return null; // animated emissives stay solo
  const hasMaps = !!(m.map || m.normalMap || m.roughnessMap);
  if (mat.transparent) {
    // Only the baked-AO contact discs batch: same map, no depth write.
    if (mat.type === "MeshBasicMaterial" && m.map && !mat.depthWrite)
      return `disc:${m.map.uuid}`;
    return null;
  }
  if (hasMaps) return `mat:${mat.uuid}`;
  if (mat.type === "MeshStandardMaterial" || mat.type === "MeshBasicMaterial") {
    // Roughness quantised to quarters for merging: invisible at this scale.
    const rough = Math.round((m.roughness ?? 1) * 4) / 4;
    const metal = (m.metalness ?? 0) < 0.3 ? 0 : (m.metalness ?? 0) > 0.6 ? 0.85 : m.metalness;
    return ["plain", mat.type, rough, metal, m.flatShading ? 1 : 0, mat.side, mat.opacity].join(":");
  }
  return null;
}

function normalize(mesh: THREE.Mesh, rel: THREE.Matrix4, bakeColor: boolean): THREE.BufferGeometry {
  let geo = mesh.geometry.clone();
  geo.applyMatrix4(rel);
  if (geo.index) geo = geo.toNonIndexed();
  for (const name of Object.keys(geo.attributes))
    if (!["position", "normal", "uv", "color"].includes(name)) geo.deleteAttribute(name);
  const count = geo.attributes.position!.count;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  const mat = mesh.material as THREE.MeshStandardMaterial;
  if (bakeColor || mat.vertexColors) {
    const colors = new Float32Array(count * 3);
    const base = bakeColor && mat.color ? mat.color : new THREE.Color(1, 1, 1);
    const existing = geo.attributes.color;
    for (let i = 0; i < count; i++) {
      colors[i * 3] = base.r * (existing ? existing.getX(i) : 1);
      colors[i * 3 + 1] = base.g * (existing ? existing.getY(i) : 1);
      colors[i * 3 + 2] = base.b * (existing ? existing.getZ(i) : 1);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  } else if (geo.attributes.color) {
    geo.deleteAttribute("color");
  }
  if (rel.determinant() < 0) { // mirrored transform: flip winding back
    for (const name of Object.keys(geo.attributes)) {
      const attr = geo.attributes[name]!;
      const size = attr.itemSize;
      for (let i = 0; i < count; i += 3)
        for (let k = 0; k < size; k++) {
          const a = (i + 1) * size + k, b = (i + 2) * size + k;
          const tmp = attr.array[a]!;
          (attr.array as Float32Array)[a] = attr.array[b]!;
          (attr.array as Float32Array)[b] = tmp;
        }
    }
  }
  return geo;
}

export function prepareBatch(zones: Record<string, Zone>, islandRoot: THREE.Object3D): () => string {
  const zoneGroups = new Set(Object.values(zones).map((z) => z.group));
  const snaps: Snap[] = [];
  for (const zone of Object.values(zones)) {
    const collect = (obj: THREE.Object3D) => {
      if (obj !== zone.group && zoneGroups.has(obj as THREE.Group)) return;
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && !(mesh as THREE.InstancedMesh).isInstancedMesh && mesh.visible
        && !Array.isArray(mesh.material)
        && materialKey(mesh.material as THREE.Material)) {
        const parent = batchParent(mesh, zone === zones.sky ? zone.group : islandRoot);
        snaps.push({ mesh, zone, parent, matrix: relMatrix(parent, mesh).elements.slice(), checksum: checksum(mesh) });
      }
      for (const child of obj.children) collect(child);
    };
    collect(zone.group);
  }
  return () => {
    const groups = new Map<string, { zone: Zone; parent: THREE.Object3D; mat: THREE.Material; bake: boolean; items: Snap[] }>();
    let moved = 0;
    for (const snap of snaps) {
      const now = relMatrix(snap.parent, snap.mesh).elements;
      const still = now.every((v, i) => Math.abs(v - snap.matrix[i]!) < 1e-4)
        && Math.abs(checksum(snap.mesh) - snap.checksum) < 1e-4;
      if (!still) { moved++; continue; }
      const mat = snap.mesh.material as THREE.Material;
      const key = [snap.parent.uuid, materialKey(mat), snap.mesh.renderOrder].join("|");
      if (!groups.has(key))
        groups.set(key, { zone: snap.zone, parent: snap.parent, mat, bake: /^(plain|sss):/.test(materialKey(mat)!), items: [] });
      groups.get(key)!.items.push(snap);
    }
    let mergedMeshes = 0, batches = 0;
    for (const group of groups.values()) {
      if (group.items.length < 2) continue;
      const geos = group.items.map((s) => normalize(s.mesh, relMatrix(s.parent, s.mesh), group.bake));
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      let mat = group.mat;
      if (group.bake && group.mat.userData.sssGlow !== undefined) {
        mat = sssMaterial(0xffffff, group.mat.userData.sssGlow as number,
          { roughness: (group.mat as THREE.MeshStandardMaterial).roughness, side: group.mat.side });
        (mat as THREE.MeshStandardMaterial).vertexColors = true;
        if (group.mat.userData.rim !== undefined)
          addRim(mat as THREE.MeshStandardMaterial, group.mat.userData.rim as number);
      } else if (group.bake) {
        mat = group.mat.clone();
        const std = mat as THREE.MeshStandardMaterial;
        if (std.roughness !== undefined) std.roughness = Math.round(std.roughness * 4) / 4;
        if (std.metalness !== undefined)
          std.metalness = std.metalness < 0.3 ? 0 : std.metalness > 0.6 ? 0.85 : std.metalness;
        std.vertexColors = true;
        (mat as THREE.MeshStandardMaterial).color?.setRGB(1, 1, 1);
      }
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = group.items.some((s) => s.mesh.castShadow);
      mesh.receiveShadow = group.items.some((s) => s.mesh.receiveShadow);
      mesh.renderOrder = group.items[0]!.mesh.renderOrder;
      group.parent.add(mesh);
      for (const s of group.items) s.mesh.removeFromParent();
      mergedMeshes += group.items.length;
      batches++;
    }
    const cats: Record<string, number> = {};
    const seen = new Set<THREE.Object3D>();
    for (const zone of Object.values(zones)) zone.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || seen.has(mesh)) return;
      seen.add(mesh);
      const mat = mesh.material as THREE.Material;
      const cat = (mesh as THREE.InstancedMesh).isInstancedMesh ? "instanced"
        : Array.isArray(mat) ? "multi" : (mat as THREE.ShaderMaterial).isShaderMaterial ? "shader"
        : mat.transparent ? "transparent"
        : (mat as THREE.MeshStandardMaterial).emissive?.getHex() ? "emissive"
        : mat.onBeforeCompile.toString().length > 40 ? "customShader" : "plain:" + mat.type;
      cats[cat] = (cats[cat] || 0) + 1;
    });
    return `${mergedMeshes} meshes into ${batches} batches, ${moved} animated kept solo, left ${JSON.stringify(cats)}`;
  };
}
