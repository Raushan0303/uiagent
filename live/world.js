/* The world of the film "Did it pay", drawn live. One light pass a frame instead of the film's thirty-two: three suns with
   shadows stand for the dusk sky, the lake mirrors a half-size picture, and the film's own colour table finishes it.
   Everything is loaded and handed to the graphics card before it is shown, so moving between shots never stalls. */
import * as T from 'three'
import { MeshoptDecoder } from 'meshoptimizer'

const BASE = '/meshloop/w/', SEA = -1.55, LAMPS = 7
const AREA = { s2b: [1, 0, 9], s3: [-6, 0, 10], s3b: [-13.5, 0, 6], s5: [-4, 0, 9], s6: [4.6, 0, 10], s6b: [6.5, 0, 7], s6c: [4.6, 0, 10], s7: [0, 0, 19], s7b: [0, 0, 19], s8: [-9, 0, 9], s9: [-1.6, 0, 7], s10: [0, 0, 4], s11: [-1.2, 0, 6], s12b: [.8, 0, 7.5], s14: [-9, 22, 42], s15: [-.6, 0, 7], s11b: [0, 0, 1.3], s12: [0, 0, 1.3] }
const unzip = async r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
const get = async n => { const r = await fetch(BASE + n); if (!r.ok) throw new Error(n); return r }
const box = async n => { const b = await unzip(await get(n)), l = new DataView(b).getUint32(0, true); return [JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), b, 4 + l] }
const breathe = () => new Promise(r => setTimeout(r)), lin = T.LinearSRGBColorSpace

