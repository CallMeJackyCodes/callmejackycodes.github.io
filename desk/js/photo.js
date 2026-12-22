// Path-traced photo mode. Freezes the camera and renders the studio with a progressive GPU path tracer
// (three-gpu-pathtracer, MIT): real global illumination, soft shadows, glass that refracts and tints by thickness,
// light from the HDR sky coming in through the window, rain beads on the glass. Things the path tracer can't take
// (the DOM desktop, sprites, shader effects) are swapped for physical stand-ins while it runs.
// It renders at a capped internal resolution, accumulates toward a target sample count, shows the accumulated image
// through an edge-aware denoiser (the library's DenoiseMaterial, its smart-denoise kernel run on tone-compressed values with
// a firefly reject in front) that relaxes as the noise goes down, and stops
// once it has converged, leaving the finished picture on screen.
import * as THREE from '../vendor/three.module.js';
import { PathTracingRenderer, PathTracingSceneGenerator, PhysicalPathTracingMaterial, DenoiseMaterial } from '../vendor/pathtracer.js';
import { FullScreenQuad } from '../vendor/addons.js';
import { win10Wallpaper } from './art.js';
import { normalisedGeometry } from './pt-geometry.js';

let pt = null, quad = null, restore = [], ctx = null;

export const PT_DEFAULTS = { samples: 384, maxPixels: 640 * 1000 };

export async function startPathTracing({ renderer, scene, camera, room, env, mood, onProgress, samples = PT_DEFAULTS.samples, maxPixels = PT_DEFAULTS.maxPixels }) {
  ctx = { renderer, scene, camera, mood, target: Math.max(1, samples), last: -1, perFrame: 1, prevT: 0 };
  restore = [];
  const swap = (o, key, v) => { restore.push([o, key, o[key]]); o[key] = v; };

  // physical stand-ins
  const wall = new THREE.CanvasTexture(win10Wallpaper()); wall.colorSpace = THREE.SRGBColorSpace;
  swap(room.screen, 'material', new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: wall, emissiveIntensity: 1.4, roughness: 0.2 }));
  const pts = [];
  scene.traverse((o) => {
    if (o.userData.ptSkip || o.isSprite || o.isPoints || o.isLine) { swap(o, 'visible', false); return; }
    if (o.isMesh && o.material && o.material.isShaderMaterial && o !== room.screen) {
      // e.g. the pen display's glitch shader: show its current frame as a lit panel instead
      swap(o, 'material', new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xdde4ee, emissiveIntensity: 0.9, roughness: 0.3 }));
    }
    if (o.isMesh && o.visible) {
      pts.push(o);
      // small, very hot emitters (bulbs, LEDs) are doubled by real lights next to them; in the path tracer they'd mostly
      // be found by chance bounces and sparkle as fireflies, so they're toned down to "glowing" here
      const m = o.material;
      if (m && !Array.isArray(m) && m.emissive && m !== room.screen.material && m.emissiveIntensity * Math.max(m.emissive.r, m.emissive.g, m.emissive.b) > 3.5) {
        const c = m.clone(); c.emissiveIntensity = 3.5 / Math.max(m.emissive.r, m.emissive.g, m.emissive.b); swap(o, 'material', c);
      }
    }
  });
  // one shared geometry layout for every mesh (kept only for the render)
  const cache = new Map();
  pts.forEach((o) => { if (!cache.has(o.geometry)) cache.set(o.geometry, normalisedGeometry(o.geometry)); swap(o, 'geometry', cache.get(o.geometry)); });

  scene.updateMatrixWorld(true);
  const generator = new PathTracingSceneGenerator();
  const { bvh, textures, materials, lights: allLights } = generator.generate(scene);
  // the path tracer picks one light at random per bounce, so every extra light dilutes the ones that matter: keep only lights
  // that are on and that count (switched-off sun, the faint night fill and the tiny case LEDs' lights go; their glow stays)
  const onScreen = (l) => { for (let p = l; p; p = p.parent) if (!p.visible) return false; return true; };
  const lights = allLights.filter((l) => onScreen(l) && l.intensity > 0.05 && !l.userData.ptSkip && ![room.lights.moon, room.lights.monitorLight, room.lights.saltLight].includes(l) && !(mood === 'night' && l === room.lights.sky));
  // (the monitor and salt-lamp lights are stand-ins in the raster view: here the glowing screen and rock do it. By day the window's
  // area light stays: it's the sky's light through the opening, and far easier to sample than the sky seen through a small window)
  const geometry = bvh.geometry;

  const mat = new PhysicalPathTracingMaterial();
  // firefly clamp: cap the luminance of each individual path sample. Small, very bright things (bulbs, LEDs, the screen) found by a
  // chance diffuse bounce otherwise leave white specks that take thousands of samples to average out. Slightly biased, much cleaner.
  mat.uniforms.maxSampleLuminance = { value: mood === 'day' ? 10 : 6 };
  mat.fragmentShader = mat.fragmentShader
    .replace('#define INFINITY 1e20', '#define INFINITY 1e20\nuniform float maxSampleLuminance;')
    .replace('gl_FragColor.a *= opacity;', 'float ptLum = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );\nif ( ptLum > maxSampleLuminance ) gl_FragColor.rgb *= maxSampleLuminance / ptLum;\ngl_FragColor.a *= opacity;');
  mat.bvh.updateFrom(bvh);
  mat.attributesArray.updateFrom(geometry.attributes.normal, geometry.attributes.tangent, geometry.attributes.uv, geometry.attributes.color);
  mat.materialIndexAttribute.updateFrom(geometry.attributes.materialIndex);
  mat.textures.setTextures(renderer, 1024, 1024, textures);
  mat.materials.updateFrom(materials, textures);
  // glowing parts that don't cast shadows in the live view (bulbs, LEDs, lamp shades, the screen) mustn't block shadow rays either:
  // the lamps' lights sit inside their bulbs, and would otherwise only reach the room by lucky bounces (= grain)
  const glow = new Set();
  scene.traverse((o) => { const m = o.material; if (o.isMesh && o.visible && !o.castShadow && m && m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0) glow.add(m); });
  materials.forEach((m, i) => { if (glow.has(m)) mat.materials.setCastShadow(i, false); });
  mat.materials.needsUpdate = true;
  mat.lights.updateFrom(lights);
  mat.bounces = 5; mat.transmissiveBounces = 8; mat.filterGlossyFactor = 0.5;
  // the sky: the same HDR photograph that sits outside the window, turned to match it. At night the moonless sky lights nothing
  // indoors, so it's only shown (through the glass) rather than sampled as a light: every sample goes to the lamps instead.
  const sky = env.image && env.image.data ? env : toFloatEnv(env);
  if (sky !== env) ctx.ownSky = sky;
  mat.envMapInfo.updateFrom(sky);
  mat.environmentRotation.identity();
  if (mood === 'day') mat.environmentIntensity = 1.6;
  else { mat.environmentIntensity = 0; mat.backgroundMap = scaled(sky, 2.5); }
  restore.push([scene, 'background', scene.background]);

  pt = new PathTracingRenderer(renderer);
  pt.camera = camera; pt.material = mat; pt.alpha = false;
  // internal resolution: the screen's, capped to a pixel budget (the denoiser + bilinear upscale hide the difference)
  const dpr = Math.min(devicePixelRatio, 1.5), w = innerWidth * dpr, h = innerHeight * dpr, k = Math.min(1, Math.sqrt(maxPixels / (w * h)));
  const big = w * h * k * k > 300000;
  pt.tiles.set(big ? 2 : 1, big ? 2 : 1);                    // big frames in tiles so a slow GPU never stalls the page
  pt.setSize(Math.round(w * k), Math.round(h * k));
  camera.updateMatrixWorld();
  pt.reset();
  pt.target.texture.minFilter = pt.target.texture.magFilter = THREE.LinearFilter;
  // photo exposure: the live view gets extra fill from its baked room light (IBL); the path tracer only has the real lights,
  // so the 'camera' opens up a little to match
  quad = new FullScreenQuad(denoiser(pt.target.texture, mood === 'day' ? 2 : 1.6));
  ctx.onProgress = onProgress;
  onProgress && onProgress(0, ctx.target, false);
}

