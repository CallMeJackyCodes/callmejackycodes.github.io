var Ks=Object.defineProperty;var Js=(o,e)=>{for(var t in e)Ks(o,t,{get:e[t],enumerable:!0})};import{RGBAFormat as vr,FloatType as xr,HalfFloatType as yr,Color as dn,Vector2 as hn,WebGLRenderTarget as br,NoBlending as pn,NormalBlending as gn,Vector4 as Tr}from"./three.module.js";import{BufferGeometry as en,Float32BufferAttribute as gi,OrthographicCamera as tn,Mesh as rn}from"./three.module.js";var on=new tn(-1,1,1,-1,0,1),pr=class extends en{constructor(){super(),this.setAttribute("position",new gi([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new gi([0,2,0,0,2,0],2))}},sn=new pr,W=class{constructor(e){this._mesh=new rn(sn,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,on)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}};import{NoBlending as an}from"./three.module.js";import{ShaderMaterial as nn}from"./three.module.js";var U=class extends nn{constructor(e){super(e);for(let t in this.uniforms)Object.defineProperty(this,t,{get(){return this.uniforms[t].value},set(r){this.uniforms[t].value=r}})}setDefine(e,t=void 0){t==null?e in this.defines&&(delete this.defines[e],this.needsUpdate=!0):this.defines[e]!==t&&(this.defines[e]=t,this.needsUpdate=!0)}};var rt=class extends U{constructor(e){super({blending:an,uniforms:{target1:{value:null},target2:{value:null},opacity:{value:1}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				uniform float opacity;

				uniform sampler2D target1;
				uniform sampler2D target2;

				varying vec2 vUv;

				void main() {

					vec4 color1 = texture2D( target1, vUv );
					vec4 color2 = texture2D( target2, vUv );

					float invOpacity = 1.0 - opacity;
					float totalAlpha = color1.a * invOpacity + color2.a * opacity;

					if ( color1.a != 0.0 || color2.a != 0.0 ) {

						gl_FragColor.rgb = color1.rgb * ( invOpacity * color1.a / totalAlpha ) + color2.rgb * ( opacity * color2.a / totalAlpha );
						gl_FragColor.a = totalAlpha;

					} else {

						gl_FragColor = vec4( 0.0 );

					}

				}`}),this.setValues(e)}};import{FloatType as cn,NearestFilter as yi,NoBlending as ln,RGBAFormat as un,Vector2 as fn,WebGLRenderTarget as mn}from"./three.module.js";function it(o=1){let e="uint";return o>1&&(e="uvec"+o),`
		${e} sobolReverseBits( ${e} x ) {

			x = ( ( ( x & 0xaaaaaaaau ) >> 1 ) | ( ( x & 0x55555555u ) << 1 ) );
			x = ( ( ( x & 0xccccccccu ) >> 2 ) | ( ( x & 0x33333333u ) << 2 ) );
			x = ( ( ( x & 0xf0f0f0f0u ) >> 4 ) | ( ( x & 0x0f0f0f0fu ) << 4 ) );
			x = ( ( ( x & 0xff00ff00u ) >> 8 ) | ( ( x & 0x00ff00ffu ) << 8 ) );
			return ( ( x >> 16 ) | ( x << 16 ) );

		}

		${e} sobolHashCombine( uint seed, ${e} v ) {

			return seed ^ ( v + ${e}( ( seed << 6 ) + ( seed >> 2 ) ) );

		}

		${e} sobolLaineKarrasPermutation( ${e} x, ${e} seed ) {

			x += seed;
			x ^= x * 0x6c50b47cu;
			x ^= x * 0xb82f1e52u;
			x ^= x * 0xc7afe638u;
			x ^= x * 0x8d22f6e6u;
			return x;

		}

		${e} nestedUniformScrambleBase2( ${e} x, ${e} seed ) {

			x = sobolLaineKarrasPermutation( x, seed );
			x = sobolReverseBits( x );
			return x;

		}
	`}function ot(o=1){let e="uint",t="float",r="",s=".r",a="1u";return o>1&&(e="uvec"+o,t="vec"+o,r=o+"",o===2?(s=".rg",a="uvec2( 1u, 2u )"):o===3?(s=".rgb",a="uvec3( 1u, 2u, 3u )"):(s="",a="uvec4( 1u, 2u, 3u, 4u )")),`

		${t} sobol${r}( int effect ) {

			uint seed = sobolGetSeed( sobolBounceIndex, uint( effect ) );
			uint index = sobolPathIndex;

			uint shuffle_seed = sobolHashCombine( seed, 0u );
			uint shuffled_index = nestedUniformScrambleBase2( sobolReverseBits( index ), shuffle_seed );
			${t} sobol_pt = sobolGetTexturePoint( shuffled_index )${s};
			${e} result = ${e}( sobol_pt * 16777216.0 );

			${e} seed2 = sobolHashCombine( seed, ${a} );
			result = nestedUniformScrambleBase2( result, seed2 );

			return SOBOL_FACTOR * ${t}( result >> 8 );

		}
	`}var st=`

	// Utils
	const float SOBOL_FACTOR = 1.0 / 16777216.0;
	const uint SOBOL_MAX_POINTS = 256u * 256u;

	${it(1)}
	${it(2)}
	${it(3)}
	${it(4)}

	uint sobolHash( uint x ) {

		// finalizer from murmurhash3
		x ^= x >> 16;
		x *= 0x85ebca6bu;
		x ^= x >> 13;
		x *= 0xc2b2ae35u;
		x ^= x >> 16;
		return x;

	}

`,vi=`

	const uint SOBOL_DIRECTIONS_1[ 32 ] = uint[ 32 ](
		0x80000000u, 0xc0000000u, 0xa0000000u, 0xf0000000u,
		0x88000000u, 0xcc000000u, 0xaa000000u, 0xff000000u,
		0x80800000u, 0xc0c00000u, 0xa0a00000u, 0xf0f00000u,
		0x88880000u, 0xcccc0000u, 0xaaaa0000u, 0xffff0000u,
		0x80008000u, 0xc000c000u, 0xa000a000u, 0xf000f000u,
		0x88008800u, 0xcc00cc00u, 0xaa00aa00u, 0xff00ff00u,
		0x80808080u, 0xc0c0c0c0u, 0xa0a0a0a0u, 0xf0f0f0f0u,
		0x88888888u, 0xccccccccu, 0xaaaaaaaau, 0xffffffffu
	);

	const uint SOBOL_DIRECTIONS_2[ 32 ] = uint[ 32 ](
		0x80000000u, 0xc0000000u, 0x60000000u, 0x90000000u,
		0xe8000000u, 0x5c000000u, 0x8e000000u, 0xc5000000u,
		0x68800000u, 0x9cc00000u, 0xee600000u, 0x55900000u,
		0x80680000u, 0xc09c0000u, 0x60ee0000u, 0x90550000u,
		0xe8808000u, 0x5cc0c000u, 0x8e606000u, 0xc5909000u,
		0x6868e800u, 0x9c9c5c00u, 0xeeee8e00u, 0x5555c500u,
		0x8000e880u, 0xc0005cc0u, 0x60008e60u, 0x9000c590u,
		0xe8006868u, 0x5c009c9cu, 0x8e00eeeeu, 0xc5005555u
	);

	const uint SOBOL_DIRECTIONS_3[ 32 ] = uint[ 32 ](
		0x80000000u, 0xc0000000u, 0x20000000u, 0x50000000u,
		0xf8000000u, 0x74000000u, 0xa2000000u, 0x93000000u,
		0xd8800000u, 0x25400000u, 0x59e00000u, 0xe6d00000u,
		0x78080000u, 0xb40c0000u, 0x82020000u, 0xc3050000u,
		0x208f8000u, 0x51474000u, 0xfbea2000u, 0x75d93000u,
		0xa0858800u, 0x914e5400u, 0xdbe79e00u, 0x25db6d00u,
		0x58800080u, 0xe54000c0u, 0x79e00020u, 0xb6d00050u,
		0x800800f8u, 0xc00c0074u, 0x200200a2u, 0x50050093u
	);

	const uint SOBOL_DIRECTIONS_4[ 32 ] = uint[ 32 ](
		0x80000000u, 0x40000000u, 0x20000000u, 0xb0000000u,
		0xf8000000u, 0xdc000000u, 0x7a000000u, 0x9d000000u,
		0x5a800000u, 0x2fc00000u, 0xa1600000u, 0xf0b00000u,
		0xda880000u, 0x6fc40000u, 0x81620000u, 0x40bb0000u,
		0x22878000u, 0xb3c9c000u, 0xfb65a000u, 0xddb2d000u,
		0x78022800u, 0x9c0b3c00u, 0x5a0fb600u, 0x2d0ddb00u,
		0xa2878080u, 0xf3c9c040u, 0xdb65a020u, 0x6db2d0b0u,
		0x800228f8u, 0x400b3cdcu, 0x200fb67au, 0xb00ddb9du
	);

	uint getMaskedSobol( uint index, uint directions[ 32 ] ) {

		uint X = 0u;
		for ( int bit = 0; bit < 32; bit ++ ) {

			uint mask = ( index >> bit ) & 1u;
			X ^= mask * directions[ bit ];

		}
		return X;

	}

	vec4 generateSobolPoint( uint index ) {

		if ( index >= SOBOL_MAX_POINTS ) {

			return vec4( 0.0 );

		}

		// NOTEL this sobol "direction" is also available but we can't write out 5 components
		// uint x = index & 0x00ffffffu;
		uint x = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_1 ) ) & 0x00ffffffu;
		uint y = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_2 ) ) & 0x00ffffffu;
		uint z = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_3 ) ) & 0x00ffffffu;
		uint w = sobolReverseBits( getMaskedSobol( index, SOBOL_DIRECTIONS_4 ) ) & 0x00ffffffu;

		return vec4( x, y, z, w ) * SOBOL_FACTOR;

	}

`,xi=`

	// Seeds
	uniform sampler2D sobolTexture;
	uint sobolPixelIndex = 0u;
	uint sobolPathIndex = 0u;
	uint sobolBounceIndex = 0u;

	uint sobolGetSeed( uint bounce, uint effect ) {

		return sobolHash(
			sobolHashCombine(
				sobolHashCombine(
					sobolHash( bounce ),
					sobolPixelIndex
				),
				effect
			)
		);

	}

	vec4 sobolGetTexturePoint( uint index ) {

		if ( index >= SOBOL_MAX_POINTS ) {

			index = index % SOBOL_MAX_POINTS;

		}

		uvec2 dim = uvec2( textureSize( sobolTexture, 0 ).xy );
		uint y = index / dim.x;
		uint x = index - y * dim.x;
		vec2 uv = vec2( x, y ) / vec2( dim );
		return texture( sobolTexture, uv );

	}

	${ot(1)}
	${ot(2)}
	${ot(3)}
	${ot(4)}

`;var gr=class extends U{constructor(){super({blending:ln,uniforms:{resolution:{value:new fn}},vertexShader:`

				varying vec2 vUv;
				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}
			`,fragmentShader:`

				${st}
				${vi}

				varying vec2 vUv;
				uniform vec2 resolution;
				void main() {

					uint index = uint( gl_FragCoord.y ) * uint( resolution.x ) + uint( gl_FragCoord.x );
					gl_FragColor = generateSobolPoint( index );

				}
			`})}},nt=class{generate(e,t=256){let r=new mn(t,t,{type:cn,format:un,minFilter:yi,magFilter:yi,generateMipmaps:!1}),s=e.getRenderTarget();e.setRenderTarget(r);let a=new W(new gr);return a.material.resolution.set(t,t),a.render(e),e.setRenderTarget(s),a.dispose(),r}};function*vn(){let{_renderer:o,_fsQuad:e,_blendQuad:t,_primaryTarget:r,_blendTargets:s,_sobolTarget:a,_subframe:n,alpha:i,camera:c,material:m}=this,d=new Tr,u=new Tr,l=t.material,[h,y]=s;for(;;){i?(l.opacity=this._opacityFactor/(this._samples+1),m.blending=pn,m.opacity=1):(m.opacity=this._opacityFactor/(this._samples+1),m.blending=gn);let[v,p,g,f]=n,x=r.width,T=r.height;m.resolution.set(x*g,T*f),m.sobolTexture=a.texture,m.stratifiedTexture.init(20,m.bounces+m.transmissiveBounces+5),m.stratifiedTexture.next(),m.seed++;let b=this.tiles.x||1,w=this.tiles.y||1,S=b*w,I=Math.ceil(x*g),A=Math.ceil(T*f),R=Math.floor(v*x),M=Math.floor(p*T),_=Math.ceil(I/b),F=Math.ceil(A/w);for(let P=0;P<w;P++)for(let D=0;D<b;D++){m.cameraWorldMatrix.copy(c.matrixWorld),m.invProjectionMatrix.copy(c.projectionMatrixInverse);let B=0;c.projectionMatrix.elements[15]>0&&(B=1),c.isEquirectCamera&&(B=2),m.setDefine("CAMERA_TYPE",B);let j=o.getRenderTarget(),ae=o.autoClear,ce=o.getScissorTest();o.getScissor(d),o.getViewport(u);let dr=D,hi=P;if(!this.stableTiles){let hr=this._currentTile%(b*w);dr=hr%b,hi=~~(hr/b),this._currentTile=hr+1}let pi=w-hi-1;r.scissor.set(R+dr*_,M+pi*F,Math.min(_,I-dr*_),Math.min(F,A-pi*F)),r.viewport.set(R,M,I,A),o.setRenderTarget(r),o.setScissorTest(!0),o.autoClear=!1,e.render(o),o.setViewport(u),o.setScissor(d),o.setScissorTest(ce),o.setRenderTarget(j),o.autoClear=ae,i&&(l.target1=h.texture,l.target2=r.texture,o.setRenderTarget(y),t.render(o),o.setRenderTarget(j)),this._samples+=1/S,D===b-1&&P===w-1&&(this._samples=Math.round(this._samples)),yield}[h,y]=[y,h]}}var bi=new dn,at=class{get material(){return this._fsQuad.material}set material(e){this._fsQuad.material=e}get target(){return this._alpha?this._blendTargets[1]:this._primaryTarget}set alpha(e){this._alpha!==e&&(e||(this._blendTargets[0].dispose(),this._blendTargets[1].dispose()),this._alpha=e,this.reset())}get alpha(){return this._alpha}get samples(){return this._samples}constructor(e){this.camera=null,this.tiles=new hn(1,1),this.stableNoise=!1,this.stableTiles=!0,this._samples=0,this._subframe=new Tr(0,0,1,1),this._opacityFactor=1,this._renderer=e,this._alpha=!1,this._fsQuad=new W(null),this._blendQuad=new W(new rt),this._task=null,this._currentTile=0,this._sobolTarget=new nt().generate(e);let t=e.extensions.get("OES_texture_float_linear");this._primaryTarget=new br(1,1,{format:vr,type:t?xr:yr}),this._blendTargets=[new br(1,1,{format:vr,type:t?xr:yr}),new br(1,1,{format:vr,type:t?xr:yr})]}setSize(e,t){e=Math.ceil(e),t=Math.ceil(t),!(this._primaryTarget.width===e&&this._primaryTarget.height===t)&&(this._primaryTarget.setSize(e,t),this._blendTargets[0].setSize(e,t),this._blendTargets[1].setSize(e,t),this.reset())}dispose(){this._primaryTarget.dispose(),this._blendTargets[0].dispose(),this._blendTargets[1].dispose(),this._sobolTarget.dispose(),this._fsQuad.dispose(),this._blendQuad.dispose(),this._task=null}reset(){let{_renderer:e,_primaryTarget:t,_blendTargets:r}=this,s=e.getRenderTarget(),a=e.getClearAlpha();e.getClearColor(bi),e.setRenderTarget(t),e.setClearColor(0,0),e.clearColor(),e.setRenderTarget(r[0]),e.setClearColor(0,0),e.clearColor(),e.setRenderTarget(r[1]),e.setClearColor(0,0),e.clearColor(),e.setClearColor(bi,a),e.setRenderTarget(s),this._samples=0,this._task=null,this.stableNoise&&(this.material.seed=0)}update(){this._task||(this._task=vn.call(this)),this._task.next()}};import{PerspectiveCamera as xn,Vector3 as Si,MathUtils as Ti,Vector2 as yn,Matrix4 as bn,Vector4 as Tn}from"./three.module.js";function*wn(o){let{viewCount:e,_camera:t,_quiltUtility:r,_subframe:s}=this,a={subframe:s,projectionMatrix:t.projectionMatrix,offsetDirection:new Si};for(;;){for(let n=0;n<e;n++){r.near=this.camera.near,r.far=this.camera.far,r.getCameraViewInfo(n,a),a.offsetDirection.transformDirection(this.camera.matrixWorld),this.camera.matrixWorld.decompose(t.position,t.quaternion,t.scale),t.position.addScaledVector(a.offsetDirection,a.offset),t.updateMatrixWorld(),t.projectionMatrixInverse.copy(t.projectionMatrix).invert(),this._opacityFactor=Math.floor(this._samples+1)/Math.floor(this._quiltSamples+1);do{let i=this.camera;this.camera=t,o(),this.camera=i,yield}while(this._samples%1!==0);this._quiltSamples+=1/e}this._quiltSamples=Math.round(this._quiltSamples)}}var wr=class{constructor(){this.viewCount=48,this.quiltDimensions=new yn(8,6),this.viewCone=35*Ti.DEG2RAD,this.viewFoV=14*Ti.DEG2RAD,this.displayDistance=1,this.displayAspect=.75,this.near=.01,this.far=10}getCameraViewInfo(e,t={}){let{quiltDimensions:r,viewCone:s,displayDistance:a,viewCount:n,viewFoV:i,displayAspect:c,near:m,far:d}=this;t.subframe=t.subframe||new Tn,t.offsetDirection=t.offsetDirection||new Si,t.projectionMatrix=t.projectionMatrix||new bn;let u=Math.tan(.5*s)*a,h=u*2/(n-1),y=n===1?0:-u+h*e;t.offsetDirection.set(1,0,0),t.offset=y;let v=Math.tan(i*.5)*a,p=c*v,g=m/a;t.projectionMatrix.makePerspective(g*(-p-y),g*(p-y),g*v,g*-v,m,d);let f=e%r.x,x=Math.floor(e/r.x),T=1/r.x,b=1/r.y;return t.subframe.set(f*T,x*b,T,b),t}setFromDisplayView(e,t,r){this.displayAspect=t/r,this.displayDistance=e,this.viewFoV=2*Math.atan(.5*r/e)}},wi=class extends at{get samples(){return this._samples/this.viewCount}constructor(...e){super(...e),["quiltDimensions","viewCount","viewCone","viewFoV","displayDistance","displayAspect"].forEach(t=>{Object.defineProperty(this,t,{enumerable:!0,set:r=>{this._quiltUtility[t]=r},get:()=>this._quiltUtility[t]})}),this._quiltUtility=new wr,this._quiltSamples=0,this._camera=new xn,this._quiltTask=null}setFromDisplayView(...e){this._quiltUtility.setFromDisplayView(...e)}update(){this.alpha=!1,this._quiltTask||(this._quiltTask=wn.call(this,()=>{super.update()})),this._quiltTask.next()}reset(){super.reset(),this._quiltTask=null,this._quiltSamples=0}};import{BufferGeometry as oi,MeshBasicMaterial as Da,BufferAttribute as Ca,Mesh as Ba}from"./three.module.js";import{BufferAttribute as ca,Box3 as go,FrontSide as ho}from"./three.module.js";var Ai=Math.pow(2,-24),ct=Symbol("SKIP_GENERATION");import{BufferAttribute as Sn}from"./three.module.js";function Sr(o){return o.index?o.index.count:o.attributes.position.count}function Z(o){return Sr(o)/3}function Ar(o,e=ArrayBuffer){return o>65535?new Uint32Array(new e(4*o)):new Uint16Array(new e(2*o))}function Ii(o,e){if(!o.index){let t=o.attributes.position.count,r=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,s=Ar(t,r);o.setIndex(new Sn(s,1));for(let a=0;a<t;a++)s[a]=a}}function Ir(o){let e=Z(o),t=o.drawRange,r=t.start/3,s=(t.start+t.count)/3,a=Math.max(0,r),n=Math.min(e,s)-a;return[{offset:Math.floor(a),count:Math.floor(n)}]}function _r(o){if(!o.groups||!o.groups.length)return Ir(o);let e=[],t=new Set,r=o.drawRange,s=r.start/3,a=(r.start+r.count)/3;for(let i of o.groups){let c=i.start/3,m=(i.start+i.count)/3;t.add(Math.max(s,c)),t.add(Math.min(a,m))}let n=Array.from(t.values()).sort((i,c)=>i-c);for(let i=0;i<n.length-1;i++){let c=n[i],m=n[i+1];e.push({offset:Math.floor(c),count:Math.floor(m-c)})}return e}function _i(o){if(o.groups.length===0)return!1;let e=Z(o),t=_r(o).sort((a,n)=>a.offset-n.offset),r=t[t.length-1];r.count=Math.min(e-r.offset,r.count);let s=0;return t.forEach(({count:a})=>s+=a),e!==s}function lt(o,e,t,r,s){let a=1/0,n=1/0,i=1/0,c=-1/0,m=-1/0,d=-1/0,u=1/0,l=1/0,h=1/0,y=-1/0,v=-1/0,p=-1/0;for(let g=e*6,f=(e+t)*6;g<f;g+=6){let x=o[g+0],T=o[g+1],b=x-T,w=x+T;b<a&&(a=b),w>c&&(c=w),x<u&&(u=x),x>y&&(y=x);let S=o[g+2],I=o[g+3],A=S-I,R=S+I;A<n&&(n=A),R>m&&(m=R),S<l&&(l=S),S>v&&(v=S);let M=o[g+4],_=o[g+5],F=M-_,P=M+_;F<i&&(i=F),P>d&&(d=P),M<h&&(h=M),M>p&&(p=M)}r[0]=a,r[1]=n,r[2]=i,r[3]=c,r[4]=m,r[5]=d,s[0]=u,s[1]=l,s[2]=h,s[3]=y,s[4]=v,s[5]=p}function Ri(o,e=null,t=null,r=null){let s=o.attributes.position,a=o.index?o.index.array:null,n=Z(o),i=s.normalized,c;e===null?(c=new Float32Array(n*6*4),t=0,r=n):(c=e,t=t||0,r=r||n);let m=s.array,d=s.offset||0,u=3;s.isInterleavedBufferAttribute&&(u=s.data.stride);let l=["getX","getY","getZ"];for(let h=t;h<t+r;h++){let y=h*3,v=h*6,p=y+0,g=y+1,f=y+2;a&&(p=a[p],g=a[g],f=a[f]),i||(p=p*u+d,g=g*u+d,f=f*u+d);for(let x=0;x<3;x++){let T,b,w;i?(T=s[l[x]](p),b=s[l[x]](g),w=s[l[x]](f)):(T=m[p+x],b=m[g+x],w=m[f+x]);let S=T;b<S&&(S=b),w<S&&(S=w);let I=T;b>I&&(I=b),w>I&&(I=w);let A=(I-S)/2,R=x*2;c[v+R+0]=S+A,c[v+R+1]=A+(Math.abs(S)+A)*Ai}}return c}function E(o,e,t){return t.min.x=e[o],t.min.y=e[o+1],t.min.z=e[o+2],t.max.x=e[o+3],t.max.y=e[o+4],t.max.z=e[o+5],t}function Rr(o){let e=-1,t=-1/0;for(let r=0;r<3;r++){let s=o[r+3]-o[r];s>t&&(t=s,e=r)}return e}function Mr(o,e){e.set(o)}function Fr(o,e,t){let r,s;for(let a=0;a<3;a++){let n=a+3;r=o[a],s=e[a],t[a]=r<s?r:s,r=o[n],s=e[n],t[n]=r>s?r:s}}function ze(o,e,t){for(let r=0;r<3;r++){let s=e[o+2*r],a=e[o+2*r+1],n=s-a,i=s+a;n<t[r]&&(t[r]=n),i>t[r+3]&&(t[r+3]=i)}}function ve(o){let e=o[3]-o[0],t=o[4]-o[1],r=o[5]-o[2];return 2*(e*t+t*r+r*e)}var K=32,In=(o,e)=>o.candidate-e.candidate,ee=new Array(K).fill().map(()=>({count:0,bounds:new Float32Array(6),rightCacheBounds:new Float32Array(6),leftCacheBounds:new Float32Array(6),candidate:0})),ut=new Float32Array(6);function Di(o,e,t,r,s,a){let n=-1,i=0;if(a===0)n=Rr(e),n!==-1&&(i=(e[n]+e[n+3])/2);else if(a===1)n=Rr(o),n!==-1&&(i=_n(t,r,s,n));else if(a===2){let c=ve(o),m=1.25*s,d=r*6,u=(r+s)*6;for(let l=0;l<3;l++){let h=e[l],p=(e[l+3]-h)/K;if(s<K/4){let g=[...ee];g.length=s;let f=0;for(let T=d;T<u;T+=6,f++){let b=g[f];b.candidate=t[T+2*l],b.count=0;let{bounds:w,leftCacheBounds:S,rightCacheBounds:I}=b;for(let A=0;A<3;A++)I[A]=1/0,I[A+3]=-1/0,S[A]=1/0,S[A+3]=-1/0,w[A]=1/0,w[A+3]=-1/0;ze(T,t,w)}g.sort(In);let x=s;for(let T=0;T<x;T++){let b=g[T];for(;T+1<x&&g[T+1].candidate===b.candidate;)g.splice(T+1,1),x--}for(let T=d;T<u;T+=6){let b=t[T+2*l];for(let w=0;w<x;w++){let S=g[w];b>=S.candidate?ze(T,t,S.rightCacheBounds):(ze(T,t,S.leftCacheBounds),S.count++)}}for(let T=0;T<x;T++){let b=g[T],w=b.count,S=s-b.count,I=b.leftCacheBounds,A=b.rightCacheBounds,R=0;w!==0&&(R=ve(I)/c);let M=0;S!==0&&(M=ve(A)/c);let _=1+1.25*(R*w+M*S);_<m&&(n=l,m=_,i=b.candidate)}}else{for(let x=0;x<K;x++){let T=ee[x];T.count=0,T.candidate=h+p+x*p;let b=T.bounds;for(let w=0;w<3;w++)b[w]=1/0,b[w+3]=-1/0}for(let x=d;x<u;x+=6){let w=~~((t[x+2*l]-h)/p);w>=K&&(w=K-1);let S=ee[w];S.count++,ze(x,t,S.bounds)}let g=ee[K-1];Mr(g.bounds,g.rightCacheBounds);for(let x=K-2;x>=0;x--){let T=ee[x],b=ee[x+1];Fr(T.bounds,b.rightCacheBounds,T.rightCacheBounds)}let f=0;for(let x=0;x<K-1;x++){let T=ee[x],b=T.count,w=T.bounds,I=ee[x+1].rightCacheBounds;b!==0&&(f===0?Mr(w,ut):Fr(w,ut,ut)),f+=b;let A=0,R=0;f!==0&&(A=ve(ut)/c);let M=s-f;M!==0&&(R=ve(I)/c);let _=1+1.25*(A*f+R*M);_<m&&(n=l,m=_,i=T.candidate)}}}}else console.warn(`MeshBVH: Invalid build strategy value ${a} used.`);return{axis:n,pos:i}}function _n(o,e,t,r){let s=0;for(let a=e,n=e+t;a<n;a++)s+=o[a*6+r*2];return s/t}var xe=class{constructor(){this.boundingData=new Float32Array(6)}};function Ci(o,e,t,r,s,a){let n=r,i=r+s-1,c=a.pos,m=a.axis*2;for(;;){for(;n<=i&&t[n*6+m]<c;)n++;for(;n<=i&&t[i*6+m]>=c;)i--;if(n<i){for(let d=0;d<3;d++){let u=e[n*3+d];e[n*3+d]=e[i*3+d],e[i*3+d]=u}for(let d=0;d<6;d++){let u=t[n*6+d];t[n*6+d]=t[i*6+d],t[i*6+d]=u}n++,i--}else return n}}function Bi(o,e,t,r,s,a){let n=r,i=r+s-1,c=a.pos,m=a.axis*2;for(;;){for(;n<=i&&t[n*6+m]<c;)n++;for(;n<=i&&t[i*6+m]>=c;)i--;if(n<i){let d=o[n];o[n]=o[i],o[i]=d;for(let u=0;u<6;u++){let l=t[n*6+u];t[n*6+u]=t[i*6+u],t[i*6+u]=l}n++,i--}else return n}}function N(o,e){return e[o+15]===65535}function z(o,e){return e[o+6]}function O(o,e){return e[o+14]}function V(o){return o+8}function H(o,e){return e[o+6]}function ye(o,e){return e[o+7]}var Ei,Oe,ft,Li,Rn=Math.pow(2,32);function mt(o){return"count"in o?1:1+mt(o.left)+mt(o.right)}function Ni(o,e,t){return Ei=new Float32Array(t),Oe=new Uint32Array(t),ft=new Uint16Array(t),Li=new Uint8Array(t),Pr(o,e)}function Pr(o,e){let t=o/4,r=o/2,s="count"in e,a=e.boundingData;for(let n=0;n<6;n++)Ei[t+n]=a[n];if(s)if(e.buffer){let n=e.buffer;Li.set(new Uint8Array(n),o);for(let i=o,c=o+n.byteLength;i<c;i+=32){let m=i/2;N(m,ft)||(Oe[i/4+6]+=t)}return o+n.byteLength}else{let n=e.offset,i=e.count;return Oe[t+6]=n,ft[r+14]=i,ft[r+15]=65535,o+32}else{let n=e.left,i=e.right,c=e.splitAxis,m;if(m=Pr(o+32,n),m/4>Rn)throw new Error("MeshBVH: Cannot store child pointer greater than 32 bits.");return Oe[t+6]=m/4,m=Pr(m,i),Oe[t+7]=c,m}}function Mn(o,e){let t=(o.index?o.index.count:o.attributes.position.count)/3,r=t>2**16,s=r?4:2,a=e?new SharedArrayBuffer(t*s):new ArrayBuffer(t*s),n=r?new Uint32Array(a):new Uint16Array(a);for(let i=0,c=n.length;i<c;i++)n[i]=i;return n}function Fn(o,e,t,r,s){let{maxDepth:a,verbose:n,maxLeafTris:i,strategy:c,onProgress:m,indirect:d}=s,u=o._indirectBuffer,l=o.geometry,h=l.index?l.index.array:null,y=d?Bi:Ci,v=Z(l),p=new Float32Array(6),g=!1,f=new xe;return lt(e,t,r,f.boundingData,p),T(f,t,r,p),f;function x(b){m&&m(b/v)}function T(b,w,S,I=null,A=0){if(!g&&A>=a&&(g=!0,n&&(console.warn(`MeshBVH: Max depth of ${a} reached when generating BVH. Consider increasing maxDepth.`),console.warn(l))),S<=i||A>=a)return x(w+S),b.offset=w,b.count=S,b;let R=Di(b.boundingData,I,e,w,S,c);if(R.axis===-1)return x(w+S),b.offset=w,b.count=S,b;let M=y(u,h,e,w,S,R);if(M===w||M===w+S)x(w+S),b.offset=w,b.count=S;else{b.splitAxis=R.axis;let _=new xe,F=w,P=M-w;b.left=_,lt(e,F,P,_.boundingData,p),T(_,F,P,p,A+1);let D=new xe,B=M,j=S-P;b.right=D,lt(e,B,j,D.boundingData,p),T(D,B,j,p,A+1)}return b}}function zi(o,e){let t=o.geometry;e.indirect&&(o._indirectBuffer=Mn(t,e.useSharedArrayBuffer),_i(t)&&!e.verbose&&console.warn('MeshBVH: Provided geometry contains groups that do not fully span the vertex contents while using the "indirect" option. BVH may incorrectly report intersections on unrendered portions of the geometry.')),o._indirectBuffer||Ii(t,e);let r=e.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer,s=Ri(t),a=e.indirect?Ir(t):_r(t);o._roots=a.map(n=>{let i=Fn(o,s,n.offset,n.count,e),c=mt(i),m=new r(32*c);return Ni(0,i,m),m})}import{Vector3 as re,Matrix4 as ki,Line3 as Hi}from"./three.module.js";import{Vector3 as Pn}from"./three.module.js";var Y=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(e,t){let r=1/0,s=-1/0;for(let a=0,n=e.length;a<n;a++){let c=e[a][t];r=c<r?c:r,s=c>s?c:s}this.min=r,this.max=s}setFromPoints(e,t){let r=1/0,s=-1/0;for(let a=0,n=t.length;a<n;a++){let i=t[a],c=e.dot(i);r=c<r?c:r,s=c>s?c:s}this.min=r,this.max=s}isSeparated(e){return this.min>e.max||e.min>this.max}};Y.prototype.setFromBox=(function(){let o=new Pn;return function(t,r){let s=r.min,a=r.max,n=1/0,i=-1/0;for(let c=0;c<=1;c++)for(let m=0;m<=1;m++)for(let d=0;d<=1;d++){o.x=s.x*c+a.x*(1-c),o.y=s.y*m+a.y*(1-m),o.z=s.z*d+a.z*(1-d);let u=t.dot(o);n=Math.min(u,n),i=Math.max(u,i)}this.min=n,this.max=i}})();var Jl=(function(){let o=new Y;return function(t,r){let s=t.points,a=t.satAxes,n=t.satBounds,i=r.points,c=r.satAxes,m=r.satBounds;for(let d=0;d<3;d++){let u=n[d],l=a[d];if(o.setFromPoints(l,i),u.isSeparated(o))return!1}for(let d=0;d<3;d++){let u=m[d],l=c[d];if(o.setFromPoints(l,s),u.isSeparated(o))return!1}}})();import{Triangle as Ln,Vector3 as X,Line3 as be,Sphere as Nn,Plane as zn}from"./three.module.js";import{Vector3 as le,Vector2 as Dn,Plane as Cn,Line3 as Bn}from"./three.module.js";var En=(function(){let o=new le,e=new le,t=new le;return function(s,a,n){let i=s.start,c=o,m=a.start,d=e;t.subVectors(i,m),o.subVectors(s.end,s.start),e.subVectors(a.end,a.start);let u=t.dot(d),l=d.dot(c),h=d.dot(d),y=t.dot(c),p=c.dot(c)*h-l*l,g,f;p!==0?g=(u*l-y*h)/p:g=0,f=(u+g*l)/h,n.x=g,n.y=f}})(),ke=(function(){let o=new Dn,e=new le,t=new le;return function(s,a,n,i){En(s,a,o);let c=o.x,m=o.y;if(c>=0&&c<=1&&m>=0&&m<=1){s.at(c,n),a.at(m,i);return}else if(c>=0&&c<=1){m<0?a.at(0,i):a.at(1,i),s.closestPointToPoint(i,!0,n);return}else if(m>=0&&m<=1){c<0?s.at(0,n):s.at(1,n),a.closestPointToPoint(n,!0,i);return}else{let d;c<0?d=s.start:d=s.end;let u;m<0?u=a.start:u=a.end;let l=e,h=t;if(s.closestPointToPoint(u,!0,e),a.closestPointToPoint(d,!0,t),l.distanceToSquared(u)<=h.distanceToSquared(d)){n.copy(l),i.copy(u);return}else{n.copy(d),i.copy(h);return}}}})(),Oi=(function(){let o=new le,e=new le,t=new Cn,r=new Bn;return function(a,n){let{radius:i,center:c}=a,{a:m,b:d,c:u}=n;if(r.start=m,r.end=d,r.closestPointToPoint(c,!0,o).distanceTo(c)<=i||(r.start=m,r.end=u,r.closestPointToPoint(c,!0,o).distanceTo(c)<=i)||(r.start=d,r.end=u,r.closestPointToPoint(c,!0,o).distanceTo(c)<=i))return!0;let v=n.getPlane(t);if(Math.abs(v.distanceToPoint(c))<=i){let g=v.projectPoint(c,e);if(n.containsPoint(g))return!0}return!1}})();var On=1e-15;function Dr(o){return Math.abs(o)<On}var G=class extends Ln{constructor(...e){super(...e),this.isExtendedTriangle=!0,this.satAxes=new Array(4).fill().map(()=>new X),this.satBounds=new Array(4).fill().map(()=>new Y),this.points=[this.a,this.b,this.c],this.sphere=new Nn,this.plane=new zn,this.needsUpdate=!0}intersectsSphere(e){return Oi(e,this)}update(){let e=this.a,t=this.b,r=this.c,s=this.points,a=this.satAxes,n=this.satBounds,i=a[0],c=n[0];this.getNormal(i),c.setFromPoints(i,s);let m=a[1],d=n[1];m.subVectors(e,t),d.setFromPoints(m,s);let u=a[2],l=n[2];u.subVectors(t,r),l.setFromPoints(u,s);let h=a[3],y=n[3];h.subVectors(r,e),y.setFromPoints(h,s),this.sphere.setFromPoints(this.points),this.plane.setFromNormalAndCoplanarPoint(i,e),this.needsUpdate=!1}};G.prototype.closestPointToSegment=(function(){let o=new X,e=new X,t=new be;return function(s,a=null,n=null){let{start:i,end:c}=s,m=this.points,d,u=1/0;for(let l=0;l<3;l++){let h=(l+1)%3;t.start.copy(m[l]),t.end.copy(m[h]),ke(t,s,o,e),d=o.distanceToSquared(e),d<u&&(u=d,a&&a.copy(o),n&&n.copy(e))}return this.closestPointToPoint(i,o),d=i.distanceToSquared(o),d<u&&(u=d,a&&a.copy(o),n&&n.copy(i)),this.closestPointToPoint(c,o),d=c.distanceToSquared(o),d<u&&(u=d,a&&a.copy(o),n&&n.copy(c)),Math.sqrt(u)}})();G.prototype.intersectsTriangle=(function(){let o=new G,e=new Array(3),t=new Array(3),r=new Y,s=new Y,a=new X,n=new X,i=new X,c=new X,m=new X,d=new be,u=new be,l=new be,h=new X;function y(v,p,g){let f=v.points,x=0,T=-1;for(let b=0;b<3;b++){let{start:w,end:S}=d;w.copy(f[b]),S.copy(f[(b+1)%3]),d.delta(n);let I=Dr(p.distanceToPoint(w));if(Dr(p.normal.dot(n))&&I){g.copy(d),x=2;break}let A=p.intersectLine(d,h);if(!A&&I&&h.copy(w),(A||I)&&!Dr(h.distanceTo(S))){if(x<=1)(x===1?g.start:g.end).copy(h),I&&(T=x);else if(x>=2){(T===1?g.start:g.end).copy(h),x=2;break}if(x++,x===2&&T===-1)break}}return x}return function(p,g=null,f=!1){this.needsUpdate&&this.update(),p.isExtendedTriangle?p.needsUpdate&&p.update():(o.copy(p),o.update(),p=o);let x=this.plane,T=p.plane;if(Math.abs(x.normal.dot(T.normal))>1-1e-10){let b=this.satBounds,w=this.satAxes;t[0]=p.a,t[1]=p.b,t[2]=p.c;for(let A=0;A<4;A++){let R=b[A],M=w[A];if(r.setFromPoints(M,t),R.isSeparated(r))return!1}let S=p.satBounds,I=p.satAxes;e[0]=this.a,e[1]=this.b,e[2]=this.c;for(let A=0;A<4;A++){let R=S[A],M=I[A];if(r.setFromPoints(M,e),R.isSeparated(r))return!1}for(let A=0;A<4;A++){let R=w[A];for(let M=0;M<4;M++){let _=I[M];if(a.crossVectors(R,_),r.setFromPoints(a,e),s.setFromPoints(a,t),r.isSeparated(s))return!1}}return g&&(f||console.warn("ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0."),g.start.set(0,0,0),g.end.set(0,0,0)),!0}else{let b=y(this,T,u);if(b===1&&p.containsPoint(u.end))return g&&(g.start.copy(u.end),g.end.copy(u.end)),!0;if(b!==2)return!1;let w=y(p,x,l);if(w===1&&this.containsPoint(l.end))return g&&(g.start.copy(l.end),g.end.copy(l.end)),!0;if(w!==2)return!1;if(u.delta(i),l.delta(c),i.dot(c)<0){let F=l.start;l.start=l.end,l.end=F}let S=u.start.dot(i),I=u.end.dot(i),A=l.start.dot(i),R=l.end.dot(i),M=I<A,_=S<R;return S!==R&&A!==I&&M===_?!1:(g&&(m.subVectors(u.start,l.start),m.dot(i)>0?g.start.copy(u.start):g.start.copy(l.start),m.subVectors(u.end,l.end),m.dot(i)<0?g.end.copy(u.end):g.end.copy(l.end)),!0)}}})();G.prototype.distanceToPoint=(function(){let o=new X;return function(t){return this.closestPointToPoint(t,o),t.distanceTo(o)}})();G.prototype.distanceToTriangle=(function(){let o=new X,e=new X,t=["a","b","c"],r=new be,s=new be;return function(n,i=null,c=null){let m=i||c?r:null;if(this.intersectsTriangle(n,m))return(i||c)&&(i&&m.getCenter(i),c&&m.getCenter(c)),0;let d=1/0;for(let u=0;u<3;u++){let l,h=t[u],y=n[h];this.closestPointToPoint(y,o),l=y.distanceToSquared(o),l<d&&(d=l,i&&i.copy(o),c&&c.copy(y));let v=this[h];n.closestPointToPoint(v,o),l=v.distanceToSquared(o),l<d&&(d=l,i&&i.copy(v),c&&c.copy(o))}for(let u=0;u<3;u++){let l=t[u],h=t[(u+1)%3];r.set(this[l],this[h]);for(let y=0;y<3;y++){let v=t[y],p=t[(y+1)%3];s.set(n[v],n[p]),ke(r,s,o,e);let g=o.distanceToSquared(e);g<d&&(d=g,i&&i.copy(o),c&&c.copy(e))}}return Math.sqrt(d)}})();var k=class{constructor(e,t,r){this.isOrientedBox=!0,this.min=new re,this.max=new re,this.matrix=new ki,this.invMatrix=new ki,this.points=new Array(8).fill().map(()=>new re),this.satAxes=new Array(3).fill().map(()=>new re),this.satBounds=new Array(3).fill().map(()=>new Y),this.alignedSatBounds=new Array(3).fill().map(()=>new Y),this.needsUpdate=!1,e&&this.min.copy(e),t&&this.max.copy(t),r&&this.matrix.copy(r)}set(e,t,r){this.min.copy(e),this.max.copy(t),this.matrix.copy(r),this.needsUpdate=!0}copy(e){this.min.copy(e.min),this.max.copy(e.max),this.matrix.copy(e.matrix),this.needsUpdate=!0}};k.prototype.update=(function(){return function(){let e=this.matrix,t=this.min,r=this.max,s=this.points;for(let m=0;m<=1;m++)for(let d=0;d<=1;d++)for(let u=0;u<=1;u++){let l=1*m|2*d|4*u,h=s[l];h.x=m?r.x:t.x,h.y=d?r.y:t.y,h.z=u?r.z:t.z,h.applyMatrix4(e)}let a=this.satBounds,n=this.satAxes,i=s[0];for(let m=0;m<3;m++){let d=n[m],u=a[m],l=1<<m,h=s[l];d.subVectors(i,h),u.setFromPoints(d,s)}let c=this.alignedSatBounds;c[0].setFromPointsField(s,"x"),c[1].setFromPointsField(s,"y"),c[2].setFromPointsField(s,"z"),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1}})();k.prototype.intersectsBox=(function(){let o=new Y;return function(t){this.needsUpdate&&this.update();let r=t.min,s=t.max,a=this.satBounds,n=this.satAxes,i=this.alignedSatBounds;if(o.min=r.x,o.max=s.x,i[0].isSeparated(o)||(o.min=r.y,o.max=s.y,i[1].isSeparated(o))||(o.min=r.z,o.max=s.z,i[2].isSeparated(o)))return!1;for(let c=0;c<3;c++){let m=n[c],d=a[c];if(o.setFromBox(m,t),d.isSeparated(o))return!1}return!0}})();k.prototype.intersectsTriangle=(function(){let o=new G,e=new Array(3),t=new Y,r=new Y,s=new re;return function(n){this.needsUpdate&&this.update(),n.isExtendedTriangle?n.needsUpdate&&n.update():(o.copy(n),o.update(),n=o);let i=this.satBounds,c=this.satAxes;e[0]=n.a,e[1]=n.b,e[2]=n.c;for(let l=0;l<3;l++){let h=i[l],y=c[l];if(t.setFromPoints(y,e),h.isSeparated(t))return!1}let m=n.satBounds,d=n.satAxes,u=this.points;for(let l=0;l<3;l++){let h=m[l],y=d[l];if(t.setFromPoints(y,u),h.isSeparated(t))return!1}for(let l=0;l<3;l++){let h=c[l];for(let y=0;y<4;y++){let v=d[y];if(s.crossVectors(h,v),t.setFromPoints(s,e),r.setFromPoints(s,u),t.isSeparated(r))return!1}}return!0}})();k.prototype.closestPointToPoint=(function(){return function(e,t){return this.needsUpdate&&this.update(),t.copy(e).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),t}})();k.prototype.distanceToPoint=(function(){let o=new re;return function(t){return this.closestPointToPoint(t,o),t.distanceTo(o)}})();k.prototype.distanceToBox=(function(){let o=["x","y","z"],e=new Array(12).fill().map(()=>new Hi),t=new Array(12).fill().map(()=>new Hi),r=new re,s=new re;return function(n,i=0,c=null,m=null){if(this.needsUpdate&&this.update(),this.intersectsBox(n))return(c||m)&&(n.getCenter(s),this.closestPointToPoint(s,r),n.closestPointToPoint(r,s),c&&c.copy(r),m&&m.copy(s)),0;let d=i*i,u=n.min,l=n.max,h=this.points,y=1/0;for(let p=0;p<8;p++){let g=h[p];s.copy(g).clamp(u,l);let f=g.distanceToSquared(s);if(f<y&&(y=f,c&&c.copy(g),m&&m.copy(s),f<d))return Math.sqrt(f)}let v=0;for(let p=0;p<3;p++)for(let g=0;g<=1;g++)for(let f=0;f<=1;f++){let x=(p+1)%3,T=(p+2)%3,b=g<<x|f<<T,w=1<<p|g<<x|f<<T,S=h[b],I=h[w];e[v].set(S,I);let R=o[p],M=o[x],_=o[T],F=t[v],P=F.start,D=F.end;P[R]=u[R],P[M]=g?u[M]:l[M],P[_]=f?u[_]:l[M],D[R]=l[R],D[M]=g?u[M]:l[M],D[_]=f?u[_]:l[M],v++}for(let p=0;p<=1;p++)for(let g=0;g<=1;g++)for(let f=0;f<=1;f++){s.x=p?l.x:u.x,s.y=g?l.y:u.y,s.z=f?l.z:u.z,this.closestPointToPoint(s,r);let x=s.distanceToSquared(r);if(x<y&&(y=x,c&&c.copy(r),m&&m.copy(s),x<d))return Math.sqrt(x)}for(let p=0;p<12;p++){let g=e[p];for(let f=0;f<12;f++){let x=t[f];ke(g,x,r,s);let T=r.distanceToSquared(s);if(T<y&&(y=T,c&&c.copy(r),m&&m.copy(s),T<d))return Math.sqrt(T)}}return Math.sqrt(y)}})();var ie=class{constructor(e){this._getNewPrimitive=e,this._primitives=[]}getPrimitive(){let e=this._primitives;return e.length===0?this._getNewPrimitive():e.pop()}releasePrimitive(e){this._primitives.push(e)}};var Cr=class extends ie{constructor(){super(()=>new G)}},q=new Cr;import{Box3 as Hn}from"./three.module.js";var Br=class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let e=[],t=null;this.setBuffer=r=>{t&&e.push(t),t=r,this.float32Array=new Float32Array(r),this.uint16Array=new Uint16Array(r),this.uint32Array=new Uint32Array(r)},this.clearBuffer=()=>{t=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,e.length!==0&&this.setBuffer(e.pop())}}},C=new Br;var oe,we,Te=[],ht=new ie(()=>new Hn);function Ui(o,e,t,r,s,a){oe=ht.getPrimitive(),we=ht.getPrimitive(),Te.push(oe,we),C.setBuffer(o._roots[e]);let n=Er(0,o.geometry,t,r,s,a);C.clearBuffer(),ht.releasePrimitive(oe),ht.releasePrimitive(we),Te.pop(),Te.pop();let i=Te.length;return i>0&&(we=Te[i-1],oe=Te[i-2]),n}function Er(o,e,t,r,s=null,a=0,n=0){let{float32Array:i,uint16Array:c,uint32Array:m}=C,d=o*2;if(N(d,c)){let l=z(o,m),h=O(d,c);return E(o,i,oe),r(l,h,!1,n,a+o,oe)}else{let R=function(_){let{uint16Array:F,uint32Array:P}=C,D=_*2;for(;!N(D,F);)_=V(_),D=_*2;return z(_,P)},M=function(_){let{uint16Array:F,uint32Array:P}=C,D=_*2;for(;!N(D,F);)_=H(_,P),D=_*2;return z(_,P)+O(D,F)},l=V(o),h=H(o,m),y=l,v=h,p,g,f,x;if(s&&(f=oe,x=we,E(y,i,f),E(v,i,x),p=s(f),g=s(x),g<p)){y=h,v=l;let _=p;p=g,g=_,f=x}f||(f=oe,E(y,i,f));let T=N(y*2,c),b=t(f,T,p,n+1,a+y),w;if(b===2){let _=R(y),P=M(y)-_;w=r(_,P,!0,n+1,a+y,f)}else w=b&&Er(y,e,t,r,s,a,n+1);if(w)return!0;x=we,E(v,i,x);let S=N(v*2,c),I=t(x,S,g,n+1,a+v),A;if(I===2){let _=R(v),P=M(v)-_;A=r(_,P,!0,n+1,a+v,x)}else A=I&&Er(v,e,t,r,s,a,n+1);return!!A}}import{Vector3 as Vi}from"./three.module.js";var He=new Vi,Lr=new Vi;function Gi(o,e,t={},r=0,s=1/0){let a=r*r,n=s*s,i=1/0,c=null;if(o.shapecast({boundsTraverseOrder:d=>(He.copy(e).clamp(d.min,d.max),He.distanceToSquared(e)),intersectsBounds:(d,u,l)=>l<i&&l<n,intersectsTriangle:(d,u)=>{d.closestPointToPoint(e,He);let l=e.distanceToSquared(He);return l<i&&(Lr.copy(He),i=l,c=u),l<a}}),i===1/0)return null;let m=Math.sqrt(i);return t.point?t.point.copy(Lr):t.point=Lr.clone(),t.distance=m,t.faceIndex=c,t}import{Vector3 as J,Vector2 as Ue,Triangle as gt,DoubleSide as Un,BackSide as Vn}from"./three.module.js";var Se=new J,Ae=new J,Ie=new J,vt=new Ue,xt=new Ue,yt=new Ue,Wi=new J,qi=new J,Yi=new J,bt=new J;function Gn(o,e,t,r,s,a,n,i){let c;if(a===Vn?c=o.intersectTriangle(r,t,e,!0,s):c=o.intersectTriangle(e,t,r,a!==Un,s),c===null)return null;let m=o.origin.distanceTo(s);return m<n||m>i?null:{distance:m,point:s.clone()}}function Wn(o,e,t,r,s,a,n,i,c,m,d){Se.fromBufferAttribute(e,a),Ae.fromBufferAttribute(e,n),Ie.fromBufferAttribute(e,i);let u=Gn(o,Se,Ae,Ie,bt,c,m,d);if(u){r&&(vt.fromBufferAttribute(r,a),xt.fromBufferAttribute(r,n),yt.fromBufferAttribute(r,i),u.uv=gt.getInterpolation(bt,Se,Ae,Ie,vt,xt,yt,new Ue)),s&&(vt.fromBufferAttribute(s,a),xt.fromBufferAttribute(s,n),yt.fromBufferAttribute(s,i),u.uv1=gt.getInterpolation(bt,Se,Ae,Ie,vt,xt,yt,new Ue)),t&&(Wi.fromBufferAttribute(t,a),qi.fromBufferAttribute(t,n),Yi.fromBufferAttribute(t,i),u.normal=gt.getInterpolation(bt,Se,Ae,Ie,Wi,qi,Yi,new J),u.normal.dot(o.direction)>0&&u.normal.multiplyScalar(-1));let l={a,b:n,c:i,normal:new J,materialIndex:0};gt.getNormal(Se,Ae,Ie,l.normal),u.face=l,u.faceIndex=a}return u}function _e(o,e,t,r,s,a,n){let i=r*3,c=i+0,m=i+1,d=i+2,u=o.index;o.index&&(c=u.getX(c),m=u.getX(m),d=u.getX(d));let{position:l,normal:h,uv:y,uv1:v}=o.attributes,p=Wn(t,l,h,y,v,c,m,d,e,a,n);return p?(p.faceIndex=r,s&&s.push(p),p):null}import{Vector2 as Mu,Vector3 as Fu,Triangle as Pu}from"./three.module.js";function L(o,e,t,r){let s=o.a,a=o.b,n=o.c,i=e,c=e+1,m=e+2;t&&(i=t.getX(i),c=t.getX(c),m=t.getX(m)),s.x=r.getX(i),s.y=r.getY(i),s.z=r.getZ(i),a.x=r.getX(c),a.y=r.getY(c),a.z=r.getZ(c),n.x=r.getX(m),n.y=r.getY(m),n.z=r.getZ(m)}function ji(o,e,t,r,s,a,n,i){let{geometry:c,_indirectBuffer:m}=o;for(let d=r,u=r+s;d<u;d++)_e(c,e,t,d,a,n,i)}function Xi(o,e,t,r,s,a,n){let{geometry:i,_indirectBuffer:c}=o,m=1/0,d=null;for(let u=r,l=r+s;u<l;u++){let h;h=_e(i,e,t,u,null,a,n),h&&h.distance<m&&(d=h,m=h.distance)}return d}function $i(o,e,t,r,s,a,n){let{geometry:i}=t,{index:c}=i,m=i.attributes.position;for(let d=o,u=e+o;d<u;d++){let l;if(l=d,L(n,l*3,c,m),n.needsUpdate=!0,r(n,l,s,a))return!0}return!1}function Qi(o,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=o.geometry,r=t.index?t.index.array:null,s=t.attributes.position,a,n,i,c,m=0,d=o._roots;for(let l=0,h=d.length;l<h;l++)a=d[l],n=new Uint32Array(a),i=new Uint16Array(a),c=new Float32Array(a),u(0,m),m+=a.byteLength;function u(l,h,y=!1){let v=l*2;if(i[v+15]===65535){let g=n[l+6],f=i[v+14],x=1/0,T=1/0,b=1/0,w=-1/0,S=-1/0,I=-1/0;for(let A=3*g,R=3*(g+f);A<R;A++){let M=r[A],_=s.getX(M),F=s.getY(M),P=s.getZ(M);_<x&&(x=_),_>w&&(w=_),F<T&&(T=F),F>S&&(S=F),P<b&&(b=P),P>I&&(I=P)}return c[l+0]!==x||c[l+1]!==T||c[l+2]!==b||c[l+3]!==w||c[l+4]!==S||c[l+5]!==I?(c[l+0]=x,c[l+1]=T,c[l+2]=b,c[l+3]=w,c[l+4]=S,c[l+5]=I,!0):!1}else{let g=l+8,f=n[l+6],x=g+h,T=f+h,b=y,w=!1,S=!1;e?b||(w=e.has(x),S=e.has(T),b=!w&&!S):(w=!0,S=!0);let I=b||w,A=b||S,R=!1;I&&(R=u(g,h,b));let M=!1;A&&(M=u(f,h,b));let _=R||M;if(_)for(let F=0;F<3;F++){let P=g+F,D=f+F,B=c[P],j=c[P+3],ae=c[D],ce=c[D+3];c[l+F]=B<ae?B:ae,c[l+F+3]=j>ce?j:ce}return _}}}function $(o,e,t,r,s){let a,n,i,c,m,d,u=1/t.direction.x,l=1/t.direction.y,h=1/t.direction.z,y=t.origin.x,v=t.origin.y,p=t.origin.z,g=e[o],f=e[o+3],x=e[o+1],T=e[o+3+1],b=e[o+2],w=e[o+3+2];return u>=0?(a=(g-y)*u,n=(f-y)*u):(a=(f-y)*u,n=(g-y)*u),l>=0?(i=(x-v)*l,c=(T-v)*l):(i=(T-v)*l,c=(x-v)*l),a>c||i>n||((i>a||isNaN(a))&&(a=i),(c<n||isNaN(n))&&(n=c),h>=0?(m=(b-p)*h,d=(w-p)*h):(m=(w-p)*h,d=(b-p)*h),a>d||m>n)?!1:((m>a||a!==a)&&(a=m),(d<n||n!==n)&&(n=d),a<=s&&n>=r)}function Zi(o,e,t,r,s,a,n,i){let{geometry:c,_indirectBuffer:m}=o;for(let d=r,u=r+s;d<u;d++){let l=m?m[d]:d;_e(c,e,t,l,a,n,i)}}function Ki(o,e,t,r,s,a,n){let{geometry:i,_indirectBuffer:c}=o,m=1/0,d=null;for(let u=r,l=r+s;u<l;u++){let h;h=_e(i,e,t,c?c[u]:u,null,a,n),h&&h.distance<m&&(d=h,m=h.distance)}return d}function Ji(o,e,t,r,s,a,n){let{geometry:i}=t,{index:c}=i,m=i.attributes.position;for(let d=o,u=e+o;d<u;d++){let l;if(l=t.resolveTriangleIndex(d),L(n,l*3,c,m),n.needsUpdate=!0,r(n,l,s,a))return!0}return!1}function eo(o,e,t,r,s,a,n){C.setBuffer(o._roots[e]),Nr(0,o,t,r,s,a,n),C.clearBuffer()}function Nr(o,e,t,r,s,a,n){let{float32Array:i,uint16Array:c,uint32Array:m}=C,d=o*2;if(N(d,c)){let l=z(o,m),h=O(d,c);ji(e,t,r,l,h,s,a,n)}else{let l=V(o);$(l,i,r,a,n)&&Nr(l,e,t,r,s,a,n);let h=H(o,m);$(h,i,r,a,n)&&Nr(h,e,t,r,s,a,n)}}var qn=["x","y","z"];function to(o,e,t,r,s,a){C.setBuffer(o._roots[e]);let n=zr(0,o,t,r,s,a);return C.clearBuffer(),n}function zr(o,e,t,r,s,a){let{float32Array:n,uint16Array:i,uint32Array:c}=C,m=o*2;if(N(m,i)){let u=z(o,c),l=O(m,i);return Xi(e,t,r,u,l,s,a)}else{let u=ye(o,c),l=qn[u],y=r.direction[l]>=0,v,p;y?(v=V(o),p=H(o,c)):(v=H(o,c),p=V(o));let f=$(v,n,r,s,a)?zr(v,e,t,r,s,a):null;if(f){let b=f.point[l];if(y?b<=n[p+u]:b>=n[p+u+3])return f}let T=$(p,n,r,s,a)?zr(p,e,t,r,s,a):null;return f&&T?f.distance<=T.distance?f:T:f||T||null}}import{Box3 as Yn,Matrix4 as jn}from"./three.module.js";var Tt=new Yn,Re=new G,Me=new G,Ve=new jn,ro=new k,wt=new k;function io(o,e,t,r){C.setBuffer(o._roots[e]);let s=Or(0,o,t,r);return C.clearBuffer(),s}function Or(o,e,t,r,s=null){let{float32Array:a,uint16Array:n,uint32Array:i}=C,c=o*2;if(s===null&&(t.boundingBox||t.computeBoundingBox(),ro.set(t.boundingBox.min,t.boundingBox.max,r),s=ro),N(c,n)){let d=e.geometry,u=d.index,l=d.attributes.position,h=t.index,y=t.attributes.position,v=z(o,i),p=O(c,n);if(Ve.copy(r).invert(),t.boundsTree)return E(o,a,wt),wt.matrix.copy(Ve),wt.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:f=>wt.intersectsBox(f),intersectsTriangle:f=>{f.a.applyMatrix4(r),f.b.applyMatrix4(r),f.c.applyMatrix4(r),f.needsUpdate=!0;for(let x=v*3,T=(p+v)*3;x<T;x+=3)if(L(Me,x,u,l),Me.needsUpdate=!0,f.intersectsTriangle(Me))return!0;return!1}});for(let g=v*3,f=(p+v)*3;g<f;g+=3){L(Re,g,u,l),Re.a.applyMatrix4(Ve),Re.b.applyMatrix4(Ve),Re.c.applyMatrix4(Ve),Re.needsUpdate=!0;for(let x=0,T=h.count;x<T;x+=3)if(L(Me,x,h,y),Me.needsUpdate=!0,Re.intersectsTriangle(Me))return!0}}else{let d=o+8,u=i[o+6];return E(d,a,Tt),!!(s.intersectsBox(Tt)&&Or(d,e,t,r,s)||(E(u,a,Tt),s.intersectsBox(Tt)&&Or(u,e,t,r,s)))}}import{Matrix4 as Xn,Vector3 as At}from"./three.module.js";var St=new Xn,kr=new k,Ge=new k,$n=new At,Qn=new At,Zn=new At,Kn=new At;function oo(o,e,t,r={},s={},a=0,n=1/0){e.boundingBox||e.computeBoundingBox(),kr.set(e.boundingBox.min,e.boundingBox.max,t),kr.needsUpdate=!0;let i=o.geometry,c=i.attributes.position,m=i.index,d=e.attributes.position,u=e.index,l=q.getPrimitive(),h=q.getPrimitive(),y=$n,v=Qn,p=null,g=null;s&&(p=Zn,g=Kn);let f=1/0,x=null,T=null;return St.copy(t).invert(),Ge.matrix.copy(St),o.shapecast({boundsTraverseOrder:b=>kr.distanceToBox(b),intersectsBounds:(b,w,S)=>S<f&&S<n?(w&&(Ge.min.copy(b.min),Ge.max.copy(b.max),Ge.needsUpdate=!0),!0):!1,intersectsRange:(b,w)=>{if(e.boundsTree)return e.boundsTree.shapecast({boundsTraverseOrder:I=>Ge.distanceToBox(I),intersectsBounds:(I,A,R)=>R<f&&R<n,intersectsRange:(I,A)=>{for(let R=I,M=I+A;R<M;R++){L(h,3*R,u,d),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let _=b,F=b+w;_<F;_++){L(l,3*_,m,c),l.needsUpdate=!0;let P=l.distanceToTriangle(h,y,p);if(P<f&&(v.copy(y),g&&g.copy(p),f=P,x=_,T=R),P<a)return!0}}}});{let S=Z(e);for(let I=0,A=S;I<A;I++){L(h,3*I,u,d),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let R=b,M=b+w;R<M;R++){L(l,3*R,m,c),l.needsUpdate=!0;let _=l.distanceToTriangle(h,y,p);if(_<f&&(v.copy(y),g&&g.copy(p),f=_,x=R,T=I),_<a)return!0}}}}}),q.releasePrimitive(l),q.releasePrimitive(h),f===1/0?null:(r.point?r.point.copy(v):r.point=v.clone(),r.distance=f,r.faceIndex=x,s&&(s.point?s.point.copy(g):s.point=g.clone(),s.point.applyMatrix4(St),v.applyMatrix4(St),s.distance=v.sub(s.point).length(),s.faceIndex=T),r)}function so(o,e=null){e&&Array.isArray(e)&&(e=new Set(e));let t=o.geometry,r=t.index?t.index.array:null,s=t.attributes.position,a,n,i,c,m=0,d=o._roots;for(let l=0,h=d.length;l<h;l++)a=d[l],n=new Uint32Array(a),i=new Uint16Array(a),c=new Float32Array(a),u(0,m),m+=a.byteLength;function u(l,h,y=!1){let v=l*2;if(i[v+15]===65535){let g=n[l+6],f=i[v+14],x=1/0,T=1/0,b=1/0,w=-1/0,S=-1/0,I=-1/0;for(let A=g,R=g+f;A<R;A++){let M=3*o.resolveTriangleIndex(A);for(let _=0;_<3;_++){let F=M+_;F=r?r[F]:F;let P=s.getX(F),D=s.getY(F),B=s.getZ(F);P<x&&(x=P),P>w&&(w=P),D<T&&(T=D),D>S&&(S=D),B<b&&(b=B),B>I&&(I=B)}}return c[l+0]!==x||c[l+1]!==T||c[l+2]!==b||c[l+3]!==w||c[l+4]!==S||c[l+5]!==I?(c[l+0]=x,c[l+1]=T,c[l+2]=b,c[l+3]=w,c[l+4]=S,c[l+5]=I,!0):!1}else{let g=l+8,f=n[l+6],x=g+h,T=f+h,b=y,w=!1,S=!1;e?b||(w=e.has(x),S=e.has(T),b=!w&&!S):(w=!0,S=!0);let I=b||w,A=b||S,R=!1;I&&(R=u(g,h,b));let M=!1;A&&(M=u(f,h,b));let _=R||M;if(_)for(let F=0;F<3;F++){let P=g+F,D=f+F,B=c[P],j=c[P+3],ae=c[D],ce=c[D+3];c[l+F]=B<ae?B:ae,c[l+F+3]=j>ce?j:ce}return _}}}function no(o,e,t,r,s,a,n){C.setBuffer(o._roots[e]),Hr(0,o,t,r,s,a,n),C.clearBuffer()}function Hr(o,e,t,r,s,a,n){let{float32Array:i,uint16Array:c,uint32Array:m}=C,d=o*2;if(N(d,c)){let l=z(o,m),h=O(d,c);Zi(e,t,r,l,h,s,a,n)}else{let l=V(o);$(l,i,r,a,n)&&Hr(l,e,t,r,s,a,n);let h=H(o,m);$(h,i,r,a,n)&&Hr(h,e,t,r,s,a,n)}}var Jn=["x","y","z"];function ao(o,e,t,r,s,a){C.setBuffer(o._roots[e]);let n=Ur(0,o,t,r,s,a);return C.clearBuffer(),n}function Ur(o,e,t,r,s,a){let{float32Array:n,uint16Array:i,uint32Array:c}=C,m=o*2;if(N(m,i)){let u=z(o,c),l=O(m,i);return Ki(e,t,r,u,l,s,a)}else{let u=ye(o,c),l=Jn[u],y=r.direction[l]>=0,v,p;y?(v=V(o),p=H(o,c)):(v=H(o,c),p=V(o));let f=$(v,n,r,s,a)?Ur(v,e,t,r,s,a):null;if(f){let b=f.point[l];if(y?b<=n[p+u]:b>=n[p+u+3])return f}let T=$(p,n,r,s,a)?Ur(p,e,t,r,s,a):null;return f&&T?f.distance<=T.distance?f:T:f||T||null}}import{Box3 as ea,Matrix4 as ta}from"./three.module.js";var It=new ea,Fe=new G,Pe=new G,We=new ta,co=new k,_t=new k;function lo(o,e,t,r){C.setBuffer(o._roots[e]);let s=Vr(0,o,t,r);return C.clearBuffer(),s}function Vr(o,e,t,r,s=null){let{float32Array:a,uint16Array:n,uint32Array:i}=C,c=o*2;if(s===null&&(t.boundingBox||t.computeBoundingBox(),co.set(t.boundingBox.min,t.boundingBox.max,r),s=co),N(c,n)){let d=e.geometry,u=d.index,l=d.attributes.position,h=t.index,y=t.attributes.position,v=z(o,i),p=O(c,n);if(We.copy(r).invert(),t.boundsTree)return E(o,a,_t),_t.matrix.copy(We),_t.needsUpdate=!0,t.boundsTree.shapecast({intersectsBounds:f=>_t.intersectsBox(f),intersectsTriangle:f=>{f.a.applyMatrix4(r),f.b.applyMatrix4(r),f.c.applyMatrix4(r),f.needsUpdate=!0;for(let x=v,T=p+v;x<T;x++)if(L(Pe,3*e.resolveTriangleIndex(x),u,l),Pe.needsUpdate=!0,f.intersectsTriangle(Pe))return!0;return!1}});for(let g=v,f=p+v;g<f;g++){let x=e.resolveTriangleIndex(g);L(Fe,3*x,u,l),Fe.a.applyMatrix4(We),Fe.b.applyMatrix4(We),Fe.c.applyMatrix4(We),Fe.needsUpdate=!0;for(let T=0,b=h.count;T<b;T+=3)if(L(Pe,T,h,y),Pe.needsUpdate=!0,Fe.intersectsTriangle(Pe))return!0}}else{let d=o+8,u=i[o+6];return E(d,a,It),!!(s.intersectsBox(It)&&Vr(d,e,t,r,s)||(E(u,a,It),s.intersectsBox(It)&&Vr(u,e,t,r,s)))}}import{Matrix4 as ra,Vector3 as Mt}from"./three.module.js";var Rt=new ra,Gr=new k,qe=new k,ia=new Mt,oa=new Mt,sa=new Mt,na=new Mt;function uo(o,e,t,r={},s={},a=0,n=1/0){e.boundingBox||e.computeBoundingBox(),Gr.set(e.boundingBox.min,e.boundingBox.max,t),Gr.needsUpdate=!0;let i=o.geometry,c=i.attributes.position,m=i.index,d=e.attributes.position,u=e.index,l=q.getPrimitive(),h=q.getPrimitive(),y=ia,v=oa,p=null,g=null;s&&(p=sa,g=na);let f=1/0,x=null,T=null;return Rt.copy(t).invert(),qe.matrix.copy(Rt),o.shapecast({boundsTraverseOrder:b=>Gr.distanceToBox(b),intersectsBounds:(b,w,S)=>S<f&&S<n?(w&&(qe.min.copy(b.min),qe.max.copy(b.max),qe.needsUpdate=!0),!0):!1,intersectsRange:(b,w)=>{if(e.boundsTree){let S=e.boundsTree;return S.shapecast({boundsTraverseOrder:I=>qe.distanceToBox(I),intersectsBounds:(I,A,R)=>R<f&&R<n,intersectsRange:(I,A)=>{for(let R=I,M=I+A;R<M;R++){let _=S.resolveTriangleIndex(R);L(h,3*_,u,d),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let F=b,P=b+w;F<P;F++){let D=o.resolveTriangleIndex(F);L(l,3*D,m,c),l.needsUpdate=!0;let B=l.distanceToTriangle(h,y,p);if(B<f&&(v.copy(y),g&&g.copy(p),f=B,x=F,T=R),B<a)return!0}}}})}else{let S=Z(e);for(let I=0,A=S;I<A;I++){L(h,3*I,u,d),h.a.applyMatrix4(t),h.b.applyMatrix4(t),h.c.applyMatrix4(t),h.needsUpdate=!0;for(let R=b,M=b+w;R<M;R++){let _=o.resolveTriangleIndex(R);L(l,3*_,m,c),l.needsUpdate=!0;let F=l.distanceToTriangle(h,y,p);if(F<f&&(v.copy(y),g&&g.copy(p),f=F,x=R,T=I),F<a)return!0}}}}}),q.releasePrimitive(l),q.releasePrimitive(h),f===1/0?null:(r.point?r.point.copy(v):r.point=v.clone(),r.distance=f,r.faceIndex=x,s&&(s.point?s.point.copy(g):s.point=g.clone(),s.point.applyMatrix4(Rt),v.applyMatrix4(Rt),s.distance=v.sub(s.point).length(),s.faceIndex=T),r)}function fo(){return typeof SharedArrayBuffer<"u"}import{Box3 as je,Matrix4 as aa}from"./three.module.js";var Ye=new C.constructor,Ft=new C.constructor,se=new ie(()=>new je),De=new je,Ce=new je,Wr=new je,qr=new je,Yr=!1;function mo(o,e,t,r){if(Yr)throw new Error("MeshBVH: Recursive calls to bvhcast not supported.");Yr=!0;let s=o._roots,a=e._roots,n,i=0,c=0,m=new aa().copy(t).invert();for(let d=0,u=s.length;d<u;d++){Ye.setBuffer(s[d]),c=0;let l=se.getPrimitive();E(0,Ye.float32Array,l),l.applyMatrix4(m);for(let h=0,y=a.length;h<y&&(Ft.setBuffer(a[d]),n=Q(0,0,t,m,r,i,c,0,0,l),Ft.clearBuffer(),c+=a[h].length,!n);h++);if(se.releasePrimitive(l),Ye.clearBuffer(),i+=s[d].length,n)break}return Yr=!1,n}function Q(o,e,t,r,s,a=0,n=0,i=0,c=0,m=null,d=!1){let u,l;d?(u=Ft,l=Ye):(u=Ye,l=Ft);let h=u.float32Array,y=u.uint32Array,v=u.uint16Array,p=l.float32Array,g=l.uint32Array,f=l.uint16Array,x=o*2,T=e*2,b=N(x,v),w=N(T,f),S=!1;if(w&&b)d?S=s(z(e,g),O(e*2,f),z(o,y),O(o*2,v),c,n+e,i,a+o):S=s(z(o,y),O(o*2,v),z(e,g),O(e*2,f),i,a+o,c,n+e);else if(w){let I=se.getPrimitive();E(e,p,I),I.applyMatrix4(t);let A=V(o),R=H(o,y);E(A,h,De),E(R,h,Ce);let M=I.intersectsBox(De),_=I.intersectsBox(Ce);S=M&&Q(e,A,r,t,s,n,a,c,i+1,I,!d)||_&&Q(e,R,r,t,s,n,a,c,i+1,I,!d),se.releasePrimitive(I)}else{let I=V(e),A=H(e,g);E(I,p,Wr),E(A,p,qr);let R=m.intersectsBox(Wr),M=m.intersectsBox(qr);if(R&&M)S=Q(o,I,t,r,s,a,n,i,c+1,m,d)||Q(o,A,t,r,s,a,n,i,c+1,m,d);else if(R)if(b)S=Q(o,I,t,r,s,a,n,i,c+1,m,d);else{let _=se.getPrimitive();_.copy(Wr).applyMatrix4(t);let F=V(o),P=H(o,y);E(F,h,De),E(P,h,Ce);let D=_.intersectsBox(De),B=_.intersectsBox(Ce);S=D&&Q(I,F,r,t,s,n,a,c,i+1,_,!d)||B&&Q(I,P,r,t,s,n,a,c,i+1,_,!d),se.releasePrimitive(_)}else if(M)if(b)S=Q(o,A,t,r,s,a,n,i,c+1,m,d);else{let _=se.getPrimitive();_.copy(qr).applyMatrix4(t);let F=V(o),P=H(o,y);E(F,h,De),E(P,h,Ce);let D=_.intersectsBox(De),B=_.intersectsBox(Ce);S=D&&Q(A,F,r,t,s,n,a,c,i+1,_,!d)||B&&Q(A,P,r,t,s,n,a,c,i+1,_,!d),se.releasePrimitive(_)}}return S}var Pt=new k,po=new go,la={strategy:0,maxDepth:40,maxLeafTris:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0},Xe=class o{static serialize(e,t={}){t={cloneBuffers:!0,...t};let r=e.geometry,s=e._roots,a=e._indirectBuffer,n=r.getIndex(),i;return t.cloneBuffers?i={roots:s.map(c=>c.slice()),index:n?n.array.slice():null,indirectBuffer:a?a.slice():null}:i={roots:s,index:n?n.array:null,indirectBuffer:a},i}static deserialize(e,t,r={}){r={setIndex:!0,indirect:!!e.indirectBuffer,...r};let{index:s,roots:a,indirectBuffer:n}=e,i=new o(t,{...r,[ct]:!0});if(i._roots=a,i._indirectBuffer=n||null,r.setIndex){let c=t.getIndex();if(c===null){let m=new ca(e.index,1,!1);t.setIndex(m)}else c.array!==s&&(c.array.set(s),c.needsUpdate=!0)}return i}get indirect(){return!!this._indirectBuffer}constructor(e,t={}){if(e.isBufferGeometry){if(e.index&&e.index.isInterleavedBufferAttribute)throw new Error("MeshBVH: InterleavedBufferAttribute is not supported for the index attribute.")}else throw new Error("MeshBVH: Only BufferGeometries are supported.");if(t=Object.assign({...la,[ct]:!1},t),t.useSharedArrayBuffer&&!fo())throw new Error("MeshBVH: SharedArrayBuffer is not available.");this.geometry=e,this._roots=null,this._indirectBuffer=null,t[ct]||(zi(this,t),!e.boundingBox&&t.setBoundingBox&&(e.boundingBox=this.getBoundingBox(new go))),this.resolveTriangleIndex=t.indirect?r=>this._indirectBuffer[r]:r=>r}refit(e=null){return(this.indirect?so:Qi)(this,e)}traverse(e,t=0){let r=this._roots[t],s=new Uint32Array(r),a=new Uint16Array(r);n(0);function n(i,c=0){let m=i*2,d=a[m+15]===65535;if(d){let u=s[i+6],l=a[m+14];e(c,d,new Float32Array(r,i*4,6),u,l)}else{let u=i+32/4,l=s[i+6],h=s[i+7];e(c,d,new Float32Array(r,i*4,6),h)||(n(u,c+1),n(l,c+1))}}}raycast(e,t=ho,r=0,s=1/0){let a=this._roots,n=this.geometry,i=[],c=t.isMaterial,m=Array.isArray(t),d=n.groups,u=c?t.side:t,l=this.indirect?no:eo;for(let h=0,y=a.length;h<y;h++){let v=m?t[d[h].materialIndex].side:u,p=i.length;if(l(this,h,v,e,i,r,s),m){let g=d[h].materialIndex;for(let f=p,x=i.length;f<x;f++)i[f].face.materialIndex=g}}return i}raycastFirst(e,t=ho,r=0,s=1/0){let a=this._roots,n=this.geometry,i=t.isMaterial,c=Array.isArray(t),m=null,d=n.groups,u=i?t.side:t,l=this.indirect?ao:to;for(let h=0,y=a.length;h<y;h++){let v=c?t[d[h].materialIndex].side:u,p=l(this,h,v,e,r,s);p!=null&&(m==null||p.distance<m.distance)&&(m=p,c&&(p.face.materialIndex=d[h].materialIndex))}return m}intersectsGeometry(e,t){let r=!1,s=this._roots,a=this.indirect?lo:io;for(let n=0,i=s.length;n<i&&(r=a(this,n,e,t),!r);n++);return r}shapecast(e){let t=q.getPrimitive(),r=this.indirect?Ji:$i,{boundsTraverseOrder:s,intersectsBounds:a,intersectsRange:n,intersectsTriangle:i}=e;if(n&&i){let u=n;n=(l,h,y,v,p)=>u(l,h,y,v,p)?!0:r(l,h,this,i,y,v,t)}else n||(i?n=(u,l,h,y)=>r(u,l,this,i,h,y,t):n=(u,l,h)=>h);let c=!1,m=0,d=this._roots;for(let u=0,l=d.length;u<l;u++){let h=d[u];if(c=Ui(this,u,a,n,s,m),c)break;m+=h.byteLength}return q.releasePrimitive(t),c}bvhcast(e,t,r){let{intersectsRanges:s,intersectsTriangles:a}=r,n=q.getPrimitive(),i=this.geometry.index,c=this.geometry.attributes.position,m=this.indirect?y=>{let v=this.resolveTriangleIndex(y);L(n,v*3,i,c)}:y=>{L(n,y*3,i,c)},d=q.getPrimitive(),u=e.geometry.index,l=e.geometry.attributes.position,h=e.indirect?y=>{let v=e.resolveTriangleIndex(y);L(d,v*3,u,l)}:y=>{L(d,y*3,u,l)};if(a){let y=(v,p,g,f,x,T,b,w)=>{for(let S=g,I=g+f;S<I;S++){h(S),d.a.applyMatrix4(t),d.b.applyMatrix4(t),d.c.applyMatrix4(t),d.needsUpdate=!0;for(let A=v,R=v+p;A<R;A++)if(m(A),n.needsUpdate=!0,a(n,d,A,S,x,T,b,w))return!0}return!1};if(s){let v=s;s=function(p,g,f,x,T,b,w,S){return v(p,g,f,x,T,b,w,S)?!0:y(p,g,f,x,T,b,w,S)}}else s=y}return mo(this,e,t,s)}intersectsBox(e,t){return Pt.set(e.min,e.max,t),Pt.needsUpdate=!0,this.shapecast({intersectsBounds:r=>Pt.intersectsBox(r),intersectsTriangle:r=>Pt.intersectsTriangle(r)})}intersectsSphere(e){return this.shapecast({intersectsBounds:t=>e.intersectsBox(t),intersectsTriangle:t=>t.intersectsSphere(e)})}closestPointToGeometry(e,t,r={},s={},a=0,n=1/0){return(this.indirect?uo:oo)(this,e,t,r,s,a,n)}closestPointToPoint(e,t={},r=0,s=1/0){return Gi(this,e,t,r,s)}getBoundingBox(e){return e.makeEmpty(),this._roots.forEach(r=>{E(0,new Float32Array(r),po),e.union(po)}),e}};import{DataTexture as To,FloatType as ya,UnsignedIntType as ba,RGBAFormat as Ta,RGIntegerFormat as wa,NearestFilter as Et,BufferAttribute as Sa}from"./three.module.js";import{DataTexture as ua,FloatType as Dt,IntType as jr,UnsignedIntType as Ct,ByteType as vo,UnsignedByteType as xo,ShortType as fa,UnsignedShortType as ma,RedFormat as da,RGFormat as ha,RGBAFormat as Xr,RedIntegerFormat as pa,RGIntegerFormat as ga,RGBAIntegerFormat as $r,NearestFilter as yo}from"./three.module.js";function va(o){switch(o){case 1:return"R";case 2:return"RG";case 3:return"RGBA";case 4:return"RGBA"}throw new Error}function xa(o){switch(o){case 1:return da;case 2:return ha;case 3:return Xr;case 4:return Xr}}function bo(o){switch(o){case 1:return pa;case 2:return ga;case 3:return $r;case 4:return $r}}var Bt=class extends ua{constructor(){super(),this.minFilter=yo,this.magFilter=yo,this.generateMipmaps=!1,this.overrideItemSize=null,this._forcedType=null}updateFrom(e){let t=this.overrideItemSize,r=e.itemSize,s=e.count;if(t!==null){if(r*s%t!==0)throw new Error("VertexAttributeTexture: overrideItemSize must divide evenly into buffer length.");e.itemSize=t,e.count=s*r/t}let a=e.itemSize,n=e.count,i=e.normalized,c=e.array.constructor,m=c.BYTES_PER_ELEMENT,d=this._forcedType,u=a;if(d===null)switch(c){case Float32Array:d=Dt;break;case Uint8Array:case Uint16Array:case Uint32Array:d=Ct;break;case Int8Array:case Int16Array:case Int32Array:d=jr;break}let l,h,y,v,p=va(a);switch(d){case Dt:y=1,h=xa(a),i&&m===1?(v=c,p+="8",c===Uint8Array?l=xo:(l=vo,p+="_SNORM")):(v=Float32Array,p+="32F",l=Dt);break;case jr:p+=m*8+"I",y=i?Math.pow(2,c.BYTES_PER_ELEMENT*8-1):1,h=bo(a),m===1?(v=Int8Array,l=vo):m===2?(v=Int16Array,l=fa):(v=Int32Array,l=jr);break;case Ct:p+=m*8+"UI",y=i?Math.pow(2,c.BYTES_PER_ELEMENT*8-1):1,h=bo(a),m===1?(v=Uint8Array,l=xo):m===2?(v=Uint16Array,l=ma):(v=Uint32Array,l=Ct);break}u===3&&(h===Xr||h===$r)&&(u=4);let g=Math.ceil(Math.sqrt(n))||1,f=u*g*g,x=new v(f),T=e.normalized;e.normalized=!1;for(let b=0;b<n;b++){let w=u*b;x[w]=e.getX(b)/y,a>=2&&(x[w+1]=e.getY(b)/y),a>=3&&(x[w+2]=e.getZ(b)/y,u===4&&(x[w+3]=1)),a>=4&&(x[w+3]=e.getW(b)/y)}e.normalized=T,this.internalFormat=p,this.format=h,this.type=l,this.image.width=g,this.image.height=g,this.image.data=x,this.needsUpdate=!0,this.dispose(),e.itemSize=r,e.count=s}},Be=class extends Bt{constructor(){super(),this._forcedType=Ct}};var Ee=class extends Bt{constructor(){super(),this._forcedType=Dt}};var Lt=class{constructor(){this.index=new Be,this.position=new Ee,this.bvhBounds=new To,this.bvhContents=new To,this._cachedIndexAttr=null,this.index.overrideItemSize=3}updateFrom(e){let{geometry:t}=e;if(Ia(e,this.bvhBounds,this.bvhContents),this.position.updateFrom(t.attributes.position),e.indirect){let r=e._indirectBuffer;if(this._cachedIndexAttr===null||this._cachedIndexAttr.count!==r.length)if(t.index)this._cachedIndexAttr=t.index.clone();else{let s=Ar(Sr(t));this._cachedIndexAttr=new Sa(s,1,!1)}Aa(t,r,this._cachedIndexAttr),this.index.updateFrom(this._cachedIndexAttr)}else this.index.updateFrom(t.index)}dispose(){let{index:e,position:t,bvhBounds:r,bvhContents:s}=this;e&&e.dispose(),t&&t.dispose(),r&&r.dispose(),s&&s.dispose()}};function Aa(o,e,t){let r=t.array,s=o.index?o.index.array:null;for(let a=0,n=e.length;a<n;a++){let i=3*a,c=3*e[a];for(let m=0;m<3;m++)r[i+m]=s?s[c+m]:c+m}}function Ia(o,e,t){let r=o._roots;if(r.length!==1)throw new Error("MeshBVHUniformStruct: Multi-root BVHs not supported.");let s=r[0],a=new Uint16Array(s),n=new Uint32Array(s),i=new Float32Array(s),c=s.byteLength/32,m=2*Math.ceil(Math.sqrt(c/2)),d=new Float32Array(4*m*m),u=Math.ceil(Math.sqrt(c)),l=new Uint32Array(2*u*u);for(let h=0;h<c;h++){let y=h*32/4,v=y*2,p=y;for(let g=0;g<3;g++)d[8*h+0+g]=i[p+0+g],d[8*h+4+g]=i[p+3+g];if(N(v,a)){let g=O(v,a),f=z(y,n),x=4294901760|g;l[h*2+0]=x,l[h*2+1]=f}else{let g=4*H(y,n)/32,f=ye(y,n);l[h*2+0]=f,l[h*2+1]=g}}e.image.data=d,e.image.width=m,e.image.height=m,e.format=Ta,e.type=ya,e.internalFormat="RGBA32F",e.minFilter=Et,e.magFilter=Et,e.generateMipmaps=!1,e.needsUpdate=!0,e.dispose(),t.image.data=l,t.image.width=u,t.image.height=u,t.format=wa,t.type=ba,t.internalFormat="RG32UI",t.minFilter=Et,t.magFilter=Et,t.generateMipmaps=!1,t.needsUpdate=!0,t.dispose()}import{BufferAttribute as Jr,BufferGeometry as Ot,Vector3 as Ke,Vector4 as ei,Matrix4 as ti,Matrix3 as _a}from"./three.module.js";var ue=new Ke,fe=new Ke,me=new Ke,wo=new ei,Nt=new Ke,Qr=new Ke,So=new ei,Ao=new ei,zt=new ti,Io=new ti;function $e(o,e){if(!o&&!e)return;let t=o.count===e.count,r=o.normalized===e.normalized,s=o.array.constructor===e.array.constructor,a=o.itemSize===e.itemSize;if(!t||!r||!s||!a)throw new Error}function Qe(o,e=null){let t=o.array.constructor,r=o.normalized,s=o.itemSize,a=e===null?o.count:e;return new Jr(new t(s*a),s,r)}function Ro(o,e,t=0){if(o.isInterleavedBufferAttribute){let r=o.itemSize;for(let s=0,a=o.count;s<a;s++){let n=s+t;e.setX(n,o.getX(s)),r>=2&&e.setY(n,o.getY(s)),r>=3&&e.setZ(n,o.getZ(s)),r>=4&&e.setW(n,o.getW(s))}}else{let r=e.array,s=r.constructor,a=r.BYTES_PER_ELEMENT*o.itemSize*t;new s(r.buffer,a,o.array.length).set(o.array)}}function Ra(o,e,t){let r=o.elements,s=e.elements;for(let a=0,n=s.length;a<n;a++)r[a]+=s[a]*t}function _o(o,e,t){let r=o.skeleton,s=o.geometry,a=r.bones,n=r.boneInverses;So.fromBufferAttribute(s.attributes.skinIndex,e),Ao.fromBufferAttribute(s.attributes.skinWeight,e),zt.elements.fill(0);for(let i=0;i<4;i++){let c=Ao.getComponent(i);if(c!==0){let m=So.getComponent(i);Io.multiplyMatrices(a[m].matrixWorld,n[m]),Ra(zt,Io,c)}}return zt.multiply(o.bindMatrix).premultiply(o.bindMatrixInverse),t.transformDirection(zt),t}function Zr(o,e,t,r,s){Nt.set(0,0,0);for(let a=0,n=o.length;a<n;a++){let i=e[a],c=o[a];i!==0&&(Qr.fromBufferAttribute(c,r),t?Nt.addScaledVector(Qr,i):Nt.addScaledVector(Qr.sub(s),i))}s.add(Nt)}function Ma(o,e={useGroups:!1,updateIndex:!1,skipAttributes:[]},t=new Ot){let r=o[0].index!==null,{useGroups:s=!1,updateIndex:a=!1,skipAttributes:n=[]}=e,i=new Set(Object.keys(o[0].attributes)),c={},m=0;t.clearGroups();for(let d=0;d<o.length;++d){let u=o[d],l=0;if(r!==(u.index!==null))throw new Error("StaticGeometryGenerator: All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.");for(let h in u.attributes){if(!i.has(h))throw new Error('StaticGeometryGenerator: All geometries must have compatible attributes; make sure "'+h+'" attribute exists among all geometries, or in none of them.');c[h]===void 0&&(c[h]=[]),c[h].push(u.attributes[h]),l++}if(l!==i.size)throw new Error("StaticGeometryGenerator: Make sure all geometries have the same number of attributes.");if(s){let h;if(r)h=u.index.count;else if(u.attributes.position!==void 0)h=u.attributes.position.count;else throw new Error("StaticGeometryGenerator: The geometry must have either an index or a position attribute");t.addGroup(m,h,d),m+=h}}if(r){let d=!1;if(!t.index){let u=0;for(let l=0;l<o.length;++l)u+=o[l].index.count;t.setIndex(new Jr(new Uint32Array(u),1,!1)),d=!0}if(a||d){let u=t.index,l=0,h=0;for(let y=0;y<o.length;++y){let v=o[y],p=v.index;if(n[y]!==!0)for(let g=0;g<p.count;++g)u.setX(l,p.getX(g)+h),l++;h+=v.attributes.position.count}}}for(let d in c){let u=c[d];if(!(d in t.attributes)){let y=0;for(let v in u)y+=u[v].count;t.setAttribute(d,Qe(c[d][0],y))}let l=t.attributes[d],h=0;for(let y=0,v=u.length;y<v;y++){let p=u[y];n[y]!==!0&&Ro(p,l,h),h+=p.count}}return t}function Fa(o,e){if(o===null||e===null)return o===e;if(o.length!==e.length)return!1;for(let t=0,r=o.length;t<r;t++)if(o[t]!==e[t])return!1;return!0}function Pa(o){let{index:e,attributes:t}=o;if(e)for(let r=0,s=e.count;r<s;r+=3){let a=e.getX(r),n=e.getX(r+2);e.setX(r,n),e.setX(r+2,a)}else for(let r in t){let s=t[r],a=s.itemSize;for(let n=0,i=s.count;n<i;n+=3)for(let c=0;c<a;c++){let m=s.getComponent(n,c),d=s.getComponent(n+2,c);s.setComponent(n,c,d),s.setComponent(n+2,c,m)}}return o}var Kr=class{constructor(e){this.matrixWorld=new ti,this.geometryHash=null,this.boneMatrices=null,this.primitiveCount=-1,this.mesh=e,this.update()}update(){let e=this.mesh,t=e.geometry,r=e.skeleton,s=(t.index?t.index.count:t.attributes.position.count)/3;if(this.matrixWorld.copy(e.matrixWorld),this.geometryHash=t.attributes.position.version,this.primitiveCount=s,r){r.boneTexture||r.computeBoneTexture(),r.update();let a=r.boneMatrices;!this.boneMatrices||this.boneMatrices.length!==a.length?this.boneMatrices=a.slice():this.boneMatrices.set(a)}else this.boneMatrices=null}didChange(){let e=this.mesh,t=e.geometry,r=(t.index?t.index.count:t.attributes.position.count)/3;return!(this.matrixWorld.equals(e.matrixWorld)&&this.geometryHash===t.attributes.position.version&&Fa(e.skeleton&&e.skeleton.boneMatrices||null,this.boneMatrices)&&this.primitiveCount===r)}},Ze=class{constructor(e){Array.isArray(e)||(e=[e]);let t=[];e.forEach(r=>{r.traverseVisible(s=>{s.isMesh&&t.push(s)})}),this.meshes=t,this.useGroups=!0,this.applyWorldTransforms=!0,this.attributes=["position","normal","color","tangent","uv","uv2"],this._intermediateGeometry=new Array(t.length).fill().map(()=>new Ot),this._diffMap=new WeakMap}getMaterials(){let e=[];return this.meshes.forEach(t=>{Array.isArray(t.material)?e.push(...t.material):e.push(t.material)}),e}generate(e=new Ot){let t=[],{meshes:r,useGroups:s,_intermediateGeometry:a,_diffMap:n}=this;for(let i=0,c=r.length;i<c;i++){let m=r[i],d=a[i],u=n.get(m);!u||u.didChange(m)?(this._convertToStaticGeometry(m,d),t.push(!1),u?u.update():n.set(m,new Kr(m))):t.push(!0)}if(a.length===0){e.setIndex(null);let i=e.attributes;for(let c in i)e.deleteAttribute(c);for(let c in this.attributes)e.setAttribute(this.attributes[c],new Jr(new Float32Array(0),4,!1))}else Ma(a,{useGroups:s,skipAttributes:t},e);for(let i in e.attributes)e.attributes[i].needsUpdate=!0;return e}_convertToStaticGeometry(e,t=new Ot){let r=e.geometry,s=this.applyWorldTransforms,a=this.attributes.includes("normal"),n=this.attributes.includes("tangent"),i=r.attributes,c=t.attributes;!t.index&&r.index&&(t.index=r.index.clone()),c.position||t.setAttribute("position",Qe(i.position)),a&&!c.normal&&i.normal&&t.setAttribute("normal",Qe(i.normal)),n&&!c.tangent&&i.tangent&&t.setAttribute("tangent",Qe(i.tangent)),$e(r.index,t.index),$e(i.position,c.position),a&&$e(i.normal,c.normal),n&&$e(i.tangent,c.tangent);let m=i.position,d=a?i.normal:null,u=n?i.tangent:null,l=r.morphAttributes.position,h=r.morphAttributes.normal,y=r.morphAttributes.tangent,v=r.morphTargetsRelative,p=e.morphTargetInfluences,g=new _a;g.getNormalMatrix(e.matrixWorld),r.index&&t.index.array.set(r.index.array);for(let f=0,x=i.position.count;f<x;f++)ue.fromBufferAttribute(m,f),d&&fe.fromBufferAttribute(d,f),u&&(wo.fromBufferAttribute(u,f),me.fromBufferAttribute(u,f)),p&&(l&&Zr(l,p,v,f,ue),h&&Zr(h,p,v,f,fe),y&&Zr(y,p,v,f,me)),e.isSkinnedMesh&&(e.applyBoneTransform(f,ue),d&&_o(e,f,fe),u&&_o(e,f,me)),s&&ue.applyMatrix4(e.matrixWorld),c.position.setXYZ(f,ue.x,ue.y,ue.z),d&&(s&&fe.applyNormalMatrix(g),c.normal.setXYZ(f,fe.x,fe.y,fe.z)),u&&(s&&me.transformDirection(e.matrixWorld),c.tangent.setXYZW(f,me.x,me.y,me.z,wo.w));for(let f in this.attributes){let x=this.attributes[f];x==="position"||x==="tangent"||x==="normal"||!(x in i)||(c[x]||t.setAttribute(x,Qe(i[x])),$e(i[x],c[x]),Ro(i[x],c[x]))}return e.matrixWorld.determinant()<0&&Pa(t),t}};var de={};Js(de,{bvh_distance_functions:()=>Mo,bvh_ray_functions:()=>ii,bvh_struct_definitions:()=>Fo,common_functions:()=>ri});var ri=`

