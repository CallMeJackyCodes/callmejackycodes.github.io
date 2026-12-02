// GLSL shaders: the ray-traced monitor glass and the rainy window.

export const basicVert = /* glsl */`
varying vec3 vWorld;
varying vec2 vUv;
void main(){
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// ---------------------------------------------------------------------------
//  MONITOR GLASS - a small real-time ray tracer.
//  For every pixel of the screen we reflect the view ray off the glass and
//  trace it into an analytic model of the part of the apartment that sits
//  behind the viewer (bed, floor lamp, string lights, door, rug...). Hits are
//  lit with shadow rays, and the wood floor gets a second reflection bounce.
//  The result is written with alpha so the live Windows desktop (real DOM,
//  underneath the canvas) shows through the glass.
// ---------------------------------------------------------------------------
export const screenFrag = /* glsl */`
precision highp float;
uniform vec3 uCam;
uniform float uTime;
uniform float uFlash;
varying vec3 vWorld;

const vec3 RMIN = vec3(-2.2, 0.0, -0.8);
const vec3 RMAX = vec3( 2.2, 2.6,  3.4);
const vec3 LAMP = vec3(-1.45, 1.45, 2.75);
const vec3 BED0 = vec3(0.55, 0.0, 1.5),  BED1 = vec3(2.2, 0.5, 3.4);
const vec3 PIL0 = vec3(0.8, 0.5, 2.9),   PIL1 = vec3(1.9, 0.68, 3.3);
const vec3 SHF0 = vec3(-2.2, 0.0, 0.9),  SHF1 = vec3(-1.8, 1.1, 2.0);
const int NB = 12;

float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }

float sph(vec3 ro, vec3 rd, vec3 c, float r){
  vec3 oc = ro - c; float b = dot(oc, rd);
  float h = b * b - dot(oc, oc) + r * r;
  if (h < 0.0) return -1.0;
  return -b - sqrt(h);
}
float box(vec3 ro, vec3 rd, vec3 mn, vec3 mx, out vec3 n){
  vec3 inv = 1.0 / rd;
  vec3 t0 = (mn - ro) * inv, t1 = (mx - ro) * inv;
  vec3 a = min(t0, t1), b = max(t0, t1);
  float tn = max(max(a.x, a.y), a.z), tf = min(min(b.x, b.y), b.z);
  n = vec3(0.0);
  if (tn > tf || tf < 0.0) return -1.0;
  n = -sign(rd) * step(a.yzx, a.xyz) * step(a.zxy, a.xyz);
  return tn;
}
vec3 bulb(int i){
  float f = float(i) / float(NB - 1);
  return vec3(mix(-1.9, 1.9, f), 2.32 - 0.2 * sin(f * 3.14159), 3.33);
}

// returns distance, writes normal + material id
float scene(vec3 ro, vec3 rd, out vec3 n, out int m){
  rd += vec3(1e-5);
  vec3 inv = 1.0 / rd;
  vec3 tm = max((RMIN - ro) * inv, (RMAX - ro) * inv);
  float t;
  if (tm.x < tm.y && tm.x < tm.z) { t = tm.x; n = vec3(-sign(rd.x), 0.0, 0.0); m = 0; }
  else if (tm.y < tm.z)           { t = tm.y; n = vec3(0.0, -sign(rd.y), 0.0); m = rd.y < 0.0 ? 2 : 3; }
  else                            { t = tm.z; n = vec3(0.0, 0.0, -sign(rd.z)); m = 1; }
  vec3 nn; float d;
  d = box(ro, rd, BED0, BED1, nn); if (d > 0.0 && d < t) { t = d; n = nn; m = 4; }
  d = box(ro, rd, PIL0, PIL1, nn); if (d > 0.0 && d < t) { t = d; n = nn; m = 5; }
  d = box(ro, rd, SHF0, SHF1, nn); if (d > 0.0 && d < t) { t = d; n = nn; m = 9; }
  d = box(ro, rd, vec3(LAMP.x - 0.015, 0.0, LAMP.z - 0.015), vec3(LAMP.x + 0.015, 1.3, LAMP.z + 0.015), nn);
  if (d > 0.0 && d < t) { t = d; n = nn; m = 8; }
  d = sph(ro, rd, LAMP, 0.17); if (d > 0.0 && d < t) { t = d; n = normalize(ro + rd * d - LAMP); m = 6; }
  return t;
}

float shadow(vec3 p, vec3 L, float dist){
  vec3 nn; float d;
  d = box(p, L, BED0, BED1, nn); if (d > 0.0 && d < dist) return 0.2;
  d = box(p, L, PIL0, PIL1, nn); if (d > 0.0 && d < dist) return 0.2;
  d = box(p, L, SHF0, SHF1, nn); if (d > 0.0 && d < dist) return 0.2;
  return 1.0;
}

