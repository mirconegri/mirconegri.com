# mirconegri.com — floating workshop

A single 3D scene as the homepage: a floating workshop island above a sea of
clouds, with all sixteen projects as screens in the scene. Desktop-first, with a reduced post tier on
coarse-pointer/small screens and a no-WebGL fallback that lists every project with real links.

## Run

```sh
npm install
npm run dev        # Vite dev server
npm run build      # builds js/app.js (the host serves the repo root)
npm run typecheck
node scripts/optimize-assets.mjs   # weight report
node scripts/shoot-projects.mjs    # refresh real project screenshots
```

`index.html` loads `css/officina.css` and `js/app.js` (module). Deep links:
`#identity #projects #projects/<id> #lab #archive #contact #index`, `#room`
for the scene only. `?t=morning|sunset|night` (or `?t=0..1`) sets the time
of day; `?still` skips the intro dolly.

## Renderer, honestly

WebGPU is probed at startup (`three/webgpu` + adapter check). The
maximum-quality post chain — GTAO, selective UnrealBloom, SMAA, film grade
via EffectComposer — is WebGL-only in Three.js today, so frames are rendered
with WebGL2 even where WebGPU exists. Nothing here claims WebGPU rendering
that is not happening. When the post passes land on WebGPU, the probe is the
switch point.

## Assets, honestly

ArtCraft (SolidCraft / MaterialCraft / TextureCraft / EffectCraft) CLIs were
not installed on the build machine, so no ArtCraft asset exists in this
build. Blender
was not used either. Every mesh is procedural code and every material map is
canvas-generated at runtime (`src/scene/materials.ts`); the only image files
are the real project screenshots in `public/textures/projects/` (16/16,
captured 2027-01-01 from the deployed showcase sites' own sources, rendered
locally because the build machine's egress proxy rejects Chromium tunnels
to the project domains). Run `node scripts/shoot-projects.mjs` from a
machine with direct access to refresh them from the live sites.
Because there are no model files, there is no GLB/Draco/Meshopt/KTX2 step;
`scripts/optimize-assets.mjs` reports the real shipped weight instead.

## Performance

Static meshes are batched per material after the scene starts
(`src/scene/batch.ts`): 385 meshes merge into 45 batches, animated and
interactive objects stay solo. Shadow maps and the planar reflection
refresh every third frame, offset from each other. Measured in headless
Chromium/SwiftShader at 1280x800, sunset: draw calls fell from ~1,723 to
293 on a plain frame and 549 on a shadow or reflection frame (~464
average), triangles ~122k on a plain frame. SwiftShader fps is not
indicative of a real GPU; `window.__officina` reports live calls/fps.

Depth of field is omitted on purpose: a BokehPass smeared the screen arc and
cost more than it added. Everything else on the realism checklist is in the
scene, each technique named in a code comment where it hooks in.
