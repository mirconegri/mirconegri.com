# Asset pipeline

ArtCraft (SolidCraft, MaterialCraft, TextureCraft, EffectCraft) was checked on
the build machine on 2026-12-29: none of the CLIs is installed, so no ArtCraft
asset could be authored. `opencode.json` still declares the four MCP servers so
the pipeline can be used as soon as the tools exist.

Fallback used for this build, honestly:

- Every mesh is procedural code (Three.js geometry, instancing, custom shaders).
- Every material map (albedo, normal, roughness) is generated on a canvas at
  runtime in `src/scene/materials.ts` — no external texture files except the
  real project screenshots in `public/textures/projects/`.
- Blender was not used: the organic shapes (island rock, tent, dome, books) are
  noise-displaced geometry and cloth-simulated planes instead.
- Because assets are code, there is no GLB/Draco/Meshopt/KTX2 step in this
  build; `scripts/optimize-assets.mjs` reports the real weights instead.