vec3 shade(vec3 p, vec3 n, int m){
  if (m == 6) return vec3(1.0, 0.70, 0.36) * 0.8;
  if (m == 7) return vec3(1.0, 0.78, 0.45) * 3.2;
  vec3 alb = vec3(0.55, 0.45, 0.38);
  if (m == 1) {                                   // wall behind the viewer
    alb = vec3(0.58, 0.47, 0.40);
    if (p.x > -1.05 && p.x < -0.2 && p.y < 2.05) {            // door
      alb = vec3(0.50, 0.40, 0.33);
      vec2 q = abs(vec2(p.x + 0.625, p.y - 1.0));
      if (q.x < 0.3 && q.y < 0.85 && (q.x > 0.26 || q.y > 0.81 || abs(p.y - 1.0) < 0.03)) alb *= 0.92;
      if (length(vec2(p.x + 0.3, p.y - 1.0)) < 0.035) alb = vec3(0.6, 0.5, 0.35);
    }
    if (p.x > 0.75 && p.x < 1.5 && p.y > 1.15 && p.y < 2.1) {   // poster
      vec2 u = vec2((p.x - 0.75) / 0.75, (p.y - 1.15) / 0.95);
      alb = mix(vec3(0.85, 0.3, 0.2), vec3(0.15, 0.25, 0.55), u.y);
      if (length(u - vec2(0.5, 0.62)) < 0.2) alb = vec3(0.95, 0.85, 0.6);
    }
  } else if (m == 2) {                            // wood floor + rug
    float pl = floor(p.x * 7.0);
    alb = mix(vec3(0.30, 0.19, 0.11), vec3(0.40, 0.26, 0.15), hash(pl));
    alb *= 0.75 + 0.25 * smoothstep(0.0, 0.06, fract(p.x * 7.0));
    float r = length(p.xz - vec2(-0.2, 1.7));
    if (r < 0.95) alb = mix(vec3(0.50, 0.17, 0.15), vec3(0.75, 0.62, 0.45), step(0.5, fract(r * 5.0)) * 0.6);
  } else if (m == 3) { alb = vec3(0.5, 0.47, 0.44);
  } else if (m == 4) { alb = mix(vec3(0.16, 0.28, 0.42), vec3(0.22, 0.36, 0.5), step(0.5, fract(p.z * 4.0)));
  } else if (m == 5) { alb = vec3(0.85, 0.82, 0.78);
  } else if (m == 8) { alb = vec3(0.04);
  } else if (m == 9) { alb = mix(vec3(0.33, 0.21, 0.13), vec3(0.6, 0.25, 0.2), step(0.93, fract(p.y * 3.0)) * step(0.5, hash(floor(p.z * 14.0)))); }

  vec3 col = alb * vec3(0.045, 0.05, 0.075);
  vec3 q = p + n * 0.003;
  vec3 L = LAMP - q; float d2 = dot(L, L); float dl = sqrt(d2); L /= dl;
  col += alb * vec3(1.0, 0.64, 0.34) * max(dot(n, L), 0.0) * shadow(q, L, dl - 0.2) * 1.9 / (0.35 + d2);
  vec3 S = vec3(clamp(p.x, -1.8, 1.8), 2.2, 3.2) - q; d2 = dot(S, S);
  col += alb * vec3(1.0, 0.74, 0.42) * max(dot(n, normalize(S)), 0.0) * 0.3 / (0.25 + d2);
  vec3 W = vec3(0.0, 1.5, -0.6) - q; d2 = dot(W, W);
  col += alb * vec3(0.32, 0.48, 0.9) * (0.9 + uFlash * 14.0) * max(dot(n, normalize(W)), 0.0) / (1.0 + d2);
  return col;
}