// A stack of uint32 indices can can store the indices for
// a perfectly balanced tree with a depth up to 31. Lower stack
// depth gets higher performance.
//
// However not all trees are balanced. Best value to set this to
// is the trees max depth.
#ifndef BVH_STACK_DEPTH
#define BVH_STACK_DEPTH 60
#endif

#ifndef INFINITY
#define INFINITY 1e20
#endif

// Utilities
uvec4 uTexelFetch1D( usampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

ivec4 iTexelFetch1D( isampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 texelFetch1D( sampler2D tex, uint index ) {

	uint width = uint( textureSize( tex, 0 ).x );
	uvec2 uv;
	uv.x = index % width;
	uv.y = index / width;

	return texelFetch( tex, ivec2( uv ), 0 );

}

vec4 textureSampleBarycoord( sampler2D tex, vec3 barycoord, uvec3 faceIndices ) {

	return
		barycoord.x * texelFetch1D( tex, faceIndices.x ) +
		barycoord.y * texelFetch1D( tex, faceIndices.y ) +
		barycoord.z * texelFetch1D( tex, faceIndices.z );

}

void ndcToCameraRay(
	vec2 coord, mat4 cameraWorld, mat4 invProjectionMatrix,
	out vec3 rayOrigin, out vec3 rayDirection
) {

	// get camera look direction and near plane for camera clipping
	vec4 lookDirection = cameraWorld * vec4( 0.0, 0.0, - 1.0, 0.0 );
	vec4 nearVector = invProjectionMatrix * vec4( 0.0, 0.0, - 1.0, 1.0 );
	float near = abs( nearVector.z / nearVector.w );

	// get the camera direction and position from camera matrices
	vec4 origin = cameraWorld * vec4( 0.0, 0.0, 0.0, 1.0 );
	vec4 direction = invProjectionMatrix * vec4( coord, 0.5, 1.0 );
	direction /= direction.w;
	direction = cameraWorld * direction - origin;

	// slide the origin along the ray until it sits at the near clip plane position
	origin.xyz += direction.xyz * near / dot( direction, lookDirection );

	rayOrigin = origin.xyz;
	rayDirection = direction.xyz;

}
`;var Mo=`

float dot2( vec3 v ) {

	return dot( v, v );

}

// https://www.shadertoy.com/view/ttfGWl
vec3 closestPointToTriangle( vec3 p, vec3 v0, vec3 v1, vec3 v2, out vec3 barycoord ) {

    vec3 v10 = v1 - v0;
    vec3 v21 = v2 - v1;
    vec3 v02 = v0 - v2;

	vec3 p0 = p - v0;
	vec3 p1 = p - v1;
	vec3 p2 = p - v2;

    vec3 nor = cross( v10, v02 );

    // method 2, in barycentric space
    vec3  q = cross( nor, p0 );
    float d = 1.0 / dot2( nor );
    float u = d * dot( q, v02 );
    float v = d * dot( q, v10 );
    float w = 1.0 - u - v;

	if( u < 0.0 ) {

		w = clamp( dot( p2, v02 ) / dot2( v02 ), 0.0, 1.0 );
		u = 0.0;
		v = 1.0 - w;

	} else if( v < 0.0 ) {

		u = clamp( dot( p0, v10 ) / dot2( v10 ), 0.0, 1.0 );
		v = 0.0;
		w = 1.0 - u;

	} else if( w < 0.0 ) {

		v = clamp( dot( p1, v21 ) / dot2( v21 ), 0.0, 1.0 );
		w = 0.0;
		u = 1.0-v;

	}

	barycoord = vec3( u, v, w );
    return u * v1 + v * v2 + w * v0;

}

float distanceToTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// point and cut off range
	vec3 point, float closestDistanceSquared,

	// outputs
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord, inout float side, inout vec3 outPoint
) {

	bool found = false;
	vec3 localBarycoord;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		// get the closest point and barycoord
		vec3 closestPoint = closestPointToTriangle( point, a, b, c, localBarycoord );
		vec3 delta = point - closestPoint;
		float sqDist = dot2( delta );
		if ( sqDist < closestDistanceSquared ) {

			// set the output results
			closestDistanceSquared = sqDist;
			faceIndices = uvec4( indices.xyz, i );
			faceNormal = normalize( cross( a - b, b - c ) );
			barycoord = localBarycoord;
			outPoint = closestPoint;
			side = sign( dot( faceNormal, delta ) );

		}

	}

	return closestDistanceSquared;

}

