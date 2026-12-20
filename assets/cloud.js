// Point-cloud reveal: a painting as tens of thousands of coloured points that start scattered like dust and settle
// into the image as the section scrolls into view (and drift apart again as you scroll past). Slow idle sway,
// limited drag-orbit with the mouse. This is the lightweight stand-in for a Gaussian-splat scan (Spark), built on the
// three.js r160 the site already ships, so the whole site stays on one three version.
// Loads three only when the figure is near the viewport; pauses off-screen and in hidden tabs; disposes on pagehide.
// Fallback: the painting itself (<img> poster), which is also what reduced-motion visitors see.
(() => {
  'use strict';
  // ---- tuning -----------------------------------------------------------------------------------------------------------
  const POINTS_DESKTOP = 70000;   // points sampled from the image (fewer on phones)
  const POINTS_MOBILE = 22000;
  const SCATTER = 2.4;            // how far points start from home (world units; the painting is ~2 wide)
  const DAMPING = 0.07;           // reveal eases toward the scroll target by this much per 60 Hz frame
  const POINT_SIZE = 2.1;         // px at 1x pixel ratio (scaled by DPR, attenuated by depth)
  const IDLE_SWAY = 0.12;         // radians of slow idle rotation
  const ORBIT_LIMIT = 0.35;       // radians the drag-orbit may turn the cloud
  const REVEAL_START = 0.95;      // section top at this fraction of the viewport: fully dust
  const REVEAL_END = 0.35;        // ...at this fraction: fully formed
  const FILL = 0.8;               // the formed painting fills this share of the canvas

  const fig = document.querySelector('[data-cloud]');
  if (!fig || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const poster = fig.querySelector('img');
  const coarse = matchMedia('(pointer: coarse)').matches;

  let started = false;
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || started) return;
    started = true; io.disconnect();
    try {
      const THREE = await import('../desk/vendor/three.module.js');
      if (!poster.complete) await poster.decode().catch(() => {});
      start(THREE);
    } catch (err) { console.warn('Point cloud unavailable, keeping the painting', err); }
  }, { rootMargin: '400px 0px' });
  io.observe(fig);

  function start(THREE) {
    // sample the image: each point gets a home on the picture plane and that pixel's colour
    const N = coarse ? POINTS_MOBILE : POINTS_DESKTOP;
    const iw = poster.naturalWidth, ih = poster.naturalHeight, aspect = iw / ih;
    const sc = document.createElement('canvas'), sw = 320, sh = Math.round(320 / aspect);
    sc.width = sw; sc.height = sh;
    const sg = sc.getContext('2d', { willReadFrequently: true }); sg.drawImage(poster, 0, 0, sw, sh);
    const px = sg.getImageData(0, 0, sw, sh).data;
    const home = new Float32Array(N * 3), dust = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N);
    let s = 1; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const W = 2, H = W / aspect;
    for (let i = 0; i < N; i++) {
      const u = rnd(), v = rnd(), k = ((Math.floor(v * sh) * sw) + Math.floor(u * sw)) * 4;
      home[i * 3] = (u - 0.5) * W; home[i * 3 + 1] = (0.5 - v) * H; home[i * 3 + 2] = (rnd() - 0.5) * 0.04;
      // dust: a loose shell around the picture, biased outward and back
      const a = rnd() * Math.PI * 2, b = Math.acos(2 * rnd() - 1), r = SCATTER * (0.4 + rnd() * 0.6);
      dust[i * 3] = home[i * 3] + Math.sin(b) * Math.cos(a) * r; dust[i * 3 + 1] = home[i * 3 + 1] + Math.cos(b) * r * 0.6; dust[i * 3 + 2] = Math.sin(b) * Math.sin(a) * r - 0.4;
      col[i * 3] = px[k] / 255; col[i * 3 + 1] = px[k + 1] / 255; col[i * 3 + 2] = px[k + 2] / 255;
      seed[i] = rnd();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(home, 3));
    geo.setAttribute('aDust', new THREE.BufferAttribute(dust, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uForm: { value: 0 }, uTime: { value: 0 }, uSize: { value: POINT_SIZE * dpr } },
      // per-point stagger: each point forms when the global progress passes its own seed, so it resolves in waves
      vertexShader: `uniform float uForm, uTime, uSize; attribute vec3 aDust, aColor; attribute float aSeed; varying vec3 vC; varying float vA;
        void main(){
          float f = clamp((uForm * 1.35 - aSeed * 0.35), 0.0, 1.0); f = f * f * (3.0 - 2.0 * f);
          vec3 drift = vec3(sin(uTime * 0.6 + aSeed * 40.0), cos(uTime * 0.5 + aSeed * 31.0), sin(uTime * 0.4 + aSeed * 17.0)) * 0.03 * (1.0 - f);
          vec3 p = mix(aDust, position, f) + drift;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (2.6 / -mv.z) * (0.7 + 0.6 * (1.0 - f));
          vC = aColor; vA = 0.35 + 0.65 * f;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA;
        void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; gl_FragColor = vec4(vC, vA * smoothstep(0.25, 0.12, r)); }`,
    });
    const points = new THREE.Points(geo, mat);
    const scene = new THREE.Scene(); scene.add(points);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50); camera.position.set(0, 0, 3.6);
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(dpr); renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = renderer.domElement; canvas.className = 'cloud-canvas'; canvas.setAttribute('aria-hidden', 'true');
    fig.append(canvas); fig.classList.add('cloud-live');
    const size = () => { const w = fig.clientWidth, h = fig.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const t2 = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      camera.position.z = Math.max(H / FILL, W / (FILL * camera.aspect)) / t2; };   // fit the formed painting to FILL of the frame
    const ro = new ResizeObserver(size); ro.observe(fig); size();

    // limited drag-orbit (mouse/pen); touch scrolls the page as usual
    let orbitX = 0, orbitY = 0, tx = 0, ty = 0, drag = null;
    if (!coarse) {
      canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: tx, oy: ty }; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', (e) => { if (!drag) return; tx = Math.max(-ORBIT_LIMIT, Math.min(ORBIT_LIMIT, drag.ox + (e.clientX - drag.x) * 0.004)); ty = Math.max(-ORBIT_LIMIT * 0.6, Math.min(ORBIT_LIMIT * 0.6, drag.oy + (e.clientY - drag.y) * 0.004)); });
      const end = () => { drag = null; tx = 0; ty = 0; };                         // springs back when released
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    }
    const target = () => { const r = fig.getBoundingClientRect(), vh = innerHeight;
      const enter = (vh * REVEAL_START - r.top) / (vh * (REVEAL_START - REVEAL_END));   // forms as it comes up the screen
      const leave = (r.bottom - vh * 0.1) / (vh * 0.35);                               // drifts apart as it leaves the top
      return Math.max(0, Math.min(1, enter, leave)); };
    let form = 0, raf = 0, visible = true, last = performance.now();
    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      const k = 1 - Math.pow(1 - DAMPING, dt * 60);
      form += (target() - form) * k;
      orbitX += (tx - orbitX) * k; orbitY += (ty - orbitY) * k;
      mat.uniforms.uForm.value = form; mat.uniforms.uTime.value = now / 1000;
      points.rotation.y = Math.sin(now / 1000 * 0.25) * IDLE_SWAY * (0.4 + 0.6 * form) + orbitX;
      points.rotation.x = orbitY;
      renderer.render(scene, camera);
      fig.classList.toggle('cloud-formed', form > 0.02);
      raf = requestAnimationFrame(frame);
    };
    const run = () => { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(fig);
    document.addEventListener('visibilitychange', run);
    addEventListener('pagehide', () => { cancelAnimationFrame(raf); ro.disconnect(); geo.dispose(); mat.dispose(); renderer.dispose(); }, { once: true });
    run();
  }
})();