void main(){
  vec3 v = normalize(vWorld - uCam);
  vec3 N = vec3(0.0, 0.0, 1.0);
  vec3 r = reflect(v, N);
  vec3 ro = vWorld + N * 0.002;

  vec3 n; int m;
  float t = scene(ro, r, n, m);
  vec3 p = ro + r * t;
  vec3 col = shade(p, n, m);

  if (m == 2) {                                   // second bounce off the polished floor
    vec3 r2 = reflect(r, n); vec3 n2; int m2;
    float t2 = scene(p + n * 0.003, r2, n2, m2);
    float f2 = 0.06 + 0.94 * pow(1.0 - max(dot(-r, n), 0.0), 5.0);
    col += shade(p + n * 0.003 + r2 * t2, n2, m2) * f2;
  }
  // soft glow around the lamp and bulbs (cheap stand-in for lens bloom)
  col += vec3(1.0, 0.62, 0.3) * pow(max(dot(r, normalize(LAMP - ro)), 0.0), 220.0) * 0.15;

  col = 1.0 - exp(-col * 1.5);
  col = pow(col, vec3(1.0 / 2.2));

  float F = 0.05 + 0.95 * pow(1.0 - max(dot(-v, N), 0.0), 5.0);
  float k = clamp(0.10 + F * 1.0, 0.0, 1.0);
  gl_FragColor = vec4(col * k, 0.03 + 0.45 * F);   // premultiplied: reflection adds over the desktop
}`;

// ---------------------------------------------------------------------------
//  RAINY WINDOW - defocused city lights seen through drops running down glass.
// ---------------------------------------------------------------------------
export const rainFrag = /* glsl */`
precision highp float;
uniform float uTime;
uniform float uFlash;
uniform float uAspect;
varying vec2 vUv;

float h11(float p){ return fract(sin(p * 91.345) * 47453.5453); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

uniform sampler2D uScene;
vec3 city(vec2 uv, float blur){
  vec3 col = texture2D(uScene, clamp(uv, 0.0, 1.0), blur * 4.6).rgb;
  col = mix(col, vec3(0.62, 0.68, 0.78), 0.2 * blur);   // fogged glass = blurrier mip
  col += vec3(0.5, 0.6, 0.9) * uFlash * (0.2 + 0.6 * uv.y);
  return col;
}

// one layer of sliding drops: xy = refraction offset, z = drop mask
vec3 drops(vec2 uv, float t, float scale){
  vec2 g = uv * vec2(scale * uAspect, scale * 0.3);
  float cid = floor(g.x);
  g.y += t * (0.25 + 0.45 * h11(cid)) + h11(cid + 3.7) * 20.0;
  vec2 id = floor(g), f = fract(g) - 0.5;
  float h = h21(id);
  if (h < 0.5) return vec3(0.0);
  float x = (h - 0.75) * 0.9 + sin(g.y * 5.0 + h * 30.0) * 0.07;
  vec2 d = vec2(f.x - x, (f.y + 0.3) / 0.3);
  float r = 0.07 + 0.07 * h11(h * 23.0);
  float head = smoothstep(r, r * 0.55, length(d));
  float trail = smoothstep(r * 0.55, 0.0, abs(f.x - x)) * smoothstep(-0.3, -0.2, f.y) * smoothstep(0.5, -0.1, f.y);
  float beads = smoothstep(0.35, 0.5, sin(f.y * 38.0) * 0.5 + 0.5);
  trail *= 0.35 + 0.65 * beads;
  vec2 off = d * head * 2.2 + vec2(f.x - x, 0.0) * trail * 3.0;
  return vec3(off, max(head, trail * 0.7));
}
// tiny static beads that fade in and out
vec3 beads(vec2 uv, float t){
  vec2 g = uv * vec2(34.0 * uAspect, 34.0);
  vec2 id = floor(g), f = fract(g) - 0.5;
  float h = h21(id);
  vec2 o = vec2(h11(h * 11.0), h11(h * 19.0)) * 0.5 - 0.25;
  float life = fract(t * 0.07 + h * 9.0);
  float r = 0.22 * h * smoothstep(1.0, 0.75, life) * smoothstep(0.0, 0.05, life);
  float mk = smoothstep(r, r * 0.4, length(f - o)) * step(0.55, h);
  return vec3((f - o) * mk * 1.5, mk);
}

void main(){
  vec2 uv = vUv;
  float t = uTime;
  vec3 a = drops(uv, t, 9.0);
  vec3 b = drops(uv * 1.37 + 3.1, t * 1.25, 15.0);
  vec3 c = beads(uv, t);
  vec2 off = a.xy + b.xy * 0.7 + c.xy;
  float mask = clamp(a.z + b.z + c.z, 0.0, 1.0);

  vec3 col = city(uv + off * 0.09, mix(1.0, 0.25, mask));
  // falling rain streaks outside the glass
  vec2 sg = vec2(uv.x * 70.0 * uAspect + uv.y * 4.0, uv.y * 2.2 + t * 3.2);
  float sh = h21(floor(sg));
  float streak = step(0.965, sh) * smoothstep(0.5, 0.0, abs(fract(sg.x) - 0.5)) * fract(sg.y);
  col += vec3(0.35, 0.45, 0.6) * streak * (0.12 + uFlash);
  col += vec3(0.5, 0.6, 0.8) * mask * 0.035;                 // drop highlights
  col *= 0.9 + 0.1 * smoothstep(0.0, 0.25, uv.y);
  gl_FragColor = vec4(col, 1.0);
}`;