float distanceSqToBounds( vec3 point, vec3 boundsMin, vec3 boundsMax ) {

	vec3 clampedPoint = clamp( point, boundsMin, boundsMax );
	vec3 delta = point - clampedPoint;
	return dot( delta, delta );

}

float distanceSqToBVHNodeBoundsPoint( vec3 point, sampler2D bvhBounds, uint currNodeIndex ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return distanceSqToBounds( point, boundsMin, boundsMax );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhClosestPointToPoint(		bvh,		point, faceIndices, faceNormal, barycoord, side, outPoint	)	_bvhClosestPointToPoint(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		point, faceIndices, faceNormal, barycoord, side, outPoint	)

float _bvhClosestPointToPoint(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// point to check
	vec3 point,

	// output variables
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout vec3 outPoint
 ) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float closestDistanceSquared = pow( 100000.0, 2.0 );
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance = distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, currNodeIndex );
		if ( boundsHitDistance > closestDistanceSquared ) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );
		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;
			closestDistanceSquared = distanceToTriangles(
				bvh_position, bvh_index, offset, count, point, closestDistanceSquared,

				// outputs
				faceIndices, faceNormal, barycoord, side, outPoint
			);

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;
			bool leftToRight = distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, leftIndex ) < distanceSqToBVHNodeBoundsPoint( point, bvh_bvhBounds, rightIndex );//rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;
			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return sqrt( closestDistanceSquared );

}
`;var ii=`

