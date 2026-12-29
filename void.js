/* The dying light: the eclipse that hangs over the story and the contact section, and smoke between the sections. */
{
const still = document.documentElement.classList.contains('calm');

/* ---------- cloud noise ---------- */
// Drawn once and looked up everywhere, in the smoke here and in the shaders, which keeps the page quick to start
const TILE = 256, NOISE = (() => { const sum = new Float32Array(TILE * TILE), out = new Uint8Array(TILE * TILE);
  for (let o = 0, a = .5; o < 4; o++, a *= .5) { const n = 16 << o, step = TILE / n, g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = Math.random() * a;
    const ease = new Float32Array(step); for (let i = 0; i < step; i++) { const p = i / step; ease[i] = p * p * (3 - 2 * p); }
    for (let y = 0; y < TILE; y++) { const j = (y / step | 0), f = ease[y % step], r0 = j * n, r1 = (j + 1) % n * n; for (let x = 0; x < TILE; x++) { const i = x / step | 0, i1 = (i + 1) % n, e = ease[x % step], p = g[r0 + i], q = g[r1 + i], u = p + (g[r0 + i1] - p) * e, v = q + (g[r1 + i1] - q) * e; sum[y * TILE + x] += u + (v - u) * f; } } }
  for (let i = 0; i < out.length; i++) out[i] = sum[i] * 255; return out; })();

/* ---------- smoke where one section sinks into the next ---------- */
const M = TILE - 1, fbm = (x, y) => { x *= 16; y *= 16; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = (j & M) * TILE, b = (j + 1 & M) * TILE, c = i & M, d = i + 1 & M; return ((NOISE[a + c] * (1 - u) + NOISE[a + d] * u) * (1 - v) + (NOISE[b + c] * (1 - u) + NOISE[b + d] * u) * v) / 240; };
const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const paint = (c, k) => {
  const px = 3, W = Math.ceil(c.clientWidth / px), H = Math.ceil(c.clientHeight / px); if (!W || c.width === W) return;
  c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), A = rgb(c.dataset.from), B = rgb(c.dataset.to), S = [92, 84, 104], G = [230, 178, 76];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const y = j / (H - 1), u = i * px / 230 + k * 31, warp = fbm(u * 1.4, y * 1.1 + k * 7);
    const n = fbm(u * 2.2 + warp * 2.6, y * 1.5 - warp * 1.9), hold = Math.min(1, Math.min(y, 1 - y) * 5), pull = (y - .5 + (n - .5) * 1.5) * 2.4 + .5, edge = Math.max(0, Math.min(1, pull * hold + Math.round(y) * (1 - hold))), m = edge * edge * (3 - 2 * edge);
    const veil = hold * Math.sin(Math.PI * y) ** 1.6 * Math.max(0, 1 - Math.abs(m - .5) * 2) * (.18 + n * .5), lit = Math.max(0, i / W - .55) / .45, q = (j * W + i) * 4;
    for (let e = 0; e < 3; e++) im.data[q + e] = A[e] + (B[e] - A[e]) * m + (S[e] * (1 - lit * .6) + G[e] * lit * .5) * veil + (Math.random() - .5) * 10 * veil;
    im.data[q + 3] = 255;
  }
  x.putImageData(im, 0, 0);
};
{ const bands = [...document.querySelectorAll('.fade')], near = new Set(), io = new IntersectionObserver(es => es.forEach(e => { const k = bands.indexOf(e.target); if (e.isIntersecting) { near.add(k); paint(e.target, k); } else near.delete(k); }), { rootMargin: '300px' }); bands.forEach(c => io.observe(c)); addEventListener('resize', () => near.forEach(k => paint(bands[k], k))); }