export async function createWorld(canvas, { first = ['s15', 's1'], shots = [], onShot = () => {} } = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }), gl = R.getContext()
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no half-float targets')
  const gpu = (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '' })(); if (/swiftshader|llvmpipe|software/i.test(gpu)) throw new Error('no graphics card')
  R.toneMapping = T.NoToneMapping; R.outputColorSpace = lin; R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.setClearColor(0, 0)
  await MeshoptDecoder.ready
  const [sj, sb, lb, simg, shp] = await Promise.all([get('sky.json').then(r => r.json()), get('sky.bin').then(unzip), get('lut.bin').then(unzip), new T.TextureLoader().loadAsync(BASE + 'sky.webp'), box('shapes.bin')])
  const scene = new T.Scene(), sea = new T.Scene(), dome = new T.Scene(), bubbles = new T.Scene(), time = { value: 0 }

  // ---- sky: a smooth base and the clouds over it
  const base = new T.DataTexture(new Uint16Array(sb), 128, 32, T.RGBAFormat, T.HalfFloatType); base.minFilter = base.magFilter = T.LinearFilter; base.wrapS = T.RepeatWrapping; base.needsUpdate = true
  const set = (t, f) => { t.colorSpace = T.NoColorSpace; t.flipY = false; t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t }; set(simg)
  const ramp = new T.DataTexture(new Uint16Array(64 * 4), 1, 64, T.RGBAFormat, T.HalfFloatType); ramp.minFilter = ramp.magFilter = T.LinearFilter
  const SU = { uB: { value: base }, uDt: { value: simg }, uRm: { value: ramp }, uIn: { value: 0 }, uTurn: { value: new T.Vector2(1, 0) }, uTi: { value: new T.Vector4(1, 1, 1, 1) }, uSkyK: { value: 1 } }
  const SKY = `uniform sampler2D uB,uDt,uRm; uniform vec2 uTurn; uniform vec4 uTi; uniform float uSkyK,uIn;
vec3 sky(vec3 d){ d=normalize(d); if(uIn>.5) return texture2D(uRm,vec2(.5,d.z*.5+.5)).rgb*uSkyK; d=vec3(uTurn.x*d.x-uTurn.y*d.y, uTurn.y*d.x+uTurn.x*d.y, abs(d.z)); vec2 u=vec2(-atan(d.y,d.x)/6.2831853+.5, atan(d.z,length(d.xy))/1.57079633); return exp2((texture2D(uB,u).rgb+(texture2D(uDt,u).rgb-.502)*3.)*uTi.w)*uTi.rgb*uSkyK; }`
  const VD = 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }'
  const ball = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ uniforms: { ...SU, uEye: { value: new T.Vector3() }, uSeaMix: { value: 0 } }, side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: VD, fragmentShader: `${SKY} uniform vec3 uEye; uniform float uSeaMix; varying vec3 vP; void main(){ vec3 d=normalize(vP-uEye); vec3 c=sky(d); if(uSeaMix>0. && d.z<0.) c*=.03+.97*pow(1.+d.z,5.); gl_FragColor=vec4(c,0.); }` })); ball.frustumCulled = false; dome.add(ball)
  const pm = new T.PMREMGenerator(R), envs = {}
  function skyOf(H) {      // the sky of a shot: its picture, its glow on things, its three suns
    const k = H.sky.ramp ? 'in' : 't' + H.sky.turn[0] + H.sky.tint; if (envs[k]) return envs[k]
    const t = H.sky.turn[0], e = envs[k] = { inside: !!H.sky.ramp, turn: [Math.cos(t), Math.sin(t)], tint: H.sky.ramp ? [1, 1, 1, 1] : [...H.sky.tint, H.sky.gamma / 1.25] }
    if (e.inside) { const L = H.sky.ramp, h = T.DataUtils.toHalfFloat, c = z => { let i = 0; while (i < L.length - 2 && z > L[i + 1][0]) i++; const u = Math.min(1, Math.max(0, (z - L[i][0]) / (L[i + 1][0] - L[i][0]))); return [1, 2, 3].map(j => L[i][j] + (L[i + 1][j] - L[i][j]) * u) }; for (let i = 0; i < 64; i++) ramp.image.data.set([...c((i + .5) / 64).map(h), h(1)], i * 4); ramp.needsUpdate = true
      const up = c(.75).map(v => v * Math.PI); e.suns = [[0, 0, 1], [.6, .5, .62], [-.6, -.4, .69]].map(d => ({ d: new T.Vector3(...d).normalize(), c: up.map(v => v / 3) })) }
    else { const ca = e.turn[0], sa = e.turn[1]; e.suns = sj.suns.map(s => ({ d: new T.Vector3(ca * s.d[0] + sa * s.d[1], -sa * s.d[0] + ca * s.d[1], s.d[2]), c: s.c.map((v, j) => v * e.tint[j]) })) }
    e.sum = [0, 1, 2].map(j => e.suns.reduce((a, s) => a + s.c[j], 0) / Math.PI)
    SU.uIn.value = +e.inside; SU.uTurn.value.set(...e.turn); SU.uTi.value.set(...e.tint); SU.uSkyK.value = 1; ball.position.set(0, 0, 0); ball.updateMatrixWorld(); ball.material.uniforms.uEye.value.set(0, 0, 0); ball.material.uniforms.uSeaMix.value = e.inside ? 0 : 1; e.env = pm.fromScene(dome, 0, .1, 2000, { size: 256 }).texture; ball.material.uniforms.uSeaMix.value = 0; return e
  }

  // ---- shapes
  const [GH, GB, GO] = shp, shapes = {}
  function shape(h) {
    if (shapes[h]) return shapes[h]; const g = GH[h], dec = (o, n, st) => { const x = new Uint8Array(n * st); MeshoptDecoder.decodeVertexBuffer(x, n, st, new Uint8Array(GB, GO + o[0], o[1])); return x.buffer }, p = new Uint16Array(dec(g.p, g.n, 8)), q = new Int8Array(dec(g.q, g.n, 4)), u = g.u && new Uint16Array(dec(g.u, g.n, 4))
    const P = new Float32Array(g.n * 3), N = new Float32Array(g.n * 3), U = u && Float32Array.from(u, T.DataUtils.fromHalfFloat); for (let i = 0; i < g.n; i++) for (let j = 0; j < 3; j++) { P[i * 3 + j] = g.lo[j] + p[i * 4 + j] / 65535 * g.sz[j]; N[i * 3 + j] = q[i * 4 + j] / 127 }
    const ix = o => { if (!o || !o[2]) return null; const x = new Uint32Array(o[2]); MeshoptDecoder.decodeIndexSequence(new Uint8Array(x.buffer), o[2], 4, new Uint8Array(GB, GO + o[0], o[1])); return x }
    return shapes[h] = { P, N, U, g: g.g.map(([a, b]) => { const x = ix(a); return [x, ix(b) || x] }) }
  }
  const geos = {}
  function part(h, i, lod, uv) {   // one material's share of a shape, with only the corners it uses
    const k = [h, i, lod, uv].join(); if (geos[k]) return geos[k]; const s = shape(h), ix = s.g[i][lod]; if (lod && ix === s.g[i][0]) return geos[k] = part(h, i, 0, uv); const map = new Map(), out = new Uint32Array(ix.length); ix.forEach((v, j) => { let m = map.get(v); if (m === undefined) map.set(v, m = map.size); out[j] = m })
    const n = map.size, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = uv ? new Float32Array(n * 2) : null; let j = 0; for (const v of map.keys()) { for (let c = 0; c < 3; c++) { P[j * 3 + c] = s.P[v * 3 + c]; N[j * 3 + c] = s.N[v * 3 + c] } if (U && s.U) { U[j * 2] = s.U[v * 2]; U[j * 2 + 1] = s.U[v * 2 + 1] } j++ }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(new T.BufferAttribute(out, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return geos[k] = g
  }

  // ---- materials
  const clip = { value: -1e9 }, bounce = { value: new T.Color() }, LU = { uLN: { value: 0 }, uLP: { value: Array.from({ length: LAMPS }, () => new T.Vector4()) }, uLD: { value: Array.from({ length: LAMPS }, () => new T.Vector3()) }, uLC: { value: Array.from({ length: LAMPS }, () => new T.Vector3()) } }
  const texs = {}, pics = [], tex = (n, srgb) => texs[n] ||= (() => { let ok; const p = new Promise(r => ok = r), t = new T.TextureLoader().load(BASE + n + '.webp', () => ok()); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; pics.push(p.then(() => R.initTexture(t))); return t })()
  const C0 = T.ShaderChunk, li = C0.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), LF = C0.lights_fragment_begin.slice(0, li) + C0.lights_fragment_begin.slice(li).replace('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', 'reflectedLight.directDiffuse += saturate(dot(geometryNormal,directLight.direction))*directLight.color*BRDF_Lambert(material.diffuseColor);')
    + `\nfor(int i=0;i<${LAMPS};i++){ if(i>=uLN) break; vec3 lv=(viewMatrix*vec4(uLP[i].xyz,1.)).xyz-geometryPosition; float d2=dot(lv,lv); vec3 ld=lv*inversesqrt(d2); float c=uLP[i].w>.5?1.:max(0.,dot(ld,(viewMatrix*vec4(uLD[i],0.)).xyz)); if(c>0.){ directLight.direction=ld; directLight.color=min(uLC[i]*c/d2,vec3(60.)); directLight.visible=true; RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }\n`
  const LM = C0.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '{ vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix); iblIrradiance += uBounce*(.10+.16*max(0.,-wn.z+.35))+getIBLIrradiance(geometryNormal)*uFill; }')
  const fill = { value: .18 }
  const mats = {}, needUV = m => !!(m.map || m.roughMap || m.metalMap || m.normalMap || m.screens)
  function material(m, own) {    // own: this shot moves its colours, so it is not shared
    const k = JSON.stringify(m) + (own || ''); if (mats[k]) return mats[k]
    if (m.kind === 'bubble') return mats[k] = bubble
    const c = new T.MeshPhysicalMaterial({ roughness: m.rough, metalness: m.metal, clearcoat: m.coat, clearcoatRoughness: m.coatRough, ior: m.ior, side: T.DoubleSide, shadowSide: T.DoubleSide }); c.color.setRGB(...(m.map ? [1, 1, 1] : m.color), lin); c.emissive.setRGB(...(m.screens || m.own === 1 ? [1, 1, 1] : m.power || own ? m.emit : [0, 0, 0]), lin); c.emissiveIntensity = m.power; c.envMapIntensity = 1
    const im = (q, srgb) => tex(q.file.replace(/\.\w+$/, ''), srgb); if (m.map) c.map = im(m.map, 1); if (m.roughMap) { c.roughnessMap = im(m.roughMap); c.roughness = 1 } if (m.metalMap) { c.metalnessMap = im(m.metalMap); c.metalness = 1 } if (m.normalMap) c.normalMap = im(m.normalMap); if (m.alphaMap) c.alphaTest = .5
    const sc = m.scan, U = { uClip: clip, uFar: { value: m.far ?? 1e9 }, uBounce: bounce, uFill: fill, ...LU }; c.userData.far = U.uFar
    if (sc) Object.assign(U, { uD: { value: tex(sc.folder + '-diff', 1) }, uR: { value: tex(sc.folder + '-rough') }, uSc: { value: sc.scale }, uTint: { value: new T.Vector3(...sc.tint) }, uRo: { value: new T.Vector2(...sc.rough) }, uBu: { value: sc.bump } })
    if (m.screens) { for (let i = 0; i < 4; i++) U['uS' + i] = { value: tex(m.screens[Math.min(i, m.screens.length - 1)].replace(/\.\w+$/, ''), 1) }; U.uMix = c.userData.mix = { value: [0, 0, 0] } }
    c.onBeforeCompile = s => { Object.assign(s.uniforms, U)
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vNO; varying float vWZ; varying vec4 vC;\n${m.own ? 'attribute vec4 iCol;' : ''}${m.screens ? 'varying vec2 vS;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\n vO=position; vNO=normal; vC=${m.own ? 'iCol' : 'vec4(1.)'};${m.screens ? 'vS=uv;' : ''} { vec4 w=vec4(transformed,1.);\n#ifdef USE_BATCHING\n w=batchingMatrix*w;\n#endif\n#ifdef USE_INSTANCING\n w=instanceMatrix*w;\n#endif\n vWZ=(modelMatrix*w).z; }`)
      let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO,vNO; varying float vWZ; varying vec4 vC; uniform float uClip,uFar,uFill; uniform vec3 uBounce; uniform int uLN; uniform vec4 uLP[${LAMPS}]; uniform vec3 uLD[${LAMPS}],uLC[${LAMPS}];
${m.screens ? 'varying vec2 vS; uniform sampler2D uS0,uS1,uS2,uS3; uniform float uMix[3];' : ''}${sc ? `uniform sampler2D uD,uR; uniform float uSc,uBu; uniform vec3 uTint; uniform vec2 uRo;
vec4 boxTex(sampler2D t){ vec3 p=vO*uSc, n=normalize(vNO), a=pow(abs(n),vec3(8.)); a/=a.x+a.y+a.z; vec2 x=vec2(n.x<0.?1.-p.y:p.y,p.z), y=vec2(n.y>0.?1.-p.x:p.x,p.z), z=vec2(n.z>0.?1.-p.y:p.y,p.x); return texture2D(t,x)*a.x+texture2D(t,y)*a.y+texture2D(t,z)*a.z; }` : ''}`)
        .replace('void main() {', 'void main() { if(vWZ<uClip||vO.x>=uFar) discard;').replace('#include <lights_fragment_begin>', LF).replace('#include <lights_fragment_maps>', LM)
      if (m.own) f = f.replace('#include <emissivemap_fragment>', m.own === 2 ? 'totalEmissiveRadiance=vC.rgb*(.42-.42*vC.a);' : 'totalEmissiveRadiance*=vC.rgb;')
      if (m.screens) f = f.replace('#include <emissivemap_fragment>', '{ vec4 e=texture2D(uS0,vec2(.5,.04)), a=texture2D(uS0,vS), b=texture2D(uS1,vS), c=texture2D(uS2,vS); float t=uMix[0]; vec4 q=t<.5?mix(a,e,2.*t):mix(e,b,2.*t-1.); t=uMix[1]; if(t>0.) q=t<.5?mix(q,e,2.*t):mix(e,c,2.*t-1.); totalEmissiveRadiance*=mix(q,texture2D(uS3,vS),uMix[2]).rgb; }')
      if (sc) f = f.replace('#include <map_fragment>', 'vec3 st=boxTex(uD).rgb; diffuseColor.rgb=st*uTint;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(uRo.x,uRo.y,boxTex(uR).r);')
        .replace('#include <normal_fragment_maps>', '{ float hh=dot(st,vec3(.2126,.7152,.0722)); vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 g=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2)*.004; normal=normalize(mix(normal,normalize(abs(dt)*normal-g),uBu)); }')
      s.fragmentShader = f }
    c.customProgramCacheKey = () => [sc ? 'scan' : '', m.own || 0, m.screens ? 'phone' : ''].join('|'); return mats[k] = c
  }
  const VB = `varying vec3 vP,vN;\n#include <common>\n#include <batching_pars_vertex>\nvoid main(){ mat4 mm=modelMatrix;\n#ifdef USE_INSTANCING\n mm=mm*instanceMatrix;\n#endif\n#ifdef USE_BATCHING\n mm=mm*getBatchingMatrix(getIndirectIndex(gl_DrawID));\n#endif\n vec4 w=mm*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(mm)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`
  const bubble = new T.ShaderMaterial({ uniforms: { ...SU, uEye: { value: new T.Vector3() }, uClip: clip, uEta: { value: 1 / .78 } }, transparent: true, side: T.FrontSide, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: VB, fragmentShader: `${SKY} uniform vec3 uEye; uniform float uClip,uEta; varying vec3 vP,vN; void main(){ if(vP.z<uClip) discard; vec3 v=normalize(vP-uEye), n=normalize(vN); if(dot(n,v)>0.) n=-n; float c=abs(dot(v,n)), e=uEta, g=e*e-1.+c*c; float F=1.; if(g>0.){ g=sqrt(g); float A=(g-c)/(g+c), B=(c*(g+c)-1.)/(c*(g-c)+1.); F=.5*A*A*(1.+B*B); } vec3 s=sky(reflect(v,n)); gl_FragColor=vec4(s*vec3(.8,.92,1.)*F,F); }` })
  const bubbleIn = bubble.clone(); bubbleIn.side = T.BackSide; bubbleIn.uniforms = { ...bubble.uniforms, uEta: { value: .78 } }

  // ---- suns, water, finish
  const suns = [0, 1, 2].map(i => { const l = new T.DirectionalLight(); l.castShadow = true; l.shadow.mapSize.set(i ? 1024 : 2048, i ? 1024 : 2048); l.shadow.camera.up.set(0, 0, 1); l.shadow.radius = 3.2; l.shadow.autoUpdate = false; scene.add(l, l.target); return l })
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, colorSpace: T.NoColorSpace, ...o }), mirror = rt({ depthBuffer: true }), pass = rt({ depthBuffer: true, samples: 4 }), prev = rt({ type: T.UnsignedByteType }), last = rt({ type: T.UnsignedByteType }), LV = 6, down = Array.from({ length: LV }, () => rt()), up = Array.from({ length: LV }, () => rt()), flat = new T.Camera()
  const quad = (u, s) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: u, blending: T.NoBlending, vertexShader: 'in vec3 position; out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; precision highp sampler3D; in vec2 v; out vec4 o;' + s })); m.frustumCulled = false; const x = new T.Scene(); x.add(m); return x }, go = (s, t) => { R.setRenderTarget(t); R.render(s, flat) }
  const ripple = [0, 5].map(z => { const t = rt({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8 }); t.setSize(1024, 1024); const L = 20      // the film's ripples, worked out once on a 20 m tile that repeats without a seam
    go(quad({}, `vec4 pm(vec4 x){return mod(((x*34.)+1.)*x,289.);} float cn(vec3 P,float n){ vec3 i=floor(P),f=fract(P),w=f*f*f*(f*(f*6.-15.)+10.); float r=0.; for(int k=0;k<8;k++){ vec3 c=vec3(k&1,(k>>1)&1,(k>>2)&1), q=vec3(mod(i.xy+c.xy,n),i.z+c.z); vec4 h=pm(pm(pm(vec4(q.x))+q.y)+q.z+vec4(0.,17.,43.,71.)); vec3 g=normalize(fract(h.xyz/41.)-.5+1e-3); vec3 b=mix(1.-w,w,c); r+=dot(g,f-c)*b.x*b.y*b.z; } return 1.5*r; }
float fbm(vec3 p,float n,int o){ float a=1.,s=0.,m=0.; for(int i=0;i<o;i++){ s+=a*cn(p,n); m+=a; a*=.5; p*=2.; n*=2.; } return .5*s/m+.5; } float ht(vec2 p){ return fbm(vec3(p*3.2,${z}.3),64.,5)*.16+fbm(vec3(p*.45,${z}.7),9.,4); } void main(){ float e=.02; vec2 p=v*20.; float h=ht(p); o=vec4(vec2(ht(p+vec2(e,0.))-h, ht(p+vec2(0.,e))-h)/e,0.,1.); }`), t); return t.texture })
  const WU = { ...SU, uMir: { value: mirror.texture }, uVP: { value: new T.Matrix4() }, uEye: { value: new T.Vector3() }, uT: time, uRA: { value: ripple[0] }, uRB: { value: ripple[1] } }
  const lake = new T.Mesh(new T.PlaneGeometry(900, 900), new T.ShaderMaterial({ uniforms: WU, vertexShader: VD, fragmentShader: `${SKY} uniform sampler2D uMir,uRA,uRB; uniform mat4 uVP; uniform vec3 uEye; uniform float uT; varying vec3 vP;
vec3 at(vec3 v,vec3 n){ vec3 r=reflect(v,n); r.z=abs(r.z)+.001; vec4 q=uVP*vec4(vP+r*min(1.45/r.z,34.),1.); vec4 m=texture2D(uMir,q.xy/q.w*.5+.5); return mix(sky(r),m.rgb,m.a); }
void main(){ vec2 p=vP.xy/20.; vec2 g=(texture2D(uRA,p+uT*vec2(.0046,.0028)).xy+texture2D(uRB,p.yx*vec2(1.,-1.)+uT*vec2(-.0036,.0031)).yx*vec2(-1.,1.))*.74; vec3 n=normalize(mix(vec3(0,0,1),normalize(vec3(-g*.10,1.)),.35)), v=normalize(vP-uEye); float c=max(0.,-dot(v,n)), F=.02+.98*pow(1.-c,5.);
 vec3 s=(at(v,normalize(n+vec3(.011,.005,0.)))+at(v,normalize(n+vec3(-.006,.012,0.)))+at(v,normalize(n+vec3(-.010,-.007,0.)))+at(v,normalize(n+vec3(.006,-.011,0.))))*.25; gl_FragColor=vec4(s*F+vec3(.0004,.0010,.0016),1.); }` })); lake.position.z = SEA; sea.add(lake)
  const dnU = { a: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } }, dn = quad(dnU, 'uniform sampler2D a; uniform vec2 px; uniform float first; vec3 t(vec2 q){ vec3 c=min(texture(a,v+q*px).rgb,vec3(60.)); if(first>.5){ float m=max(c.r,max(c.g,c.b)); c*=max(0.,m-first)/max(m,1e-4); c=min(c,vec3(30.)); } return c; } void main(){ o=vec4(t(vec2(0.))*.25+(t(vec2(1,1))+t(vec2(-1,1))+t(vec2(1,-1))+t(vec2(-1,-1)))*.125+(t(vec2(2,0))+t(vec2(-2,0))+t(vec2(0,2))+t(vec2(0,-2)))*.0625,1.); }')
  const upU = { a: { value: null }, b: { value: null }, px: { value: new T.Vector2() } }, upq = quad(upU, 'uniform sampler2D a,b; uniform vec2 px; vec3 t(vec2 q){ return texture(a,v+q*px).rgb; } void main(){ vec3 c=t(vec2(0.))*4.+(t(vec2(1,0))+t(vec2(-1,0))+t(vec2(0,1))+t(vec2(0,-1)))*2.+t(vec2(1,1))+t(vec2(-1,1))+t(vec2(1,-1))+t(vec2(-1,-1)); o=vec4(mix(texture(b,v).rgb,c/16.,.8),1.); }')
  const lut = new T.Data3DTexture(new Uint16Array(lb), 33, 33, 33); lut.format = T.RGBAFormat; lut.type = T.HalfFloatType; lut.minFilter = lut.magFilter = T.LinearFilter; lut.needsUpdate = true
  const endU = { a: { value: pass.texture }, g: { value: up[0].texture }, l: { value: lut }, k: { value: .35 }, b: { value: prev.texture }, m: { value: 0 }, s: time }, end = quad(endU, 'uniform sampler2D a,g,b; uniform sampler3D l; uniform float k,m,s; void main(){ vec3 c=min(texture(a,v).rgb,vec3(400.))+texture(g,v).rgb*k; vec3 x=clamp((log2(max(c,1e-6)/.18)+11.)/20.,0.,1.); c=texture(l,(x*32.+.5)/33.).rgb; if(m>0.) c=mix(c,texture(b,v).rgb,m); float n=fract(sin(dot(gl_FragCoord.xy+fract(s)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(c+n/255.,1.); }')
  const copyU = { a: { value: last.texture } }, copy = quad(copyU, 'uniform sampler2D a; void main(){ o=vec4(texture(a,v).rgb,1.); }')

  // ---- shots. Things of the same material are one draw, whatever their shapes; crowds are drawn as copies
  const S = {}, M_ = new T.Matrix4(), p_ = new T.Vector3(), q_ = new T.Quaternion(), s_ = new T.Vector3(), ZERO = new T.Matrix4().makeScale(0, 0, 0)
  const from12 = a => new T.Matrix4().set(a[0], a[3], a[6], a[9], a[1], a[4], a[7], a[10], a[2], a[5], a[8], a[11], 0, 0, 0, 1)
  function track(b, o, w, n) { const q = new Uint16Array(b, o, w * n).slice(); for (let j = 0; j < w; j++) for (let i = 1; i < n; i++) q[j * n + i] += q[j * n + i - 1]; return q }
  async function load(name) {
    const [H, buf, O] = await box(`${name}.bin`), sh = { H, name, n: H.n, bins: [], sets: [], live: [], anim: [], sky: skyOf(H) }, by = {}
    sh.cam = new Float32Array(buf, O + H.cam.o, H.cam.n * 19)
    for (const [k, a] of Object.entries(H.anim)) if (H.mats[k]) sh.anim.push({ m: material(H.mats[k], name + k), d: H.mats[k], w: a.w, v: new Float32Array(buf, O + a.o, a.w * H.n) })
    const mat = k => material(H.mats[k] || { rough: .5, metal: 0, coat: 0, coatRough: 0, ior: 1.5, color: [.5, .5, .5], emit: [0, 0, 0], power: 0 }, H.anim[k] ? name + k : ''), of = {}
    for (const o of H.objs) { if (o.p !== undefined) { o.q = track(buf, O + o.p, 7, H.n) } else o.M = from12(o.m); if (typeof o.c === 'number') o.cq = track(buf, O + o.c, 4, H.n); const K = H.keys[o.g]; (of[K.h + '|' + K.m + (o.t ? '|t' : '')] ||= []).push(o) }
    for (const L of Object.values(of)) { const K = H.keys[L[0].g], own = K.m.some(m => H.mats[m]?.own)
      if (L.length > 14 || own) { const im = new T.InstancedBufferAttribute(new Float32Array(L.length * 16), 16), col = own ? new T.InstancedBufferAttribute(new Float32Array(L.length * 4), 4) : null, far = name === 's14', x = { L, im, col, moves: L.some(o => o.q), tints: L.some(o => o.cq), hides: L.some(o => o.hide), hi: [], lo: [] }; im.setUsage(T.DynamicDrawUsage)
        K.m.forEach((m, i) => { if (H.mats[m]?.kind === 'bubble') return; for (const l of [0, 1]) { const g0 = part(K.h, i, far ? 1 : l, false), g = new T.BufferGeometry(); for (const a in g0.attributes) g.setAttribute(a, g0.attributes[a]); g.setIndex(g0.index); if (col) g.setAttribute('iCol', col); const y = new T.InstancedMesh(g, mat(m), L.length); y.instanceMatrix = im; y.frustumCulled = false; y.castShadow = !!l && !L[0].t; y.receiveShadow = true; y.visible = false; y.matrixAutoUpdate = false; scene.add(y); x[l ? 'lo' : 'hi'].push(y) } }); sh.sets.push(x) }
      else for (const o of L) K.m.forEach((m, i) => { const mt = mat(m), uv = needUV(H.mats[m] || {}), k = mt.uuid + (o.t ? 't' : ''); (by[k] ||= { mt, uv, t: o.t, it: [] }).it.push([o, K.h, i]) }) }
    for (const b of Object.values(by)) (pools[b.mt.uuid + (b.t ? 't' : '')] ||= { mt: b.mt, uv: b.uv, t: b.t, it: [] }).it.push(...b.it.map(x => [...x, sh]))
    for (const r of H.inst) { const a = new Float32Array(buf, O + r.m, r.n * 12), K = H.keys[r.g], im = new T.InstancedBufferAttribute(new Float32Array(r.n * 16), 16); for (let i = 0; i < r.n; i++) { for (let j = 0; j < 12; j++) im.array[i * 16 + (j / 3 | 0) * 4 + j % 3] = a[j * r.n + i]; im.array[i * 16 + 15] = 1 } sh.rows ||= []; sh.rows.push([r, K, im, mat]) }
    // the far pieces: the same shape in the same material is one draw
    const rows = {}; for (const [r, K, im, mt] of sh.rows || []) (rows[K.h + '|' + K.m] ||= [K, [], mt])[1].push(im); for (const [K, L, mt] of Object.values(rows)) { const n = L.reduce((a, x) => a + x.count, 0), im = new T.InstancedBufferAttribute(new Float32Array(n * 16), 16); let o = 0; for (const x of L) { im.array.set(x.array, o); o += x.array.length } K.m.forEach((m, i) => { const y = new T.InstancedMesh(part(K.h, i, 1, false), mt(m), n); y.instanceMatrix = im; y.frustumCulled = false; y.castShadow = false; y.receiveShadow = true; y.visible = false; y.matrixAutoUpdate = false; scene.add(y); sh.bins.push(y) }) } delete sh.rows
    return sh
  }
  // pools: one BatchedMesh a material, holding that material's things of every shot loaded together
  let pools = {}
  async function pour() { let t0 = performance.now(); const L = Object.values(pools); pools = {}
    for (const p of L) { const parts = new Map(); let nv = 0, ni = 0; for (const [, h, i] of p.it) for (const l of [0, 1]) { const g = part(h, i, l, p.uv); if (!parts.has(g)) { parts.set(g, -1); nv += g.attributes.position.count; ni += g.index.count } if (performance.now() - t0 > 10) { await breathe(); t0 = performance.now() } }
      const mk = mt => { const b = new T.BatchedMesh(p.it.length, nv, ni, mt); b.sortObjects = false; b.frustumCulled = false; b.matrixAutoUpdate = false; b.castShadow = !p.t && mt !== bubble && mt !== bubbleIn; b.receiveShadow = true; b.visible = false; return b }
      const bs = p.mt === bubble ? [mk(bubbleIn), mk(bubble)] : [mk(p.mt)]
      for (const b of bs) { for (const g of parts.keys()) { parts.set(g, b.addGeometry(g)); if (performance.now() - t0 > 10) { await breathe(); t0 = performance.now() } } (p.mt === bubble ? bubbles : scene).add(b); if (b.material === bubbleIn) b.renderOrder = -1
        for (const [o, h, i, sh] of p.it) { const hi = parts.get(part(h, i, 0, p.uv)), lo = parts.get(part(h, i, 1, p.uv)), id = b.addInstance(hi); b.setVisibleAt(id, false); if (o.M) b.setMatrixAt(id, o.M); (o.at ||= []).push([b, id, hi, lo]); if (!sh.bins.includes(b)) sh.bins.push(b) } } } }
  function pose(o, i, u, M) { const q = o.q, n = q.length / 7, a = c => q[c * n + i] + (q[c * n + Math.min(n - 1, i + 1)] - q[c * n + i]) * u; p_.set(o.lo[0] + a(0) / 65535 * o.sz[0], o.lo[1] + a(1) / 65535 * o.sz[1], o.lo[2] + a(2) / 65535 * o.sz[2]); q_.set(a(3) / 32767 - 1, a(4) / 32767 - 1, a(5) / 32767 - 1, a(6) / 32767 - 1).normalize(); return M.compose(p_, q_, s_.fromArray(o.s)) }
  let cur = null, beat = 0, frameOf = 0, optOf = {}, warming = false
  const hidden = (o, f) => o.hide?.some(([a, b]) => f >= a && f < b)
  function show(sh) { if (cur) { for (const b of cur.bins) b.visible = false; for (const o of cur.H.objs) for (const [b, id] of o.at || []) b.setVisibleAt(id, false); for (const x of cur.sets) for (const y of [...x.hi, ...x.lo]) y.visible = false }
    cur = sh; sh.fresh = true; for (const b of sh.bins) b.visible = true; for (const o of sh.H.objs) o.on = undefined; for (const x of sh.sets) x.done = false
    const [ax, ay, w] = AREA[sh.name] || [-3.2, 0, 7.5]; suns.forEach((l, i) => { const c = l.shadow.camera; c.left = c.bottom = -w; c.right = c.top = w; c.near = 1; c.far = 60 + 4 * w; c.updateProjectionMatrix(); l.shadow.normalBias = 3.3 * w / l.shadow.mapSize.x; l.target.position.set(ax, ay, .2); l.position.copy(l.target.position).addScaledVector(sh.sky.suns[i].d, 30 + 2 * w); l.updateMatrixWorld(); l.target.updateMatrixWorld() })
    SU.uIn.value = +sh.sky.inside; SU.uTurn.value.set(...sh.sky.turn); SU.uTi.value.set(...sh.sky.tint); scene.environment = sh.sky.env; lake.visible = sh.H.water; endU.k.value = sh.H.bloom[1] }
  function stage(sh, f) {     // everything at film frame f of this shot
    const H = sh.H, x = Math.min(H.n - 1, f / H.step), i = Math.min(H.n - 2, Math.floor(x)), u = Math.min(1, x - i), one = L => L.length > 1 ? L[i] + (L[Math.min(L.length - 1, i + 1)] - L[i]) * u : L[0]
    for (const o of H.objs) { if (!o.at) continue; const on = !hidden(o, f); if (on !== o.on) { o.on = on; for (const [b, id] of o.at) b.setVisibleAt(id, on) } if (on && o.q) { pose(o, i, u, M_); for (const [b, id] of o.at) b.setMatrixAt(id, M_) } }
    for (const s of sh.sets) { if (s.moves || s.hides || !s.done) { s.L.forEach((o, j) => (hidden(o, f) ? ZERO : o.M || pose(o, i, u, M_)).toArray(s.im.array, j * 16)); s.im.needsUpdate = true } if (s.col && (s.tints || !s.done)) { s.L.forEach((o, j) => { if (o.cq) { const n = o.cq.length / 4; for (let c = 0; c < 4; c++) s.col.array[j * 4 + c] = (o.cq[c * n + i] + (o.cq[c * n + i + 1] - o.cq[c * n + i]) * u) / 255 } else s.col.array.set(o.c, j * 4) }); s.col.needsUpdate = true } s.done = true }
    for (const a of sh.anim) { const v = c => a.v[i * a.w + c] + (a.v[(i + 1) * a.w + c] - a.v[i * a.w + c]) * u, m = a.m, d = a.d; m.emissiveIntensity = v(0); if (!d.screens && !d.own) m.emissive.setRGB(v(1), v(2), v(3), lin); if (!d.scan && !d.map) m.color.setRGB(v(4), v(5), v(6), lin); m.userData.far.value = v(7); if (d.screens) for (let c = 8; c < a.w; c++) m.userData.mix.value[c - 8] = v(c) }
    const k = one(H.sky.strength); SU.uSkyK.value = k; scene.environmentIntensity = k; bounce.value.setRGB(...sh.sky.sum.map(v => v * k), lin); suns.forEach((l, j) => { l.color.setRGB(...sh.sky.suns[j].c, lin); l.intensity = k * (1 - fill.value) })
    LU.uLN.value = Math.min(LAMPS, H.lamps.length); H.lamps.slice(0, LAMPS).forEach((l, j) => { const pt = l.kind === 'POINT', P = one(l.power) / (pt ? 4 * Math.PI : Math.PI); LU.uLP.value[j].set(l.m[12], l.m[13], l.m[14], pt ? 1 : 0); LU.uLD.value[j].set(l.m[8], l.m[9], l.m[10]).normalize(); LU.uLC.value[j].set(...l.color).multiplyScalar(P) })
  }
  const lod = l => { for (const o of cur.H.objs) if (o.on && o.at) for (const [b, id, hi, lo] of o.at) if (hi !== lo) b.setGeometryIdAt(id, l ? lo : hi); for (const s of cur.sets) { for (const y of s.hi) y.visible = !l; for (const y of s.lo) y.visible = !!l } }

  // ---- the eye
  let W = 0, H_ = 0, scale = 1
  const cam = new T.PerspectiveCamera(), low = new T.PerspectiveCamera(); for (const c of [cam, low]) { c.matrixAutoUpdate = false }
  const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), P = new T.Vector3(), V = new Float32Array(19)
  function size(w, h) { w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (w === W && h === H_) return; W = w; H_ = h; R.setSize(W, H_, false); pass.setSize(W, H_); mirror.setSize(W >> 1, H_ >> 1); last.setSize(W, H_); for (let i = 0; i < LV; i++) { down[i].setSize(Math.max(2, W >> (i + 1)), Math.max(2, H_ >> (i + 1))); up[i].setSize(Math.max(2, W >> (i + 1)), Math.max(2, H_ >> (i + 1))) } }
  const frustum = (c, l, r, b, t) => { const n = .05; c.projectionMatrix.makePerspective(l * n, r * n, t * n, b * n, n, 1500); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(true) }
  /** draw film frame f of a shot. fx, fy: which part of the wide picture a narrower or wider window keeps; sway: a small move of the eye, in metres; mix: how much of the picture before still shows; under: the part of the window's height, at the bottom, that lies below the picture and shows more of the world */
  function draw(name, f, { fx = .5, fy = .5, sway = [0, 0], push = 1, mix = 0, clock = 0, under = 0, quiet = false } = {}) {
    const sh = S[name]; if (!sh) return false; if (cur !== sh) show(sh); time.value = clock; stage(sh, f)
    const c = sh.cam, n = sh.H.cam.n, x = Math.min(n - 1.001, f / 2), i = Math.floor(x), u = x - i; for (let j = 0; j < 19; j++) V[j] = c[i * 19 + j] + (c[(i + 1) * 19 + j] - c[i * 19 + j]) * u
    X.set(V[0], V[1], V[2]).normalize(); Z.set(V[8], V[9], V[10]).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z); const fo = Math.max(.3, V[17]); P.set(V[12], V[13], V[14]).addScaledVector(X, sway[0]).addScaledVector(Y, sway[1])
    const a = W / H_ / (1 - under), hx = 18 / V[16] / push, hy = hx * 9 / 16; let ex = hx, ey = hy, ox = 0, oy = 0; if (a > 16 / 9) { ey = hx / a; oy = (1 - 2 * fy) * (hy - ey) } else { ex = hy * a; ox = (2 * fx - 1) * (hx - ex); ox = Math.max(-(hx - ex), Math.min(hx - ex, ox)) } if (under) { const t = ey / (1 - under); oy -= t - ey; ey = t } ox -= sway[0] / fo; oy -= sway[1] / fo
    cam.matrix.makeBasis(X, Y, Z).setPosition(P); frustum(cam, ox - ex, ox + ex, oy - ey, oy + ey)
    R.shadowMap.needsUpdate = true; beat++; const many = sh.sets.some(s => s.L.length > 400); suns.forEach((l, i) => { l.shadow.needsUpdate = many ? beat % 3 === i : sh.fresh || !i || beat % 2 === i % 2 }); sh.fresh = false; lod(1)      // the first sun's shadows every frame, the soft ones in turn
    if (sh.H.water) { const m = v => new T.Vector3(v.x, v.y, -v.z), wx = ex + Math.abs(ox) + .02, wy = ey + Math.abs(oy) + .02; low.matrix.makeBasis(m(X).negate(), m(Y), m(Z)).setPosition(P.x, P.y, 2 * SEA - P.z); frustum(low, -wx, wx, -wy, wy); clip.value = SEA; R.setRenderTarget(mirror); R.clear(); R.render(scene, low); if (bubbles.children.length) { bubble.uniforms.uEye.value.setFromMatrixPosition(low.matrix); R.render(bubbles, low) } clip.value = -1e9; WU.uVP.value.multiplyMatrices(low.projectionMatrix, low.matrixWorldInverse); WU.uEye.value.copy(P) }
    else { R.setRenderTarget(mirror); R.clear(); R.render(scene, low) }
    lod(0); ball.position.copy(P); ball.updateMatrixWorld(); ball.material.uniforms.uEye.value.copy(P); R.setRenderTarget(pass); R.clear(); R.render(dome, cam); R.render(scene, cam); if (sh.H.water) R.render(sea, cam); if (bubbles.children.length) { bubble.uniforms.uEye.value.copy(P); R.render(bubbles, cam) }
    for (let i = 0; i < LV; i++) { dnU.a.value = i ? down[i - 1].texture : pass.texture; dnU.first.value = i ? 0 : sh.H.bloom[0]; dnU.px.value.set(1 / (W >> i), 1 / (H_ >> i)); go(dn, down[i]) }
    let l = down[LV - 1]; for (let i = LV - 2; i >= 0; i--) { upU.a.value = l.texture; upU.b.value = down[i].texture; upU.px.value.set(1 / (W >> (i + 2)), 1 / (H_ >> (i + 2))); go(upq, up[i]); l = up[i] }
    endU.m.value = mix; go(end, last); if (!quiet) { copyU.a.value = last.texture; go(copy, null); frameOf = f; optOf = { fx, fy, sway, push, clock, under } } return true
  }
  /** draw every shot once, unseen and small, so the graphics card has all of it before anybody scrolls there */
  async function warm() {
    const seen = cur, w = W, h = H_; warming = true
    for (const n in S) {
      if (S[n].warm) continue; S[n].warm = true; const N = S[n].H.frames, was = cur, wf = frameOf
      hold(); show(S[n]); for (const s of S[n].sets) for (const y of [...s.hi, ...s.lo]) y.visible = true
      draw(n, N >> 1, { quiet: true })
      if (was) { show(was); draw(was.name, wf, { ...optOf, quiet: true }) }
      await breathe(); await new Promise(r => setTimeout(r, 24))
    }
    warming = false
  }
  /** keep the picture on screen, to melt from it into the next shot */
  const hold = () => { prev.setSize(W, H_); copyU.a.value = last.texture; go(copy, prev) }

  const add = async names => { const L = await Promise.all(names.map(load)); await pour(); await Promise.all(pics)
    for (const sh of L) { S[sh.name] = sh; const was = cur; show(sh); stage(sh, 0); for (const s of sh.sets) for (const y of [...s.hi, ...s.lo]) y.visible = true; await R.compileAsync(scene, cam); if (bubbles.children.length) await R.compileAsync(bubbles, cam); if (was) show(was); else { for (const s of sh.sets) for (const y of [...s.hi, ...s.lo]) y.visible = false } onShot(sh.name); await breathe() } }
  await add(first)
  const rest = shots.filter(s => !first.includes(s)), done = (async () => { for (let i = 0; i < rest.length; i += 3) await add(rest.slice(i, i + 3)); await warm() })()
  return { draw, size, hold, has: n => !!S[n], frames: n => S[n]?.H.frames, t0: n => S[n]?.H.t0, done, gpu, R, info: R.info, fill, S }
}
if (typeof window !== 'undefined') window.createWorld = createWorld