#ifndef TRI_INTERSECT_EPSILON
#define TRI_INTERSECT_EPSILON 1e-5
#endif

// Raycasting
bool intersectsBounds( vec3 rayOrigin, vec3 rayDirection, vec3 boundsMin, vec3 boundsMax, out float dist ) {

	// https://www.reddit.com/r/opengl/comments/8ntzz5/fast_glsl_ray_box_intersection/
	// https://tavianator.com/2011/ray_box.html
	vec3 invDir = 1.0 / rayDirection;

	// find intersection distances for each plane
	vec3 tMinPlane = invDir * ( boundsMin - rayOrigin );
	vec3 tMaxPlane = invDir * ( boundsMax - rayOrigin );

	// get the min and max distances from each intersection
	vec3 tMinHit = min( tMaxPlane, tMinPlane );
	vec3 tMaxHit = max( tMaxPlane, tMinPlane );

	// get the furthest hit distance
	vec2 t = max( tMinHit.xx, tMinHit.yz );
	float t0 = max( t.x, t.y );

	// get the minimum hit distance
	t = min( tMaxHit.xx, tMaxHit.yz );
	float t1 = min( t.x, t.y );

	// set distance to 0.0 if the ray starts inside the box
	dist = max( t0, 0.0 );

	return t1 >= dist;

}

bool intersectsTriangle(
	vec3 rayOrigin, vec3 rayDirection, vec3 a, vec3 b, vec3 c,
	out vec3 barycoord, out vec3 norm, out float dist, out float side
) {

	// https://stackoverflow.com/questions/42740765/intersection-between-line-and-triangle-in-3d
	vec3 edge1 = b - a;
	vec3 edge2 = c - a;
	norm = cross( edge1, edge2 );

	float det = - dot( rayDirection, norm );
	float invdet = 1.0 / det;

	vec3 AO = rayOrigin - a;
	vec3 DAO = cross( AO, rayDirection );

	vec4 uvt;
	uvt.x = dot( edge2, DAO ) * invdet;
	uvt.y = - dot( edge1, DAO ) * invdet;
	uvt.z = dot( AO, norm ) * invdet;
	uvt.w = 1.0 - uvt.x - uvt.y;

	// set the hit information
	barycoord = uvt.wxy; // arranged in A, B, C order
	dist = uvt.z;
	side = sign( det );
	norm = side * normalize( norm );

	// add an epsilon to avoid misses between triangles
	uvt += vec4( TRI_INTERSECT_EPSILON );

	return all( greaterThanEqual( uvt, vec4( 0.0 ) ) );

}

bool intersectTriangles(
	// geometry info and triangle range
	sampler2D positionAttr, usampler2D indexAttr, uint offset, uint count,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// outputs
	inout float minDistance, inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	bool found = false;
	vec3 localBarycoord, localNormal;
	float localDist, localSide;
	for ( uint i = offset, l = offset + count; i < l; i ++ ) {

		uvec3 indices = uTexelFetch1D( indexAttr, i ).xyz;
		vec3 a = texelFetch1D( positionAttr, indices.x ).rgb;
		vec3 b = texelFetch1D( positionAttr, indices.y ).rgb;
		vec3 c = texelFetch1D( positionAttr, indices.z ).rgb;

		if (
			intersectsTriangle( rayOrigin, rayDirection, a, b, c, localBarycoord, localNormal, localDist, localSide )
			&& localDist < minDistance
		) {

			found = true;
			minDistance = localDist;

			faceIndices = uvec4( indices.xyz, i );
			faceNormal = localNormal;

			side = localSide;
			barycoord = localBarycoord;
			dist = localDist;

		}

	}

	return found;

}

bool intersectsBVHNodeBounds( vec3 rayOrigin, vec3 rayDirection, sampler2D bvhBounds, uint currNodeIndex, out float dist ) {

	uint cni2 = currNodeIndex * 2u;
	vec3 boundsMin = texelFetch1D( bvhBounds, cni2 ).xyz;
	vec3 boundsMax = texelFetch1D( bvhBounds, cni2 + 1u ).xyz;
	return intersectsBounds( rayOrigin, rayDirection, boundsMin, boundsMax, dist );

}

// use a macro to hide the fact that we need to expand the struct into separate fields
#define	bvhIntersectFirstHit(		bvh,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)	_bvhIntersectFirstHit(		bvh.position, bvh.index, bvh.bvhBounds, bvh.bvhContents,		rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist	)

bool _bvhIntersectFirstHit(
	// bvh info
	sampler2D bvh_position, usampler2D bvh_index, sampler2D bvh_bvhBounds, usampler2D bvh_bvhContents,

	// ray
	vec3 rayOrigin, vec3 rayDirection,

	// output variables split into separate variables due to output precision
	inout uvec4 faceIndices, inout vec3 faceNormal, inout vec3 barycoord,
	inout float side, inout float dist
) {

	// stack needs to be twice as long as the deepest tree we expect because
	// we push both the left and right child onto the stack every traversal
	int ptr = 0;
	uint stack[ BVH_STACK_DEPTH ];
	stack[ 0 ] = 0u;

	float triangleDistance = INFINITY;
	bool found = false;
	while ( ptr > - 1 && ptr < BVH_STACK_DEPTH ) {

		uint currNodeIndex = stack[ ptr ];
		ptr --;

		// check if we intersect the current bounds
		float boundsHitDistance;
		if (
			! intersectsBVHNodeBounds( rayOrigin, rayDirection, bvh_bvhBounds, currNodeIndex, boundsHitDistance )
			|| boundsHitDistance > triangleDistance
		) {

			continue;

		}

		uvec2 boundsInfo = uTexelFetch1D( bvh_bvhContents, currNodeIndex ).xy;
		bool isLeaf = bool( boundsInfo.x & 0xffff0000u );

		if ( isLeaf ) {

			uint count = boundsInfo.x & 0x0000ffffu;
			uint offset = boundsInfo.y;

			found = intersectTriangles(
				bvh_position, bvh_index, offset, count,
				rayOrigin, rayDirection, triangleDistance,
				faceIndices, faceNormal, barycoord, side, dist
			) || found;

		} else {

			uint leftIndex = currNodeIndex + 1u;
			uint splitAxis = boundsInfo.x & 0x0000ffffu;
			uint rightIndex = boundsInfo.y;

			bool leftToRight = rayDirection[ splitAxis ] >= 0.0;
			uint c1 = leftToRight ? leftIndex : rightIndex;
			uint c2 = leftToRight ? rightIndex : leftIndex;

			// set c2 in the stack so we traverse it later. We need to keep track of a pointer in
			// the stack while we traverse. The second pointer added is the one that will be
			// traversed first
			ptr ++;
			stack[ ptr ] = c2;

			ptr ++;
			stack[ ptr ] = c1;

		}

	}

	return found;

}
`;var Fo=`
struct BVH {

	usampler2D index;
	sampler2D position;

	sampler2D bvhBounds;
	usampler2D bvhContents;

};
`;var Pm=`
	${ri}
	${ii}
`;import{BufferAttribute as Je}from"./three.module.js";import{BufferAttribute as kt,BufferGeometry as km,Float32BufferAttribute as Hm,InstancedBufferAttribute as Um,InterleavedBuffer as Vm,InterleavedBufferAttribute as Gm,TriangleFanDrawMode as Wm,TriangleStripDrawMode as qm,TrianglesDrawMode as Ym,Vector3 as jm}from"./three.module.js";function Po(o,e=1e-4){e=Math.max(e,Number.EPSILON);let t={},r=o.getIndex(),s=o.getAttribute("position"),a=r?r.count:s.count,n=0,i=Object.keys(o.attributes),c={},m={},d=[],u=["getX","getY","getZ","getW"],l=["setX","setY","setZ","setW"];for(let f=0,x=i.length;f<x;f++){let T=i[f],b=o.attributes[T];c[T]=new kt(new b.array.constructor(b.count*b.itemSize),b.itemSize,b.normalized);let w=o.morphAttributes[T];w&&(m[T]=new kt(new w.array.constructor(w.count*w.itemSize),w.itemSize,w.normalized))}let h=e*.5,y=Math.log10(1/e),v=Math.pow(10,y),p=h*v;for(let f=0;f<a;f++){let x=r?r.getX(f):f,T="";for(let b=0,w=i.length;b<w;b++){let S=i[b],I=o.getAttribute(S),A=I.itemSize;for(let R=0;R<A;R++)T+=`${~~(I[u[R]](x)*v+p)},`}if(T in t)d.push(t[T]);else{for(let b=0,w=i.length;b<w;b++){let S=i[b],I=o.getAttribute(S),A=o.morphAttributes[S],R=I.itemSize,M=c[S],_=m[S];for(let F=0;F<R;F++){let P=u[F],D=l[F];if(M[D](n,I[P](x)),A)for(let B=0,j=A.length;B<j;B++)_[B][D](n,A[B][P](x))}}t[T]=n,d.push(n),n++}}let g=o.clone();for(let f in o.attributes){let x=c[f];if(g.setAttribute(f,new kt(x.array.slice(0,n*x.itemSize),x.itemSize,x.normalized)),f in m)for(let T=0;T<m[f].length;T++){let b=m[f][T];g.morphAttributes[f][T]=new kt(b.array.slice(0,n*b.itemSize),b.itemSize,b.normalized)}}return g.setIndex(d),g}function Do(o,e,t){let r=o.index,a=o.attributes.position.count,n=r?r.count:a,i=o.groups;i.length===0&&(i=[{count:n,start:0,materialIndex:0}]);let c;t.length<=255?c=new Uint8Array(a):c=new Uint16Array(a);for(let m=0;m<i.length;m++){let d=i[m],u=d.start,l=d.count,h=Math.min(l,n-u),y=Array.isArray(e)?e[d.materialIndex]:e,v=t.indexOf(y);for(let p=0;p<h;p++){let g=u+p;r&&(g=r.getX(g)),c[g]=v}}return new Je(c,1,!1)}function Co(o,e){let{attributes:t=[],normalMapRequired:r=!1}=e;if(!o.attributes.normal&&t&&t.includes("normal")&&o.computeVertexNormals(),!o.attributes.uv&&t&&t.includes("uv")){let s=o.attributes.position.count;o.setAttribute("uv",new Je(new Float32Array(s*2),2,!1))}if(!o.attributes.uv2&&t&&t.includes("uv2")){let s=o.attributes.position.count;o.setAttribute("uv2",new Je(new Float32Array(s*2),2,!1))}if(!o.attributes.tangent&&t&&t.includes("tangent"))if(r)o.index===null&&(o=Po(o)),o.computeTangents();else{let s=o.attributes.position.count;o.setAttribute("tangent",new Je(new Float32Array(s*4),4,!1))}if(!o.attributes.color&&t&&t.includes("color")){let s=o.attributes.position.count,a=new Float32Array(s*4);a.fill(1),o.setAttribute("color",new Je(a,4))}if(!o.index){let s=o.attributes.position.count,a=new Array(s);for(let n=0;n<s;n++)a[n]=n;o.setIndex(a)}}var Ea=new Da;function La(){let o=new oi;return o.setAttribute("position",new Ca(new Float32Array(9),3)),new Ba(o,Ea)}var Ht=class{get initialized(){return!!this.bvh}constructor(e){Array.isArray(e)||(e=[e]);let t=[...e];t.length===0&&t.push(La()),this.bvhOptions={},this.attributes=["position","normal","tangent","color","uv","uv2"],this.objects=t,this.bvh=null,this.geometry=new oi,this.materials=null,this.textures=null,this.lights=[],this.staticGeometryGenerator=new Ze(this.objects)}reset(){this.bvh=null,this.geometry.dispose(),this.geometry=new oi,this.materials=null,this.textures=null,this.lights=[],this.staticGeometryGenerator=new Ze(this.objects)}dispose(){}prepScene(){if(this.bvh!==null)return;let{objects:e,staticGeometryGenerator:t,geometry:r,lights:s,attributes:a}=this;for(let m=0,d=e.length;m<d;m++)e[m].traverse(u=>{if(u.isMesh){let l=!!u.material.normalMap;Co(u.geometry,{attributes:a,normalMapRequired:l})}else(u.isRectAreaLight||u.isSpotLight||u.isPointLight||u.isDirectionalLight)&&s.push(u)});let n=new Set,i=t.getMaterials();i.forEach(m=>{for(let d in m){let u=m[d];u&&u.isTexture&&n.add(u)}}),t.attributes=a,t.generate(r);let c=Do(r,i,i);r.setAttribute("materialIndex",c),r.clearGroups(),this.materials=i,this.textures=Array.from(n)}generate(){let{objects:e,staticGeometryGenerator:t,geometry:r,bvhOptions:s}=this;if(this.bvh===null)return this.prepScene(),this.bvh=new Xe(r,{strategy:2,maxLeafTris:1,...s}),{lights:this.lights,bvh:this.bvh,materials:this.materials,textures:this.textures,objects:e};{let{bvh:a}=this;return t.generate(r),a.refit(),{lights:this.lights,bvh:this.bvh,materials:this.materials,textures:this.textures,objects:e}}}};var Bo=class{generate(e,t={}){Array.isArray(e)?e.forEach(s=>s.updateMatrixWorld(!0)):e.updateMatrixWorld(!0);let r=new Ht(e);return r.bvhOptions=t,r.generate()}};function Eo(o){return o.buffer instanceof ArrayBuffer&&"BYTES_PER_ELEMENT"in o}var Lo=class{constructor(){let e=new Set;e.add("uuid"),this.ignoreKeys=e,this.shareTextures=!0,this.textures=[],this.materials=[]}areEqual(e,t){let r=new Set,s=new Set,a=this.ignoreKeys,n=(i,c)=>{if(i===c)return!0;if(i&&c&&i instanceof Object&&c instanceof Object){if(s.has(i)||s.has(c))throw new Error("MaterialReducer: Material is recursive.");let m=i instanceof Element,d=c instanceof Element;if(m||d)return m!==d||!(i instanceof Image)||!(c instanceof Image)?!1:i.src===c.src;let u=i instanceof ImageBitmap,l=c instanceof ImageBitmap;if(u||l)return!1;if(i.equals)return i.equals(c);let h=Eo(i),y=Eo(c);if(h||y){if(h!==y||i.constructor!==c.constructor||i.length!==c.length)return!1;for(let g=0,f=i.length;g<f;g++)if(i[g]!==c[g])return!1;return!0}s.add(i),s.add(c),r.clear();for(let g in i)!i.hasOwnProperty(g)||i[g]instanceof Function||a.has(g)||r.add(g);for(let g in c)!c.hasOwnProperty(g)||c[g]instanceof Function||a.has(g)||r.add(g);let v=Array.from(r.values()),p=!0;for(let g in v){let f=v[g];if(!a.has(f)&&(p=n(i[f],c[f]),!p))break}return s.delete(i),s.delete(c),p}return!1};return n(e,t)}process(e){let{textures:t,materials:r}=this,s=0,a=n=>{let i=null;for(let c in r){let m=r[c];this.areEqual(n,m)&&(i=m)}if(i)return s++,i;if(r.push(n),this.shareTextures)for(let c in n){if(!n.hasOwnProperty(c))continue;let m=n[c];if(m&&m.isTexture&&m.image instanceof Image){let d=null;for(let u in t){let l=t[u];if(this.areEqual(l,m)){d=l;break}}d?n[c]=d:t.push(m)}}return n};return e.traverse(n=>{if(n.isMesh&&n.material){let i=n.material;if(Array.isArray(i))for(let c=0;c<i.length;c++)i[c]=a(i[c]);else n.material=a(i)}}),{replaced:s,retained:r.length}}};import{PerspectiveCamera as Na}from"./three.module.js";var Ut=class extends Na{set bokehSize(e){this.fStop=this.getFocalLength()/e}get bokehSize(){return this.getFocalLength()/this.fStop}constructor(...e){super(...e),this.fStop=1.4,this.apertureBlades=0,this.apertureRotation=0,this.focusDistance=25,this.anamorphicRatio=1}copy(e,t){return super.copy(e,t),this.fStop=e.fStop,this.apertureBlades=e.apertureBlades,this.apertureRotation=e.apertureRotation,this.focusDistance=e.focusDistance,this.anamorphicRatio=e.anamorphicRatio,this}};import{Camera as za}from"./three.module.js";var No=class extends za{constructor(){super(),this.isEquirectCamera=!0}};import{SpotLight as Oa}from"./three.module.js";var zo=class extends Oa{constructor(...e){super(...e),this.iesTexture=null,this.radius=0}copy(e,t){return super.copy(e,t),this.iesTexture=e.iesTexture,this.radius=e.radius,this}};import{RectAreaLight as ka}from"./three.module.js";var Oo=class extends ka{constructor(...e){super(...e),this.isCircular=!1}copy(e,t){return super.copy(e,t),this.isCircular=e.isCircular,this}};import{ClampToEdgeWrapping as Ha,Color as Ua,DataTexture as Va,EquirectangularReflectionMapping as Ga,LinearFilter as ko,RepeatWrapping as Wa,RGBAFormat as qa,Spherical as Ya,Vector2 as Uo,FloatType as ja}from"./three.module.js";var he=new Uo,Ho=new Uo,Vt=new Ya,Gt=new Ua,Wt=class extends Va{constructor(e=512,t=512){super(new Float32Array(e*t*4),e,t,qa,ja,Ga,Wa,Ha,ko,ko),this.generationCallback=null}update(){this.dispose(),this.needsUpdate=!0;let{data:e,width:t,height:r}=this.image;for(let s=0;s<t;s++)for(let a=0;a<r;a++){Ho.set(t,r),he.set(s/t,a/r),he.x-=.5,he.y=1-he.y,Vt.theta=he.x*2*Math.PI,Vt.phi=he.y*Math.PI,Vt.radius=1,this.generationCallback(Vt,he,Ho,Gt);let i=4*(a*t+s);e[i+0]=Gt.r,e[i+1]=Gt.g,e[i+2]=Gt.b,e[i+3]=1}}copy(e){return super.copy(e),this.generationCallback=e.generationCallback,this}};import{Color as Vo,Vector3 as Xa}from"./three.module.js";var Go=new Xa,Wo=class extends Wt{constructor(e=512){super(e,e),this.topColor=new Vo().set(16777215),this.bottomColor=new Vo().set(0),this.exponent=2,this.generationCallback=(t,r,s,a)=>{Go.setFromSpherical(t);let n=Go.y*.5+.5;a.lerpColors(this.bottomColor,this.topColor,n**this.exponent)}}copy(e){return super.copy(e),this.topColor.copy(e.topColor),this.bottomColor.copy(e.bottomColor),this}};import{DataTexture as $a,RGBAFormat as Qa,ClampToEdgeWrapping as qo,FloatType as Za,FrontSide as Ka,BackSide as Ja,DoubleSide as ec,NearestFilter as Yo}from"./three.module.js";function qt(o){return`${o.source.uuid}:${o.colorSpace}`}function Yt(o){let e=new Set,t=[];for(let r=0,s=o.length;r<s;r++){let a=o[r],n=qt(a);e.has(n)||(e.add(n),t.push(a))}return t}var $o=45,Le=$o*4,jo=56,Xo=57,si=class{constructor(){this._features={}}isUsed(e){return e in this._features}setUsed(e,t=!0){t===!1?delete this._features[e]:this._features[e]=!0}reset(){this._features={}}},jt=class extends $a{constructor(){super(new Float32Array(4),1,1),this.format=Qa,this.type=Za,this.wrapS=qo,this.wrapT=qo,this.minFilter=Yo,this.magFilter=Yo,this.generateMipmaps=!1,this.threeCompatibilityTransforms=!1,this.features=new si}setCastShadow(e,t){let r=this.image.data,s=e*Le+Xo;r[s]=t?0:1}getCastShadow(e){let t=this.image.data,r=e*Le+Xo;return!t[r]}setMatte(e,t){let r=this.image.data,s=e*Le+jo;r[s]=t?1:0}getMatte(e){let t=this.image.data,r=e*Le+jo;return!!t[r]}updateFrom(e,t){function r(p,g,f=-1){if(g in p&&p[g]){let x=qt(p[g]);return y[x]}else return f}function s(p,g,f){return g in p?p[g]:f}function a(p){return p.map||p.specularMap||p.displacementMap||p.normalMap||p.bumpMap||p.roughnessMap||p.metalnessMap||p.alphaMap||p.emissiveMap||p.clearcoatMap||p.clearcoatNormalMap||p.clearcoatRoughnessMap||p.iridescenceMap||p.iridescenceThicknessMap||p.specularIntensityMap||p.specularColorMap||p.transmissionMap||p.thicknessMap||p.sheenColorMap||p.sheenRoughnessMap||null}function n(p,g,f,x){let T;if(d?T=a(p):T=p[g]&&p[g].isTexture?p[g]:null,T){let b=T.matrix.elements,w=0;f[x+w++]=b[0],f[x+w++]=b[3],f[x+w++]=b[6],w++,f[x+w++]=b[1],f[x+w++]=b[4],f[x+w++]=b[7],w++}return 8}let i=0,c=e.length*$o,m=Math.ceil(Math.sqrt(c))||1,{threeCompatibilityTransforms:d,image:u,features:l}=this,h=Yt(t),y={};for(let p=0,g=h.length;p<g;p++)y[qt(h[p])]=p;u.width!==m&&(this.dispose(),u.data=new Float32Array(m*m*4),u.width=m,u.height=m);let v=u.data;l.reset();for(let p=0,g=e.length;p<g;p++){let f=e[p];if(f.isFogVolumeMaterial){l.setUsed("FOG");for(let b=0;b<Le;b++)v[i+b]=0;v[i+0+0]=f.color.r,v[i+0+1]=f.color.g,v[i+0+2]=f.color.b,v[i+8+3]=s(f,"emissiveIntensity",0),v[i+12+0]=f.emissive.r,v[i+12+1]=f.emissive.g,v[i+12+2]=f.emissive.b,v[i+52+1]=f.density,v[i+52+3]=0,v[i+56+2]=4,i+=Le;continue}v[i++]=f.color.r,v[i++]=f.color.g,v[i++]=f.color.b,v[i++]=r(f,"map"),v[i++]=s(f,"metalness",0),v[i++]=r(f,"metalnessMap"),v[i++]=s(f,"roughness",0),v[i++]=r(f,"roughnessMap"),v[i++]=s(f,"ior",1.5),v[i++]=s(f,"transmission",0),v[i++]=r(f,"transmissionMap"),v[i++]=s(f,"emissiveIntensity",0),"emissive"in f?(v[i++]=f.emissive.r,v[i++]=f.emissive.g,v[i++]=f.emissive.b):(v[i++]=0,v[i++]=0,v[i++]=0),v[i++]=r(f,"emissiveMap"),v[i++]=r(f,"normalMap"),"normalScale"in f?(v[i++]=f.normalScale.x,v[i++]=f.normalScale.y):(v[i++]=1,v[i++]=1),v[i++]=s(f,"clearcoat",0),v[i++]=r(f,"clearcoatMap"),v[i++]=s(f,"clearcoatRoughness",0),v[i++]=r(f,"clearcoatRoughnessMap"),v[i++]=r(f,"clearcoatNormalMap"),"clearcoatNormalScale"in f?(v[i++]=f.clearcoatNormalScale.x,v[i++]=f.clearcoatNormalScale.y):(v[i++]=1,v[i++]=1),i++,v[i++]=s(f,"sheen",0),"sheenColor"in f?(v[i++]=f.sheenColor.r,v[i++]=f.sheenColor.g,v[i++]=f.sheenColor.b):(v[i++]=0,v[i++]=0,v[i++]=0),v[i++]=r(f,"sheenColorMap"),v[i++]=s(f,"sheenRoughness",0),v[i++]=r(f,"sheenRoughnessMap"),v[i++]=r(f,"iridescenceMap"),v[i++]=r(f,"iridescenceThicknessMap"),v[i++]=s(f,"iridescence",0),v[i++]=s(f,"iridescenceIOR",1.3);let x=s(f,"iridescenceThicknessRange",[100,400]);v[i++]=x[0],v[i++]=x[1],"specularColor"in f?(v[i++]=f.specularColor.r,v[i++]=f.specularColor.g,v[i++]=f.specularColor.b):(v[i++]=1,v[i++]=1,v[i++]=1),v[i++]=r(f,"specularColorMap"),v[i++]=s(f,"specularIntensity",1),v[i++]=r(f,"specularIntensityMap");let T=s(f,"thickness",0)===0&&s(f,"attenuationDistance",1/0)===1/0;if(v[i++]=Number(T),i++,"attenuationColor"in f?(v[i++]=f.attenuationColor.r,v[i++]=f.attenuationColor.g,v[i++]=f.attenuationColor.b):(v[i++]=1,v[i++]=1,v[i++]=1),v[i++]=s(f,"attenuationDistance",1/0),v[i++]=r(f,"alphaMap"),v[i++]=f.opacity,v[i++]=f.alphaTest,!T&&f.transmission>0)v[i++]=0;else switch(f.side){case Ka:v[i++]=1;break;case Ja:v[i++]=-1;break;case ec:v[i++]=0;break}i++,i++,v[i++]=Number(f.vertexColors)|Number(f.flatShading)<<1,v[i++]=Number(f.transparent),i+=n(f,"map",v,i),i+=n(f,"metalnessMap",v,i),i+=n(f,"roughnessMap",v,i),i+=n(f,"transmissionMap",v,i),i+=n(f,"emissiveMap",v,i),i+=n(f,"normalMap",v,i),i+=n(f,"clearcoatMap",v,i),i+=n(f,"clearcoatNormalMap",v,i),i+=n(f,"clearcoatRoughnessMap",v,i),i+=n(f,"sheenColorMap",v,i),i+=n(f,"sheenRoughnessMap",v,i),i+=n(f,"iridescenceMap",v,i),i+=n(f,"iridescenceThicknessMap",v,i),i+=n(f,"specularColorMap",v,i),i+=n(f,"specularIntensityMap",v,i)}this.needsUpdate=!0}};import{WebGLArrayRenderTarget as tc,RGBAFormat as rc,UnsignedByteType as ic,Color as oc,RepeatWrapping as Qo,LinearFilter as Zo,NoToneMapping as sc,ShaderMaterial as nc}from"./three.module.js";var Ko=new oc,Xt=class extends tc{constructor(...e){super(...e);let t=this.texture;t.format=rc,t.type=ic,t.minFilter=Zo,t.magFilter=Zo,t.wrapS=Qo,t.wrapT=Qo,t.setTextures=(...s)=>{this.setTextures(...s)};let r=new W(new ni);this.fsQuad=r}setTextures(e,t,r,s){let a=Yt(s),n=e.getRenderTarget(),i=e.toneMapping,c=e.getClearAlpha();e.getClearColor(Ko);let m=a.length||1;this.setSize(t,r,m),e.setClearColor(0,0),e.toneMapping=sc;let d=this.fsQuad;for(let u=0,l=m;u<l;u++){let h=a[u];h&&(h.matrixAutoUpdate=!1,h.matrix.identity(),d.material.map=h,e.setRenderTarget(this,u),d.render(e),h.updateMatrix(),h.matrixAutoUpdate=!0)}d.material.map=null,e.setClearColor(Ko,c),e.setRenderTarget(n),e.toneMapping=i}dispose(){super.dispose(),this.fsQuad.dispose()}},ni=class extends nc{get map(){return this.uniforms.map.value}set map(e){this.uniforms.map.value=e}constructor(){super({uniforms:{map:{value:null}},vertexShader:`
				varying vec2 vUv;
				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}
			`,fragmentShader:`
				uniform sampler2D map;
				varying vec2 vUv;
				void main() {

					gl_FragColor = texture2D( map, vUv );

				}
			`})}};import{DataTexture as ai,RedFormat as Jo,LinearFilter as Ne,DataUtils as ge,HalfFloatType as ne,Source as cc,RepeatWrapping as ci,RGBAFormat as lc,FloatType as uc,ClampToEdgeWrapping as fc}from"./three.module.js";import{DataUtils as ac}from"./three.module.js";function pe(o){let e=new Uint16Array(o.length);for(let t=0,r=o.length;t<r;++t)e[t]=ac.toHalfFloat(o[t]);return e}function es(o,e,t=0,r=o.length){let s=t,a=t+r-1;for(;s<a;){let n=s+a>>1;o[n]<e?s=n+1:a=n}return s-t}function mc(o,e,t){return .2126*o+.7152*e+.0722*t}function dc(o,e=ne){let t=o.clone();t.source=new cc({...t.image});let{width:r,height:s,data:a}=t.image,n=a;if(t.type!==e){e===ne?n=new Uint16Array(a.length):n=new Float32Array(a.length);let i;a instanceof Int8Array||a instanceof Int16Array||a instanceof Int32Array?i=2**(8*a.BYTES_PER_ELEMENT-1)-1:i=2**(8*a.BYTES_PER_ELEMENT)-1;for(let c=0,m=a.length;c<m;c++){let d=a[c];t.type===ne&&(d=ge.fromHalfFloat(a[c])),t.type!==uc&&t.type!==ne&&(d/=i),e===ne&&(n[c]=ge.toHalfFloat(d))}t.image.data=n,t.type=e}if(t.flipY){let i=n;n=n.slice();for(let c=0;c<s;c++)for(let m=0;m<r;m++){let d=s-c-1,u=4*(c*r+m),l=4*(d*r+m);n[l+0]=i[u+0],n[l+1]=i[u+1],n[l+2]=i[u+2],n[l+3]=i[u+3]}t.flipY=!1,t.image.data=n}return t}var $t=class{constructor(){let e=new ai(pe(new Float32Array([1,1,1,1])),1,1);e.type=ne,e.format=lc,e.minFilter=Ne,e.magFilter=Ne,e.wrapS=ci,e.wrapT=ci,e.generateMipmaps=!1,e.needsUpdate=!0;let t=new ai(pe(new Float32Array([0,1])),1,2);t.type=ne,t.format=Jo,t.minFilter=Ne,t.magFilter=Ne,t.generateMipmaps=!1,t.needsUpdate=!0;let r=new ai(pe(new Float32Array([0,0,1,1])),2,2);r.type=ne,r.format=Jo,r.minFilter=Ne,r.magFilter=Ne,r.generateMipmaps=!1,r.needsUpdate=!0,this.map=e,this.marginalWeights=t,this.conditionalWeights=r,this.totalSum=1}dispose(){this.marginalWeights.dispose(),this.conditionalWeights.dispose(),this.map.dispose()}updateFrom(e){let t=dc(e);t.wrapS=ci,t.wrapT=fc;let{width:r,height:s,data:a}=t.image,n=new Float32Array(r*s),i=new Float32Array(r*s),c=new Float32Array(s),m=new Float32Array(s),d=0,u=0;for(let p=0;p<s;p++){let g=0;for(let f=0;f<r;f++){let x=p*r+f,T=ge.fromHalfFloat(a[4*x+0]),b=ge.fromHalfFloat(a[4*x+1]),w=ge.fromHalfFloat(a[4*x+2]),S=mc(T,b,w);g+=S,d+=S,n[x]=S,i[x]=g}if(g!==0)for(let f=p*r,x=p*r+r;f<x;f++)n[f]/=g,i[f]/=g;u+=g,c[p]=g,m[p]=u}if(u!==0)for(let p=0,g=c.length;p<g;p++)c[p]/=u,m[p]/=u;let l=new Uint16Array(s),h=new Uint16Array(r*s);for(let p=0;p<s;p++){let g=(p+1)/s,f=es(m,g);l[p]=ge.toHalfFloat((f+.5)/s)}for(let p=0;p<s;p++)for(let g=0;g<r;g++){let f=p*r+g,x=(g+1)/r,T=es(i,x,p*r,r);h[f]=ge.toHalfFloat((T+.5)/r)}this.dispose();let{marginalWeights:y,conditionalWeights:v}=this;y.image={width:s,height:1,data:l},y.needsUpdate=!0,v.image={width:r,height:s,data:h},v.needsUpdate=!0,this.totalSum=d,this.map=t}};var Qt=class{constructor(){this.bokehSize=0,this.apertureBlades=0,this.apertureRotation=0,this.focusDistance=10,this.anamorphicRatio=1}updateFrom(e){e instanceof Ut?(this.bokehSize=e.bokehSize,this.apertureBlades=e.apertureBlades,this.apertureRotation=e.apertureRotation,this.focusDistance=e.focusDistance,this.anamorphicRatio=e.anamorphicRatio):(this.bokehSize=0,this.apertureRotation=0,this.apertureBlades=0,this.focusDistance=10,this.anamorphicRatio=1)}};import{DataTexture as hc,RGBAFormat as pc,ClampToEdgeWrapping as ts,FloatType as gc,Vector3 as et,Quaternion as vc,Matrix4 as xc,NearestFilter as rs}from"./three.module.js";var li=6,yc=0,bc=1,Tc=2,wc=3,Sc=4,Zt=class{constructor(){let e=new hc(new Float32Array(4),1,1);e.format=pc,e.type=gc,e.wrapS=ts,e.wrapT=ts,e.generateMipmaps=!1,e.minFilter=rs,e.magFilter=rs,this.tex=e,this.count=0}updateFrom(e,t=[]){let r=this.tex,s=Math.max(e.length*li,1),a=Math.ceil(Math.sqrt(s));r.image.width!==a&&(r.dispose(),r.image.data=new Float32Array(a*a*4),r.image.width=a,r.image.height=a);let n=r.image.data,i=new et,c=new et,m=new xc,d=new vc,u=new et,l=new et,h=new et(0,1,0);for(let y=0,v=e.length;y<v;y++){let p=e[y],g=y*li*4,f=0;for(let T=0;T<li*4;T++)n[g+T]=0;p.getWorldPosition(c),n[g+f++]=c.x,n[g+f++]=c.y,n[g+f++]=c.z;let x=yc;if(p.isRectAreaLight&&p.isCircular?x=bc:p.isSpotLight?x=Tc:p.isDirectionalLight?x=wc:p.isPointLight&&(x=Sc),n[g+f++]=x,n[g+f++]=p.color.r,n[g+f++]=p.color.g,n[g+f++]=p.color.b,n[g+f++]=p.intensity,p.getWorldQuaternion(d),p.isRectAreaLight)i.set(p.width,0,0).applyQuaternion(d),n[g+f++]=i.x,n[g+f++]=i.y,n[g+f++]=i.z,f++,c.set(0,p.height,0).applyQuaternion(d),n[g+f++]=c.x,n[g+f++]=c.y,n[g+f++]=c.z,n[g+f++]=i.cross(c).length()*(p.isCircular?Math.PI/4:1);else if(p.isSpotLight){let T=p.radius||0;u.setFromMatrixPosition(p.matrixWorld),l.setFromMatrixPosition(p.target.matrixWorld),m.lookAt(u,l,h),d.setFromRotationMatrix(m),i.set(1,0,0).applyQuaternion(d),n[g+f++]=i.x,n[g+f++]=i.y,n[g+f++]=i.z,f++,c.set(0,1,0).applyQuaternion(d),n[g+f++]=c.x,n[g+f++]=c.y,n[g+f++]=c.z,n[g+f++]=Math.PI*T*T,n[g+f++]=T,n[g+f++]=p.decay,n[g+f++]=p.distance,n[g+f++]=Math.cos(p.angle),n[g+f++]=Math.cos(p.angle*(1-p.penumbra)),n[g+f++]=p.iesTexture?t.indexOf(p.iesTexture):-1}else if(p.isPointLight){let T=i.setFromMatrixPosition(p.matrixWorld);n[g+f++]=T.x,n[g+f++]=T.y,n[g+f++]=T.z,f++,f+=4,f+=1,n[g+f++]=p.decay,n[g+f++]=p.distance}else if(p.isDirectionalLight){let T=i.setFromMatrixPosition(p.matrixWorld),b=c.setFromMatrixPosition(p.target.matrixWorld);l.subVectors(T,b).normalize(),n[g+f++]=l.x,n[g+f++]=l.y,n[g+f++]=l.z}}r.needsUpdate=!0,this.count=e.length}};import{ClampToEdgeWrapping as as,Color as _c,HalfFloatType as Rc,LinearFilter as cs,MeshBasicMaterial as Mc,NoToneMapping as Fc,RGBAFormat as Pc,WebGLArrayRenderTarget as Dc}from"./three.module.js";import{DataTexture as is,FileLoader as Ac,HalfFloatType as os,LinearFilter as Kt,RedFormat as ss,MathUtils as ui,Loader as Ic}from"./three.module.js";function ns(o){let e=this,t=o.split(`
