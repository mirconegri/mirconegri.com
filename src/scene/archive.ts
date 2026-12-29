import * as THREE from "three";
import { MAT, box, contactDisc, cyl, sssMaterial, type Zone } from "./materials";

// Archive: a stack of five giant books, one open book with glowing pages,
// a reading lamp and a ladder.
const BOOKS: [string, number][] = [
  ["Algorithms", 0x5d6e8a], ["Databases", 0x7a4a3a], ["Operating Systems", 0x3f6b4f],
  ["Networks", 0x8a6a35], ["Compilers", 0x5e4a72],
];

function spineTexture(title: string, color: number) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 96;
  const g = c.getContext("2d")!;
  g.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
  g.fillRect(0, 0, 512, 96);
  g.fillStyle = "rgba(242,230,200,0.9)";
  g.fillRect(0, 10, 512, 3); g.fillRect(0, 83, 512, 3);
  g.font = "600 40px Georgia, serif";
  g.textAlign = "center";
  g.fillText(title, 256, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

export function buildArchive(): Zone {
  const group = new THREE.Group();
  group.position.set(6.6, 0, -1.6);
  const interactives: THREE.Object3D[] = [];

  let y = 0;
  BOOKS.forEach(([title, color], i) => {
    const w = 2.5 - i * 0.16, d = 1.85 - i * 0.1, h = 0.42;
    const book = new THREE.Group();
    book.position.y = y + h / 2;
    book.rotation.y = (i % 2 ? -1 : 1) * (0.05 + i * 0.028);
    const cover = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
    const pages = new THREE.MeshStandardMaterial({ color: 0xefe6cf, roughness: 0.95 });
    const spine = new THREE.MeshStandardMaterial({ map: spineTexture(title, color), roughness: 0.72 });
    // box material order: +x -x +y -y +z(spine, facing camera) -z
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      [pages, pages, cover, cover, spine, pages]);
    mesh.castShadow = mesh.receiveShadow = true;
    book.add(mesh);
    book.userData.action = "archive";
    group.add(book);
    interactives.push(book);
    y += h + 0.015;
  });

  // Open book on top: two SSS pages that breathe slightly.
  const openBook = new THREE.Group();
  openBook.position.set(0, y + 0.1, 0);
  openBook.rotation.y = -0.28;
  const pageMat = sssMaterial(0xf7efdb, 0xffe9bb, { roughness: 0.9 });
  const pageGeo = new THREE.PlaneGeometry(0.72, 0.95, 12, 1);
  const pos = pageGeo.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, Math.sin((x / 0.72 + 0.5) * Math.PI) * 0.07);
  }
  pageGeo.computeVertexNormals();
  const pageL = new THREE.Mesh(pageGeo, pageMat);
  pageL.rotation.set(-Math.PI / 2, 0, 0.16);
  pageL.position.x = -0.36;
  const pageR = new THREE.Mesh(pageGeo, pageMat);
  pageR.rotation.set(-Math.PI / 2, 0, -0.16);
  pageR.position.x = 0.36;
  pageR.scale.x = -1;
  pageL.castShadow = pageR.castShadow = true;
  openBook.add(box(1.56, 0.06, 1.02, new THREE.MeshStandardMaterial({ color: 0x6e3b2e, roughness: 0.7 }), 0, -0.05, 0));
  openBook.add(pageL, pageR);
  openBook.userData.action = "changelog"; // the open register book
  group.add(openBook);
  interactives.push(openBook);

  // Reading lamp with emissive shade interior.
  const lampGroup = new THREE.Group();
  lampGroup.position.set(1.85, 0, 0.9);
  lampGroup.add(cyl(0.16, 0.2, 0.05, MAT.darkMetal, 0, 0.025, 0));
  lampGroup.add(cyl(0.025, 0.025, 1.9, MAT.metal, 0, 0.95, 0));
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x8a5a33, roughness: 0.45, metalness: 0.4, side: THREE.DoubleSide,
    emissive: 0xffb45e, emissiveIntensity: 0.35,
  });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.34, 24, 1, true), shadeMat);
  shade.position.y = 2.02;
  shade.castShadow = true;
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe2b0, emissive: 0xffc478, emissiveIntensity: 3, roughness: 0.3,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), bulbMat);
  bulb.position.y = 1.92;
  lampGroup.add(shade, bulb);
  group.add(lampGroup);

  // Ladder leaning on the stack + a globe and scrolls at the base.
  const ladder = new THREE.Group();
  ladder.position.set(-1.55, 0, 0.75);
  ladder.rotation.z = 0.18;
  ladder.rotation.y = 0.4;
  ladder.add(box(0.05, 2.6, 0.05, MAT.oak, -0.22, 1.3, 0));
  ladder.add(box(0.05, 2.6, 0.05, MAT.oak, 0.22, 1.3, 0));
  for (let i = 0; i < 6; i++) ladder.add(cyl(0.022, 0.022, 0.44, MAT.darkWood, 0, 0.35 + i * 0.42, 0, 8))
    .children;
  ladder.children.forEach((c, i) => { if (i >= 2) c.rotation.z = Math.PI / 2; });
  group.add(ladder);

  const globe = new THREE.Group();
  globe.position.set(1.7, 0, -0.9);
  globe.add(cyl(0.2, 0.26, 0.08, MAT.darkWood, 0, 0.04, 0));
  globe.add(cyl(0.03, 0.03, 0.5, MAT.metal, 0, 0.3, 0));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 28, 20),
    new THREE.MeshStandardMaterial({ color: 0x7fa8c4, roughness: 0.55 }));
  ball.position.y = 0.82;
  ball.rotation.z = 0.41;
  ball.castShadow = true;
  globe.add(ball);
  group.add(globe);

  for (let i = 0; i < 3; i++) {
    const scroll = cyl(0.055, 0.055, 0.8, MAT.paper, -1.3 + i * 0.14, 0.06, -1.15 + i * 0.05, 12);
    scroll.rotation.z = Math.PI / 2;
    scroll.rotation.y = 0.3 + i * 0.22;
    group.add(scroll);
  }
  group.add(contactDisc(2.1, 0, 0));

  return {
    group, interactives,
    focus: { pos: new THREE.Vector3(3.2, 3.2, 4.8), target: new THREE.Vector3(6.6, 1.6, -1.6) },
    update: (_dt, t, day) => {
      openBook.rotation.y = -0.28 + Math.sin(t * 0.4) * 0.02;
      pageL.rotation.z = 0.16 + Math.sin(t * 0.9) * 0.012;
      pageR.rotation.z = -0.16 - Math.sin(t * 0.9 + 0.6) * 0.012;
      ball.rotation.y = t * 0.12;
      bulbMat.emissiveIntensity = 1.4 + Math.max(0, day - 0.6) * 5;
      shadeMat.emissiveIntensity = 0.15 + Math.max(0, day - 0.6) * 1.1;
    },
  };
}
