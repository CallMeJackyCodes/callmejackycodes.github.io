// Grainy animated gradient behind the Contact section, in the spirit of ShaderGradient (which is React-only).
// One small WebGL fragment shader: domain-warped noise blends three brand colours, plus film grain.
// Loads nothing until the section is near the viewport, renders at reduced resolution (it's soft by nature),
// pauses off-screen and in hidden tabs, and never intercepts clicks. Fallback: the static CSS gradient underneath.
(() => {
  'use strict';
  // ---- tuning -----------------------------------------------------------------------------------------------------------
  const COLORS = ['#05070d', '#0f2747', '#f3a64a'];   // night, navy, amber (amber is kept to a low share by MIX_AMBER)
  const SPEED = 0.03;           // flow speed (ShaderGradient's uSpeed 0.2-0.4 feels about like this)
  const STRENGTH = 1.6;         // how strongly the noise warps the bands
  const SCALE = 1.4;            // noise frequency: lower = bigger, calmer shapes
  const MIX_AMBER = 0.26;       // share of the warm accent at its brightest
  const GRAIN = 0.06;           // film grain amount
  const RES = 0.5;              // render scale (x devicePixelRatio, capped at 2); the blur hides the lower resolution

  const host = document.querySelector('#contact');
  if (!host) return;
  const bg = document.createElement('div'); bg.className = 'grad-bg'; bg.setAttribute('aria-hidden', 'true');
  host.prepend(bg);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;     // static CSS gradient only

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform vec3 uC0, uC1, uC2;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), u.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { v += a * n(p); p *= 2.03; a *= 0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0) * ${SCALE.toFixed(2)};
  float t = uTime;
  // domain warping: noise displaces the coordinates of more noise, giving slow folding bands
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, -t * 0.8)));
  float f = fbm(p + ${STRENGTH.toFixed(2)} * q + vec2(t * 0.6, 0.0));
  vec3 col = mix(uC0, uC1, smoothstep(0.25, 0.75, f));
  col = mix(col, uC2, ${MIX_AMBER.toFixed(2)} * smoothstep(0.55, 0.95, f * (0.6 + uv.y * 0.7)));
  col *= 0.75 + 0.35 * uv.y;                                   // darker at the bottom, under the footer
  col += (h(gl_FragCoord.xy + fract(t * 61.0)) - 0.5) * ${GRAIN.toFixed(3)};
  gl_FragColor = vec4(col, 1.0);
}`;
  const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';

  let gl, prog, uni, canvas, raf = 0, visible = false, t0 = 0;
  const init = () => {
    canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl', { antialias: false, depth: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uni = Object.fromEntries(['uRes', 'uTime', 'uC0', 'uC1', 'uC2'].map((k) => [k, gl.getUniformLocation(prog, k)]));
    COLORS.forEach((c, i) => gl.uniform3fv(uni['uC' + i], hex(c)));
    bg.append(canvas);
    new ResizeObserver(size).observe(bg); size();
    t0 = performance.now();
    return true;
  };
  const size = () => {
    if (!canvas) return;
    const k = Math.min(devicePixelRatio || 1, 2) * RES;
    canvas.width = Math.max(1, Math.round(bg.clientWidth * k)); canvas.height = Math.max(1, Math.round(bg.clientHeight * k));
    gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uni.uRes, canvas.width, canvas.height);
  };
  const frame = (now) => {
    raf = 0;
    if (!visible || document.hidden) return;
    gl.uniform1f(uni.uTime, ((now - t0) / 1000) * SPEED);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!bg.classList.contains('on')) bg.classList.add('on');           // fade the canvas in over the CSS fallback
    raf = requestAnimationFrame(frame);
  };
  const run = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); };
  let ready = null;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && ready === null) ready = init();
    if (ready) run();
  }, { rootMargin: '300px 0px' }).observe(host);
  document.addEventListener('visibilitychange', run);
})();