`),r=0,s;e.verAngles=[],e.horAngles=[],e.candelaValues=[],e.tiltData={},e.tiltData.angles=[],e.tiltData.mulFactors=[];function a(l){return l=l.trim(),l=l.replace(/,/g," "),l=l.replace(/\s\s+/g," "),l.split(" ")}function n(l,h){for(;;){let y=t[r++],v=a(y);for(let p=0;p<v.length;++p)h.push(Number(v[p]));if(h.length===l)break}}function i(){let l=t[r++],h=a(l);e.tiltData.lampToLumGeometry=Number(h[0]),l=t[r++],h=a(l),e.tiltData.numAngles=Number(h[0]),n(e.tiltData.numAngles,e.tiltData.angles),n(e.tiltData.numAngles,e.tiltData.mulFactors)}function c(){let l=[];n(10,l),e.count=Number(l[0]),e.lumens=Number(l[1]),e.multiplier=Number(l[2]),e.numVerAngles=Number(l[3]),e.numHorAngles=Number(l[4]),e.gonioType=Number(l[5]),e.units=Number(l[6]),e.width=Number(l[7]),e.length=Number(l[8]),e.height=Number(l[9])}function m(){let l=[];n(3,l),e.ballFactor=Number(l[0]),e.blpFactor=Number(l[1]),e.inputWatts=Number(l[2])}for(;s=t[r++],!s.includes("TILT"););s.includes("NONE")||s.includes("INCLUDE")&&i(),c(),m();for(let l=0;l<e.numHorAngles;++l)e.candelaValues.push([]);n(e.numVerAngles,e.verAngles),n(e.numHorAngles,e.horAngles);for(let l=0;l<e.numHorAngles;++l)n(e.numVerAngles,e.candelaValues[l]);for(let l=0;l<e.numHorAngles;++l)for(let h=0;h<e.numVerAngles;++h)e.candelaValues[l][h]*=e.candelaValues[l][h]*e.multiplier*e.ballFactor*e.blpFactor;let d=-1;for(let l=0;l<e.numHorAngles;++l)for(let h=0;h<e.numVerAngles;++h){let y=e.candelaValues[l][h];d=d<y?y:d}if(!0&&d>0)for(let l=0;l<e.numHorAngles;++l)for(let h=0;h<e.numVerAngles;++h)e.candelaValues[l][h]/=d}var Jt=class extends Ic{_getIESValues(e){let a=new Float32Array(64800);function n(m,d){let u=0,l=0,h=0,y=0,v=0,p=0;for(let A=0;A<e.numHorAngles-1;++A)if(d<e.horAngles[A+1]||A==e.numHorAngles-2){l=A,h=e.horAngles[A],y=e.horAngles[A+1];break}for(let A=0;A<e.numVerAngles-1;++A)if(m<e.verAngles[A+1]||A==e.numVerAngles-2){u=A,v=e.verAngles[A],p=e.verAngles[A+1];break}let g=y-h,f=p-v;if(f===0)return 0;let x=g===0?0:(d-h)/g,T=(m-v)/f,b=g===0?l:l+1,w=ui.lerp(e.candelaValues[l][u],e.candelaValues[b][u],x),S=ui.lerp(e.candelaValues[l][u+1],e.candelaValues[b][u+1],x);return ui.lerp(w,S,T)}let i=e.horAngles[0],c=e.horAngles[e.numHorAngles-1];for(let m=0;m<64800;++m){let d=m%360,u=Math.floor(m/360);c-i!==0&&(d<i||d>=c)&&(d%=c*2,d>c&&(d=c*2-d)),a[m]=n(u,d)}return a}load(e,t,r,s){let a=new Ac(this.manager);a.setResponseType("text"),a.setCrossOrigin(this.crossOrigin),a.setWithCredentials(this.withCredentials),a.setPath(this.path),a.setRequestHeader(this.requestHeader);let n=new is(null,360,180,ss,os);return n.minFilter=Kt,n.magFilter=Kt,a.load(e,i=>{let c=new ns(i);n.image.data=pe(this._getIESValues(c)),n.needsUpdate=!0,t!==void 0&&t(n)},r,s),n}parse(e){let t=new ns(e),r=new is(null,360,180,ss,os);return r.minFilter=Kt,r.magFilter=Kt,r.image.data=pe(this._getIESValues(t)),r.needsUpdate=!0,r}};var ls=new _c,er=class extends Dc{constructor(...e){super(...e);let t=this.texture;t.format=Pc,t.type=Rc,t.minFilter=cs,t.magFilter=cs,t.wrapS=as,t.wrapT=as,t.generateMipmaps=!1,t.updateFrom=(...s)=>{this.updateFrom(...s)};let r=new W(new Mc);this.fsQuad=r,this.iesLoader=new Jt}async updateFrom(e,t){let r=e.getRenderTarget(),s=e.toneMapping,a=e.getClearAlpha();e.getClearColor(ls);let n=t.length||1;this.setSize(360,180,n),e.setClearColor(0,0),e.toneMapping=Fc;let i=this.fsQuad;for(let c=0,m=n;c<m;c++){let d=t[c];d&&(d.matrixAutoUpdate=!1,d.matrix.identity(),i.material.map=d,i.material.transparent=!0,e.setRenderTarget(this,c),i.render(e),d.updateMatrix(),d.matrixAutoUpdate=!0)}i.material.map=null,e.setClearColor(ls,a),e.setRenderTarget(r),e.toneMapping=s,i.dispose()}dispose(){super.dispose(),this.fsQuad.dispose()}};import{WebGLRenderTarget as Cc,RGBAFormat as us,HalfFloatType as fs,PMREMGenerator as Bc,DataTexture as Ec,EquirectangularReflectionMapping as Lc}from"./three.module.js";var tr=`

	// TODO: possibly this should be renamed something related to material or path tracing logic

	#ifndef RAY_OFFSET
	#define RAY_OFFSET 1e-4
	#endif

	// adjust the hit point by the surface normal by a factor of some offset and the
	// maximum component-wise value of the current point to accommodate floating point
	// error as values increase.
	vec3 stepRayOrigin( vec3 rayOrigin, vec3 rayDirection, vec3 offset, float dist ) {

		vec3 point = rayOrigin + rayDirection * dist;
		vec3 absPoint = abs( point );
		float maxPoint = max( absPoint.x, max( absPoint.y, absPoint.z ) );
		return point + offset * ( maxPoint + 1.0 ) * RAY_OFFSET;

	}

	// https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_volume/README.md#attenuation
	vec3 transmissionAttenuation( float dist, vec3 attColor, float attDist ) {

		vec3 ot = - log( attColor ) / attDist;
		return exp( - ot * dist );

	}

	vec3 getHalfVector( vec3 wi, vec3 wo, float eta ) {

		// get the half vector - assuming if the light incident vector is on the other side
		// of the that it's transmissive.
		vec3 h;
		if ( wi.z > 0.0 ) {

			h = normalize( wi + wo );

		} else {

			// Scale by the ior ratio to retrieve the appropriate half vector
			// From Section 2.2 on computing the transmission half vector:
			// https://blog.selfshadow.com/publications/s2015-shading-course/burley/s2015_pbs_disney_bsdf_notes.pdf
			h = normalize( wi + wo * eta );

		}

		h *= sign( h.z );
		return h;

	}

	vec3 getHalfVector( vec3 a, vec3 b ) {

		return normalize( a + b );

	}

	// The discrepancy between interpolated surface normal and geometry normal can cause issues when a ray
	// is cast that is on the top side of the geometry normal plane but below the surface normal plane. If
	// we find a ray like that we ignore it to avoid artifacts.
	// This function returns if the direction is on the same side of both planes.
	bool isDirectionValid( vec3 direction, vec3 surfaceNormal, vec3 geometryNormal ) {

		bool aboveSurfaceNormal = dot( direction, surfaceNormal ) > 0.0;
		bool aboveGeometryNormal = dot( direction, geometryNormal ) > 0.0;
		return aboveSurfaceNormal == aboveGeometryNormal;

	}

	// ray sampling x and z are swapped to align with expected background view
	vec2 equirectDirectionToUv( vec3 direction ) {

		// from Spherical.setFromCartesianCoords
		vec2 uv = vec2( atan( direction.z, direction.x ), acos( direction.y ) );
		uv /= vec2( 2.0 * PI, PI );

		// apply adjustments to get values in range [0, 1] and y right side up
		uv.x += 0.5;
		uv.y = 1.0 - uv.y;
		return uv;

	}

	vec3 equirectUvToDirection( vec2 uv ) {

		// undo above adjustments
		uv.x -= 0.5;
		uv.y = 1.0 - uv.y;

		// from Vector3.setFromSphericalCoords
		float theta = uv.x * 2.0 * PI;
		float phi = uv.y * PI;

		float sinPhi = sin( phi );

		return vec3( sinPhi * cos( theta ), cos( phi ), sinPhi * sin( theta ) );

	}

	// power heuristic for multiple importance sampling
	float misHeuristic( float a, float b ) {

		float aa = a * a;
		float bb = b * b;
		return aa / ( aa + bb );

	}

	// tentFilter from Peter Shirley's 'Realistic Ray Tracing (2nd Edition)' book, pg. 60
	// erichlof/THREE.js-PathTracing-Renderer/
	float tentFilter( float x ) {

		return x < 0.5 ? sqrt( 2.0 * x ) - 1.0 : 1.0 - sqrt( 2.0 - ( 2.0 * x ) );

	}
