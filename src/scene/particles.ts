import * as THREE from "three";
import { rng, type Zone } from "./materials";

// GPU particles (Points + vertex shader): fire sparks, drifting pollen,
// waterfall mist, night fireflies, sunset dust. Motion is all in the shader.
interface SystemOpts {
  count: number;
  color: number;
  size: number;
  spread: [number, number, number];
  rise: number;
  drift: number;
  twinkle: boolean;
  opacity: () => number;
}
const systems: { mat: THREE.ShaderMaterial; opts: SystemOpts }[] = [];

function makeSystem(origin: THREE.Vector3, opts: SystemOpts) {
  const rand = rng(opts.count * 7 + 13);
  const seeds = new Float32Array(opts.count * 4);
  const pos = new Float32Array(opts.count * 3);
  for (let i = 0; i < opts.count; i++) {
    seeds[i * 4] = rand(); seeds[i * 4 + 1] = rand();
    seeds[i * 4 + 2] = rand(); seeds[i * 4 + 3] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(opts.color) },
      uSize: { value: opts.size },
      uSpread: { value: new THREE.Vector3(...opts.spread) },
      uRise: { value: opts.rise },
      uDrift: { value: opts.drift },
      uOpacity: { value: 1 },
      uTwinkle: { value: opts.twinkle ? 1 : 0 },
    },
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime, uSize, uRise, uDrift, uTwinkle;
      uniform vec3 uSpread;
      varying float vFade;
      void main() {
        float life = fract(uTime * (0.06 + aSeed.w * 0.1) + aSeed.x);
        vec3 p = (aSeed.xyz - 0.5) * uSpread;
        p.y += life * uRise;
        p.x += sin(uTime * (0.5 + aSeed.y) + aSeed.x * 40.0) * uDrift * (0.3 + life);
        p.z += cos(uTime * (0.4 + aSeed.z) + aSeed.y * 40.0) * uDrift * (0.3 + life);
        vFade = sin(life * 3.14159);
        if (uTwinkle > 0.5) vFade *= 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.5 + aSeed.w * 2.0) + aSeed.x * 60.0), 3.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * (0.6 + aSeed.y * 0.8) * (16.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.05, d) * vFade * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.position.copy(origin);
  points.frustumCulled = false;
  systems.push({ mat, opts });
  return points;
}

export function buildParticles(): Zone {
  const group = new THREE.Group();
  let dayNow = 0.3;
  // Sparks above the camp fire.
  group.add(makeSystem(new THREE.Vector3(-5.2, 0.55, 6.4), {
    count: 260, color: 0xffa63d, size: 5.5, spread: [0.55, 0.3, 0.55],
    rise: 2.6, drift: 0.35, twinkle: true,
    opacity: () => 0.55 + Math.max(0, dayNow - 0.6) * 1.1,
  }));
  // Smoke-ish soft motes above the fire (normal blending would be better;
  // additive at low opacity reads as lit smoke against the sky).
  group.add(makeSystem(new THREE.Vector3(-5.2, 1.3, 6.4), {
    count: 90, color: 0xcfd4cc, size: 26, spread: [0.5, 0.4, 0.5],
    rise: 3.4, drift: 0.8, twinkle: false,
    opacity: () => 0.055,
  }));
  // Pollen drifting over the grass in daylight.
  group.add(makeSystem(new THREE.Vector3(0, 1.4, 1), {
    count: 700, color: 0xffe9a8, size: 3.4, spread: [17, 2.6, 17],
    rise: 0.7, drift: 0.9, twinkle: true,
    opacity: () => Math.max(0, 0.5 - Math.abs(dayNow - 0.45) * 1.15),
  }));
  // Mist where the waterfall hits the basin.
  group.add(makeSystem(new THREE.Vector3(2.85, 0.35, 9.3), {
    count: 320, color: 0xeaf4f2, size: 13, spread: [1.1, 0.35, 1.1],
    rise: 1.15, drift: 0.4, twinkle: false,
    opacity: () => 0.32 - Math.max(0, dayNow - 0.82) * 0.9,
  }));
  // Fireflies at night (emissive bloom).
  group.add(makeSystem(new THREE.Vector3(0, 1.1, 2), {
    count: 240, color: 0xb8f27a, size: 6.5, spread: [18, 2.2, 18],
    rise: 0.5, drift: 1.15, twinkle: true,
    opacity: () => Math.max(0, (dayNow - 0.8) / 0.2) * 1.5,
  }));
  // Golden dust at sunset.
  group.add(makeSystem(new THREE.Vector3(0, 2.2, 0), {
    count: 500, color: 0xffc98a, size: 4.2, spread: [19, 4.5, 19],
    rise: 0.4, drift: 0.7, twinkle: true,
    opacity: () => Math.exp(-Math.pow((dayNow - 0.76) * 8, 2)) * 0.95,
  }));
  return {
    group,
    update: (_dt, t, day) => {
      dayNow = day;
      for (const s of systems) {
        s.mat.uniforms.uTime!.value = t;
        s.mat.uniforms.uOpacity!.value = Math.max(0, s.opts.opacity());
      }
    },
  };
}
