// Shaders for the studio: the monitor's glass (reflects a live cube capture of the room, and leaves
// alpha so the real DOM desktop underneath shows through) and rain on the window at night.

export const worldVert = /* glsl */`
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// Anti-glare monitor coating: a faint, slightly blurred reflection of the room, strongest at grazing angles.
// Written premultiplied with low alpha: the canvas is composited over the CSS3D desktop.
export const glassScreenFrag = /* glsl */`
precision highp float;
uniform samplerCube uCube;
uniform vec3 uCam;
uniform float uFlash;
uniform float uStrength;
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec2 vUv;
void main(){
  vec3 v = normalize(vWorld - uCam);
  vec3 N = normalize(vNormalW);
  vec3 r = reflect(v, N);
  vec3 col = textureCube(uCube, r, 2.5).rgb;           // matte coating = a blurrier mip
  col += vec3(0.5, 0.6, 0.9) * uFlash * 0.3;
  float F = 0.04 + 0.96 * pow(1.0 - max(dot(-v, N), 0.0), 5.0);
  // the bezel's inner edge catches a little more light
  vec2 e = min(vUv, 1.0 - vUv); float edge = 1.0 - smoothstep(0.0, 0.012, min(e.x, e.y * 2.33));
  float k = clamp((0.06 + F) * uStrength + edge * 0.15, 0.0, 1.0);
  gl_FragColor = vec4(col * k, 0.02 + 0.5 * F * uStrength + edge * 0.2);
}`;

// Rain on the outside of the pane at night: static beads plus drops that slide and leave trails.
// Additive light only (highlights + refracted glints), so it layers over the real glass and the view.
export const rainDropsFrag = /* glsl */`
precision highp float;
uniform float uTime;
uniform float uAspect;
uniform float uAmount;
uniform float uFlash;
varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float beads(vec2 uv, float scale){
  vec2 g = uv * scale; vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  vec2 o = h22(id) - 0.5; float r = 0.08 + 0.12 * h21(id + 3.1);
  float d = length(f - o * 0.6);
  float drop = smoothstep(r, r * 0.6, d);
  float rim = smoothstep(r * 0.95, r * 0.7, d) - smoothstep(r * 0.7, r * 0.4, d);
  return step(0.45, h21(id + 7.7)) * (drop * 0.25 + rim * 0.8);
}
float runs(vec2 uv, float t){
  float cols = 18.0; vec2 g = vec2(uv.x * cols, uv.y);
  float id = floor(g.x); float fx = fract(g.x) - 0.5;
  float sp = 0.06 + 0.12 * h21(vec2(id, 1.0));
  float y = fract(-t * sp + h21(vec2(id, 2.0)));
  float wob = sin(uv.y * 30.0 + id) * 0.08;
  float d = length(vec2((fx - wob) * 2.0, (uv.y - y) * 9.0));
  float head = smoothstep(0.35, 0.1, d);
  float trail = smoothstep(0.12, 0.0, abs(fx - wob)) * smoothstep(y, y + 0.25, uv.y) * smoothstep(y + 0.35, y, uv.y) * 0.4;
  return step(0.55, h21(vec2(id, 5.0))) * (head + trail);
}
void main(){
  vec2 uv = vec2(vUv.x * uAspect, vUv.y);
  float b = beads(uv, 26.0) + beads(uv + 0.37, 47.0) * 0.6;
  float r = runs(vUv, uTime);
  float a = (b + r) * uAmount;
  vec3 col = mix(vec3(0.55, 0.65, 0.8), vec3(1.0, 0.85, 0.7), vUv.y * 0.3) * a * 0.35 + vec3(0.8, 0.85, 1.0) * uFlash * a;
  gl_FragColor = vec4(col, 0.0);
}`;

// Post: a real camera's lens. Vignette, a touch of chromatic aberration at the edges, film grain.
// Also puts back the scene's original alpha so the monitor stays see-through to the DOM desktop.
export const lensShader = {
  uniforms: { tDiffuse: { value: null }, tAlpha: { value: null }, uTime: { value: 0 }, uGrain: { value: 0.035 }, uVignette: { value: 0.32 }, uCA: { value: 0.0018 } },
  vertexShader: /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, tAlpha; uniform float uTime, uGrain, uVignette, uCA; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      vec2 off = c * uCA * (0.5 + r2 * 4.0);
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      col *= 1.0 - uVignette * smoothstep(0.08, 0.7, r2 * 1.6);
      float g = h(vUv * 1024.0 + fract(uTime * 7.13)) - 0.5;
      col += g * uGrain * (0.4 + 0.6 * (1.0 - dot(col, vec3(0.333))));
      float a = texture2D(tAlpha, vUv).a;
      gl_FragColor = vec4(col * mix(1.0, 1.0, a), a);
    }`,
};
