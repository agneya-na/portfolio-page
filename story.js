/* One signal in the dark: a short film you scroll through, set inside my own 16-bit ALU layout. */
{
const el = document.querySelector('#top'), host = document.querySelector('#film'), beats = [...document.querySelectorAll('.beat-text')], still = document.documentElement.classList.contains('calm');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (a, b, v) => { const q = clamp((v - a) / (b - a)); return q * q * (3 - 2 * q); }, mix = (a, b, q) => a + (b - a) * q;
let want = 0, p = 0;
const read = () => { const b = el.getBoundingClientRect(), run = el.offsetHeight - innerHeight; want = still || run < 50 ? 0 : clamp(-(b.top - 54) / run) * (beats.length - 1); };
const cue = document.querySelector('.cue span');
const words = () => { if (!still) cue.style.opacity = 1 - ease(.1, .4, p); if (!still) beats.forEach((b, i) => { const d = Math.abs(p - i), o = i === 0 ? 1 - ease(.18, .45, p) : i === beats.length - 1 ? 1 - ease(.2, .48, i - p) : 1 - ease(.24, .46, d); b.style.opacity = o.toFixed(3); b.classList.toggle('live', o > .5); }); };
read(); p = want; words(); addEventListener('scroll', read, { passive: true }); addEventListener('resize', read);
// A keyboard user who tabs to a link inside a later scene is taken to that scene
beats.forEach((b, i) => b.addEventListener('focusin', () => { if (!still && Math.abs(want - i) > .45) scrollTo({ top: el.offsetTop - 54 + (el.offsetHeight - innerHeight) * i / (beats.length - 1), behavior: 'instant' }); }));

const film = async () => {
  const chip = await Chip3D.load('alu16'), R = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' }), gl2 = R.capabilities.isWebGL2;
  R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; host.append(R.domElement);
  const card = R.getContext().getExtension('WEBGL_debug_renderer_info'), name = card ? R.getContext().getParameter(card.UNMASKED_RENDERER_WEBGL) : '', small = innerWidth < 700, light = small || /Intel|SwiftShader|Mali|Adreno|Iris|UHD/.test(name); R.debug.checkShaderErrors = false; // small graphics chips get a lighter version
  const lin = (h) => new THREE.Color(h).convertSRGBToLinear(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .5, 3000), W = chip.w, H = chip.h, cloud = new THREE.DataTexture(VOID.NOISE, VOID.TILE, VOID.TILE, gl2 ? THREE.RedFormat : THREE.LuminanceFormat); cloud.wrapS = cloud.wrapT = THREE.RepeatWrapping; cloud.minFilter = cloud.magFilter = THREE.LinearFilter; cloud.needsUpdate = true;
  const SUN = new THREE.Vector3(.34, .115, -1).normalize();

  /* what the metal reflects: a dark room, one low gold light, a little violet sky */
  const ROOM = Viewer.lobes([[3.4, 1.3, -10, '#ffb24a', 3.6], [0, 3.2, -10, '#e8cfa8', .35], [0, 12, 0, '#5a5078', .26], [-10, 3, 3, '#8f86a8', .3], [4, 3, 11, '#3c3350', .4]], '.0016,.0012,.0026');

  /* light */
  const sun = new THREE.DirectionalLight(lin('#ffbd66'), 1.15); sun.position.copy(SUN).multiplyScalar(600); sun.position.y = 170; sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -340, right: 340, top: 200, bottom: -200, near: 100, far: 1200 }); sun.shadow.mapSize.setScalar(small ? 1024 : light ? 2048 : 4096); sun.shadow.bias = -.0012; sun.shadow.normalBias = .25; scene.add(sun);
  const lamp = new THREE.PointLight(lin('#ffc46a'), 0, 130, 1.6); scene.add(lamp); scene.add(new THREE.HemisphereLight(lin('#6b6288'), lin('#0c0a10'), .16));

  /* every solid surface runs through the same little program: power comes in, the dark spreads, the check sweeps it away */
  const U = { cloud: { value: cloud }, t: { value: 0 }, life: { value: 1 }, power: { value: 900 }, dark: { value: 0 }, scan: { value: -400 }, dawn: { value: 0 }, sun: { value: SUN }, fog: { value: .0021 }, bad: { value: new THREE.Vector2(38, 18) } };
  const AIR = '(vec3(.0014,.0012,.0024)+vec3(.30,.145,.04)*(.09+.36*dawn)*pow(a,14.)+vec3(.011,.0055,.004)*pow(a,2.))'; // haze, brightest under the light
  const alive = (o, shine) => {
    const m = new THREE.MeshStandardMaterial(o); m.shadowSide = THREE.FrontSide; m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U); Viewer.mirror(s, ROOM, { value: shine });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tag; varying vec3 vW,vTag; varying float vD;').replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
        #endif
        vW=(modelMatrix*wp).xyz; vTag=tag; vD=-mvPosition.z;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW,vTag; varying float vD; uniform float t,life,power,dark,scan,dawn,fog; uniform vec3 sun; uniform vec2 bad; uniform sampler2D cloud;
        float on,rim,line;`).replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 w=vW.xz; float far=abs(w.x+248.)+abs(w.y+30.)*.55, wob=(texture2D(cloud,w*.0021+t*.003).r-.48)*150.+(texture2D(cloud,w*.0082-t*.005).r-.48)*36.;
          on=life*smoothstep(0.,70.,power-far); float r=distance(w,bad)+wob*smoothstep(0.,60.,dark), gone=dark>1.?1.-smoothstep(dark-16.,dark,r):0., back=smoothstep(-1.5,1.5,scan-w.x);
          rim=dark>1.?exp(-abs(r-dark)/4.)*(1.-back):0.; line=exp(-abs(scan-w.x)/1.4)+.10*exp(-abs(scan-w.x)/14.); gone*=1.-back; on=mix(on*(1.-gone),1.,back);
          diffuseColor.rgb*=mix(1.,.10,gone);
          if(vTag.z<.5){ vec2 g=abs(w); float die=step(g.x,248.)*step(g.y,241.), row=smoothstep(.30,.42,abs(fract(w.y/7.)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb*(.55+.45*step(.985,max(fract(w.x/62.),fract(w.y/62.)))), diffuseColor.rgb*(1.+2.2*row), die); } }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 gold=vec3(1.,.52,.13), pale=vec3(1.,.80,.46); float k=0., c=vTag.y<.5?vW.x:vW.z;
          if(vTag.z>.5){ if(vTag.z<1.5) k=step(.62,vTag.x)*(.5+1.6*fract(vTag.x*91.)); else { k=.035+.9*step(.965,vTag.x); if(vTag.x>.45) k+=5.*pow(fract(c*.0055*(vTag.x>.7?1.:-1.)-t*(.05+.12*fract(vTag.x*17.))+vTag.x*13.),26.); } }
          totalEmissiveRadiance+=mix(gold,pale,clamp(k*.25,0.,1.))*k*on*(1.+.5*dawn)*.85; float up=step(.5,vTag.z);
          totalEmissiveRadiance+=vec3(1.,.10,.05)*rim*mix(.5,2.6,up)+vec3(1.,.72,.34)*line*mix(.5,1.9,up)*step(-300.,scan)*step(scan,300.); }`)
      .replace('#include <dithering_fragment>', `{ vec3 d=normalize(vW-cameraPosition); float a=max(dot(d,normalize(sun*vec3(1.,.4,1.))),0.); vec3 air=${AIR};
          gl_FragColor=vec4(mix(gl_FragColor.rgb,air,1.-exp(-vD*fog)),clamp(vD/1000.,0.,1.)); }`);
    }; m.customProgramCacheKey = () => 'metal'; return m;
  };

  /* the city: every wire of the layout, layer by layer */
  const LAY = { 1: ['#3a3f63', .7, .34], 2: ['#b0623a', 1, .36], 3: ['#b96a3d', 1, .32], 4: ['#c27646', 1, .3], 5: ['#cf9a55', 1, .27], 6: ['#d8b070', 1, .24], 7: ['#e6d6b4', 1, .2] };
  const base = n => n < 2 ? 0 : 3 + (n - 2) * 3, thick = n => n < 2 ? 1.5 : n > 4 ? 1.7 : 1.15, unit = new THREE.BoxGeometry(1, 1, 1); { const ix = [...unit.index.array]; ix.splice(18, 6); unit.setIndex(ix); unit.clearGroups(); } // nobody sees the undersides
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const M = new THREE.Matrix4(), blocks = (list, mat, n) => {
    const g = unit.clone(), k = list.length, me = new THREE.InstancedMesh(g, mat, k), tag = new Float32Array(k * 3);
    list.forEach(([x, y, z, a, b, c], i) => { M.makeScale(a, b, c).setPosition(x, y, z); me.setMatrixAt(i, M); tag[i * 3] = rnd(); tag[i * 3 + 1] = c > a ? 1 : 0; tag[i * 3 + 2] = n; });
    g.setAttribute('tag', new THREE.InstancedBufferAttribute(tag, 3)); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; me.renderOrder = n ? -n : 1; if (!n) me.castShadow = false; scene.add(me); // top layers first, so hidden metal is skipped
  };
  Object.entries(chip.layers).forEach(([n, { list }]) => {
    n = +n; const L = [], [c, metal, rough] = LAY[n]; for (let i = 0; i < list.length; i += 4) { const [x, y, a, b] = [list[i], list[i + 1], list[i + 2], list[i + 3]], tall = n < 2 ? .6 + rnd() * 1.6 : thick(n), slim = n < 2 ? .15 : n < 5 ? .3 : .12; L.push([x + a / 2 - W / 2, base(n) + tall / 2, y + b / 2 - H / 2, a > b ? a : a - slim, tall, b > a ? b : b - slim]); }
    const mat = alive({ color: lin(c), metalness: metal, roughness: rough }, .9); blocks(L, mat, n);
    if (chip.vias[n]) { const h = base(n) - base(n - 1) - thick(n - 1); blocks(chip.vias[n].map(i => [i % W + .5 - W / 2, base(n) - h / 2, Math.floor(i / W) + .5 - H / 2, .55, h, .55]), mat, n); }
  });
  blocks([[0, -.5, 0, 5000, 1, 5000]], alive({ color: lin('#15121c'), metalness: .6, roughness: .46 }, .42), 0); // the silicon, one very wide block

  /* sky, spark and dust */
  const sky = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { cloud: U.cloud, t: U.t, dawn: U.dawn, sun: U.sun, X: { value: new THREE.Vector3() }, Y: { value: new THREE.Vector3() }, Z: { value: new THREE.Vector3() }, at: { value: new THREE.Vector2() }, r: { value: .3 }, asp: { value: 1 }, lean: { value: new THREE.Vector2() }, thin: { value: 90 } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 u; uniform vec2 at,lean; uniform vec3 sun,X,Y,Z; uniform float r,asp,thin,t,dawn; ${VOID.CORONA}
      void main(){ vec2 q=(u-at)*vec2(asp,1.)/r; vec3 c=corona(q,lean,t,thin,dawn); c=c*c*1.6+c*.06; float b=length(q-normalize(vec2(.72,.69)+lean)); c+=dawn*vec3(1.,.82,.52)*(6.*exp(-b*b*220.)+.55*exp(-b*5.));
        vec3 d=normalize(Z+X*u.x+Y*u.y); float a=max(dot(normalize(d*vec3(1.,.4,1.)),normalize(sun*vec3(1.,.4,1.))),0.); c=c*(1.-.75*exp(-max(d.y,0.)*26.))+${AIR}*exp(-max(d.y,0.)*17.); gl_FragColor=vec4(clamp(c,0.,20.),1.); }` }));
  sky.frustumCulled = false; sky.renderOrder = 2; scene.add(sky);
  const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const path = new THREE.CatmullRomCurve3([[-262, -30], [-196, -30], [-190, -26], [-190, 40], [-184, 46], [-116, 46], [-110, 40], [-110, -34], [-104, -40], [-40, -40], [-34, -34], [-34, 12], [-28, 18], [38, 18]].map(([x, z]) => new THREE.Vector3(x, 20.2, z)), false, 'catmullrom', .12);
  const motes = (n, put, size, tint, k) => { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const v = put(i); a.set(v.slice(0, 3), i * 3); s[i] = v[3]; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: { size: { value: size }, tint: { value: lin(tint) }, k: { value: k }, px: { value: 1 }, t: U.t, drift: { value: 0 } }, vertexShader: 'attribute float s; uniform float size,px,t,drift; varying float f; void main(){ vec3 q=position; q+=drift*vec3(sin(t*.11+s*40.),sin(t*.17+s*70.),cos(t*.09+s*55.))*9.; vec4 v=modelViewMatrix*vec4(q,1.); f=s; gl_PointSize=min(size*px*(.4+s)/-v.z,90.*px); gl_Position=projectionMatrix*v; }', fragmentShader: 'uniform vec3 tint; uniform float k; varying float f; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(tint*a*a*k*(.3+f),0.); }' })); m.frustumCulled = false; scene.add(m); return m; };
  const dust = motes(small ? 260 : 700, () => [(rnd() - .5) * 700, 6 + rnd() * rnd() * 170, (rnd() - .5) * 700, rnd()], 520, '#d8b98a', .05); dust.material.uniforms.drift.value = 1;
  const TAIL = 170, tail = motes(TAIL, i => [0, 0, 0, 1 - i / TAIL], 1200, '#ffc873', .4), head = motes(1, () => [0, 0, 0, 1], 5200, '#ffdca0', 2.2);

  /* the lens: soft focus, glow, film response */
  const type = gl2 ? THREE.HalfFloatType : THREE.UnsignedByteType, opt = { type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false };
  const taps = light ? 12 : 30; const RT = gl2 ? new THREE.WebGLMultisampleRenderTarget(4, 4, { ...opt, depthBuffer: true }) : new THREE.WebGLRenderTarget(4, 4, { ...opt, depthBuffer: true }), N = 6, dn = [], up = []; for (let i = 0; i < N; i++) { dn.push(new THREE.WebGLRenderTarget(4, 4, opt)); up.push(new THREE.WebGLRenderTarget(4, 4, opt)); }
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad);
  const pass = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 v; ' + f }), tex = () => ({ value: null }), vec = () => ({ value: new THREE.Vector2() });
  const DOWN = pass('uniform sampler2D a; uniform vec2 px; void main(){ vec3 c=texture2D(a,v).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=min(texture2D(a,v+o*px).rgb,vec3(24.)); } gl_FragColor=vec4(min(c/8.,vec3(24.)),1.); }', { a: tex(), px: vec() });
  const UP = pass('uniform sampler2D a,b; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(a,v+o*px).rgb*2.; } c+=texture2D(a,v+vec2(px.x*2.,0.)).rgb+texture2D(a,v-vec2(px.x*2.,0.)).rgb+texture2D(a,v+vec2(0.,px.y*2.)).rgb+texture2D(a,v-vec2(0.,px.y*2.)).rgb; gl_FragColor=vec4(texture2D(b,v).rgb+c/12.*.92,1.); }', { a: tex(), b: tex(), px: vec() });
  const LENS = pass(`uniform sampler2D a,g; uniform vec2 px; uniform float focus,open,t,expo,shade,low;
    float coc(float d){ return clamp(abs(d-focus)/max(d,.002)*open,0.,1.); }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    float r(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec4 s=texture2D(a,v); float c=coc(s.a), rot=r(gl_FragCoord.xy)*6.283; vec3 sum=min(s.rgb,vec3(30.)); float w=1.;
      for(int i=1;i<${taps};i++){ float f=float(i), q=sqrt(f/${taps}.), an=f*2.39996+rot; vec2 o=vec2(cos(an),sin(an))*q; vec4 k=texture2D(a,v+o*px*${light ? '10.' : '15.'}*max(c,.35)); float kc=coc(k.a), use=k.a>s.a?c:kc; use=smoothstep(q*max(c,.35)-.12,q*max(c,.35)+.06,use); sum+=min(k.rgb,vec3(30.))*use; w+=use; }
      vec3 x=sum/w; x=mix(x,texture2D(g,v).rgb/5.2,.17); vec2 z=v-.5; x*=1.-dot(z,z)*.95; x*=mix(1.,smoothstep(-.16,.60,v.x+(v.y-.4)*.12),shade); x*=mix(1.,smoothstep(.08,.62,v.y)*.9+.1,low); x=aces(x*expo); x=pow(x,vec3(1./2.2)); x+=(r(gl_FragCoord.xy+fract(t)*91.)-.5)*.028; gl_FragColor=vec4(x,1.); }`, { a: tex(), g: tex(), px: vec(), focus: { value: .1 }, open: { value: 1 }, t: U.t, expo: { value: 1 }, shade: { value: small ? 0 : 1 }, low: { value: 0 } });
  const run = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(flat, eye); };
  if (light) RT.samples = 2; let scale = Math.min(devicePixelRatio || 1, small ? 1.2 : light ? .62 : 1.6), vw = 0, vh = 0;
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; vw = w; vh = h; R.setPixelRatio(scale); R.setSize(w, h, false); const a = Math.round(w * scale), b = Math.round(h * scale); RT.setSize(a, b); for (let i = 0; i < N; i++) { const q = 2 << i; dn[i].setSize(Math.max(2, a / q | 0), Math.max(2, b / q | 0)); up[i].setSize(Math.max(2, a / q | 0), Math.max(2, b / q | 0)); } cam.aspect = w / h; cam.fov = w < h ? 50 : 36; cam.updateProjectionMatrix(); };

  /* camera: where it stands, what it looks at, how wide the lens is open */
  const SHOT = [
    [[-76, 78, 330], [-64, 62, 0], .5], [[-116, 40, 196], [-44, 26, -60], .75], [[0, 0, 0], [0, 0, 0], 1.7],
    [[-70, 118, 168], [14, 2, 2], .7], [[-196, 62, 176], [-30, 4, -20], .8], [[-96, 158, 460], [-76, 104, -40], .3]
  ].map(([a, b, o]) => [new THREE.Vector3(...a), new THREE.Vector3(...b), o]);
  const at = new THREE.Vector3(), to = new THREE.Vector3(), sp = new THREE.Vector3(), q3 = new THREE.Vector3(), lean = [0, 0], tilt = [0, 0];
  const draw = (now) => {
    const t = still ? 12 : now / 1000; U.t.value = t;
    const s = clamp((p - 1.05) / 1.85), go = ease(0, 1, s) * .25 + s * .75; path.getPointAt(clamp(go), sp);
    U.life.value = p < 1.3 ? (1 - ease(.25, .95, p)) * .8 : 1; U.power.value = p < 1.3 ? 900 : mix(0, 900, ease(1.35, 2.75, p)); U.dark.value = p > 2.55 ? mix(1, 460, ease(2.6, 3.7, p)) : 0; U.scan.value = p < 3.55 ? -400 : mix(-290, 310, ease(3.6, 4.7, p)); U.dawn.value = ease(4.35, 5, p);
    const seen = ease(1.02, 1.25, p) * (1 - ease(2.86, 3.02, p)); lamp.position.copy(sp); lamp.position.y += 5; lamp.intensity = seen * 9; head.material.uniforms.k.value = seen * 2.4; tail.material.uniforms.k.value = seen * .34;
    if (seen > 0) { head.geometry.attributes.position.setXYZ(0, sp.x, sp.y, sp.z); head.geometry.attributes.position.needsUpdate = true; for (let i = 0; i < TAIL; i++) { path.getPointAt(clamp(go - i * .0009), q3); tail.geometry.attributes.position.setXYZ(i, q3.x, q3.y, q3.z); } tail.geometry.attributes.position.needsUpdate = true; }
    SHOT[2][0].set(sp.x - 34, sp.y + 21, sp.z + 58); SHOT[2][1].set(sp.x + 4, sp.y - 1, sp.z - 12);
    const i = Math.min(SHOT.length - 2, Math.floor(p)), f = ease(.1, .9, p - i), A = SHOT[i], B = SHOT[i + 1]; at.lerpVectors(A[0], B[0], f); to.lerpVectors(A[1], B[1], f); const open = mix(A[2], B[2], f);
    if (vw < vh) { q3.subVectors(at, to); at.addScaledVector(q3, .22); to.x += 66 * (1 - ease(.2, .9, p) + ease(4.2, 4.9, p)); }
    lean[0] += (tilt[0] - lean[0]) * .05; lean[1] += (tilt[1] - lean[1]) * .05; const far = at.distanceTo(to); at.x += Math.sin(t * .13) * far * .018 + lean[0] * far * .05; at.y += Math.sin(t * .17) * far * .008 - lean[1] * far * .025; at.y = Math.max(at.y, 21);
    cam.position.copy(at); cam.lookAt(to); cam.updateMatrixWorld();
    q3.copy(SUN).multiplyScalar(2000).add(cam.position); const u = sky.material.uniforms; q3.applyMatrix4(cam.matrixWorldInverse); const front = q3.z < 0; q3.applyMatrix4(cam.projectionMatrix); u.at.value.set(front ? q3.x : 9, front ? q3.y : 9); u.asp.value = vw / vh; u.r.value = .135 / Math.tan(cam.fov * Math.PI / 360); u.thin.value = Math.max(46, u.r.value * vh * .17); { const e = cam.matrixWorld.elements, k = Math.tan(cam.fov * Math.PI / 360); u.X.value.set(e[0], e[1], e[2]).multiplyScalar(k * vw / vh); u.Y.value.set(e[4], e[5], e[6]).multiplyScalar(k); u.Z.value.set(-e[8], -e[9], -e[10]); } u.lean.value.set(lean[0] * .5, -lean[1] * .5);
    dust.material.uniforms.px.value = tail.material.uniforms.px.value = head.material.uniforms.px.value = vh * scale / 900; dust.material.uniforms.k.value = .035 + U.dawn.value * .05;
    R.setRenderTarget(RT); R.clear(); R.render(scene, cam);
    let src = RT; for (let j = 0; j < N; j++) { DOWN.uniforms.a.value = src.texture; DOWN.uniforms.px.value.set(1 / src.width, 1 / src.height); run(DOWN, dn[j]); src = dn[j]; }
    for (let j = N - 2; j >= 0; j--) { UP.uniforms.a.value = src.texture; UP.uniforms.b.value = dn[j].texture; UP.uniforms.px.value.set(1 / src.width, 1 / src.height); run(UP, up[j]); src = up[j]; }
    const L = LENS.uniforms; L.a.value = RT.texture; L.g.value = src.texture; L.px.value.set(1 / vw, 1 / vh); const clear = p > 1.2 && p < 2.6 ? mix(far, cam.position.distanceTo(sp), Math.min(ease(1.2, 1.6, p), 1 - ease(2.3, 2.6, p))) : far; L.focus.value = clear / 1000; L.open.value = open; const night = 1 - .62 * ease(.3, .95, p) * (1 - ease(1.25, 2, p)); sun.intensity = 1.05 * night; L.expo.value = mix(.86, 1.02, U.dawn.value) * (.55 + .45 * night); L.low.value = vw < 700 ? ease(.3, .7, p) : 0; run(LENS, null);
  };
  let raf = 0, seen = false, prev = 0, slow = 0, count = 0, down = false, odd = false, good = 0; const most = Math.min(devicePixelRatio || 1, light ? 1 : 1.6);
  const frame = (now) => {
    raf = 0; if (!seen) return; const dt = now - prev; prev = now; if (vw !== host.clientWidth || vh !== host.clientHeight) size();
    p += (want - p) * (1 - Math.exp(-Math.min(dt, 60) / 130)); if (Math.abs(want - p) < .0005) p = want; words(); odd = !odd; if (!light || odd || Math.abs(want - p) > .001) draw(now); host.classList.add('ready'); // at rest, a small chip draws every other frame
    // A slow graphics card gets fewer pixels, not fewer frames
    if (dt < 1500) { slow += Math.min(dt, 200); if (++count === 24) { const ms = slow / 24; if (ms > 27 && scale > .5) { scale *= .8; down = true; size(); } else if (ms > 17.6) good = 0; else if (!down && scale < most - .05 && ++good === 4) { good = 0; scale = Math.min(most, scale * 1.25); size(); } slow = count = 0; } }
    if (!still) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && seen) { prev = performance.now(); raf = requestAnimationFrame(frame); } };
  size(); R.shadowMap.needsUpdate = true; new ResizeObserver(wake).observe(host); new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; wake(); }).observe(host);
  if (!still) host.parentNode.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { tilt[0] = e.clientX / innerWidth * 2 - 1; tilt[1] = e.clientY / innerHeight * 2 - 1; } });
  if (location.hash === '#test') window.__film = { jump: v => { want = p = v; words(); draw(performance.now()); } };
};
const plain = () => { let raf = 0; addEventListener('scroll', () => { p = want; words(); }, { passive: true }); };
if (window.THREE && document.createElement('canvas').getContext('webgl')) setTimeout(() => film().catch(e => { console.error(e); plain(); }), 60); else plain(); // the words paint first
}

// The story moves only when the reader wants it to
{ const root = document.documentElement, set = (v) => { try { localStorage.setItem('motion', v); } catch {} const u = new URL(location.href); u.searchParams.set('motion', v); u.hash = ''; location.replace(u); };
  document.querySelector('#playStory').onclick = () => set('on'); document.querySelector('#stopStory').onclick = () => set('off'); }
