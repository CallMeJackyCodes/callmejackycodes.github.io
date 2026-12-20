var he=new WeakMap;function ge(l,u){let n=window.visualViewport?.scale||1,i=Math.min(window.devicePixelRatio||1,2)*n,o=Math.max(l.clientWidth,1),a=Math.max(l.clientHeight,1),e=8192;if(u){let f=he.get(u);f===void 0&&(f=Math.min(e,u.getParameter(u.MAX_TEXTURE_SIZE),u.getParameter(u.MAX_RENDERBUFFER_SIZE)),he.set(u,f)),e=f}return Math.min(i,e/Math.max(o,a),Math.sqrt(16777216/(o*a)))}function xe(l){let u=window.visualViewport,n=0,i=!1,o=()=>{n||i||(n=requestAnimationFrame(()=>{n=0,l()}))},a=new ResizeObserver(o);return window.addEventListener("resize",o,{passive:!0}),u?.addEventListener("resize",o,{passive:!0}),{observe(e,f){a.observe(e,f)},unobserve(e){a.unobserve(e)},disconnect(){i=!0,a.disconnect(),cancelAnimationFrame(n),window.removeEventListener("resize",o),u?.removeEventListener("resize",o)}}}function J(){return typeof navigator>"u"?!1:navigator.userAgentData?.platform==="Android"||/Android/i.test(navigator.userAgent)}function be(l,u){"content"in l?(l.setAttribute("content","drawable"),u.setAttribute("drawable","")):l.setAttribute("layoutsubtree","")}var Ee=new WeakMap;function Pe(l){let u=performance.now(),n=Ee.get(l);if(n&&u-n.at<500)return n.layers;let i=[];for(let o=l;o;o=o.parentElement){let a=getComputedStyle(o).backgroundColor,e=1;if(!a||a==="transparent")e=0;else{let f=/\/\s*([\d.]+)(%?)\s*\)$/.exec(a),C=/^rgba\(([^)]+)\)$/.exec(a);f?e=Number(f[1])/(f[2]?100:1):C&&(e=Number(C[1].split(",")[3]??1))}if(e>0&&(i.unshift(a),e>=1))break}return Ee.set(l,{at:u,layers:i}),i}function Te(l,u,n,i=!1){if(i)for(let e of Pe(l))u.fillStyle=e,u.fillRect(0,0,l.width,l.height);let o=u.drawElementImage(n,0,0),a=l;o&&typeof a.updateElementGeometry=="function"&&a.updateElementGeometry(n,{canvasTransform:o})}function Re(l){let u=l.getBoundingClientRect(),n=()=>{u=l.getBoundingClientRect()},i=a=>{a.target instanceof Node&&a.target.contains(l)&&n()},o=new ResizeObserver(n);return o.observe(l),window.addEventListener("resize",n,{passive:!0}),window.addEventListener("scroll",n,{capture:!0,passive:!0}),document.addEventListener("animationend",i,!0),document.addEventListener("transitionend",i,!0),{get current(){return u},destroy(){o.disconnect(),window.removeEventListener("resize",n),window.removeEventListener("scroll",n,!0),document.removeEventListener("animationend",i,!0),document.removeEventListener("transitionend",i,!0)}}}function ee(l,u){let n={};for(let i of Object.keys(u)){let o=u[i];n[i]=o===void 0?l[i]:o}return n}var te={radius:.5,softness:1,pixelSize:2,levels:4,darkColor:[0,0,0],lightColor:[1,1,1],colorize:.1,contrast:.6,brightness:0,strength:.75,baseStrength:0,invert:0,scanlines:0,pattern:"bayer",trail:.4,degauss:.8,followSpeed:3},De={bayer:0,halftone:1,hatch:2,dash:3},_e=`#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main () {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,W=24,S=3,Ue=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uContent;
uniform vec2 uResolution;
uniform float uPixelSize;
uniform float uLevels;
uniform float uRadius;
uniform float uSoftness;
uniform vec2 uPointer;
uniform float uActive;
uniform vec3 uDark;
uniform vec3 uLight;
uniform float uColorize;
uniform float uContrast;
uniform float uBrightness;
uniform float uStrength;
uniform float uBase;
uniform float uInvert;
uniform float uScanlines;
uniform float uMaxX;
uniform sampler2D uTextMask;
uniform int uPattern;
uniform vec3 uTrail[${W}];
uniform vec4 uRipples[${S}];

#define S(a, b, t) smoothstep(a, b, t)

float bayer (ivec2 p) {
  int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(b[(p.y % 4) * 4 + (p.x % 4)]) + 0.5) / 16.0;
}

float patternThreshold (ivec2 cell) {
  if (uPattern == 1) {
    vec2 p = vec2(cell % 4) - 1.5;
    return clamp(length(p) / 2.6, 0.03, 0.97);
  }
  if (uPattern == 2) {
    return fract(float(cell.x + cell.y) * 0.25 + 0.125);
  }
  if (uPattern == 3) {
    return fract(float(cell.x) * 0.25 + float(cell.y % 2) * 0.5 + 0.125);
  }
  return bayer(cell);
}

float ditherQuant (float v, ivec2 cell) {
  float x = v * uLevels;
  return floor(x + step(patternThreshold(cell), fract(x))) / uLevels;
}

void main () {
  vec2 uv = vUv;

  if (uv.x > uMaxX) {
    outColor = vec4(0.0);
    return;
  }

  float aspect = uResolution.x / uResolution.y;

  float rippleReveal = 0.0;
  vec2 rippleWarp = vec2(0.0);
  for (int i = 0; i < ${S}; i++) {
    float amp = uRipples[i].w;
    if (amp <= 0.001) continue;
    vec2 toUv = (uv - uRipples[i].xy) * vec2(aspect, 1.0);
    float d = length(toUv);
    float band = exp(-pow((d - uRipples[i].z) / 0.07, 2.0)) * amp;
    rippleReveal = max(rippleReveal, band);
    rippleWarp += normalize(toUv + 1e-5) * band * 0.012 / vec2(aspect, 1.0);
  }
  uv = clamp(uv + rippleWarp, vec2(0.0), vec2(uMaxX, 1.0));

  vec4 content = texture(uContent, vec2(uv.x, 1.0 - uv.y));

  vec2 frag = uv * uResolution;
  vec2 cell = floor(frag / uPixelSize);
  vec2 cellUv = (cell + 0.5) * uPixelSize / uResolution;
  cellUv = clamp(cellUv, vec2(0.001), vec2(uMaxX - 0.002, 0.999));
  vec4 pixel = texture(uContent, vec2(cellUv.x, 1.0 - cellUv.y));
  float rawLum = dot(pixel.rgb, vec3(0.299, 0.587, 0.114));

  float textness = texture(uTextMask, vec2(uv.x, 1.0 - uv.y)).r;
  float crisp = 0.0;
  if (textness > 0.4) {
    float px = max(uPixelSize * 0.25, 1.0);
    vec2 fineUv = (floor(frag / px) + 0.5) * px / uResolution;
    fineUv = clamp(fineUv, vec2(0.001), vec2(uMaxX - 0.002, 0.999));
    vec4 fine = texture(uContent, vec2(fineUv.x, 1.0 - fineUv.y));
    float fineLum = dot(fine.rgb, vec3(0.299, 0.587, 0.114));
    if (abs(fineLum - rawLum) > 0.1) {
      crisp = 1.0;
      pixel = fine;
      rawLum = fineLum;
    }
  }

  float contrastAmt = mix(uContrast, max(uContrast, 0.5), crisp);
  float brightAmt = uBrightness * mix(1.0, 0.3, crisp);
  float lum = clamp((rawLum - 0.5) * contrastAmt + 0.5 + brightAmt, 0.0, 1.0);
  lum = mix(lum, 1.0 - lum, clamp(uInvert, 0.0, 1.0));
  float q = crisp > 0.5
    ? clamp(floor(lum * uLevels + 0.5) / uLevels, 0.0, 1.0)
    : ditherQuant(lum, ivec2(cell));

  vec3 palette = mix(uDark, uLight, q);
  vec3 keepHue = pixel.rgb * (q / max(lum, 0.001));
  vec3 dithered = mix(keepHue, palette, clamp(uColorize, 0.0, 1.0));
  float scanAmp = mix(0.45, 0.15, crisp);
  dithered *= 1.0 - uScanlines * scanAmp * mod(cell.y, 2.0);
  dithered *= 1.0 + rippleReveal * vec3(0.22, -0.06, 0.3);

  float dist = length((uv - uPointer) * vec2(aspect, 1.0));
  float radius = max(uRadius * uActive, 1e-4);
  float inner = radius * (1.0 - clamp(uSoftness, 0.0, 1.0));
  float lens = (1.0 - S(inner, radius, dist)) * uActive;

  float ghost = 0.0;
  for (int i = 0; i < ${W}; i++) {
    float amp = uTrail[i].z;
    if (amp <= 0.001) continue;
    float td = length((uv - uTrail[i].xy) * vec2(aspect, 1.0));
    float tr = max(uRadius * 0.8, 1e-4);
    ghost = max(ghost, (1.0 - S(tr * 0.2, tr, td)) * amp);
  }

  float mask = clamp(max(max(lens, ghost), clamp(uBase, 0.0, 1.0)), 0.0, 1.0)
    * clamp(uStrength, 0.0, 1.0);
  mask = clamp(max(mask, rippleReveal), 0.0, 1.0);

  float apply = step(bayer(ivec2(cell)), mask);

  vec3 col = mix(content.rgb, dithered, apply);
  float alpha = mix(content.a, pixel.a, apply);
  outColor = vec4(col, alpha);
}`;function Fe(){if(typeof document>"u"||J())return!1;let l=document.createElement("canvas"),u=l.getContext("2d");return!!(u&&typeof u.drawElementImage=="function"&&typeof l.requestPaint=="function")}function Ne(l,u={}){let n={...te,...ee(te,u)},{source:i,content:o,output:a}=l,e=a.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,antialias:!1,premultipliedAlpha:!1});if(!e||e.isContextLost())return null;let f=i.getContext("2d"),C=i,D=!!(!J()&&i.contains(o)&&f&&typeof f.drawElementImage=="function"&&typeof C.requestPaint=="function");D&&be(i,o);let I=!1,ne=()=>{};D&&(C.onpaint=()=>{try{f.reset(),Te(i,f,o),I=!0,w(),ne()}catch{}});function re(r,t){let c=e.createShader(r);return e.shaderSource(c,t),e.compileShader(c),e.getShaderParameter(c,e.COMPILE_STATUS)||console.error("RetroDither shader error:",e.getShaderInfoLog(c)),c}let ae=re(e.VERTEX_SHADER,_e),ie=re(e.FRAGMENT_SHADER,Ue),b=e.createProgram();e.attachShader(b,ae),e.attachShader(b,ie),e.linkProgram(b);let m={},Ce=e.getProgramParameter(b,e.ACTIVE_UNIFORMS);for(let r=0;r<Ce;r++){let t=e.getActiveUniform(b,r);m[t.name]=e.getUniformLocation(b,t.name)}let oe=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,oe),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let k=e.createTexture();e.bindTexture(e.TEXTURE_2D,k),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));let X=e.createTexture();e.bindTexture(e.TEXTURE_2D,X),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));let g=.25,M=document.createElement("canvas"),_=M.getContext("2d"),q=!1,B=0,se=0;function ye(){if(!_)return;let r=a.getBoundingClientRect(),t=Math.max(1,Math.round(r.width*g)),c=Math.max(1,Math.round(r.height*g));(M.width!==t||M.height!==c)&&(M.width=t,M.height=c),_.clearRect(0,0,t,c),_.fillStyle="#fff";let d=document.createTreeWalker(o,NodeFilter.SHOW_TEXT),v=document.createRange(),E;for(;E=d.nextNode();){if(!E.textContent?.trim())continue;let y=E.parentElement;if(!y||y.checkVisibility&&!y.checkVisibility())continue;v.selectNodeContents(E);let h=v.getClientRects();for(let K=0;K<h.length;K++){let R=h[K];R.width<1||R.height<1||R.bottom<r.top||R.top>r.bottom||_.fillRect((R.left-r.left-1)*g,(R.top-r.top-1)*g,(R.width+2)*g,(R.height+2)*g)}}let O=o.querySelectorAll("input, textarea, select");for(let y=0;y<O.length;y++){let h=O[y].getBoundingClientRect();h.width<1||h.height<1||h.bottom<r.top||h.top>r.bottom||_.fillRect((h.left-r.left)*g,(h.top-r.top)*g,h.width*g,h.height*g)}q=!0}function w(){if(B)return;let r=Math.max(0,120-(performance.now()-se));B=window.setTimeout(()=>{B=0,se=performance.now(),ye(),p()},r)}let le=1;function V(){let r=ge(a,e),t=Math.max(1,Math.round(a.clientWidth*r)),c=Math.max(1,Math.round(a.clientHeight*r));if((a.width!==t||a.height!==c)&&(a.width=t,a.height=c),le=Math.min(1,Math.max(.05,o.clientWidth/Math.max(a.clientWidth,1))),D){let d=Math.max(1,Math.round(i.clientWidth*r)),v=Math.max(1,Math.round(i.clientHeight*r));(i.width!==d||i.height!==v)&&(i.width=d,i.height=v),C.requestPaint()}}V();let s={x:.5,y:.5,tx:.5,ty:.5,active:0,target:0},U=new Float32Array(W*3),T=[],A=new Float32Array(S*4),x=[],H=!1;function Me(r){if(H=!1,n.trail>.001&&s.active>.1&&!N){let t=T[T.length-1];(!t||r-t.t>=.04)&&(T.push({x:s.x,y:s.y,t:r}),T.length>W&&T.shift())}U.fill(0);for(let t=T.length-1;t>=0;t--){let c=T[t],d=r-c.t,v=Math.min(Math.max((.95-d)/.25,0),1),E=n.trail*Math.exp(-d*2.2)*v;if(E<.005){T.splice(0,t+1);break}U[t*3]=c.x,U[t*3+1]=c.y,U[t*3+2]=E,H=!0}A.fill(0);for(let t=x.length-1;t>=0;t--)r-x[t].t>.9&&x.splice(t,1);for(let t=0;t<x.length&&t<S;t++){let c=r-x[t].t;A[t*4]=x[t].x,A[t*4+1]=x[t].y,A[t*4+2]=c*1.2,A[t*4+3]=n.degauss*(1-c/.9),H=!0}}function we(){!D||!I||(I=!1,e.bindTexture(e.TEXTURE_2D,k),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,i))}function Ae(){q&&(q=!1,e.bindTexture(e.TEXTURE_2D,X),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,M))}function Le(){we(),Ae(),e.useProgram(b),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,k),e.uniform1i(m.uContent,0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,X),e.uniform1i(m.uTextMask,1),e.uniform2f(m.uResolution,a.width,a.height);let r=a.width/Math.max(a.clientWidth,1);e.uniform1f(m.uPixelSize,Math.max(n.pixelSize,1)*r),e.uniform1f(m.uLevels,Math.max(n.levels,1)),e.uniform1f(m.uRadius,Math.max(n.radius,.01)),e.uniform1f(m.uSoftness,n.softness),e.uniform2f(m.uPointer,s.x,s.y),e.uniform1f(m.uActive,s.active),e.uniform3f(m.uDark,n.darkColor[0],n.darkColor[1],n.darkColor[2]),e.uniform3f(m.uLight,n.lightColor[0],n.lightColor[1],n.lightColor[2]),e.uniform1f(m.uColorize,n.colorize),e.uniform1f(m.uContrast,Math.max(n.contrast,0)),e.uniform1f(m.uBrightness,n.brightness),e.uniform1f(m.uStrength,n.strength),e.uniform1f(m.uBase,n.baseStrength),e.uniform1f(m.uInvert,n.invert),e.uniform1f(m.uScanlines,n.scanlines),e.uniform1i(m.uPattern,De[n.pattern]??0),e.uniform3fv(m["uTrail[0]"],U),e.uniform4fv(m["uRipples[0]"],A),e.uniform1f(m.uMaxX,le),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,a.width,a.height),e.drawArrays(e.TRIANGLE_STRIP,0,4)}let z=0,Y=performance.now(),$=!1,L=!1,G=!0,F=window.matchMedia("(prefers-reduced-motion: reduce)"),N=F.matches;function ue(r){if($)return;if(!G){L=!1;return}let t=Math.min((r-Y)/1e3,1/30);Y=r;let c=N?1:1-Math.exp(-t*Math.max(n.followSpeed,.5));if(s.x+=(s.tx-s.x)*c,s.y+=(s.ty-s.y)*c,s.active+=(s.target-s.active)*c,Me(r/1e3),Le(),Math.abs(s.tx-s.x)<5e-4&&Math.abs(s.ty-s.y)<5e-4&&Math.abs(s.target-s.active)<.001&&!H&&!I){s.x=s.tx,s.y=s.ty,s.active=s.target,L=!1;return}z=requestAnimationFrame(ue)}function p(){$||L||!G||(L=!0,Y=performance.now(),z=requestAnimationFrame(ue))}ne=p,p();function ce(){N=F.matches,p()}F.addEventListener("change",ce);let j=xe(()=>{V(),w(),p()});j.observe(a),j.observe(o);let me=!0;function Q(){G=me&&document.visibilityState!=="hidden",G?p():L&&(cancelAnimationFrame(z),L=!1)}let fe=new IntersectionObserver(r=>{me=r[r.length-1]?.isIntersecting??!0,Q()});document.addEventListener("visibilitychange",Q),fe.observe(a);let P=a.parentElement??a,Z=Re(a);function de(r){let t=Z.current;s.tx=(r.clientX-t.left)/Math.max(t.width,1),s.ty=1-(r.clientY-t.top)/Math.max(t.height,1),s.target=1,p()}function ve(){s.target=0,p()}function pe(r){if(N||n.degauss<=.001)return;let t=Z.current;x.push({x:(r.clientX-t.left)/Math.max(t.width,1),y:1-(r.clientY-t.top)/Math.max(t.height,1),t:performance.now()/1e3}),x.length>S&&x.shift(),p()}return P.addEventListener("pointermove",de,{passive:!0}),P.addEventListener("pointerleave",ve,{passive:!0}),P.addEventListener("pointerdown",pe,{passive:!0}),o.addEventListener("scroll",w,{capture:!0,passive:!0}),w(),{setOptions(r){r=ee(te,r);let t=!1;for(let[c,d]of Object.entries(r)){let v=n[c];if(Array.isArray(d)&&Array.isArray(v)){if(d.length!==v.length||d.some((E,O)=>E!==v[O])){t=!0;break}}else if(v!==d){t=!0;break}}Object.assign(n,r),t&&(w(),p())},resize(){V(),p()},destroy(){$=!0,Z.destroy(),cancelAnimationFrame(z),window.clearTimeout(B),j.disconnect(),fe.disconnect(),document.removeEventListener("visibilitychange",Q),F.removeEventListener("change",ce),P.removeEventListener("pointermove",de),P.removeEventListener("pointerleave",ve),P.removeEventListener("pointerdown",pe),o.removeEventListener("scroll",w,{capture:!0}),e.deleteTexture(k),e.deleteTexture(X),e.deleteProgram(b),e.deleteShader(ae),e.deleteShader(ie),e.deleteBuffer(oe),D&&(C.onpaint=null)}}}export{Ne as createRetroDither,Fe as supportsHtmlInCanvas};