`;var fi=class extends U{constructor(){super({uniforms:{envMap:{value:null},blur:{value:0}},vertexShader:`

				varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}

			`,fragmentShader:`

				#include <common>
				#include <cube_uv_reflection_fragment>

				${tr}

				uniform sampler2D envMap;
				uniform float blur;
				varying vec2 vUv;
				void main() {

					vec3 rayDirection = equirectUvToDirection( vUv );
					gl_FragColor = textureCubeUV( envMap, rayDirection, blur );

				}

			`})}},ms=class{constructor(e){this.renderer=e,this.pmremGenerator=new Bc(e),this.copyQuad=new W(new fi),this.renderTarget=new Cc(1,1,{type:fs,format:us})}dispose(){this.pmremGenerator.dispose(),this.copyQuad.dispose(),this.renderTarget.dispose()}generate(e,t){let{pmremGenerator:r,renderTarget:s,copyQuad:a,renderer:n}=this,i=r.fromEquirectangular(e),{width:c,height:m}=e.image;s.setSize(c,m),a.material.envMap=i.texture,a.material.blur=t;let d=n.getRenderTarget(),u=n.autoClear;n.setRenderTarget(s),n.autoClear=!0,a.render(n),n.setRenderTarget(d),n.autoClear=u;let l=new Uint16Array(c*m*4);n.readRenderTargetPixels(s,0,0,c,m,l);let h=new Ec(l,c,m,us,fs);return h.minFilter=e.minFilter,h.magFilter=e.magFilter,h.wrapS=e.wrapS,h.wrapT=e.wrapT,h.mapping=Lc,h.needsUpdate=!0,i.dispose(),h}};import{NoBlending as Nc}from"./three.module.js";var ds=class extends U{constructor(e){super({blending:Nc,transparent:!1,depthWrite:!1,depthTest:!1,defines:{USE_SLIDER:0},uniforms:{sigma:{value:5},threshold:{value:.03},kSigma:{value:1},map:{value:null}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}

			`,fragmentShader:`

				//~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
				//  Copyright (c) 2018-2019 Michele Morrone
				//  All rights reserved.
				//
				//  https://michelemorrone.eu - https://BrutPitt.com
				//
				//  me@michelemorrone.eu - brutpitt@gmail.com
				//  twitter: @BrutPitt - github: BrutPitt
				//
				//  https://github.com/BrutPitt/glslSmartDeNoise/
				//
				//  This software is distributed under the terms of the BSD 2-Clause license
				//~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

				uniform sampler2D map;

				uniform float sigma;
				uniform float threshold;
				uniform float kSigma;

				varying vec2 vUv;

				#define INV_SQRT_OF_2PI 0.39894228040143267793994605993439
				#define INV_PI 0.31830988618379067153776752674503

				// Parameters:
				//	 sampler2D tex	 - sampler image / texture
				//	 vec2 uv		   - actual fragment coord
				//	 float sigma  >  0 - sigma Standard Deviation
				//	 float kSigma >= 0 - sigma coefficient
				//		 kSigma * sigma  -->  radius of the circular kernel
				//	 float threshold   - edge sharpening threshold
				vec4 smartDeNoise( sampler2D tex, vec2 uv, float sigma, float kSigma, float threshold ) {

					float radius = round( kSigma * sigma );
					float radQ = radius * radius;

					float invSigmaQx2 = 0.5 / ( sigma * sigma );
					float invSigmaQx2PI = INV_PI * invSigmaQx2;

					float invThresholdSqx2 = 0.5 / ( threshold * threshold );
					float invThresholdSqrt2PI = INV_SQRT_OF_2PI / threshold;

					vec4 centrPx = texture2D( tex, uv );
					centrPx.rgb *= centrPx.a;

					float zBuff = 0.0;
					vec4 aBuff = vec4( 0.0 );
					vec2 size = vec2( textureSize( tex, 0 ) );

					vec2 d;
					for ( d.x = - radius; d.x <= radius; d.x ++ ) {

						float pt = sqrt( radQ - d.x * d.x );

						for ( d.y = - pt; d.y <= pt; d.y ++ ) {

							float blurFactor = exp( - dot( d, d ) * invSigmaQx2 ) * invSigmaQx2PI;

							vec4 walkPx = texture2D( tex, uv + d / size );
							walkPx.rgb *= walkPx.a;

							vec4 dC = walkPx - centrPx;
							float deltaFactor = exp( - dot( dC.rgba, dC.rgba ) * invThresholdSqx2 ) * invThresholdSqrt2PI * blurFactor;

							zBuff += deltaFactor;
							aBuff += deltaFactor * walkPx;

						}

					}

					return aBuff / zBuff;

				}

				void main() {

					gl_FragColor = smartDeNoise( map, vec2( vUv.x, vUv.y ), sigma, kSigma, threshold );
					#include <tonemapping_fragment>
					#include <colorspace_fragment>
					#include <premultiplied_alpha_fragment>

				}

			`}),this.setValues(e)}};import{Color as hs,NoBlending as zc}from"./three.module.js";var ps=class extends U{constructor(e){super({defines:{FEATURE_BIN:0},uniforms:{map:{value:null},minColor:{value:new hs(0)},minValue:{value:0},maxColor:{value:new hs(16777215)},maxValue:{value:10},field:{value:0},power:{value:1}},blending:zc,vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				uniform sampler2D map;
				uniform vec3 minColor;
				uniform float minValue;
				uniform vec3 maxColor;
				uniform float maxValue;
				uniform int field;
				uniform float power;

				varying vec2 vUv;

				void main() {

					float value = texture( map, vUv )[ field ];

					#if FEATURE_BIN

					value = ceil( value );

					#endif

					float t = smoothstep( minValue, maxValue, value );
					t = pow( t, power );

					gl_FragColor.rgb = vec3( mix( minColor, maxColor, t ) );
					gl_FragColor.a = 1.0;

					#include <colorspace_fragment>

				}`}),this.setValues(e)}};import{NoBlending as Oc,Color as rr,Vector2 as gs,Vector4 as kc}from"./three.module.js";var vs=class extends U{get graphFunctionSnippet(){return this._graphFunctionSnippet}set graphFunctionSnippet(e){this._graphFunctionSnippet=e}constructor(e){super({blending:Oc,transparent:!1,depthWrite:!1,depthTest:!1,defines:{USE_SLIDER:0},uniforms:{dim:{value:!0},thickness:{value:1},graphCount:{value:4},graphDisplay:{value:new kc(1,1,1,1)},overlay:{value:!0},xRange:{value:new gs(-2,2)},yRange:{value:new gs(-2,2)},colors:{value:[new rr(15277667).convertSRGBToLinear(),new rr(5025616).convertSRGBToLinear(),new rr(240116).convertSRGBToLinear(),new rr(16761095).convertSRGBToLinear()]}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}

			`,fragmentShader:`
				varying vec2 vUv;
				uniform bool overlay;
				uniform bool dim;
				uniform bvec4 graphDisplay;
				uniform float graphCount;
				uniform float thickness;
				uniform vec2 xRange;
				uniform vec2 yRange;
				uniform vec3 colors[ 4 ];

				__FUNCTION_CONTENT__

				float map( float _min, float _max, float v ) {

					float len = _max - _min;
					return _min + len * v;

				}

				vec3 getBackground( vec2 point, float steepness ) {

					vec2 pw = fwidth( point );
					vec2 halfWidth = pw * 0.5;

					// x, y axes
					vec2 distToZero = smoothstep(
						- halfWidth * 0.5,
						halfWidth * 0.5,
						abs( point.xy ) - pw
					);

					// 1 unit markers
					vec2 temp;
					vec2 modAxis = abs( modf( point + vec2( 0.5 ), temp ) ) - 0.5;
					vec2 distToAxis = smoothstep(
						- halfWidth,
						halfWidth,
						abs( modAxis.xy ) - pw * 0.5
					);

					// if we're at a chart boundary then remove the artifacts
					if ( abs( pw.y ) > steepness * 0.5 ) {

						distToZero.y = 1.0;
						distToAxis.y = 1.0;

					}

					// mix colors into a background color
					float axisIntensity = 1.0 - min( distToZero.x, distToZero.y );
					float markerIntensity = 1.0 - min( distToAxis.x, distToAxis.y );

					vec3 markerColor = mix( vec3( 0.005 ), vec3( 0.05 ), markerIntensity );
					vec3 backgroundColor = mix( markerColor, vec3( 0.2 ), axisIntensity );
					return backgroundColor;

				}

				void main() {

					// from uniforms
					float sectionCount = overlay ? 1.0 : graphCount;
					float yWidth = abs( yRange.y - yRange.x );

					// separate into sections
					float _section;
					float sectionY = modf( sectionCount * vUv.y, _section );
					int section = int( sectionCount - _section - 1.0 );

					// get the current point
					vec2 point = vec2(
						map( xRange.x, xRange.y, vUv.x ),
						map( yRange.x, yRange.y, sectionY )
					);

					// get the results
					vec4 result = graphFunction( point.x );
					vec4 delta = result - vec4( point.y );
					vec4 halfDdf = fwidth( delta ) * 0.5;
					if ( fwidth( point.y ) > yWidth * 0.5 ) {

						halfDdf = vec4( 0.0 );

					}

					// graph display intensity
					vec4 graph = smoothstep( - halfDdf, halfDdf, abs( delta ) - thickness * halfDdf );

					// initialize the background
					gl_FragColor.rgb = getBackground( point, yWidth );
					gl_FragColor.a = 1.0;

					if ( dim && ( point.x < 0.0 || point.y < 0.0 ) ) {

						graph = mix(
							vec4( 1.0 ),
							graph,
							0.05
						);

					}

					// color the charts
					if ( sectionCount > 1.0 ) {

						if ( graphDisplay[ section ] ) {

							gl_FragColor.rgb = mix(
								colors[ section ],
								gl_FragColor.rgb,
								graph[ section ]
							);

						}

					} else {

						for ( int i = 0; i < int( graphCount ); i ++ ) {

							if ( graphDisplay[ i ] ) {

								gl_FragColor.rgb = mix(
									colors[ i ],
									gl_FragColor.rgb,
									graph[ i ]
								);

							}

						}

					}

					#include <colorspace_fragment>

				}

			`}),this._graphFunctionSnippet=`
			vec4 graphFunctionSnippet( float x ) {

				return vec4(
					sin( x * 3.1415926535 ),
					cos( x ),
					0.0,
					0.0
				);

			}
		`,this.setValues(e)}onBeforeCompile(e){return e.fragmentShader=e.fragmentShader.replace("__FUNCTION_CONTENT__",this._graphFunctionSnippet),e}customProgramCacheKey(){return this._graphFunctionSnippet}};import{Matrix4 as di,Vector2 as Jc}from"./three.module.js";import{DataArrayTexture as Hc,FloatType as Uc,RGBAFormat as Vc}from"./three.module.js";function xs(o,e,t,r,s){if(e>r)throw new Error;let a=o.length/e,n=o.constructor.BYTES_PER_ELEMENT*8,i=1;switch(o.constructor){case Uint8Array:case Uint16Array:case Uint32Array:i=2**n-1;break;case Int8Array:case Int16Array:case Int32Array:i=2**(n-1)-1;break}for(let c=0;c<a;c++){let m=4*c,d=e*c;for(let u=0;u<r;u++)t[s+m+u]=e>=u+1?o[d+u]/i:0}}var ir=class extends Hc{constructor(){super(),this._textures=[],this.type=Uc,this.format=Vc,this.internalFormat="RGBA32F"}updateAttribute(e,t){let r=this._textures[e];r.updateFrom(t);let s=r.image,a=this.image;if(s.width!==a.width||s.height!==a.height)throw new Error("FloatAttributeTextureArray: Attribute must be the same dimensions when updating single layer.");let{width:n,height:i,data:c}=a,d=n*i*4*e,u=t.itemSize;u===3&&(u=4),xs(r.image.data,u,c,4,d),this.dispose(),this.needsUpdate=!0}setAttributes(e){let t=e[0].count,r=e.length;for(let u=0,l=r;u<l;u++)if(e[u].count!==t)throw new Error("FloatAttributeTextureArray: All attributes must have the same item count.");let s=this._textures;for(;s.length<r;){let u=new Ee;s.push(u)}for(;s.length>r;)s.pop();for(let u=0,l=r;u<l;u++)s[u].updateFrom(e[u]);let n=s[0].image,i=this.image;(n.width!==i.width||n.height!==i.height||n.depth!==r)&&(i.width=n.width,i.height=n.height,i.depth=r,i.data=new Float32Array(i.width*i.height*i.depth*4));let{data:c,width:m,height:d}=i;for(let u=0,l=r;u<l;u++){let h=s[u],v=m*d*4*u,p=e[u].itemSize;p===3&&(p=4),xs(h.image.data,p,c,4,v)}this.dispose(),this.needsUpdate=!0}};var or=class extends ir{updateNormalAttribute(e){this.updateAttribute(0,e)}updateTangentAttribute(e){this.updateAttribute(1,e)}updateUvAttribute(e){this.updateAttribute(2,e)}updateColorAttribute(e){this.updateAttribute(3,e)}updateFrom(e,t,r,s){this.setAttributes([e,t,r,s])}};var ys=`

	struct PhysicalCamera {

		float focusDistance;
		float anamorphicRatio;
		float bokehSize;
		int apertureBlades;
		float apertureRotation;

	};

`;var bs=`

	struct EquirectHdrInfo {

		sampler2D marginalWeights;
		sampler2D conditionalWeights;
		sampler2D map;

		float totalSum;

	};

`;var Ts=`

	#define RECT_AREA_LIGHT_TYPE 0
	#define CIRC_AREA_LIGHT_TYPE 1
	#define SPOT_LIGHT_TYPE 2
	#define DIR_LIGHT_TYPE 3
	#define POINT_LIGHT_TYPE 4

	struct LightsInfo {

		sampler2D tex;
		uint count;

	};

	struct Light {

		vec3 position;
		int type;

		vec3 color;
		float intensity;

		vec3 u;
		vec3 v;
		float area;

		// spot light fields
		float radius;
		float near;
		float decay;
		float distance;
		float coneCos;
		float penumbraCos;
		int iesProfile;

	};

	Light readLightInfo( sampler2D tex, uint index ) {

		uint i = index * 6u;

		vec4 s0 = texelFetch1D( tex, i + 0u );
		vec4 s1 = texelFetch1D( tex, i + 1u );
		vec4 s2 = texelFetch1D( tex, i + 2u );
		vec4 s3 = texelFetch1D( tex, i + 3u );

		Light l;
		l.position = s0.rgb;
		l.type = int( round( s0.a ) );

		l.color = s1.rgb;
		l.intensity = s1.a;

		l.u = s2.rgb;
		l.v = s3.rgb;
		l.area = s3.a;

		if ( l.type == SPOT_LIGHT_TYPE || l.type == POINT_LIGHT_TYPE ) {

			vec4 s4 = texelFetch1D( tex, i + 4u );
			vec4 s5 = texelFetch1D( tex, i + 5u );
			l.radius = s4.r;
			l.decay = s4.g;
			l.distance = s4.b;
			l.coneCos = s4.a;

			l.penumbraCos = s5.r;
			l.iesProfile = int( round( s5.g ) );

		} else {

			l.radius = 0.0;
			l.decay = 0.0;
			l.distance = 0.0;

			l.coneCos = 0.0;
			l.penumbraCos = 0.0;
			l.iesProfile = - 1;

		}

		return l;

	}

`;var ws=`

	struct Material {

		vec3 color;
		int map;

		float metalness;
		int metalnessMap;

		float roughness;
		int roughnessMap;

		float ior;
		float transmission;
		int transmissionMap;

		float emissiveIntensity;
		vec3 emissive;
		int emissiveMap;

		int normalMap;
		vec2 normalScale;

		float clearcoat;
		int clearcoatMap;
		int clearcoatNormalMap;
		vec2 clearcoatNormalScale;
		float clearcoatRoughness;
		int clearcoatRoughnessMap;

		int iridescenceMap;
		int iridescenceThicknessMap;
		float iridescence;
		float iridescenceIor;
		float iridescenceThicknessMinimum;
		float iridescenceThicknessMaximum;

		vec3 specularColor;
		int specularColorMap;

		float specularIntensity;
		int specularIntensityMap;
		bool thinFilm;

		vec3 attenuationColor;
		float attenuationDistance;

		int alphaMap;

		bool castShadow;
		float opacity;
		float alphaTest;

		float side;
		bool matte;

		float sheen;
		vec3 sheenColor;
		int sheenColorMap;
		float sheenRoughness;
		int sheenRoughnessMap;

		bool vertexColors;
		bool flatShading;
		bool transparent;
		bool fogVolume;

		mat3 mapTransform;
		mat3 metalnessMapTransform;
		mat3 roughnessMapTransform;
		mat3 transmissionMapTransform;
		mat3 emissiveMapTransform;
		mat3 normalMapTransform;
		mat3 clearcoatMapTransform;
		mat3 clearcoatNormalMapTransform;
		mat3 clearcoatRoughnessMapTransform;
		mat3 sheenColorMapTransform;
		mat3 sheenRoughnessMapTransform;
		mat3 iridescenceMapTransform;
		mat3 iridescenceThicknessMapTransform;
		mat3 specularColorMapTransform;
		mat3 specularIntensityMapTransform;

	};

	mat3 readTextureTransform( sampler2D tex, uint index ) {

		mat3 textureTransform;

		vec4 row1 = texelFetch1D( tex, index );
		vec4 row2 = texelFetch1D( tex, index + 1u );

		textureTransform[0] = vec3(row1.r, row2.r, 0.0);
		textureTransform[1] = vec3(row1.g, row2.g, 0.0);
		textureTransform[2] = vec3(row1.b, row2.b, 1.0);

		return textureTransform;

	}

	Material readMaterialInfo( sampler2D tex, uint index ) {

		uint i = index * 45u;

		vec4 s0 = texelFetch1D( tex, i + 0u );
		vec4 s1 = texelFetch1D( tex, i + 1u );
		vec4 s2 = texelFetch1D( tex, i + 2u );
		vec4 s3 = texelFetch1D( tex, i + 3u );
		vec4 s4 = texelFetch1D( tex, i + 4u );
		vec4 s5 = texelFetch1D( tex, i + 5u );
		vec4 s6 = texelFetch1D( tex, i + 6u );
		vec4 s7 = texelFetch1D( tex, i + 7u );
		vec4 s8 = texelFetch1D( tex, i + 8u );
		vec4 s9 = texelFetch1D( tex, i + 9u );
		vec4 s10 = texelFetch1D( tex, i + 10u );
		vec4 s11 = texelFetch1D( tex, i + 11u );
		vec4 s12 = texelFetch1D( tex, i + 12u );
		vec4 s13 = texelFetch1D( tex, i + 13u );
		vec4 s14 = texelFetch1D( tex, i + 14u );

		Material m;
		m.color = s0.rgb;
		m.map = int( round( s0.a ) );

		m.metalness = s1.r;
		m.metalnessMap = int( round( s1.g ) );
		m.roughness = s1.b;
		m.roughnessMap = int( round( s1.a ) );

		m.ior = s2.r;
		m.transmission = s2.g;
		m.transmissionMap = int( round( s2.b ) );
		m.emissiveIntensity = s2.a;

		m.emissive = s3.rgb;
		m.emissiveMap = int( round( s3.a ) );

		m.normalMap = int( round( s4.r ) );
		m.normalScale = s4.gb;

		m.clearcoat = s4.a;
		m.clearcoatMap = int( round( s5.r ) );
		m.clearcoatRoughness = s5.g;
		m.clearcoatRoughnessMap = int( round( s5.b ) );
		m.clearcoatNormalMap = int( round( s5.a ) );
		m.clearcoatNormalScale = s6.rg;

		m.sheen = s6.a;
		m.sheenColor = s7.rgb;
		m.sheenColorMap = int( round( s7.a ) );
		m.sheenRoughness = s8.r;
		m.sheenRoughnessMap = int( round( s8.g ) );

		m.iridescenceMap = int( round( s8.b ) );
		m.iridescenceThicknessMap = int( round( s8.a ) );
		m.iridescence = s9.r;
		m.iridescenceIor = s9.g;
		m.iridescenceThicknessMinimum = s9.b;
		m.iridescenceThicknessMaximum = s9.a;

		m.specularColor = s10.rgb;
		m.specularColorMap = int( round( s10.a ) );

		m.specularIntensity = s11.r;
		m.specularIntensityMap = int( round( s11.g ) );
		m.thinFilm = bool( s11.b );

		m.attenuationColor = s12.rgb;
		m.attenuationDistance = s12.a;

		m.alphaMap = int( round( s13.r ) );

		m.opacity = s13.g;
		m.alphaTest = s13.b;
		m.side = s13.a;

		m.matte = bool( s14.r );
		m.castShadow = ! bool( s14.g );
		m.vertexColors = bool( int( s14.b ) & 1 );
		m.flatShading = bool( int( s14.b ) & 2 );
		m.fogVolume = bool( int( s14.b ) & 4 );
		m.transparent = bool( s14.a );

		uint firstTextureTransformIdx = i + 15u;

		// mat3( 1.0 ) is an identity matrix
		m.mapTransform = m.map == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx );
		m.metalnessMapTransform = m.metalnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 2u );
		m.roughnessMapTransform = m.roughnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 4u );
		m.transmissionMapTransform = m.transmissionMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 6u );
		m.emissiveMapTransform = m.emissiveMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 8u );
		m.normalMapTransform = m.normalMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 10u );
		m.clearcoatMapTransform = m.clearcoatMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 12u );
		m.clearcoatNormalMapTransform = m.clearcoatNormalMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 14u );
		m.clearcoatRoughnessMapTransform = m.clearcoatRoughnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 16u );
		m.sheenColorMapTransform = m.sheenColorMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 18u );
		m.sheenRoughnessMapTransform = m.sheenRoughnessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 20u );
		m.iridescenceMapTransform = m.iridescenceMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 22u );
		m.iridescenceThicknessMapTransform = m.iridescenceThicknessMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 24u );
		m.specularColorMapTransform = m.specularColorMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 26u );
		m.specularIntensityMapTransform = m.specularIntensityMap == - 1 ? mat3( 1.0 ) : readTextureTransform( tex, firstTextureTransformIdx + 28u );

		return m;

	}

`;var Ss=`

#ifndef FOG_CHECK_ITERATIONS
#define FOG_CHECK_ITERATIONS 30
#endif

// returns whether the given material is a fog material or not
bool isMaterialFogVolume( sampler2D materials, uint materialIndex ) {

	uint i = materialIndex * 45u;
	vec4 s14 = texelFetch1D( materials, i + 14u );
	return bool( int( s14.b ) & 4 );

}

// returns true if we're within the first fog volume we hit
bool bvhIntersectFogVolumeHit(
	vec3 rayOrigin, vec3 rayDirection,
	usampler2D materialIndexAttribute, sampler2D materials,
	inout Material material
) {

	material.fogVolume = false;

	for ( int i = 0; i < FOG_CHECK_ITERATIONS; i ++ ) {

		// find nearest hit
		uvec4 faceIndices = uvec4( 0u );
		vec3 faceNormal = vec3( 0.0, 0.0, 1.0 );
		vec3 barycoord = vec3( 0.0 );
		float side = 1.0;
		float dist = 0.0;
		bool hit = bvhIntersectFirstHit( bvh, rayOrigin, rayDirection, faceIndices, faceNormal, barycoord, side, dist );
		if ( hit ) {

			// if it's a fog volume return whether we hit the front or back face
			uint materialIndex = uTexelFetch1D( materialIndexAttribute, faceIndices.x ).r;
			if ( isMaterialFogVolume( materials, materialIndex ) ) {

				material = readMaterialInfo( materials, materialIndex );
				return side == - 1.0;

			} else {

				// move the ray forward
				rayOrigin = stepRayOrigin( rayOrigin, rayDirection, - faceNormal, dist );

			}

		} else {

			return false;

		}

	}

	return false;

}

`;var As=`

	// The GGX functions provide sampling and distribution information for normals as output so
	// in order to get probability of scatter direction the half vector must be computed and provided.
	// [0] https://www.cs.cornell.edu/~srm/publications/EGSR07-btdf.pdf
	// [1] https://hal.archives-ouvertes.fr/hal-01509746/document
	// [2] http://jcgt.org/published/0007/04/01/
	// [4] http://jcgt.org/published/0003/02/03/

	// trowbridge-reitz === GGX === GTR

	vec3 ggxDirection( vec3 incidentDir, vec2 roughness, vec2 uv ) {

		// TODO: try GGXVNDF implementation from reference [2], here. Needs to update ggxDistribution
		// function below, as well

		// Implementation from reference [1]
		// stretch view
		vec3 V = normalize( vec3( roughness * incidentDir.xy, incidentDir.z ) );

		// orthonormal basis
		vec3 T1 = ( V.z < 0.9999 ) ? normalize( cross( V, vec3( 0.0, 0.0, 1.0 ) ) ) : vec3( 1.0, 0.0, 0.0 );
		vec3 T2 = cross( T1, V );

		// sample point with polar coordinates (r, phi)
		float a = 1.0 / ( 1.0 + V.z );
		float r = sqrt( uv.x );
		float phi = ( uv.y < a ) ? uv.y / a * PI : PI + ( uv.y - a ) / ( 1.0 - a ) * PI;
		float P1 = r * cos( phi );
		float P2 = r * sin( phi ) * ( ( uv.y < a ) ? 1.0 : V.z );

		// compute normal
		vec3 N = P1 * T1 + P2 * T2 + V * sqrt( max( 0.0, 1.0 - P1 * P1 - P2 * P2 ) );

		// unstretch
		N = normalize( vec3( roughness * N.xy, max( 0.0, N.z ) ) );

		return N;

	}

	// Below are PDF and related functions for use in a Monte Carlo path tracer
	// as specified in Appendix B of the following paper
	// See equation (34) from reference [0]
	float ggxLamda( float theta, float roughness ) {

		float tanTheta = tan( theta );
		float tanTheta2 = tanTheta * tanTheta;
		float alpha2 = roughness * roughness;

		float numerator = - 1.0 + sqrt( 1.0 + alpha2 * tanTheta2 );
		return numerator / 2.0;

	}

	// See equation (34) from reference [0]
	float ggxShadowMaskG1( float theta, float roughness ) {

		return 1.0 / ( 1.0 + ggxLamda( theta, roughness ) );

	}

	// See equation (125) from reference [4]
	float ggxShadowMaskG2( vec3 wi, vec3 wo, float roughness ) {

		float incidentTheta = acos( wi.z );
		float scatterTheta = acos( wo.z );
		return 1.0 / ( 1.0 + ggxLamda( incidentTheta, roughness ) + ggxLamda( scatterTheta, roughness ) );

	}

	// See equation (33) from reference [0]
	float ggxDistribution( vec3 halfVector, float roughness ) {

		float a2 = roughness * roughness;
		a2 = max( EPSILON, a2 );
		float cosTheta = halfVector.z;
		float cosTheta4 = pow( cosTheta, 4.0 );

		if ( cosTheta == 0.0 ) return 0.0;

		float theta = acosSafe( halfVector.z );
		float tanTheta = tan( theta );
		float tanTheta2 = pow( tanTheta, 2.0 );

		float denom = PI * cosTheta4 * pow( a2 + tanTheta2, 2.0 );
		return ( a2 / denom );

	}

	// See equation (3) from reference [2]
	float ggxPDF( vec3 wi, vec3 halfVector, float roughness ) {

		float incidentTheta = acos( wi.z );
		float D = ggxDistribution( halfVector, roughness );
		float G1 = ggxShadowMaskG1( incidentTheta, roughness );

		return D * G1 * max( 0.0, dot( wi, halfVector ) ) / wi.z;

	}

`;var Is=`

	// See equation (2) in http://www.aconty.com/pdf/s2017_pbs_imageworks_sheen.pdf
	float velvetD( float cosThetaH, float roughness ) {

		float alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		float invAlpha = 1.0 / alpha;

		float sqrCosThetaH = cosThetaH * cosThetaH;
		float sinThetaH = max( 1.0 - sqrCosThetaH, 0.001 );

		return ( 2.0 + invAlpha ) * pow( sinThetaH, 0.5 * invAlpha ) / ( 2.0 * PI );

	}

	float velvetParamsInterpolate( int i, float oneMinusAlphaSquared ) {

		const float p0[5] = float[5]( 25.3245, 3.32435, 0.16801, -1.27393, -4.85967 );
		const float p1[5] = float[5]( 21.5473, 3.82987, 0.19823, -1.97760, -4.32054 );

		return mix( p1[i], p0[i], oneMinusAlphaSquared );

	}

	float velvetL( float x, float alpha ) {

		float oneMinusAlpha = 1.0 - alpha;
		float oneMinusAlphaSquared = oneMinusAlpha * oneMinusAlpha;

		float a = velvetParamsInterpolate( 0, oneMinusAlphaSquared );
		float b = velvetParamsInterpolate( 1, oneMinusAlphaSquared );
		float c = velvetParamsInterpolate( 2, oneMinusAlphaSquared );
		float d = velvetParamsInterpolate( 3, oneMinusAlphaSquared );
		float e = velvetParamsInterpolate( 4, oneMinusAlphaSquared );

		return a / ( 1.0 + b * pow( abs( x ), c ) ) + d * x + e;

	}

	// See equation (3) in http://www.aconty.com/pdf/s2017_pbs_imageworks_sheen.pdf
	float velvetLambda( float cosTheta, float alpha ) {

		return abs( cosTheta ) < 0.5 ? exp( velvetL( cosTheta, alpha ) ) : exp( 2.0 * velvetL( 0.5, alpha ) - velvetL( 1.0 - cosTheta, alpha ) );

	}

	// See Section 3, Shadowing Term, in http://www.aconty.com/pdf/s2017_pbs_imageworks_sheen.pdf
	float velvetG( float cosThetaO, float cosThetaI, float roughness ) {

		float alpha = max( roughness, 0.07 );
		alpha = alpha * alpha;

		return 1.0 / ( 1.0 + velvetLambda( cosThetaO, alpha ) + velvetLambda( cosThetaI, alpha ) );

	}

	float directionalAlbedoSheen( float cosTheta, float alpha ) {

		cosTheta = saturate( cosTheta );

		float c = 1.0 - cosTheta;
		float c3 = c * c * c;

		return 0.65584461 * c3 + 1.0 / ( 4.16526551 + exp( -7.97291361 * sqrt( alpha ) + 6.33516894 ) );

	}

	float sheenAlbedoScaling( vec3 wo, vec3 wi, SurfaceRecord surf ) {

		float alpha = max( surf.sheenRoughness, 0.07 );
		alpha = alpha * alpha;

		float maxSheenColor = max( max( surf.sheenColor.r, surf.sheenColor.g ), surf.sheenColor.b );

		float eWo = directionalAlbedoSheen( saturateCos( wo.z ), alpha );
		float eWi = directionalAlbedoSheen( saturateCos( wi.z ), alpha );

		return min( 1.0 - maxSheenColor * eWo, 1.0 - maxSheenColor * eWi );

	}

	// See Section 5, Layering, in http://www.aconty.com/pdf/s2017_pbs_imageworks_sheen.pdf
	float sheenAlbedoScaling( vec3 wo, SurfaceRecord surf ) {

		float alpha = max( surf.sheenRoughness, 0.07 );
		alpha = alpha * alpha;

		float maxSheenColor = max( max( surf.sheenColor.r, surf.sheenColor.g ), surf.sheenColor.b );

		float eWo = directionalAlbedoSheen( saturateCos( wo.z ), alpha );

		return 1.0 - maxSheenColor * eWo;

	}

`;var _s=`

	// XYZ to sRGB color space
	const mat3 XYZ_TO_REC709 = mat3(
		3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);

	vec3 fresnel0ToIor( vec3 fresnel0 ) {

		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );

	}

	// Conversion FO/IOR
	vec3 iorToFresnel0( vec3 transmittedIor, float incidentIor ) {

		return square( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );

	}

	// ior is a value between 1.0 and 3.0. 1.0 is air interface
	float iorToFresnel0( float transmittedIor, float incidentIor ) {

		return square( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ) );

	}

	// Fresnel equations for dielectric/dielectric interfaces. See https://belcour.github.io/blog/research/2017/05/01/brdf-thin-film.html
	vec3 evalSensitivity( float OPD, vec3 shift ) {

		float phase = 2.0 * PI * OPD * 1.0e-9;

		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );

		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - square( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * square( phase ) );
		xyz /= 1.0685e-7;

		vec3 srgb = XYZ_TO_REC709 * xyz;
		return srgb;

	}

	// See Section 4. Analytic Spectral Integration, A Practical Extension to Microfacet Theory for the Modeling of Varying Iridescence, https://hal.archives-ouvertes.fr/hal-01518344/document
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {

		vec3 I;

		// Force iridescenceIor -> outsideIOR when thinFilmThickness -> 0.0
		float iridescenceIor = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );

		// Evaluate the cosTheta on the base layer (Snell law)
		float sinTheta2Sq = square( outsideIOR / iridescenceIor ) * ( 1.0 - square( cosTheta1 ) );

		// Handle TIR:
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {

			return vec3( 1.0 );

		}

		float cosTheta2 = sqrt( cosTheta2Sq );

		// First interface
		float R0 = iorToFresnel0( iridescenceIor, outsideIOR );
		float R12 = schlickFresnel( cosTheta1, R0 );
		float R21 = R12;
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIor < outsideIOR ) {

			phi12 = PI;

		}

		float phi21 = PI - phi12;

		// Second interface
		vec3 baseIOR = fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) ); // guard against 1.0
		vec3 R1 = iorToFresnel0( baseIOR, iridescenceIor );
		vec3 R23 = schlickFresnel( cosTheta2, R1 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[0] < iridescenceIor ) {

			phi23[ 0 ] = PI;

		}

		if ( baseIOR[1] < iridescenceIor ) {

			phi23[ 1 ] = PI;

		}

		if ( baseIOR[2] < iridescenceIor ) {

			phi23[ 2 ] = PI;

		}

		// Phase shift
		float OPD = 2.0 * iridescenceIor * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;

		// Compound terms
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = square( T121 ) * R23 / ( vec3( 1.0 ) - R123 );

		// Reflectance term for m = 0 (DC term amplitude)
		vec3 C0 = R12 + Rs;
		I = C0;

		// Reflectance term for m > 0 (pairs of diracs)
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {

			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;

		}

		// Since out of gamut colors might be produced, negative color values are clamped to 0.
		return max( I, vec3( 0.0 ) );

	}

`;var Rs=`

	struct SurfaceRecord {

		// surface type
		bool volumeParticle;

		// geometry
		vec3 faceNormal;
		bool frontFace;
		vec3 normal;
		mat3 normalBasis;
		mat3 normalInvBasis;

		// cached properties
		float eta;
		float f0;

		// material
		float roughness;
		float filteredRoughness;
		float metalness;
		vec3 color;
		vec3 emission;

		// transmission
		float ior;
		float transmission;
		bool thinFilm;
		vec3 attenuationColor;
		float attenuationDistance;

		// clearcoat
		vec3 clearcoatNormal;
		mat3 clearcoatBasis;
		mat3 clearcoatInvBasis;
		float clearcoat;
		float clearcoatRoughness;
		float filteredClearcoatRoughness;

		// sheen
		float sheen;
		vec3 sheenColor;
		float sheenRoughness;

		// iridescence
		float iridescence;
		float iridescenceIor;
		float iridescenceThickness;

		// specular
		vec3 specularColor;
		float specularIntensity;
	};

	struct ScatterRecord {
		float specularPdf;
		float pdf;
		vec3 direction;
		vec3 color;
	};

	${As}
	${Is}
	${_s}

	// diffuse
	float diffuseEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		// https://schuttejoe.github.io/post/disneybsdf/
		float fl = schlickFresnel( wi.z, 0.0 );
		float fv = schlickFresnel( wo.z, 0.0 );

		float metalFactor = ( 1.0 - surf.metalness );
		float transFactor = ( 1.0 - surf.transmission );
		float rr = 0.5 + 2.0 * surf.roughness * fl * fl;
		float retro = rr * ( fl + fv + fl * fv * ( rr - 1.0f ) );
		float lambert = ( 1.0f - 0.5f * fl ) * ( 1.0f - 0.5f * fv );

		// TODO: subsurface approx?

		// float F = evaluateFresnelWeight( dot( wo, wh ), surf.eta, surf.f0 );
		float F = disneyFresnel( wo, wi, wh, surf.f0, surf.eta, surf.metalness );
		color = ( 1.0 - F ) * transFactor * metalFactor * wi.z * surf.color * ( retro + lambert ) / PI;

		return wi.z / PI;

	}

	vec3 diffuseDirection( vec3 wo, SurfaceRecord surf ) {

		vec3 lightDirection = sampleSphere( rand2( 11 ) );
		lightDirection.z += 1.0;
		lightDirection = normalize( lightDirection );

		return lightDirection;

	}

	// specular
	float specularEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		// if roughness is set to 0 then D === NaN which results in black pixels
		float metalness = surf.metalness;
		float roughness = surf.filteredRoughness;

		float eta = surf.eta;
		float f0 = surf.f0;

		vec3 f0Color = mix( f0 * surf.specularColor * surf.specularIntensity, surf.color, surf.metalness );
		vec3 f90Color = vec3( mix( surf.specularIntensity, 1.0, surf.metalness ) );
		vec3 F = evaluateFresnel( dot( wo, wh ), eta, f0Color, f90Color );

		vec3 iridescenceF = evalIridescence( 1.0, surf.iridescenceIor, dot( wi, wh ), surf.iridescenceThickness, f0Color );
		F = mix( F, iridescenceF,  surf.iridescence );

		// PDF
		// See 14.1.1 Microfacet BxDFs in https://www.pbr-book.org/
		float incidentTheta = acos( wo.z );
		float G = ggxShadowMaskG2( wi, wo, roughness );
		float D = ggxDistribution( wh, roughness );
		float G1 = ggxShadowMaskG1( incidentTheta, roughness );
		float ggxPdf = D * G1 * max( 0.0, abs( dot( wo, wh ) ) ) / abs ( wo.z );

		color = wi.z * F * G * D / ( 4.0 * abs( wi.z * wo.z ) );
		return ggxPdf / ( 4.0 * dot( wo, wh ) );

	}

	vec3 specularDirection( vec3 wo, SurfaceRecord surf ) {

		// sample ggx vndf distribution which gives a new normal
		float roughness = surf.filteredRoughness;
		vec3 halfVector = ggxDirection(
			wo,
			vec2( roughness ),
			rand2( 12 )
		);

		// apply to new ray by reflecting off the new normal
		return - reflect( wo, halfVector );

	}


	// transmission
	/*
	float transmissionEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		// See section 4.2 in https://www.cs.cornell.edu/~srm/publications/EGSR07-btdf.pdf

		float filteredRoughness = surf.filteredRoughness;
		float eta = surf.eta;
		bool frontFace = surf.frontFace;
		bool thinFilm = surf.thinFilm;

		color = surf.transmission * surf.color;

		float denom = pow( eta * dot( wi, wh ) + dot( wo, wh ), 2.0 );
		return ggxPDF( wo, wh, filteredRoughness ) / denom;

	}

	vec3 transmissionDirection( vec3 wo, SurfaceRecord surf ) {

		float filteredRoughness = surf.filteredRoughness;
		float eta = surf.eta;
		bool frontFace = surf.frontFace;

		// sample ggx vndf distribution which gives a new normal
		vec3 halfVector = ggxDirection(
			wo,
			vec2( filteredRoughness ),
			rand2( 13 )
		);

		vec3 lightDirection = refract( normalize( - wo ), halfVector, eta );
		if ( surf.thinFilm ) {

			lightDirection = - refract( normalize( - lightDirection ), - vec3( 0.0, 0.0, 1.0 ), 1.0 / eta );

		}

		return normalize( lightDirection );

	}
	*/

	// TODO: This is just using a basic cosine-weighted specular distribution with an
	// incorrect PDF value at the moment. Update it to correctly use a GGX distribution
	float transmissionEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		color = surf.transmission * surf.color;

		// PDF
		// float F = evaluateFresnelWeight( dot( wo, wh ), surf.eta, surf.f0 );
		float F = disneyFresnel( wo, wi, wh, surf.f0, surf.eta, surf.metalness );
		if ( F >= 1.0 ) {

			return 0.0;

		}

		return 1.0 / ( 1.0 - F );

	}

	vec3 transmissionDirection( vec3 wo, SurfaceRecord surf ) {

		float roughness = surf.filteredRoughness;
		float eta = surf.eta;
		vec3 halfVector = normalize( vec3( 0.0, 0.0, 1.0 ) + sampleSphere( rand2( 13 ) ) * roughness );
		vec3 lightDirection = refract( normalize( - wo ), halfVector, eta );

		if ( surf.thinFilm ) {

			lightDirection = - refract( normalize( - lightDirection ), - vec3( 0.0, 0.0, 1.0 ), 1.0 / eta );

		}
		return normalize( lightDirection );

	}

	// clearcoat
	float clearcoatEval( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf, inout vec3 color ) {

		float ior = 1.5;
		float f0 = iorRatioToF0( ior );
		bool frontFace = surf.frontFace;
		float roughness = surf.filteredClearcoatRoughness;

		float eta = frontFace ? 1.0 / ior : ior;
		float G = ggxShadowMaskG2( wi, wo, roughness );
		float D = ggxDistribution( wh, roughness );
		float F = schlickFresnel( dot( wi, wh ), f0 );

		float fClearcoat = F * D * G / ( 4.0 * abs( wi.z * wo.z ) );
		color = color * ( 1.0 - surf.clearcoat * F ) + fClearcoat * surf.clearcoat * wi.z;

		// PDF
		// See equation (27) in http://jcgt.org/published/0003/02/03/
		return ggxPDF( wo, wh, roughness ) / ( 4.0 * dot( wi, wh ) );

	}

	vec3 clearcoatDirection( vec3 wo, SurfaceRecord surf ) {

		// sample ggx vndf distribution which gives a new normal
		float roughness = surf.filteredClearcoatRoughness;
		vec3 halfVector = ggxDirection(
			wo,
			vec2( roughness ),
			rand2( 14 )
		);

		// apply to new ray by reflecting off the new normal
		return - reflect( wo, halfVector );

	}

	// sheen
	vec3 sheenColor( vec3 wo, vec3 wi, vec3 wh, SurfaceRecord surf ) {

		float cosThetaO = saturateCos( wo.z );
		float cosThetaI = saturateCos( wi.z );
		float cosThetaH = wh.z;

		float D = velvetD( cosThetaH, surf.sheenRoughness );
		float G = velvetG( cosThetaO, cosThetaI, surf.sheenRoughness );

		// See equation (1) in http://www.aconty.com/pdf/s2017_pbs_imageworks_sheen.pdf
		vec3 color = surf.sheenColor;
		color *= D * G / ( 4.0 * abs( cosThetaO * cosThetaI ) );
		color *= wi.z;

		return color;

	}

	// bsdf
	void getLobeWeights(
		vec3 wo, vec3 wi, vec3 wh, vec3 clearcoatWo, SurfaceRecord surf,
		inout float diffuseWeight, inout float specularWeight, inout float transmissionWeight, inout float clearcoatWeight
	) {

		float metalness = surf.metalness;
		float transmission = surf.transmission;
		// float fEstimate = evaluateFresnelWeight( dot( wo, wh ), surf.eta, surf.f0 );
		float fEstimate = disneyFresnel( wo, wi, wh, surf.f0, surf.eta, surf.metalness );

		float transSpecularProb = mix( max( 0.25, fEstimate ), 1.0, metalness );
		float diffSpecularProb = 0.5 + 0.5 * metalness;

		diffuseWeight = ( 1.0 - transmission ) * ( 1.0 - diffSpecularProb );
		specularWeight = transmission * transSpecularProb + ( 1.0 - transmission ) * diffSpecularProb;
		transmissionWeight = transmission * ( 1.0 - transSpecularProb );
		clearcoatWeight = surf.clearcoat * schlickFresnel( clearcoatWo.z, 0.04 );

		float totalWeight = diffuseWeight + specularWeight + transmissionWeight + clearcoatWeight;
		diffuseWeight /= totalWeight;
		specularWeight /= totalWeight;
		transmissionWeight /= totalWeight;
		clearcoatWeight /= totalWeight;
	}

	float bsdfEval(
		vec3 wo, vec3 clearcoatWo, vec3 wi, vec3 clearcoatWi, SurfaceRecord surf,
		float diffuseWeight, float specularWeight, float transmissionWeight, float clearcoatWeight, inout float specularPdf, inout vec3 color
	) {

		float metalness = surf.metalness;
		float transmission = surf.transmission;

		float spdf = 0.0;
		float dpdf = 0.0;
		float tpdf = 0.0;
		float cpdf = 0.0;
		color = vec3( 0.0 );

		vec3 halfVector = getHalfVector( wi, wo, surf.eta );

		// diffuse
		if ( diffuseWeight > 0.0 && wi.z > 0.0 ) {

			dpdf = diffuseEval( wo, wi, halfVector, surf, color );
			color *= 1.0 - surf.transmission;

		}

		// ggx specular
		if ( specularWeight > 0.0 && wi.z > 0.0 ) {

			vec3 outColor;
			spdf = specularEval( wo, wi, getHalfVector( wi, wo ), surf, outColor );
			color += outColor;

		}

		// transmission
		if ( transmissionWeight > 0.0 && wi.z < 0.0 ) {

			tpdf = transmissionEval( wo, wi, halfVector, surf, color );

		}

		// sheen
		color *= mix( 1.0, sheenAlbedoScaling( wo, wi, surf ), surf.sheen );
		color += sheenColor( wo, wi, halfVector, surf ) * surf.sheen;

		// clearcoat
		if ( clearcoatWi.z >= 0.0 && clearcoatWeight > 0.0 ) {

			vec3 clearcoatHalfVector = getHalfVector( clearcoatWo, clearcoatWi );
			cpdf = clearcoatEval( clearcoatWo, clearcoatWi, clearcoatHalfVector, surf, color );

		}

		float pdf =
			dpdf * diffuseWeight
			+ spdf * specularWeight
			+ tpdf * transmissionWeight
			+ cpdf * clearcoatWeight;

		// retrieve specular rays for the shadows flag
		specularPdf = spdf * specularWeight + cpdf * clearcoatWeight;

		return pdf;

	}

	float bsdfResult( vec3 worldWo, vec3 worldWi, SurfaceRecord surf, inout vec3 color ) {

		if ( surf.volumeParticle ) {

			color = surf.color / ( 4.0 * PI );
			return 1.0 / ( 4.0 * PI );

		}

		vec3 wo = normalize( surf.normalInvBasis * worldWo );
		vec3 wi = normalize( surf.normalInvBasis * worldWi );

		vec3 clearcoatWo = normalize( surf.clearcoatInvBasis * worldWo );
		vec3 clearcoatWi = normalize( surf.clearcoatInvBasis * worldWi );

		vec3 wh = getHalfVector( wo, wi, surf.eta );
		float diffuseWeight;
		float specularWeight;
		float transmissionWeight;
		float clearcoatWeight;
		getLobeWeights( wo, wi, wh, clearcoatWo, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight );

		float specularPdf;
		return bsdfEval( wo, clearcoatWo, wi, clearcoatWi, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight, specularPdf, color );

	}

	ScatterRecord bsdfSample( vec3 worldWo, SurfaceRecord surf ) {

		if ( surf.volumeParticle ) {

			ScatterRecord sampleRec;
			sampleRec.specularPdf = 0.0;
			sampleRec.pdf = 1.0 / ( 4.0 * PI );
			sampleRec.direction = sampleSphere( rand2( 16 ) );
			sampleRec.color = surf.color / ( 4.0 * PI );
			return sampleRec;

		}

		vec3 wo = normalize( surf.normalInvBasis * worldWo );
		vec3 clearcoatWo = normalize( surf.clearcoatInvBasis * worldWo );
		mat3 normalBasis = surf.normalBasis;
		mat3 invBasis = surf.normalInvBasis;
		mat3 clearcoatNormalBasis = surf.clearcoatBasis;
		mat3 clearcoatInvBasis = surf.clearcoatInvBasis;

		float diffuseWeight;
		float specularWeight;
		float transmissionWeight;
		float clearcoatWeight;
		// using normal and basically-reflected ray since we don't have proper half vector here
		getLobeWeights( wo, wo, vec3( 0, 0, 1 ), clearcoatWo, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight );

		float pdf[4];
		pdf[0] = diffuseWeight;
		pdf[1] = specularWeight;
		pdf[2] = transmissionWeight;
		pdf[3] = clearcoatWeight;

		float cdf[4];
		cdf[0] = pdf[0];
		cdf[1] = pdf[1] + cdf[0];
		cdf[2] = pdf[2] + cdf[1];
		cdf[3] = pdf[3] + cdf[2];

		if( cdf[3] != 0.0 ) {

			float invMaxCdf = 1.0 / cdf[3];
			cdf[0] *= invMaxCdf;
			cdf[1] *= invMaxCdf;
			cdf[2] *= invMaxCdf;
			cdf[3] *= invMaxCdf;

		} else {

			cdf[0] = 1.0;
			cdf[1] = 0.0;
			cdf[2] = 0.0;
			cdf[3] = 0.0;

		}

		vec3 wi;
		vec3 clearcoatWi;

		float r = rand( 15 );
		if ( r <= cdf[0] ) { // diffuse

			wi = diffuseDirection( wo, surf );
			clearcoatWi = normalize( clearcoatInvBasis * normalize( normalBasis * wi ) );

		} else if ( r <= cdf[1] ) { // specular

			wi = specularDirection( wo, surf );
			clearcoatWi = normalize( clearcoatInvBasis * normalize( normalBasis * wi ) );

		} else if ( r <= cdf[2] ) { // transmission / refraction

			wi = transmissionDirection( wo, surf );
			clearcoatWi = normalize( clearcoatInvBasis * normalize( normalBasis * wi ) );

		} else if ( r <= cdf[3] ) { // clearcoat

			clearcoatWi = clearcoatDirection( clearcoatWo, surf );
			wi = normalize( invBasis * normalize( clearcoatNormalBasis * clearcoatWi ) );

		}

		ScatterRecord result;
		result.pdf = bsdfEval( wo, clearcoatWo, wi, clearcoatWi, surf, diffuseWeight, specularWeight, transmissionWeight, clearcoatWeight, result.specularPdf, result.color );
		result.direction = normalize( surf.normalBasis * wi );

		return result;

	}

`;var Ms=`

	// returns the hit distance given the material density
	float intersectFogVolume( Material material, float u ) {

		// https://raytracing.github.io/books/RayTracingTheNextWeek.html#volumes/constantdensitymediums
		return material.opacity == 0.0 ? INFINITY : ( - 1.0 / material.opacity ) * log( u );

	}

	ScatterRecord sampleFogVolume( SurfaceRecord surf, vec2 uv ) {

		ScatterRecord sampleRec;
		sampleRec.specularPdf = 0.0;
		sampleRec.pdf = 1.0 / ( 2.0 * PI );
		sampleRec.direction = sampleSphere( uv );
		sampleRec.color = surf.color;
		return sampleRec;

	}

`;var Fs=`

	// samples the the given environment map in the given direction
	vec3 sampleEquirectColor( sampler2D envMap, vec3 direction ) {

		return texture2D( envMap, equirectDirectionToUv( direction ) ).rgb;

	}

	// gets the pdf of the given direction to sample
	float equirectDirectionPdf( vec3 direction ) {

		vec2 uv = equirectDirectionToUv( direction );
		float theta = uv.y * PI;
		float sinTheta = sin( theta );
		if ( sinTheta == 0.0 ) {

			return 0.0;

		}

		return 1.0 / ( 2.0 * PI * PI * sinTheta );

	}

	// samples the color given env map with CDF and returns the pdf of the direction
	float sampleEquirect( vec3 direction, inout vec3 color ) {

		float totalSum = envMapInfo.totalSum;
		if ( totalSum == 0.0 ) {

			color = vec3( 0.0 );
			return 1.0;

		}

		vec2 uv = equirectDirectionToUv( direction );
		color = texture2D( envMapInfo.map, uv ).rgb;

		float lum = luminance( color );
		ivec2 resolution = textureSize( envMapInfo.map, 0 );
		float pdf = lum / totalSum;

		return float( resolution.x * resolution.y ) * pdf * equirectDirectionPdf( direction );

	}

	// samples a direction of the envmap with color and retrieves pdf
	float sampleEquirectProbability( vec2 r, inout vec3 color, inout vec3 direction ) {

		// sample env map cdf
		float v = texture2D( envMapInfo.marginalWeights, vec2( r.x, 0.0 ) ).x;
		float u = texture2D( envMapInfo.conditionalWeights, vec2( r.y, v ) ).x;
		vec2 uv = vec2( u, v );

		vec3 derivedDirection = equirectUvToDirection( uv );
		direction = derivedDirection;
		color = texture2D( envMapInfo.map, uv ).rgb;

		float totalSum = envMapInfo.totalSum;
		float lum = luminance( color );
		ivec2 resolution = textureSize( envMapInfo.map, 0 );
		float pdf = lum / totalSum;

		return float( resolution.x * resolution.y ) * pdf * equirectDirectionPdf( direction );

	}

`;var Ps=`

	float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {

		return smoothstep( coneCosine, penumbraCosine, angleCosine );

	}

	float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {

		// based upon Frostbite 3 Moving to Physically-based Rendering
		// page 32, equation 26: E[window1]
		// https://seblagarde.files.wordpress.com/2015/07/course_notes_moving_frostbite_to_pbr_v32.pdf
		float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), EPSILON );

		if ( cutoffDistance > 0.0 ) {

			distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );

		}

		return distanceFalloff;

	}

	float getPhotometricAttenuation( sampler2DArray iesProfiles, int iesProfile, vec3 posToLight, vec3 lightDir, vec3 u, vec3 v ) {

		float cosTheta = dot( posToLight, lightDir );
		float angle = acos( cosTheta ) * ( 1.0 / PI );

		return texture2D( iesProfiles, vec3( 0.0, angle, iesProfile ) ).r;

	}

	struct LightRecord {

		float dist;
		vec3 direction;
		float pdf;
		vec3 emission;
		int type;

	};

	bool intersectLightAtIndex( sampler2D lights, vec3 rayOrigin, vec3 rayDirection, uint l, inout LightRecord lightRec ) {

		bool didHit = false;
		Light light = readLightInfo( lights, l );

		vec3 u = light.u;
		vec3 v = light.v;

		// check for backface
		vec3 normal = normalize( cross( u, v ) );
		if ( dot( normal, rayDirection ) > 0.0 ) {

			u *= 1.0 / dot( u, u );
			v *= 1.0 / dot( v, v );

			float dist;

			// MIS / light intersection is not supported for punctual lights.
			if(
				( light.type == RECT_AREA_LIGHT_TYPE && intersectsRectangle( light.position, normal, u, v, rayOrigin, rayDirection, dist ) ) ||
				( light.type == CIRC_AREA_LIGHT_TYPE && intersectsCircle( light.position, normal, u, v, rayOrigin, rayDirection, dist ) )
			) {

				float cosTheta = dot( rayDirection, normal );
				didHit = true;
				lightRec.dist = dist;
				lightRec.pdf = ( dist * dist ) / ( light.area * cosTheta );
				lightRec.emission = light.color * light.intensity;
				lightRec.direction = rayDirection;
				lightRec.type = light.type;

			}

		}

		return didHit;

	}

	LightRecord randomAreaLightSample( Light light, vec3 rayOrigin, vec2 ruv ) {

		vec3 randomPos;
		if( light.type == RECT_AREA_LIGHT_TYPE ) {

			// rectangular area light
			randomPos = light.position + light.u * ( ruv.x - 0.5 ) + light.v * ( ruv.y - 0.5 );

		} else if( light.type == CIRC_AREA_LIGHT_TYPE ) {

			// circular area light
			float r = 0.5 * sqrt( ruv.x );
			float theta = ruv.y * 2.0 * PI;
			float x = r * cos( theta );
			float y = r * sin( theta );

			randomPos = light.position + light.u * x + light.v * y;

		}

		vec3 toLight = randomPos - rayOrigin;
		float lightDistSq = dot( toLight, toLight );
		float dist = sqrt( lightDistSq );
		vec3 direction = toLight / dist;
		vec3 lightNormal = normalize( cross( light.u, light.v ) );

		LightRecord lightRec;
		lightRec.type = light.type;
		lightRec.emission = light.color * light.intensity;
		lightRec.dist = dist;
		lightRec.direction = direction;

		// TODO: the denominator is potentially zero
		lightRec.pdf = lightDistSq / ( light.area * dot( direction, lightNormal ) );

		return lightRec;

	}

	LightRecord randomSpotLightSample( Light light, sampler2DArray iesProfiles, vec3 rayOrigin, vec2 ruv ) {

		float radius = light.radius * sqrt( ruv.x );
		float theta = ruv.y * 2.0 * PI;
		float x = radius * cos( theta );
		float y = radius * sin( theta );

		vec3 u = light.u;
		vec3 v = light.v;
		vec3 normal = normalize( cross( u, v ) );

		float angle = acos( light.coneCos );
		float angleTan = tan( angle );
		float startDistance = light.radius / max( angleTan, EPSILON );

		vec3 randomPos = light.position - normal * startDistance + u * x + v * y;
		vec3 toLight = randomPos - rayOrigin;
		float lightDistSq = dot( toLight, toLight );
		float dist = sqrt( lightDistSq );

		vec3 direction = toLight / max( dist, EPSILON );
		float cosTheta = dot( direction, normal );

		float spotAttenuation = light.iesProfile != - 1 ?
			getPhotometricAttenuation( iesProfiles, light.iesProfile, direction, normal, u, v ) :
			getSpotAttenuation( light.coneCos, light.penumbraCos, cosTheta );

		float distanceAttenuation = getDistanceAttenuation( dist, light.distance, light.decay );
		LightRecord lightRec;
		lightRec.type = light.type;
		lightRec.dist = dist;
		lightRec.direction = direction;
		lightRec.emission = light.color * light.intensity * distanceAttenuation * spotAttenuation;
		lightRec.pdf = 1.0;

		return lightRec;

	}

	LightRecord randomLightSample( sampler2D lights, sampler2DArray iesProfiles, uint lightCount, vec3 rayOrigin, vec3 ruv ) {

		LightRecord result;

		// pick a random light
		uint l = uint( ruv.x * float( lightCount ) );
		Light light = readLightInfo( lights, l );

		if ( light.type == SPOT_LIGHT_TYPE ) {

			result = randomSpotLightSample( light, iesProfiles, rayOrigin, ruv.yz );

		} else if ( light.type == POINT_LIGHT_TYPE ) {

			vec3 lightRay = light.u - rayOrigin;
			float lightDist = length( lightRay );
			float cutoffDistance = light.distance;
			float distanceFalloff = 1.0 / max( pow( lightDist, light.decay ), 0.01 );
			if ( cutoffDistance > 0.0 ) {

				distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDist / cutoffDistance ) ) );

			}

			LightRecord rec;
			rec.direction = normalize( lightRay );
			rec.dist = length( lightRay );
			rec.pdf = 1.0;
			rec.emission = light.color * light.intensity * distanceFalloff;
			rec.type = light.type;
			result = rec;

		} else if ( light.type == DIR_LIGHT_TYPE ) {

			LightRecord rec;
			rec.dist = 1e10;
			rec.direction = light.u;
			rec.pdf = 1.0;
			rec.emission = light.color * light.intensity;
			rec.type = light.type;

			result = rec;

		} else {

			// sample the light
			result = randomAreaLightSample( light, rayOrigin, ruv.yz );

		}

		return result;

	}

`;var Ds=`

	vec3 sampleHemisphere( vec3 n, vec2 uv ) {

		// https://www.rorydriscoll.com/2009/01/07/better-sampling/
		// https://graphics.pixar.com/library/OrthonormalB/paper.pdf
		float sign = n.z == 0.0 ? 1.0 : sign( n.z );
		float a = - 1.0 / ( sign + n.z );
		float b = n.x * n.y * a;
		vec3 b1 = vec3( 1.0 + sign * n.x * n.x * a, sign * b, - sign * n.x );
		vec3 b2 = vec3( b, sign + n.y * n.y * a, - n.y );

		float r = sqrt( uv.x );
		float theta = 2.0 * PI * uv.y;
		float x = r * cos( theta );
		float y = r * sin( theta );
		return x * b1 + y * b2 + sqrt( 1.0 - uv.x ) * n;

	}

	vec2 sampleTriangle( vec2 a, vec2 b, vec2 c, vec2 r ) {

		// get the edges of the triangle and the diagonal across the
		// center of the parallelogram
		vec2 e1 = a - b;
		vec2 e2 = c - b;
		vec2 diag = normalize( e1 + e2 );

		// pick the point in the parallelogram
		if ( r.x + r.y > 1.0 ) {

			r = vec2( 1.0 ) - r;

		}

		return e1 * r.x + e2 * r.y;

	}

	vec2 sampleCircle( vec2 uv ) {

		float angle = 2.0 * PI * uv.x;
		float radius = sqrt( uv.y );
		return vec2( cos( angle ), sin( angle ) ) * radius;

	}

	vec3 sampleSphere( vec2 uv ) {

		float u = ( uv.x - 0.5 ) * 2.0;
		float t = uv.y * PI * 2.0;
		float f = sqrt( 1.0 - u * u );

		return vec3( f * cos( t ), f * sin( t ), u );

	}

	vec2 sampleRegularPolygon( int sides, vec3 uvw ) {

		sides = max( sides, 3 );

		vec3 r = uvw;
		float anglePerSegment = 2.0 * PI / float( sides );
		float segment = floor( float( sides ) * r.x );

		float angle1 = anglePerSegment * segment;
		float angle2 = angle1 + anglePerSegment;
		vec2 a = vec2( sin( angle1 ), cos( angle1 ) );
		vec2 b = vec2( 0.0, 0.0 );
		vec2 c = vec2( sin( angle2 ), cos( angle2 ) );

		return sampleTriangle( a, b, c, r.yz );

	}

	// samples an aperture shape with the given number of sides. 0 means circle
	vec2 sampleAperture( int blades, vec3 uvw ) {

		return blades == 0 ?
			sampleCircle( uvw.xy ) :
			sampleRegularPolygon( blades, uvw );

	}


`;var Cs=`

	// Finds the point where the ray intersects the plane defined by u and v and checks if this point
	// falls in the bounds of the rectangle on that same plane.
	// Plane intersection: https://lousodrome.net/blog/light/2020/07/03/intersection-of-a-ray-and-a-plane/
	bool intersectsRectangle( vec3 center, vec3 normal, vec3 u, vec3 v, vec3 rayOrigin, vec3 rayDirection, inout float dist ) {

		float t = dot( center - rayOrigin, normal ) / dot( rayDirection, normal );

		if ( t > EPSILON ) {

			vec3 p = rayOrigin + rayDirection * t;
			vec3 vi = p - center;

			// check if p falls inside the rectangle
			float a1 = dot( u, vi );
			if ( abs( a1 ) <= 0.5 ) {

				float a2 = dot( v, vi );
				if ( abs( a2 ) <= 0.5 ) {

					dist = t;
					return true;

				}

			}

		}

		return false;

	}

	// Finds the point where the ray intersects the plane defined by u and v and checks if this point
	// falls in the bounds of the circle on that same plane. See above URL for a description of the plane intersection algorithm.
	bool intersectsCircle( vec3 position, vec3 normal, vec3 u, vec3 v, vec3 rayOrigin, vec3 rayDirection, inout float dist ) {

		float t = dot( position - rayOrigin, normal ) / dot( rayDirection, normal );

		if ( t > EPSILON ) {

			vec3 hit = rayOrigin + rayDirection * t;
			vec3 vi = hit - position;

			float a1 = dot( u, vi );
			float a2 = dot( v, vi );

			if( length( vec2( a1, a2 ) ) <= 0.5 ) {

				dist = t;
				return true;

			}

		}

		return false;

	}

`;var Bs=`

	// Fast arccos approximation used to remove banding artifacts caused by numerical errors in acos.
	// This is a cubic Lagrange interpolating polynomial for x = [-1, -1/2, 0, 1/2, 1].
	// For more information see: https://github.com/gkjohnson/three-gpu-pathtracer/pull/171#issuecomment-1152275248
	float acosApprox( float x ) {

		x = clamp( x, -1.0, 1.0 );
		return ( - 0.69813170079773212 * x * x - 0.87266462599716477 ) * x + 1.5707963267948966;

	}

	// An acos with input values bound to the range [-1, 1].
	float acosSafe( float x ) {

		return acos( clamp( x, -1.0, 1.0 ) );

	}

	float saturateCos( float val ) {

		return clamp( val, 0.001, 1.0 );

	}

	float square( float t ) {

		return t * t;

	}

	vec2 square( vec2 t ) {

		return t * t;

	}

	vec3 square( vec3 t ) {

		return t * t;

	}

	vec4 square( vec4 t ) {

		return t * t;

	}

	vec2 rotateVector( vec2 v, float t ) {

		float ac = cos( t );
		float as = sin( t );
		return vec2(
			v.x * ac - v.y * as,
			v.x * as + v.y * ac
		);

	}

	// forms a basis with the normal vector as Z
	mat3 getBasisFromNormal( vec3 normal ) {

		vec3 other;
		if ( abs( normal.x ) > 0.5 ) {

			other = vec3( 0.0, 1.0, 0.0 );

		} else {

			other = vec3( 1.0, 0.0, 0.0 );

		}

		vec3 ortho = normalize( cross( normal, other ) );
		vec3 ortho2 = normalize( cross( normal, ortho ) );
		return mat3( ortho2, ortho, normal );

	}

`;var Es=`

	bool totalInternalReflection( float cosTheta, float eta ) {

		float sinTheta = sqrt( 1.0 - cosTheta * cosTheta );
		return eta * sinTheta > 1.0;

	}

	// https://google.github.io/filament/Filament.md.html#materialsystem/diffusebrdf
	float schlickFresnel( float cosine, float f0 ) {

		return f0 + ( 1.0 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

	vec3 schlickFresnel( float cosine, vec3 f0 ) {

		return f0 + ( 1.0 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

	vec3 schlickFresnel( float cosine, vec3 f0, vec3 f90 ) {

		return f0 + ( f90 - f0 ) * pow( 1.0 - cosine, 5.0 );

	}

	float dielectricFresnel( float cosThetaI, float eta ) {

		// https://schuttejoe.github.io/post/disneybsdf/
		float ni = eta;
		float nt = 1.0;

		// Check for total internal reflection
		float sinThetaISq = 1.0f - cosThetaI * cosThetaI;
		float sinThetaTSq = eta * eta * sinThetaISq;
		if( sinThetaTSq >= 1.0 ) {

			return 1.0;

		}

		float sinThetaT = sqrt( sinThetaTSq );

		float cosThetaT = sqrt( max( 0.0, 1.0f - sinThetaT * sinThetaT ) );
		float rParallel = ( ( nt * cosThetaI ) - ( ni * cosThetaT ) ) / ( ( nt * cosThetaI ) + ( ni * cosThetaT ) );
		float rPerpendicular = ( ( ni * cosThetaI ) - ( nt * cosThetaT ) ) / ( ( ni * cosThetaI ) + ( nt * cosThetaT ) );
		return ( rParallel * rParallel + rPerpendicular * rPerpendicular ) / 2.0;

	}

	// https://raytracing.github.io/books/RayTracingInOneWeekend.html#dielectrics/schlickapproximation
	float iorRatioToF0( float eta ) {

		return pow( ( 1.0 - eta ) / ( 1.0 + eta ), 2.0 );

	}

	vec3 evaluateFresnel( float cosTheta, float eta, vec3 f0, vec3 f90 ) {

		if ( totalInternalReflection( cosTheta, eta ) ) {

			return f90;

		}

		return schlickFresnel( cosTheta, f0, f90 );

	}

	// TODO: disney fresnel was removed and replaced with this fresnel function to better align with
	// the glTF but is causing blown out pixels. Should be revisited
	// float evaluateFresnelWeight( float cosTheta, float eta, float f0 ) {

	// 	if ( totalInternalReflection( cosTheta, eta ) ) {

	// 		return 1.0;

	// 	}

	// 	return schlickFresnel( cosTheta, f0 );

	// }

	// https://schuttejoe.github.io/post/disneybsdf/
	float disneyFresnel( vec3 wo, vec3 wi, vec3 wh, float f0, float eta, float metalness ) {

		float dotHV = dot( wo, wh );
		if ( totalInternalReflection( dotHV, eta ) ) {

			return 1.0;

		}

		float dotHL = dot( wi, wh );
		float dielectricFresnel = dielectricFresnel( abs( dotHV ), eta );
		float metallicFresnel = schlickFresnel( dotHL, f0 );

		return mix( dielectricFresnel, metallicFresnel, metalness );

	}

`;var Ls=`

	// add texel fetch functions for texture arrays
	vec4 texelFetch1D( sampler2DArray tex, int layer, uint index ) {

		uint width = uint( textureSize( tex, 0 ).x );
		uvec2 uv;
		uv.x = index % width;
		uv.y = index / width;

		return texelFetch( tex, ivec3( uv, layer ), 0 );

	}

	vec4 textureSampleBarycoord( sampler2DArray tex, int layer, vec3 barycoord, uvec3 faceIndices ) {

		return
			barycoord.x * texelFetch1D( tex, layer, faceIndices.x ) +
			barycoord.y * texelFetch1D( tex, layer, faceIndices.y ) +
			barycoord.z * texelFetch1D( tex, layer, faceIndices.z );

	}

`;var mi=`

	// https://www.shadertoy.com/view/wltcRS
	uvec4 WHITE_NOISE_SEED;

	void rng_initialize( vec2 p, int frame ) {

		// white noise seed
		WHITE_NOISE_SEED = uvec4( p, uint( frame ), uint( p.x ) + uint( p.y ) );

	}

	// https://www.pcg-random.org/
	void pcg4d( inout uvec4 v ) {

		v = v * 1664525u + 1013904223u;
		v.x += v.y * v.w;
		v.y += v.z * v.x;
		v.z += v.x * v.y;
		v.w += v.y * v.z;
		v = v ^ ( v >> 16u );
		v.x += v.y*v.w;
		v.y += v.z*v.x;
		v.z += v.x*v.y;
		v.w += v.y*v.z;

	}

	// returns [ 0, 1 ]
	float pcgRand() {

		pcg4d( WHITE_NOISE_SEED );
		return float( WHITE_NOISE_SEED.x ) / float( 0xffffffffu );

	}

	vec2 pcgRand2() {

		pcg4d( WHITE_NOISE_SEED );
		return vec2( WHITE_NOISE_SEED.xy ) / float(0xffffffffu);

	}

	vec3 pcgRand3() {

		pcg4d( WHITE_NOISE_SEED );
		return vec3( WHITE_NOISE_SEED.xyz ) / float( 0xffffffffu );

	}

	vec4 pcgRand4() {

		pcg4d( WHITE_NOISE_SEED );
		return vec4( WHITE_NOISE_SEED ) / float( 0xffffffffu );

	}
`;var Ns=`

	struct Ray {

		vec3 origin;
		vec3 direction;

	};

	struct SurfaceHit {

		uvec4 faceIndices;
		vec3 barycoord;
		vec3 faceNormal;
		float side;
		float dist;

	};

	struct RenderState {

		bool firstRay;
		bool transmissiveRay;
		bool isShadowRay;
		float accumulatedRoughness;
		int transmissiveTraversals;
		int traversals;
		uint depth;
		vec3 throughputColor;
		Material fogMaterial;

	};

	RenderState initRenderState() {

		RenderState result;
		result.firstRay = true;
		result.transmissiveRay = true;
		result.isShadowRay = false;
		result.accumulatedRoughness = 0.0;
		result.transmissiveTraversals = 0;
		result.traversals = 0;
		result.throughputColor = vec3( 1.0 );
		result.depth = 0u;
		result.fogMaterial.fogVolume = false;
		return result;

	}

`;var zs=`

	vec3 ndcToRayOrigin( vec2 coord ) {

		vec4 rayOrigin4 = cameraWorldMatrix * invProjectionMatrix * vec4( coord, - 1.0, 1.0 );
		return rayOrigin4.xyz / rayOrigin4.w;
	}

	Ray getCameraRay() {

		vec2 ssd = vec2( 1.0 ) / resolution;

		// Jitter the camera ray by finding a uv coordinate at a random sample
		// around this pixel's UV coordinate for AA
		vec2 ruv = rand2( 0 );
		vec2 jitteredUv = vUv + vec2( tentFilter( ruv.x ) * ssd.x, tentFilter( ruv.y ) * ssd.y );
		Ray ray;

		#if CAMERA_TYPE == 2

			// Equirectangular projection
			vec4 rayDirection4 = vec4( equirectUvToDirection( jitteredUv ), 0.0 );
			vec4 rayOrigin4 = vec4( 0.0, 0.0, 0.0, 1.0 );

			rayDirection4 = cameraWorldMatrix * rayDirection4;
			rayOrigin4 = cameraWorldMatrix * rayOrigin4;

			ray.direction = normalize( rayDirection4.xyz );
			ray.origin = rayOrigin4.xyz / rayOrigin4.w;

		#else

			// get [- 1, 1] normalized device coordinates
			vec2 ndc = 2.0 * jitteredUv - vec2( 1.0 );
			ray.origin = ndcToRayOrigin( ndc );

			#if CAMERA_TYPE == 1

				// Orthographic projection
				ray.direction = ( cameraWorldMatrix * vec4( 0.0, 0.0, - 1.0, 0.0 ) ).xyz;
				ray.direction = normalize( ray.direction );

			#else

				// Perspective projection
				ray.direction = normalize( mat3( cameraWorldMatrix ) * ( invProjectionMatrix * vec4( ndc, 0.0, 1.0 ) ).xyz );

			#endif

		#endif

		#if FEATURE_DOF
		{

			// depth of field
			vec3 focalPoint = ray.origin + normalize( ray.direction ) * physicalCamera.focusDistance;

			// get the aperture sample
			// if blades === 0 then we assume a circle
			vec3 shapeUVW= rand3( 1 );
			int blades = physicalCamera.apertureBlades;
			float anamorphicRatio = physicalCamera.anamorphicRatio;
			vec2 apertureSample = blades == 0 ? sampleCircle( shapeUVW.xy ) : sampleRegularPolygon( blades, shapeUVW );
			apertureSample *= physicalCamera.bokehSize * 0.5 * 1e-3;

			// rotate the aperture shape
			apertureSample =
				rotateVector( apertureSample, physicalCamera.apertureRotation ) *
				saturate( vec2( anamorphicRatio, 1.0 / anamorphicRatio ) );

			// create the new ray
			ray.origin += ( cameraWorldMatrix * vec4( apertureSample, 0.0, 0.0 ) ).xyz;
			ray.direction = focalPoint - ray.origin;

		}
		#endif

		ray.direction = normalize( ray.direction );

		return ray;

	}

`;var Os=`

	// step through multiple surface hits and accumulate color attenuation based on transmissive surfaces
	// returns true if a solid surface was hit
	bool attenuateHit(
		RenderState state,
		Ray ray, float rayDist,
		out vec3 color
	) {

		// store the original bounce index so we can reset it after
		uint originalBounceIndex = sobolBounceIndex;

		int traversals = state.traversals;
		int transmissiveTraversals = state.transmissiveTraversals;
		bool isShadowRay = state.isShadowRay;
		Material fogMaterial = state.fogMaterial;

		vec3 startPoint = ray.origin;

		// hit results
		SurfaceHit surfaceHit;

		color = vec3( 1.0 );

		bool result = true;
		for ( int i = 0; i < traversals; i ++ ) {

			sobolBounceIndex ++;

			int hitType = traceScene( ray, fogMaterial, surfaceHit );

			if ( hitType == FOG_HIT ) {

				result = true;
				break;

			} else if ( hitType == SURFACE_HIT ) {

				float totalDist = distance( startPoint, ray.origin + ray.direction * surfaceHit.dist );
				if ( totalDist > rayDist ) {

					result = false;
					break;

				}

				// TODO: attenuate the contribution based on the PDF of the resulting ray including refraction values
				// Should be able to work using the material BSDF functions which will take into account specularity, etc.
				// TODO: should we account for emissive surfaces here?

				uint materialIndex = uTexelFetch1D( materialIndexAttribute, surfaceHit.faceIndices.x ).r;
				Material material = readMaterialInfo( materials, materialIndex );

				// adjust the ray to the new surface
				bool isEntering = surfaceHit.side == 1.0;
				ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );

				#if FEATURE_FOG

				if ( material.fogVolume ) {

					fogMaterial = material;
					fogMaterial.fogVolume = surfaceHit.side == 1.0;
					i -= sign( transmissiveTraversals );
					transmissiveTraversals --;
					continue;

				}

				#endif

				if ( ! material.castShadow && isShadowRay ) {

					continue;

				}

				vec2 uv = textureSampleBarycoord( attributesArray, ATTR_UV, surfaceHit.barycoord, surfaceHit.faceIndices.xyz ).xy;
				vec4 vertexColor = textureSampleBarycoord( attributesArray, ATTR_COLOR, surfaceHit.barycoord, surfaceHit.faceIndices.xyz );

				// albedo
				vec4 albedo = vec4( material.color, material.opacity );
				if ( material.map != - 1 ) {

					vec3 uvPrime = material.mapTransform * vec3( uv, 1 );
					albedo *= texture2D( textures, vec3( uvPrime.xy, material.map ) );

				}

				if ( material.vertexColors ) {

					albedo *= vertexColor;

				}

				// alphaMap
				if ( material.alphaMap != - 1 ) {

					albedo.a *= texture2D( textures, vec3( uv, material.alphaMap ) ).x;

				}

				// transmission
				float transmission = material.transmission;
				if ( material.transmissionMap != - 1 ) {

					vec3 uvPrime = material.transmissionMapTransform * vec3( uv, 1 );
					transmission *= texture2D( textures, vec3( uvPrime.xy, material.transmissionMap ) ).r;

				}

				// metalness
				float metalness = material.metalness;
				if ( material.metalnessMap != - 1 ) {

					vec3 uvPrime = material.metalnessMapTransform * vec3( uv, 1 );
					metalness *= texture2D( textures, vec3( uvPrime.xy, material.metalnessMap ) ).b;

				}

				float alphaTest = material.alphaTest;
				bool useAlphaTest = alphaTest != 0.0;
				float transmissionFactor = ( 1.0 - metalness ) * transmission;
				if (
					transmissionFactor < rand( 9 ) && ! (
						// material sidedness
						material.side != 0.0 && surfaceHit.side == material.side

						// alpha test
						|| useAlphaTest && albedo.a < alphaTest

						// opacity
						|| material.transparent && ! useAlphaTest && albedo.a < rand( 10 )
					)
				) {

					result = true;
					break;

				}

				if ( surfaceHit.side == 1.0 && isEntering ) {

					// only attenuate by surface color on the way in
					color *= mix( vec3( 1.0 ), albedo.rgb, transmissionFactor );

				} else if ( surfaceHit.side == - 1.0 ) {

					// attenuate by medium once we hit the opposite side of the model
					color *= transmissionAttenuation( surfaceHit.dist, material.attenuationColor, material.attenuationDistance );

				}

				bool isTransmissiveRay = dot( ray.direction, surfaceHit.faceNormal * surfaceHit.side ) < 0.0;
				if ( ( isTransmissiveRay || isEntering ) && transmissiveTraversals > 0 ) {

					i -= sign( transmissiveTraversals );
					transmissiveTraversals --;

				}

			} else {

				result = false;
				break;

			}

		}

		// reset the bounce index
		sobolBounceIndex = originalBounceIndex;
		return result;

	}

`;var ks=`

	#define NO_HIT 0
	#define SURFACE_HIT 1
	#define LIGHT_HIT 2
	#define FOG_HIT 3

	// Passing the global variable 'lights' into this function caused shader program errors.
	// So global variables like 'lights' and 'bvh' were moved out of the function parameters.
	// For more information, refer to: https://github.com/gkjohnson/three-gpu-pathtracer/pull/457
	int traceScene(

		Ray ray, Material fogMaterial, inout SurfaceHit surfaceHit

	) {

		int result = NO_HIT;
		bool hit = bvhIntersectFirstHit( bvh, ray.origin, ray.direction, surfaceHit.faceIndices, surfaceHit.faceNormal, surfaceHit.barycoord, surfaceHit.side, surfaceHit.dist );

		#if FEATURE_FOG

		if ( fogMaterial.fogVolume ) {

			// offset the distance so we don't run into issues with particles on the same surface
			// as other objects
			float particleDist = intersectFogVolume( fogMaterial, rand( 1 ) );
			if ( particleDist + RAY_OFFSET < surfaceHit.dist ) {

				surfaceHit.side = 1.0;
				surfaceHit.faceNormal = normalize( - ray.direction );
				surfaceHit.dist = particleDist;
				return FOG_HIT;

			}

		}

		#endif

		if ( hit ) {

			result = SURFACE_HIT;

		}

		return result;

	}

`;var Hs=`

	#define SKIP_SURFACE 0
	#define HIT_SURFACE 1
	int getSurfaceRecord(
		Material material, SurfaceHit surfaceHit, sampler2DArray attributesArray,
		float accumulatedRoughness,
		inout SurfaceRecord surf
	) {

		if ( material.fogVolume ) {

			vec3 normal = vec3( 0, 0, 1 );

			SurfaceRecord fogSurface;
			fogSurface.volumeParticle = true;
			fogSurface.color = material.color;
			fogSurface.emission = material.emissiveIntensity * material.emissive;
			fogSurface.normal = normal;
			fogSurface.faceNormal = normal;
			fogSurface.clearcoatNormal = normal;

			surf = fogSurface;
			return HIT_SURFACE;

		}

		// uv coord for textures
		vec2 uv = textureSampleBarycoord( attributesArray, ATTR_UV, surfaceHit.barycoord, surfaceHit.faceIndices.xyz ).xy;
		vec4 vertexColor = textureSampleBarycoord( attributesArray, ATTR_COLOR, surfaceHit.barycoord, surfaceHit.faceIndices.xyz );

		// albedo
		vec4 albedo = vec4( material.color, material.opacity );
		if ( material.map != - 1 ) {

			vec3 uvPrime = material.mapTransform * vec3( uv, 1 );
			albedo *= texture2D( textures, vec3( uvPrime.xy, material.map ) );

		}

		if ( material.vertexColors ) {

			albedo *= vertexColor;

		}

		// alphaMap
		if ( material.alphaMap != - 1 ) {

			albedo.a *= texture2D( textures, vec3( uv, material.alphaMap ) ).x;

		}

		// possibly skip this sample if it's transparent, alpha test is enabled, or we hit the wrong material side
		// and it's single sided.
		// - alpha test is disabled when it === 0
		// - the material sidedness test is complicated because we want light to pass through the back side but still
		// be able to see the front side. This boolean checks if the side we hit is the front side on the first ray
		// and we're rendering the other then we skip it. Do the opposite on subsequent bounces to get incoming light.
		float alphaTest = material.alphaTest;
		bool useAlphaTest = alphaTest != 0.0;
		if (
			// material sidedness
			material.side != 0.0 && surfaceHit.side != material.side

			// alpha test
			|| useAlphaTest && albedo.a < alphaTest

			// opacity
			|| material.transparent && ! useAlphaTest && albedo.a < rand( 3 )
		) {

			return SKIP_SURFACE;

		}

		// fetch the interpolated smooth normal
		vec3 normal = normalize( textureSampleBarycoord(
			attributesArray,
			ATTR_NORMAL,
			surfaceHit.barycoord,
			surfaceHit.faceIndices.xyz
		).xyz );

		// roughness
		float roughness = material.roughness;
		if ( material.roughnessMap != - 1 ) {

			vec3 uvPrime = material.roughnessMapTransform * vec3( uv, 1 );
			roughness *= texture2D( textures, vec3( uvPrime.xy, material.roughnessMap ) ).g;

		}

		// metalness
		float metalness = material.metalness;
		if ( material.metalnessMap != - 1 ) {

			vec3 uvPrime = material.metalnessMapTransform * vec3( uv, 1 );
			metalness *= texture2D( textures, vec3( uvPrime.xy, material.metalnessMap ) ).b;

		}

		// emission
		vec3 emission = material.emissiveIntensity * material.emissive;
		if ( material.emissiveMap != - 1 ) {

			vec3 uvPrime = material.emissiveMapTransform * vec3( uv, 1 );
			emission *= texture2D( textures, vec3( uvPrime.xy, material.emissiveMap ) ).xyz;

		}

		// transmission
		float transmission = material.transmission;
		if ( material.transmissionMap != - 1 ) {

			vec3 uvPrime = material.transmissionMapTransform * vec3( uv, 1 );
			transmission *= texture2D( textures, vec3( uvPrime.xy, material.transmissionMap ) ).r;

		}

		// normal
		if ( material.flatShading ) {

			// if we're rendering a flat shaded object then use the face normals - the face normal
			// is provided based on the side the ray hits the mesh so flip it to align with the
			// interpolated vertex normals.
			normal = surfaceHit.faceNormal * surfaceHit.side;

		}

		vec3 baseNormal = normal;
		if ( material.normalMap != - 1 ) {

			vec4 tangentSample = textureSampleBarycoord(
				attributesArray,
				ATTR_TANGENT,
				surfaceHit.barycoord,
				surfaceHit.faceIndices.xyz
			);

			// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
			// resulting in NaNs and slow path tracing.
			if ( length( tangentSample.xyz ) > 0.0 ) {

				vec3 tangent = normalize( tangentSample.xyz );
				vec3 bitangent = normalize( cross( normal, tangent ) * tangentSample.w );
				mat3 vTBN = mat3( tangent, bitangent, normal );

				vec3 uvPrime = material.normalMapTransform * vec3( uv, 1 );
				vec3 texNormal = texture2D( textures, vec3( uvPrime.xy, material.normalMap ) ).xyz * 2.0 - 1.0;
				texNormal.xy *= material.normalScale;
				normal = vTBN * texNormal;

			}

		}

		normal *= surfaceHit.side;

		// clearcoat
		float clearcoat = material.clearcoat;
		if ( material.clearcoatMap != - 1 ) {

			vec3 uvPrime = material.clearcoatMapTransform * vec3( uv, 1 );
			clearcoat *= texture2D( textures, vec3( uvPrime.xy, material.clearcoatMap ) ).r;

		}

		// clearcoatRoughness
		float clearcoatRoughness = material.clearcoatRoughness;
		if ( material.clearcoatRoughnessMap != - 1 ) {

			vec3 uvPrime = material.clearcoatRoughnessMapTransform * vec3( uv, 1 );
			clearcoatRoughness *= texture2D( textures, vec3( uvPrime.xy, material.clearcoatRoughnessMap ) ).g;

		}

		// clearcoatNormal
		vec3 clearcoatNormal = baseNormal;
		if ( material.clearcoatNormalMap != - 1 ) {

			vec4 tangentSample = textureSampleBarycoord(
				attributesArray,
				ATTR_TANGENT,
				surfaceHit.barycoord,
				surfaceHit.faceIndices.xyz
			);

			// some provided tangents can be malformed (0, 0, 0) causing the normal to be degenerate
			// resulting in NaNs and slow path tracing.
			if ( length( tangentSample.xyz ) > 0.0 ) {

				vec3 tangent = normalize( tangentSample.xyz );
				vec3 bitangent = normalize( cross( clearcoatNormal, tangent ) * tangentSample.w );
				mat3 vTBN = mat3( tangent, bitangent, clearcoatNormal );

				vec3 uvPrime = material.clearcoatNormalMapTransform * vec3( uv, 1 );
				vec3 texNormal = texture2D( textures, vec3( uvPrime.xy, material.clearcoatNormalMap ) ).xyz * 2.0 - 1.0;
				texNormal.xy *= material.clearcoatNormalScale;
				clearcoatNormal = vTBN * texNormal;

			}

		}

		clearcoatNormal *= surfaceHit.side;

		// sheenColor
		vec3 sheenColor = material.sheenColor;
		if ( material.sheenColorMap != - 1 ) {

			vec3 uvPrime = material.sheenColorMapTransform * vec3( uv, 1 );
			sheenColor *= texture2D( textures, vec3( uvPrime.xy, material.sheenColorMap ) ).rgb;

		}

		// sheenRoughness
		float sheenRoughness = material.sheenRoughness;
		if ( material.sheenRoughnessMap != - 1 ) {

			vec3 uvPrime = material.sheenRoughnessMapTransform * vec3( uv, 1 );
			sheenRoughness *= texture2D( textures, vec3( uvPrime.xy, material.sheenRoughnessMap ) ).a;

		}

		// iridescence
		float iridescence = material.iridescence;
		if ( material.iridescenceMap != - 1 ) {

			vec3 uvPrime = material.iridescenceMapTransform * vec3( uv, 1 );
			iridescence *= texture2D( textures, vec3( uvPrime.xy, material.iridescenceMap ) ).r;

		}

		// iridescence thickness
		float iridescenceThickness = material.iridescenceThicknessMaximum;
		if ( material.iridescenceThicknessMap != - 1 ) {

			vec3 uvPrime = material.iridescenceThicknessMapTransform * vec3( uv, 1 );
			float iridescenceThicknessSampled = texture2D( textures, vec3( uvPrime.xy, material.iridescenceThicknessMap ) ).g;
			iridescenceThickness = mix( material.iridescenceThicknessMinimum, material.iridescenceThicknessMaximum, iridescenceThicknessSampled );

		}

		iridescence = iridescenceThickness == 0.0 ? 0.0 : iridescence;

		// specular color
		vec3 specularColor = material.specularColor;
		if ( material.specularColorMap != - 1 ) {

			vec3 uvPrime = material.specularColorMapTransform * vec3( uv, 1 );
			specularColor *= texture2D( textures, vec3( uvPrime.xy, material.specularColorMap ) ).rgb;

		}

		// specular intensity
		float specularIntensity = material.specularIntensity;
		if ( material.specularIntensityMap != - 1 ) {

			vec3 uvPrime = material.specularIntensityMapTransform * vec3( uv, 1 );
			specularIntensity *= texture2D( textures, vec3( uvPrime.xy, material.specularIntensityMap ) ).a;

		}

		surf.volumeParticle = false;

		surf.faceNormal = surfaceHit.faceNormal;
		surf.normal = normal;

		surf.metalness = metalness;
		surf.color = albedo.rgb;
		surf.emission = emission;

		surf.ior = material.ior;
		surf.transmission = transmission;
		surf.thinFilm = material.thinFilm;
		surf.attenuationColor = material.attenuationColor;
		surf.attenuationDistance = material.attenuationDistance;

		surf.clearcoatNormal = clearcoatNormal;
		surf.clearcoat = clearcoat;

		surf.sheen = material.sheen;
		surf.sheenColor = sheenColor;

		surf.iridescence = iridescence;
		surf.iridescenceIor = material.iridescenceIor;
		surf.iridescenceThickness = iridescenceThickness;

		surf.specularColor = specularColor;
		surf.specularIntensity = specularIntensity;

		// apply perceptual roughness factor from gltf. sheen perceptual roughness is
		// applied by its brdf function
		// https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#microfacet-surfaces
		surf.roughness = roughness * roughness;
		surf.clearcoatRoughness = clearcoatRoughness * clearcoatRoughness;
		surf.sheenRoughness = sheenRoughness;

		// frontFace is used to determine transmissive properties and PDF. If no transmission is used
		// then we can just always assume this is a front face.
		surf.frontFace = surfaceHit.side == 1.0 || transmission == 0.0;
		surf.eta = material.thinFilm || surf.frontFace ? 1.0 / material.ior : material.ior;
		surf.f0 = iorRatioToF0( surf.eta );

		// Compute the filtered roughness value to use during specular reflection computations.
		// The accumulated roughness value is scaled by a user setting and a "magic value" of 5.0.
		// If we're exiting something transmissive then scale the factor down significantly so we can retain
		// sharp internal reflections
		surf.filteredRoughness = applyFilteredGlossy( surf.roughness, accumulatedRoughness );
		surf.filteredClearcoatRoughness = applyFilteredGlossy( surf.clearcoatRoughness, accumulatedRoughness );

		// get the normal frames
		surf.normalBasis = getBasisFromNormal( surf.normal );
		surf.normalInvBasis = inverse( surf.normalBasis );

		surf.clearcoatBasis = getBasisFromNormal( surf.clearcoatNormal );
		surf.clearcoatInvBasis = inverse( surf.clearcoatBasis );

		return HIT_SURFACE;

	}
`;var Us=`

	vec3 directLightContribution( vec3 worldWo, SurfaceRecord surf, RenderState state, vec3 rayOrigin ) {

		vec3 result = vec3( 0.0 );

		// uniformly pick a light or environment map
		if( lightsDenom != 0.0 && rand( 5 ) < float( lights.count ) / lightsDenom ) {

			// sample a light or environment
			LightRecord lightRec = randomLightSample( lights.tex, iesProfiles, lights.count, rayOrigin, rand3( 6 ) );

			bool isSampleBelowSurface = ! surf.volumeParticle && dot( surf.faceNormal, lightRec.direction ) < 0.0;
			if ( isSampleBelowSurface ) {

				lightRec.pdf = 0.0;

			}

			// check if a ray could even reach the light area
			Ray lightRay;
			lightRay.origin = rayOrigin;
			lightRay.direction = lightRec.direction;
			vec3 attenuatedColor;
			if (
				lightRec.pdf > 0.0 &&
				isDirectionValid( lightRec.direction, surf.normal, surf.faceNormal ) &&
				! attenuateHit( state, lightRay, lightRec.dist, attenuatedColor )
			) {

				// get the material pdf
				vec3 sampleColor;
				float lightMaterialPdf = bsdfResult( worldWo, lightRec.direction, surf, sampleColor );
				bool isValidSampleColor = all( greaterThanEqual( sampleColor, vec3( 0.0 ) ) );
				if ( lightMaterialPdf > 0.0 && isValidSampleColor ) {

					// weight the direct light contribution
					float lightPdf = lightRec.pdf / lightsDenom;
					float misWeight = lightRec.type == SPOT_LIGHT_TYPE || lightRec.type == DIR_LIGHT_TYPE || lightRec.type == POINT_LIGHT_TYPE ? 1.0 : misHeuristic( lightPdf, lightMaterialPdf );
					result = attenuatedColor * lightRec.emission * state.throughputColor * sampleColor * misWeight / lightPdf;

				}

			}

		} else if ( envMapInfo.totalSum != 0.0 && environmentIntensity != 0.0 ) {

			// find a sample in the environment map to include in the contribution
			vec3 envColor, envDirection;
			float envPdf = sampleEquirectProbability( rand2( 7 ), envColor, envDirection );
			envDirection = invEnvRotation3x3 * envDirection;

			// this env sampling is not set up for transmissive sampling and yields overly bright
			// results so we ignore the sample in this case.
			// TODO: this should be improved but how? The env samples could traverse a few layers?
			bool isSampleBelowSurface = ! surf.volumeParticle && dot( surf.faceNormal, envDirection ) < 0.0;
			if ( isSampleBelowSurface ) {

				envPdf = 0.0;

			}

			// check if a ray could even reach the surface
			Ray envRay;
			envRay.origin = rayOrigin;
			envRay.direction = envDirection;
			vec3 attenuatedColor;
			if (
				envPdf > 0.0 &&
				isDirectionValid( envDirection, surf.normal, surf.faceNormal ) &&
				! attenuateHit( state, envRay, INFINITY, attenuatedColor )
			) {

				// get the material pdf
				vec3 sampleColor;
				float envMaterialPdf = bsdfResult( worldWo, envDirection, surf, sampleColor );
				bool isValidSampleColor = all( greaterThanEqual( sampleColor, vec3( 0.0 ) ) );
				if ( envMaterialPdf > 0.0 && isValidSampleColor ) {

					// weight the direct light contribution
					envPdf /= lightsDenom;
					float misWeight = misHeuristic( envPdf, envMaterialPdf );
					result = attenuatedColor * environmentIntensity * envColor * state.throughputColor * sampleColor * misWeight / envPdf;

				}

			}

		}

		// Function changed to have a single return statement to potentially help with crashes on Mac OS.
		// See issue #470
		return result;

	}

`;var Vs=`

	uniform sampler2D stratifiedTexture;
	uniform sampler2D stratifiedOffsetTexture;

	uint sobolPixelIndex = 0u;
	uint sobolPathIndex = 0u;
	uint sobolBounceIndex = 0u;
	vec4 pixelSeed = vec4( 0 );

	vec4 rand4( int v ) {

		ivec2 uv = ivec2( v, sobolBounceIndex );
		vec4 stratifiedSample = texelFetch( stratifiedTexture, uv, 0 );
		return fract( stratifiedSample + pixelSeed.r ); // blue noise + stratified samples

	}

	vec3 rand3( int v ) {

		return rand4( v ).xyz;

	}

	vec2 rand2( int v ) {

		return rand4( v ).xy;

	}

	float rand( int v ) {

		return rand4( v ).x;

	}

	void rng_initialize( vec2 screenCoord, int frame ) {

		// tile the small noise texture across the entire screen
		ivec2 noiseSize = ivec2( textureSize( stratifiedOffsetTexture, 0 ) );
		pixelSeed = texelFetch( stratifiedOffsetTexture, ivec2( screenCoord.xy ) % noiseSize, 0 );

	}

`;import{DataTexture as Wc,FloatType as qc,NearestFilter as Gs,RGBAFormat as Yc}from"./three.module.js";function Gc(o){for(let e=o.length-1;e>0;e--){let t=Math.floor(Math.random()*(e+1)),r=o[e];o[e]=o[t],o[t]=r}return o}var sr=class{constructor(e,t){let r=e**t,s=new Uint16Array(r),a=r;for(let n=0;n<r;n++)s[n]=n;this.samples=new Float32Array(t),this.strataCount=e,this.restart=function(){a=0},this.next=function(){let{samples:n}=this;a>=s.length&&(Gc(s),this.restart());let i=s[a++];for(let c=0;c<t;c++)n[c]=(i%e+Math.random())/e,i=Math.floor(i/e);return n}}};var nr=class{constructor(e,t){let r=0;for(let i of t)r+=i;let s=new Float32Array(r),a=[],n=0;for(let i of t){let c=new sr(e,i);c.samples=new Float32Array(s.buffer,n,c.samples.length),n+=c.samples.length*4,a.push(c)}this.samples=s,this.strataCount=e,this.next=function(){for(let i of a)i.next();return s},this.restart=function(){for(let i of a)i.restart()}}};var ar=class extends Wc{constructor(e=1,t=1,r=8){super(new Float32Array(1),1,1,Yc,qc),this.minFilter=Gs,this.magFilter=Gs,this.strata=r,this.sampler=null,this.init(e,t,r)}init(e,t,r=this.strata){let{image:s}=this;if(s.width===t&&s.height===e)return;let a=new Array(e*t).fill(4),n=new nr(r,a);s.width=t,s.height=e,s.data=n.samples,this.sampler=n,this.dispose(),this.next()}next(){this.sampler.next(),this.needsUpdate=!0}};import{DataTexture as jc,FloatType as Xc,NearestFilter as Ys,RGBAFormat as js,RGFormat as $c,RedFormat as Qc}from"./three.module.js";function Ws(o,e=Math.random){for(let t=o.length-1;t>0;t--){let r=~~((e()-1e-6)*t),s=o[t];o[t]=o[r],o[r]=s}}function qs(o,e){o.fill(0);for(let t=0;t<e;t++)o[t]=1}var tt=class{constructor(e){this.count=0,this.size=-1,this.sigma=-1,this.radius=-1,this.lookupTable=null,this.score=null,this.binaryPattern=null,this.resize(e),this.setSigma(1.5)}findVoid(){let{score:e,binaryPattern:t}=this,r=1/0,s=-1;for(let a=0,n=t.length;a<n;a++){if(t[a]!==0)continue;let i=e[a];i<r&&(r=i,s=a)}return s}findCluster(){let{score:e,binaryPattern:t}=this,r=-1/0,s=-1;for(let a=0,n=t.length;a<n;a++){if(t[a]!==1)continue;let i=e[a];i>r&&(r=i,s=a)}return s}setSigma(e){if(e===this.sigma)return;let t=~~(Math.sqrt(20*e**2)+1),r=2*t+1,s=new Float32Array(r*r),a=e*e;for(let n=-t;n<=t;n++)for(let i=-t;i<=t;i++){let c=(t+i)*r+n+t,m=n*n+i*i;s[c]=Math.E**(-m/(2*a))}this.lookupTable=s,this.sigma=e,this.radius=t}resize(e){this.size!==e&&(this.size=e,this.score=new Float32Array(e*e),this.binaryPattern=new Uint8Array(e*e))}invert(){let{binaryPattern:e,score:t,size:r}=this;t.fill(0);for(let s=0,a=e.length;s<a;s++)if(e[s]===0){let n=~~(s/r),i=s-n*r;this.updateScore(i,n,1),e[s]=1}else e[s]=0}updateScore(e,t,r){let{size:s,score:a,lookupTable:n}=this,i=this.radius,c=2*i+1;for(let m=-i;m<=i;m++)for(let d=-i;d<=i;d++){let u=(i+d)*c+m+i,l=n[u],h=e+m;h=h<0?s+h:h%s;let y=t+d;y=y<0?s+y:y%s;let v=y*s+h;a[v]+=r*l}}addPointIndex(e){this.binaryPattern[e]=1;let t=this.size,r=~~(e/t),s=e-r*t;this.updateScore(s,r,1),this.count++}removePointIndex(e){this.binaryPattern[e]=0;let t=this.size,r=~~(e/t),s=e-r*t;this.updateScore(s,r,-1),this.count--}copy(e){this.resize(e.size),this.score.set(e.score),this.binaryPattern.set(e.binaryPattern),this.setSigma(e.sigma),this.count=e.count}};var cr=class{constructor(){this.random=Math.random,this.sigma=1.5,this.size=64,this.majorityPointsRatio=.1,this.samples=new tt(1),this.savedSamples=new tt(1)}generate(){let{samples:e,savedSamples:t,sigma:r,majorityPointsRatio:s,size:a}=this;e.resize(a),e.setSigma(r);let n=Math.floor(a*a*s),i=e.binaryPattern;qs(i,n),Ws(i,this.random);for(let u=0,l=i.length;u<l;u++)i[u]===1&&e.addPointIndex(u);for(;;){let u=e.findCluster();e.removePointIndex(u);let l=e.findVoid();if(u===l){e.addPointIndex(u);break}e.addPointIndex(l)}let c=new Uint32Array(a*a);t.copy(e);let m;for(m=e.count-1;m>=0;){let u=e.findCluster();e.removePointIndex(u),c[u]=m,m--}let d=a*a;for(m=t.count;m<d/2;){let u=t.findVoid();t.addPointIndex(u),c[u]=m,m++}for(t.invert();m<d;){let u=t.findCluster();t.removePointIndex(u),c[u]=m,m++}return{data:c,maxValue:d}}};function Zc(o){return o>=3?4:o}function Kc(o){switch(o){case 1:return Qc;case 2:return $c;default:return js}}var lr=class extends jc{constructor(e=64,t=1){super(new Float32Array(4),1,1,js,Xc),this.minFilter=Ys,this.magFilter=Ys,this.size=e,this.channels=t,this.update()}update(){let e=this.channels,t=this.size,r=new cr;r.channels=e,r.size=t;let s=Zc(e),a=Kc(s);(this.image.width!==t||a!==this.format)&&(this.image.width=t,this.image.height=t,this.image.data=new Float32Array(t**2*s),this.format=a,this.dispose());let n=this.image.data;for(let i=0,c=e;i<c;i++){let m=r.generate(),d=m.data,u=m.maxValue;for(let l=0,h=d.length;l<h;l++){let y=d[l]/u;n[l*s+i]=y}}this.needsUpdate=!0}};var Xs=class extends U{onBeforeRender(){this.setDefine("FEATURE_DOF",this.physicalCamera.bokehSize===0?0:1),this.setDefine("FEATURE_BACKGROUND_MAP",this.backgroundMap?1:0),this.setDefine("FEATURE_FOG",this.materials.features.isUsed("FOG")?1:0)}constructor(e){super({transparent:!0,depthWrite:!1,defines:{FEATURE_MIS:1,FEATURE_RUSSIAN_ROULETTE:1,FEATURE_DOF:1,FEATURE_BACKGROUND_MAP:0,FEATURE_FOG:1,RANDOM_TYPE:2,CAMERA_TYPE:0,DEBUG_MODE:0,ATTR_NORMAL:0,ATTR_TANGENT:1,ATTR_UV:2,ATTR_COLOR:3},uniforms:{resolution:{value:new Jc},bounces:{value:10},transmissiveBounces:{value:10},physicalCamera:{value:new Qt},bvh:{value:new Lt},attributesArray:{value:new or},materialIndexAttribute:{value:new Be},materials:{value:new jt},textures:{value:new Xt().texture},lights:{value:new Zt},iesProfiles:{value:new er().texture},cameraWorldMatrix:{value:new di},invProjectionMatrix:{value:new di},backgroundBlur:{value:0},environmentIntensity:{value:1},environmentRotation:{value:new di},envMapInfo:{value:new $t},backgroundMap:{value:null},seed:{value:0},opacity:{value:1},filterGlossyFactor:{value:0},backgroundAlpha:{value:1},sobolTexture:{value:null},stratifiedTexture:{value:new ar},stratifiedOffsetTexture:{value:new lr(64,1)}},vertexShader:`

				varying vec2 vUv;
				void main() {

					vec4 mvPosition = vec4( position, 1.0 );
					mvPosition = modelViewMatrix * mvPosition;
					gl_Position = projectionMatrix * mvPosition;

					vUv = uv;

				}

			`,fragmentShader:`
				#define RAY_OFFSET 1e-4
				#define INFINITY 1e20

				precision highp isampler2D;
				precision highp usampler2D;
				precision highp sampler2DArray;
				vec4 envMapTexelToLinear( vec4 a ) { return a; }
				#include <common>

				// bvh intersection
				${de.common_functions}
				${de.bvh_struct_definitions}
				${de.bvh_ray_functions}

				// uniform structs
				${ys}
				${Ts}
				${bs}
				${ws}

				// random
				#if RANDOM_TYPE == 2 	// Stratified List

					${Vs}

				#elif RANDOM_TYPE == 1 	// Sobol

					${mi}
					${st}
					${xi}

					#define rand(v) sobol(v)
					#define rand2(v) sobol2(v)
					#define rand3(v) sobol3(v)
					#define rand4(v) sobol4(v)

				#else 					// PCG

					${mi}

					// Using the sobol functions seems to break the the compiler on MacOS
					// - specifically the "sobolReverseBits" function.
					uint sobolPixelIndex = 0u;
					uint sobolPathIndex = 0u;
					uint sobolBounceIndex = 0u;

					#define rand(v) pcgRand()
					#define rand2(v) pcgRand2()
					#define rand3(v) pcgRand3()
					#define rand4(v) pcgRand4()

				#endif

				// common
				${Ls}
				${Es}
				${tr}
				${Bs}
				${Cs}

				// environment
				uniform EquirectHdrInfo envMapInfo;
				uniform mat4 environmentRotation;
				uniform float environmentIntensity;

				// lighting
				uniform sampler2DArray iesProfiles;
				uniform LightsInfo lights;

				// background
				uniform float backgroundBlur;
				uniform float backgroundAlpha;
				#if FEATURE_BACKGROUND_MAP

				uniform sampler2D backgroundMap;

				#endif

				// camera
				uniform mat4 cameraWorldMatrix;
				uniform mat4 invProjectionMatrix;
				#if FEATURE_DOF

				uniform PhysicalCamera physicalCamera;

				#endif

				// geometry
				uniform sampler2DArray attributesArray;
				uniform usampler2D materialIndexAttribute;
				uniform sampler2D materials;
				uniform sampler2DArray textures;
				uniform BVH bvh;

				// path tracer
				uniform int bounces;
				uniform int transmissiveBounces;
				uniform float filterGlossyFactor;
				uniform int seed;

				// image
				uniform vec2 resolution;
				uniform float opacity;

				varying vec2 vUv;

				// globals
				mat3 envRotation3x3;
				mat3 invEnvRotation3x3;
				float lightsDenom;

				// sampling
				${Ss}
				${Ds}
				${Rs}
				${Fs}
				${Ps}
				${Ms}

				float applyFilteredGlossy( float roughness, float accumulatedRoughness ) {

					return clamp(
						max(
							roughness,
							accumulatedRoughness * filterGlossyFactor * 5.0 ),
						0.0,
						1.0
					);

				}

				vec3 sampleBackground( vec3 direction, vec2 uv ) {

					vec3 sampleDir = normalize( direction + sampleHemisphere( direction, uv ) * 0.5 * backgroundBlur );

					#if FEATURE_BACKGROUND_MAP

					return sampleEquirectColor( backgroundMap, sampleDir );

					#else

					return environmentIntensity * sampleEquirectColor( envMapInfo.map, sampleDir );

					#endif

				}

				${Ns}
				${zs}
				${ks}
				${Os}
				${Us}
				${Hs}

				void main() {

					// init
					rng_initialize( gl_FragCoord.xy, seed );
					sobolPixelIndex = ( uint( gl_FragCoord.x ) << 16 ) | uint( gl_FragCoord.y );
					sobolPathIndex = uint( seed );

					// get camera ray
					Ray ray = getCameraRay();

					// inverse environment rotation
					envRotation3x3 = mat3( environmentRotation );
					invEnvRotation3x3 = inverse( envRotation3x3 );
					lightsDenom =
						( environmentIntensity == 0.0 || envMapInfo.totalSum == 0.0 ) && lights.count != 0u ?
							float( lights.count ) :
							float( lights.count + 1u );

					// final color
					gl_FragColor = vec4( 0, 0, 0, 1 );

					// surface results
					SurfaceHit surfaceHit;
					ScatterRecord scatterRec;

					// path tracing state
					RenderState state = initRenderState();
					state.transmissiveTraversals = transmissiveBounces;
					#if FEATURE_FOG

					state.fogMaterial.fogVolume = bvhIntersectFogVolumeHit(
						ray.origin, - ray.direction,
						materialIndexAttribute, materials,
						state.fogMaterial
					);

					#endif

					for ( int i = 0; i < bounces; i ++ ) {

						sobolBounceIndex ++;

						state.depth ++;
						state.traversals = bounces - i;
						state.firstRay = i == 0 && state.transmissiveTraversals == transmissiveBounces;

						int hitType = traceScene( ray, state.fogMaterial, surfaceHit );

						// check if we intersect any lights and accumulate the light contribution
						// TODO: we can add support for light surface rendering in the else condition if we
						// add the ability to toggle visibility of the the light
						if ( ! state.firstRay && ! state.transmissiveRay ) {

							LightRecord lightRec;
							float lightDist = hitType == NO_HIT ? INFINITY : surfaceHit.dist;
							for ( uint i = 0u; i < lights.count; i ++ ) {

								if (
									intersectLightAtIndex( lights.tex, ray.origin, ray.direction, i, lightRec ) &&
									lightRec.dist < lightDist
								) {

									#if FEATURE_MIS

									// weight the contribution
									// NOTE: Only area lights are supported for forward sampling and can be hit
									float misWeight = misHeuristic( scatterRec.pdf, lightRec.pdf / lightsDenom );
									gl_FragColor.rgb += lightRec.emission * state.throughputColor * misWeight;

									#else

									gl_FragColor.rgb += lightRec.emission * state.throughputColor;

									#endif

								}

							}

						}

						if ( hitType == NO_HIT ) {

							if ( state.firstRay || state.transmissiveRay ) {

								gl_FragColor.rgb += sampleBackground( envRotation3x3 * ray.direction, rand2( 2 ) ) * state.throughputColor;
								gl_FragColor.a = backgroundAlpha;

							} else {

								#if FEATURE_MIS

								// get the PDF of the hit envmap point
								vec3 envColor;
								float envPdf = sampleEquirect( envRotation3x3 * ray.direction, envColor );
								envPdf /= lightsDenom;

								// and weight the contribution
								float misWeight = misHeuristic( scatterRec.pdf, envPdf );
								gl_FragColor.rgb += environmentIntensity * envColor * state.throughputColor * misWeight;

								#else

								gl_FragColor.rgb +=
									environmentIntensity *
									sampleEquirectColor( envMapInfo.map, envRotation3x3 * ray.direction ) *
									state.throughputColor;

								#endif

							}
							break;

						}

						uint materialIndex = uTexelFetch1D( materialIndexAttribute, surfaceHit.faceIndices.x ).r;
						Material material = readMaterialInfo( materials, materialIndex );

						#if FEATURE_FOG

						if ( hitType == FOG_HIT ) {

							material = state.fogMaterial;
							state.accumulatedRoughness += 0.2;

						} else if ( material.fogVolume ) {

							state.fogMaterial = material;
							state.fogMaterial.fogVolume = surfaceHit.side == 1.0;

							ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );

							i -= sign( state.transmissiveTraversals );
							state.transmissiveTraversals -= sign( state.transmissiveTraversals );
							continue;

						}

						#endif

						// early out if this is a matte material
						if ( material.matte && state.firstRay ) {

							gl_FragColor = vec4( 0.0 );
							break;

						}

						// if we've determined that this is a shadow ray and we've hit an item with no shadow casting
						// then skip it
						if ( ! material.castShadow && state.isShadowRay ) {

							ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );
							continue;

						}

						SurfaceRecord surf;
						if (
							getSurfaceRecord(
								material, surfaceHit, attributesArray, state.accumulatedRoughness,
								surf
							) == SKIP_SURFACE
						) {

							// only allow a limited number of transparency discards otherwise we could
							// crash the context with too long a loop.
							i -= sign( state.transmissiveTraversals );
							state.transmissiveTraversals -= sign( state.transmissiveTraversals );

							ray.origin = stepRayOrigin( ray.origin, ray.direction, - surfaceHit.faceNormal, surfaceHit.dist );
							continue;

						}

						scatterRec = bsdfSample( - ray.direction, surf );
						state.isShadowRay = scatterRec.specularPdf < rand( 4 );

						bool isBelowSurface = ! surf.volumeParticle && dot( scatterRec.direction, surf.faceNormal ) < 0.0;
						vec3 hitPoint = stepRayOrigin( ray.origin, ray.direction, isBelowSurface ? - surf.faceNormal : surf.faceNormal, surfaceHit.dist );

						// next event estimation
						#if FEATURE_MIS

						gl_FragColor.rgb += directLightContribution( - ray.direction, surf, state, hitPoint );

						#endif

						// accumulate a roughness value to offset diffuse, specular, diffuse rays that have high contribution
						// to a single pixel resulting in fireflies
						// TODO: handle transmissive surfaces
						if ( ! surf.volumeParticle && ! isBelowSurface ) {

							// determine if this is a rough normal or not by checking how far off straight up it is
							vec3 halfVector = normalize( - ray.direction + scatterRec.direction );
							state.accumulatedRoughness += max(
								sin( acosApprox( dot( halfVector, surf.normal ) ) ),
								sin( acosApprox( dot( halfVector, surf.clearcoatNormal ) ) )
							);

							state.transmissiveRay = false;

						}

						// accumulate emissive color
						gl_FragColor.rgb += ( surf.emission * state.throughputColor );

						// skip the sample if our PDF or ray is impossible
						if ( scatterRec.pdf <= 0.0 || ! isDirectionValid( scatterRec.direction, surf.normal, surf.faceNormal ) ) {

							break;

						}

						// if we're bouncing around the inside a transmissive material then decrement
						// perform this separate from a bounce
						bool isTransmissiveRay = ! surf.volumeParticle && dot( scatterRec.direction, surf.faceNormal * surfaceHit.side ) < 0.0;
						if ( ( isTransmissiveRay || isBelowSurface ) && state.transmissiveTraversals > 0 ) {

							state.transmissiveTraversals --;
							i --;

						}

						//

						// handle throughput color transformation
						// attenuate the throughput color by the medium color
						if ( ! surf.frontFace ) {

							state.throughputColor *= transmissionAttenuation( surfaceHit.dist, surf.attenuationColor, surf.attenuationDistance );

						}

						#if FEATURE_RUSSIAN_ROULETTE

						// russian roulette path termination
						// https://www.arnoldrenderer.com/research/physically_based_shader_design_in_arnold.pdf
						uint minBounces = 3u;
						float depthProb = float( state.depth < minBounces );

						float rrProb = luminance( state.throughputColor * scatterRec.color / scatterRec.pdf );
						rrProb /= luminance( state.throughputColor );
						rrProb = sqrt( rrProb );
						rrProb = max( rrProb, depthProb );
						rrProb = min( rrProb, 1.0 );
						if ( rand( 8 ) > rrProb ) {

							break;

						}

						// perform sample clamping here to avoid bright pixels
						state.throughputColor *= min( 1.0 / rrProb, 20.0 );

						#endif

						// adjust the throughput and discard and exit if we find discard the sample if there are any NaNs
						state.throughputColor *= scatterRec.color / scatterRec.pdf;
						if ( any( isnan( state.throughputColor ) ) || any( isinf( state.throughputColor ) ) ) {

							break;

						}

						//

						// prepare for next ray
						ray.direction = scatterRec.direction;
						ray.origin = hitPoint;

					}

					gl_FragColor.a *= opacity;

					#if DEBUG_MODE == 1

					// output the number of rays checked in the path and number of
					// transmissive rays encountered.
					gl_FragColor.rgb = vec3(
						float( state.depth ),
						transmissiveBounces - state.transmissiveTraversals,
						0.0
					);
					gl_FragColor.a = 1.0;

					#endif

				}

			`}),this.setValues(e)}};import{Color as el,MeshStandardMaterial as tl}from"./three.module.js";var $s=class extends tl{constructor(e){super(e),this.isFogVolumeMaterial=!0,this.density=.015,this.emissive=new el,this.emissiveIntensity=0,this.opacity=.15,this.transparent=!0,this.roughness=1,this.metalness=0,this.setValues(e)}};import{WebGLRenderTarget as rl}from"./three.module.js";var Qs=`
    precision highp float;
    precision highp int;
    struct FloatStruct {
        highp float value;
    };

    struct IntStruct {
        highp int value;
    };

    struct UintStruct {
        highp uint value;
    };

    vec2 computePrecision() {

        #if MODE == 0 // float

            float exponent = 0.0;
            float value = 1.5;
            while ( value > 1.0 ) {

                exponent ++;
                value = 1.0 + pow( 2.0, - exponent ) / 2.0;

            }

            float structExponent = 0.0;
            FloatStruct str;
            str.value = 1.5;
            while ( str.value > 1.0 ) {

                structExponent ++;
                str.value = 1.0 + pow( 2.0, - structExponent ) / 2.0;

            }

            return vec2( exponent, structExponent );


        #elif MODE == 1 // int

            int bits = 0;
            int value = 1;
            while ( value > 0 ) {

                value = value << 1;
                value = value | 1;
                bits ++;

            }

            int structBits = 0;
            IntStruct str;
            str.value = 1;
            while ( str.value > 0 ) {

                str.value = str.value << 1;
                str.value = str.value | 1;
                structBits ++;

            }

            return vec2( bits, structBits );

        #else // uint

            int bits = 0;
            uint value = 1u;
            while ( value > 0u ) {

                value = value << 1u;
                bits ++;

            }

            int structBits = 0;
            UintStruct str;
            str.value = 1u;
            while( str.value > 0u ) {

                str.value = str.value << 1u;
                structBits ++;

            }

            return vec2( bits, structBits );

        #endif

    }


`,ur=class extends U{set mode(e){switch(this._mode=e,e.toLowerCase()){case"float":this.setDefine("MODE",0);break;case"int":this.setDefine("MODE",1);break;case"uint":this.setDefine("MODE",2);break}}constructor(){super({vertexShader:`

				${Qs}

				varying vec2 vPrecision;
				void main() {

					vec4 mvPosition = vec4( position, 1.0 );
					mvPosition = modelViewMatrix * mvPosition;
					gl_Position = projectionMatrix * mvPosition;

					vPrecision = computePrecision();

				}

			`,fragmentShader:`

				${Qs}

				varying vec2 vPrecision;
				void main( void ) {

					vec2 fPrecision = computePrecision();
					gl_FragColor = vec4( vPrecision, fPrecision ) / 255.0;

				}

			`})}};var fr=class{constructor(e){this._renderer=e,this._result=null}detect(){if(this._result)return this._result;let e=this._renderer,t=new ur,r=new W(t),s=new rl(1,1),a=e.getRenderTarget(),n={int:m("int"),uint:m("uint"),float:m("float")},i=c("int",n.int)||c("uint",n.uint)||c("float",n.float);return this._result={detail:n,message:i,pass:!i},e.setRenderTarget(a),r.dispose(),s.dispose(),t.dispose(),this._result;function c(d,u){return u.vertex===u.vertexStruct&&u.fragment===u.fragmentStruct?"":`Type "${d}" cannot correctly provide highp precision in structs.`}function m(d){t.mode=d,e.setRenderTarget(s),r.render(e);let u=new Uint8Array(4);return e.readRenderTargetPixels(s,0,0,1,1,u),{vertex:u[0],vertexStruct:u[1],fragment:u[2],fragmentStruct:u[3]}}}};import{Mesh as il,BoxGeometry as ol,PerspectiveCamera as sl}from"./three.module.js";var mr=class{constructor(e){this._renderer=e}detect(e){let t=this._renderer,r=new il(new ol,e),s=new sl,a=t.debug.checkShaderErrors;t.debug.checkShaderErrors=!0;let n=t.info.programs,i=n.length;if(t.compile(r,s),t.debug.checkShaderErrors=a,r.geometry.dispose(),n.length===i)return{detail:null,pass:!0,message:"Cannot determine shader compilation status if material has already been used."};{let c=n[n.length-1],m=c.diagnostics?c.diagnostics.runnable:!0,d=m?"":`Cannot render ${e.type} on this device.`;return{detail:{},pass:m,message:d}}}};var Zs=class{constructor(e,t){this._renderer=e,this._material=t}detect(){let e=new fr(this._renderer),t=e.detect();return!t.pass||(e=new mr(this._renderer),t=e.detect(this._material),!t.pass)?t:{detail:{},pass:!0,message:""}}};export{ms as BlurredEnvMapGenerator,Zs as CompatibilityDetector,ds as DenoiseMaterial,Ht as DynamicPathTracingSceneGenerator,No as EquirectCamera,$t as EquirectHdrInfoUniform,$s as FogVolumeMaterial,Wo as GradientEquirectTexture,ps as GradientMapMaterial,vs as GraphMaterial,Jt as IESLoader,er as IESProfilesTexture,Zt as LightsInfoUniformStruct,U as MaterialBase,Lo as MaterialReducer,jt as MaterialsTexture,at as PathTracingRenderer,Bo as PathTracingSceneGenerator,Ut as PhysicalCamera,Qt as PhysicalCameraUniform,Xs as PhysicalPathTracingMaterial,zo as PhysicalSpotLight,Wt as ProceduralEquirectTexture,wi as QuiltPathTracingRenderer,Xt as RenderTarget2DArray,Oo as ShapedAreaLight,La as getDummyMesh,Do as getGroupMaterialIndicesAttribute,Co as setCommonAttributes};
