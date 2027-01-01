import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";

import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// Post chain at maximum quality: GTAO ambient occlusion, selective emissive
// bloom (high threshold), vignette + film grain + slight chromatic
// aberration, SMAA. ACES filmic tone mapping + sRGB via OutputPass.
// Depth of field is intentionally omitted: a BokehPass on this scene
// smeared the screen arc and cost more than it added (documented in README).
export function buildPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  // Capability tiers. Firefox-based browsers with resist-fingerprinting
  // (LibreWolf) can mask or drop float render targets, and a multisampled
  // half-float target with a depth texture renders black there instead of
  // erroring. Reduced tier: byte target, no GTAO/SMAA/MSAA, gentler bloom.
  const gl = renderer.getContext();
  const floatRT = !!(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
  const firefox = /Firefox\//.test(navigator.userAgent);
  const coarse = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
  const full = floatRT && !firefox && !coarse; // phones get the reduced tier too
  const target = full
    ? new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4, type: THREE.HalfFloatType })
    : new THREE.WebGLRenderTarget(size.x, size.y);
  if (full) target.depthTexture = new THREE.DepthTexture(size.x, size.y);
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));

  // GTAO-style horizon ambient occlusion. Three removed GTAOPass from the
  // WebGL examples (it lives on as a TSL/WebGPU node), so this is a custom
  // ground-truth-style horizon AO pass over the depth buffer, plus the
  // baked AO (vertex colours + contact discs) in the scene.
  const gtao = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: target.depthTexture },
      uProjInv: { value: camera.projectionMatrixInverse },
      uResolution: { value: size.clone() },
      uRadius: { value: 0.85 },
      uStrength: { value: 0.85 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse, tDepth;
      uniform mat4 uProjInv; uniform vec2 uResolution;
      uniform float uRadius, uStrength;
      varying vec2 vUv;
      vec3 viewPos(vec2 uv) {
        float d = texture2D(tDepth, uv).x;
        vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
        vec4 view = uProjInv * clip;
        return view.xyz / view.w;
      }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main() {
        vec3 col = texture2D(tDiffuse, vUv).rgb;
        float depth = texture2D(tDepth, vUv).x;
        if (depth >= 0.9999) { gl_FragColor = vec4(col, 1.0); return; } // sky
        vec3 pos = viewPos(vUv);
        vec3 normal = normalize(cross(dFdx(pos), dFdy(pos)));
        if (normal.z < 0.0) normal = -normal;
        float rot = hash(vUv * uResolution) * 6.28318;
        float occlusion = 0.0;
        float samples = 0.0;
        // horizon search: 8 directions, 4 steps each (GTAO pattern)
        for (int dirI = 0; dirI < 8; dirI++) {
          float ang = rot + float(dirI) * 0.785398;
          vec2 dir = vec2(cos(ang), sin(ang));
          float horizon = -1.0;
          for (int stepI = 1; stepI <= 4; stepI++) {
            float frac = float(stepI) / 4.0;
            vec2 suv = vUv + dir * (uRadius * frac) * vec2(1.0 / uResolution.y * 60.0) / max(-pos.z, 1.0);
            vec3 spos = viewPos(suv);
            vec3 delta = spos - pos;
            float dist = length(delta);
            if (dist < 0.001 || dist > uRadius * 2.2) continue;
            float cosH = dot(normal, delta / dist);
            horizon = max(horizon, cosH - frac * 0.22); // thickness falloff
            samples += 1.0;
          }
          occlusion += clamp(horizon, 0.0, 1.0);
        }
        float ao = 1.0 - clamp(occlusion / 8.0, 0.0, 1.0) * uStrength;
        gl_FragColor = vec4(col * ao, 1.0);
      }`,
  });
  if (full) composer.addPass(gtao);

  const bloom = new UnrealBloomPass(size, 0.32, 0.32, full ? 1.6 : 0.85); // selective: HDR threshold above sunlit surfaces, only emissives bloom
  composer.addPass(bloom);

  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uNight: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uTime, uNight;
      varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      void main() {
        vec2 d = vUv - 0.5;
        float r2 = dot(d, d);
        // slight chromatic aberration toward the edges
        float ca = r2 * 0.006;
        vec3 col;
        col.r = texture2D(tDiffuse, vUv + d * ca).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv - d * ca).b;
        // vignette
        col *= 1.0 - smoothstep(0.32, 0.95, r2 * 1.9) * (0.34 + uNight * 0.18);
        // film grain
        col += (hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 7.0) - 0.5) * 0.028;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  composer.addPass(grade);
  if (full) composer.addPass(new SMAAPass());
  composer.addPass(new OutputPass());

  return {
    composer,
    mode: full ? "full" : "reduced", 
    setSize: (w: number, h: number) => {
      composer.setSize(w, h);
      (gtao.uniforms.uResolution!.value as THREE.Vector2).set(w, h);
    },
    update: (t: number, day: number) => {
      grade.uniforms.uTime!.value = t;
      grade.uniforms.uNight!.value = Math.max(0, (day - 0.82) / 0.18);
      bloom.strength = (full ? 0.26 : 0.18) + Math.max(0, day - 0.68) * (full ? 0.75 : 0.45);
    },
  };
}