/* ---------- the eclipse ---------- */
const VERT = 'attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }';
const CORONA = `uniform sampler2D cloud;
float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float fbm(vec2 p){ return texture2D(cloud,p/16.).r; }
vec3 corona(vec2 q, vec2 lean, float t, float thin, float dawn){
  float d=length(q); vec2 e=q/max(d,1e-3);
  float side=.5+.5*dot(e,normalize(vec2(.72,.69)+lean)), keep=.05+.95*pow(side,2.6-1.6*dawn);
  vec2 warp=vec2(fbm(e*2.3+vec2(d*1.2,t*.05)),fbm(e*2.3+vec2(4.-t*.04,d*1.4)));
  float hair=fbm(e*3.4+warp*1.7+vec2(0.,d*.55-t*.05)), ink=smoothstep(.40,.66,fbm(q*1.5+warp*2.4-e*t*.06))*(1.-.6*dawn);
  float o=max(d-1.,0.), halo=exp(-o*4.6)*(.25+1.25*hair*hair*2.)+.16*exp(-o*1.7);
  float rim=exp(-abs(d-1.)*thin)*(1.-.35*ink), body=smoothstep(.985,1.004,d);
  vec3 gold=vec3(.93,.68,.27), pale=vec3(1.,.93,.76), dusk=vec3(.30,.25,.36);
  vec3 c=gold*halo*keep*(1.-.86*ink)*body*(.78+dawn);
  c+=mix(gold,pale,pow(keep,1.5))*rim*pow(keep,1.25)*(1.15+dawn);
  c+=dusk*body*exp(-o*1.5)*ink*hair*.42+dusk*(1.-body)*smoothstep(.35,1.,d)*hair*.16;
  return c; }`;
window.VOID = { CORONA, NOISE, TILE }; // story.js hangs the same eclipse in its sky
const FRAG = `precision highp float; uniform vec2 size,mid,lean; uniform float R,t,power,thin; ${CORONA}
void main(){ vec2 q=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-mid; q.y=-q.y; vec3 c=corona(q/R,lean,t,thin,0.)*power;
  gl_FragColor=vec4(c+(h(gl_FragCoord.xy+fract(t))-.5)/200.,1.); }`;

const eclipse = (cv, place) => new IntersectionObserver((e, io) => { if (e.some(q => q.isIntersecting)) { io.disconnect(); light(cv, place); } }, { rootMargin: '400px' }).observe(cv);
const light = (cv, place) => {
  // Drawn off screen and copied, because some browsers clip a WebGL canvas that scrolls under the menu
  const off = document.createElement('canvas'), gl = off.getContext('webgl', { antialias: false, alpha: false }), page = cv.getContext('2d', { alpha: false }); if (!gl) return;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, P = gl.createProgram();
  gl.attachShader(P, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, make(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return; gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = {}; ['size', 'mid', 'lean', 'R', 't', 'power', 'thin'].forEach(k => u[k] = gl.getUniformLocation(P, k));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, TILE, TILE, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, NOISE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); // repeats by default
  let raf = 0, seen = false, last = 0; const lean = [0, 0], want = [0, 0];
  const frame = (now) => {
    raf = 0; if (!seen) return; if (!still) raf = requestAnimationFrame(frame); if (now - last < 32 && !still) return; last = now;
    const k = Math.min(1.25, devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = off.width = w; cv.height = off.height = h; gl.viewport(0, 0, w, h); }
    const o = place(cv); lean[0] += (want[0] - lean[0]) * .04; lean[1] += (want[1] - lean[1]) * .04;
    gl.uniform2f(u.size, w, h); gl.uniform2f(u.mid, o.x * k, o.y * k); gl.uniform2f(u.lean, ...lean); gl.uniform1f(u.R, o.r * k); gl.uniform1f(u.thin, Math.max(60, o.r * .34)); gl.uniform1f(u.power, o.power); gl.uniform1f(u.t, still ? 12 : now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3); page.drawImage(off, 0, 0);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }).observe(cv); new ResizeObserver(wake).observe(cv);
  // The light leans a little toward the pointer
  if (!still) cv.parentNode.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const b = cv.getBoundingClientRect(); want[0] = ((e.clientX - b.left) / b.width - .5) * 1.1; want[1] = (.5 - (e.clientY - b.top) / b.height) * 1.1; });
};
eclipse(document.querySelector('#horizon'), (cv) => { const w = cv.clientWidth, h = cv.clientHeight, r = Math.max(w * .62, 520); return { x: w * .5, y: h * .74 + r, r, power: .8 }; });
}