// The library's DenoiseMaterial (Michele Morrone's glslSmartDeNoise, BSD-2) compares raw HDR values, so its edge threshold
// means different things in a dim corner and next to a lamp. Here the same kernel runs on luminance-compressed colour
// (x / (1 + L)), where one threshold fits everywhere, after each pixel is clamped to the brightest of its 8 neighbours
// (a lone white speck is a firefly, not detail). The result is expanded back to HDR for the renderer's tone mapping.
function denoiser(map, exposure) {
  const m = new DenoiseMaterial({ map, sigma: 4, kSigma: 1, threshold: 0.25 });
  m.uniforms.exposure = { value: exposure };
  m.fragmentShader = /* glsl */`
    uniform sampler2D map; uniform float sigma, threshold, kSigma, exposure; varying vec2 vUv;
    const vec3 LUM = vec3( 0.2126, 0.7152, 0.0722 );
    vec3 squash( vec3 c ) { return c / ( 1.0 + dot( c, LUM ) ); }
    vec3 unsquash( vec3 c ) { return c / max( 1e-4, 1.0 - dot( c, LUM ) ); }
    vec3 tap( vec2 uv ) { return squash( max( texture2D( map, uv ).rgb, 0.0 ) ); }
    void main() {
      vec2 size = vec2( textureSize( map, 0 ) ), px = 1.0 / size;
      vec3 hi = vec3( 0.0 );
      for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) if ( x != 0 || y != 0 ) hi = max( hi, tap( vUv + vec2( x, y ) * px ) );
      vec3 centre = min( tap( vUv ), hi );
      float radius = floor( kSigma * sigma + 0.5 ), radQ = radius * radius;
      float invSigmaQx2 = 0.5 / ( sigma * sigma ), invThresholdSqx2 = 0.5 / ( threshold * threshold );
      vec3 sum = vec3( 0.0 ); float wsum = 0.0; vec2 d;
      for ( d.x = - radius; d.x <= radius; d.x ++ ) {
        float pt = sqrt( radQ - d.x * d.x );
        for ( d.y = - pt; d.y <= pt; d.y ++ ) {
          vec3 w = min( tap( vUv + d * px ), hi + 0.08 );
          vec3 dc = w - centre;
          float k = exp( - dot( d, d ) * invSigmaQx2 ) * exp( - dot( dc, dc ) * invThresholdSqx2 );
          sum += k * w; wsum += k;
        }
      }
      gl_FragColor = vec4( unsquash( sum / wsum ) * exposure, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  return m;
}

// a brighter copy of a float / half-float equirect, for showing it directly (the background map has no intensity of its own)
function scaled(t, k) {
  const src = t.image.data, half = src instanceof Uint16Array, out = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = (half ? THREE.DataUtils.fromHalfFloat(src[i]) : src[i]) * (i % 4 === 3 ? 1 : k);
  const d = new THREE.DataTexture(out, t.image.width, t.image.height, THREE.RGBAFormat, THREE.FloatType);
  d.mapping = THREE.EquirectangularReflectionMapping; d.minFilter = d.magFilter = THREE.LinearFilter; d.flipY = t.flipY; d.needsUpdate = true;
  return d;
}

// photographic (8-bit sRGB) sky -> linear float data, which the path tracer needs for importance sampling
function toFloatEnv(t) {
  const img = t.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data;
  const out = new Float32Array(c.width * c.height * 4), lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  for (let i = 0; i < px.length; i += 4) { const k = 2.2; out[i] = lin(px[i]) * k; out[i + 1] = lin(px[i + 1]) * k; out[i + 2] = lin(px[i + 2]) * k; out[i + 3] = 1; }
  // flip rows: canvas is top-down, DataTexture is bottom-up
  const row = c.width * 4, flipped = new Float32Array(out.length);
  for (let y = 0; y < c.height; y++) flipped.set(out.subarray(y * row, (y + 1) * row), (c.height - 1 - y) * row);
  const d = new THREE.DataTexture(flipped, c.width, c.height, THREE.RGBAFormat, THREE.FloatType);
  d.mapping = THREE.EquirectangularReflectionMapping; d.minFilter = d.magFilter = THREE.LinearFilter; d.needsUpdate = true;
  return d;
}

export function renderPathTracing() {
  if (!pt) return;
  const { renderer } = ctx;
  if (pt.samples < ctx.target) {
    // a fast GPU gets a few tiles per frame (the frame rate tells us when it's had enough), a slow one gets one
    const now = performance.now(), dt = ctx.prevT ? now - ctx.prevT : 30; ctx.prevT = now;
    ctx.perFrame = dt < 22 ? Math.min(8, ctx.perFrame + 1) : dt > 40 ? Math.max(1, ctx.perFrame - 1) : ctx.perFrame;
    for (let i = 0; i < ctx.perFrame && pt.samples < ctx.target; i++) pt.update();
  }
  const s = Math.min(ctx.target, Math.floor(pt.samples)), p = Math.sqrt(s / ctx.target), u = quad.material.uniforms;
  // the denoiser starts strong (noisy early samples) and backs off as the image converges, to keep fine detail
  u.sigma.value = 4.5 - 2.3 * p; u.threshold.value = 0.22 - 0.13 * p; u.map.value = pt.target.texture;
  renderer.setRenderTarget(null);
  renderer.autoClear = false; quad.render(renderer); renderer.autoClear = true;
  if (s !== ctx.last) { ctx.last = s; ctx.onProgress && ctx.onProgress(s, ctx.target, s >= ctx.target); }
}

export const pathTracingState = () => (pt ? { samples: Math.floor(pt.samples), target: ctx.target, width: pt.target.width, height: pt.target.height, done: pt.samples >= ctx.target } : null);

export function stopPathTracing() {
  for (let i = restore.length - 1; i >= 0; i--) { const [o, k, v] = restore[i]; o[k] = v; }
  restore = [];
  if (pt) { const m = pt.material; if (m.backgroundMap) m.backgroundMap.dispose(); if (ctx && ctx.ownSky) ctx.ownSky.dispose(); m.dispose(); pt.dispose(); pt = null; }
  if (quad) { quad.dispose(); quad = null; }
}
