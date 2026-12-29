// A small 3D viewer: metal, plastic and glass under one warm key light and a cool rim light.
window.Viewer = (() => {
  const still = document.documentElement.classList.contains('calm');
  const lin = (c) => new THREE.Color(c).convertSRGBToLinear();
  // kind: metal, wire (tinted metal), plastic, matte, gloss or glass
  const KIND = { metal: [1, .32, .95], wire: [.5, .3, .8], plastic: [0, .42, .34], matte: [0, .72, .22], gloss: [0, .16, .5], glass: [0, .06, .8] };
  const fill = ({ fg, kind = 'plastic', rough, glow = 0 }) => { const [m, r, e] = KIND[kind]; return polish(new THREE.MeshStandardMaterial({ color: lin(fg), metalness: m, roughness: rough ?? r, emissive: glow ? lin(fg) : new THREE.Color(0), emissiveIntensity: glow, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide }), e); };
  const tint = (m, c, glow = 0, e = c) => { m.color.copy(lin(c)); m.emissive.copy(lin(e)); m.emissiveIntensity = glow; };
  const hot = (m, on) => { if (on) { m.userData.cold = [m.emissive.clone(), m.emissiveIntensity]; m.emissive.copy(lin('#ffb347')); m.emissiveIntensity = .75; } else if (m.userData.cold) { m.emissive.copy(m.userData.cold[0]); m.emissiveIntensity = m.userData.cold[1]; m.userData.cold = null; } };
  // What shiny parts reflect: a dark studio with a warm window, a cool one and a strip overhead. Worked out on the spot, so there is no reflection map to prepare.
  const lobes = (list, base) => `vec3 studio(vec3 d,float r){ float s=mix(70.,2.5,sqrt(r)); vec3 c=vec3(${base});${list.map(([x, y, z, c, k]) => { const v = new THREE.Vector3(x, y, z).normalize(), q = lin(c).multiplyScalar(k), f = n => n.toFixed(4); return ` c+=vec3(${f(q.r)},${f(q.g)},${f(q.b)})*exp(s*(dot(d,vec3(${f(v.x)},${f(v.y)},${f(v.z)}))-1.));`; }).join('')} return c; }`;
  const ROOM = lobes([[7, 5, 5, '#ffd39a', 4.2], [-9, 1, 1, '#8f86c8', 2], [0, 9, 1, '#fff1dc', 2.6], [0, -7, 6, '#5c5478', .9], [5, 0, -9, '#ffb95e', 1.4], [.5, 2, 9, '#d8d0dc', 1.5]], '.085,.07,.095');
  const mirror = (s, code, k) => { s.uniforms.shine = k; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float shine; ${code}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 rr=inverseTransformDirection(reflect(-geometry.viewDir,geometry.normal),viewMatrix); float f=pow(1.-max(dot(geometry.normal,geometry.viewDir),0.),5.)*(1.-material.specularRoughness); reflectedLight.indirectSpecular+=studio(rr,material.specularRoughness)*(material.specularColor+(1.-material.specularColor)*f*.6)*shine; }`); };
  const polish = (m, e) => { m.userData.shine = { value: e }; m.userData.bright = e; m.onBeforeCompile = s => mirror(s, ROOM, m.userData.shine); m.customProgramCacheKey = () => 'studio'; return m; };
  const merge = (list) => {
    const flat = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
    for (const name of ['position','normal']) {
      if (!flat.every(g => g.attributes[name])) continue;
      const a = new Float32Array(flat.reduce((s,g) => s + g.attributes[name].array.length, 0));
      let o = 0; for (const g of flat) { a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      out.setAttribute(name, new THREE.BufferAttribute(a, 3));
    }
    return out;
  };
  const solid = (geos, mat) => { const g = new THREE.Group(), mesh = new THREE.Mesh(merge(geos), mat); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return g; };

  class Viewer {
    constructor(host, o) {
      Object.assign(this, { host, o, yaw: o.yaw, tilt: o.tilt, sep: o.sep || 0, flip: 0, to: {} });
      this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(24, 1, .1, 400);
      this.tip = new THREE.Group(); this.spin = new THREE.Group(); this.over = new THREE.Group(); this.spin.add(this.over); this.tip.add(this.spin); this.scene.add(this.tip);
      this.idle = !still; this.t = 0; this.seen = false;
      new ResizeObserver(() => this.size()).observe(host);
      { const io = new IntersectionObserver(e => { if (e.some(q => q.isIntersecting)) { io.disconnect(); this.boot(); } }, { rootMargin: '500px' }); io.observe(host); }
      new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting; this.wake(); }, { rootMargin: '80px' }).observe(host);
      let last = null, moved = 0, held = false;
      host.addEventListener('pointerdown', e => {
        this.stop(); const p = o.onPress && this.pick(e);
        if (p && o.onPress(p)) { held = true; host.setPointerCapture(e.pointerId); return; }
        last = [e.clientX, e.clientY]; moved = 0;
      });
      addEventListener('pointermove', e => {
        if (last) { const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); last = [e.clientX, e.clientY]; this.turn(dx * .008, e.pointerType === 'touch' ? 0 : dy * .006); }
        else if (!held && e.pointerType !== 'touch' && this.r && e.target === this.r.domElement && o.onPoint) o.onPoint(this.pick(e));
      });
      const end = e => { if (held) { held = false; o.onRelease(); } if (last && moved < 6 && o.onPoint && e.type === 'pointerup') o.onPoint(this.pick(e), true); last = null; };
      addEventListener('pointerup', end); addEventListener('pointercancel', end);
      host.addEventListener('contextmenu', e => { if (held) e.preventDefault(); });
      host.addEventListener('keydown', e => {
        const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key];
        if (k) { e.preventDefault(); this.stop(); this.turn(...k); }
      });
    }
    // The graphics side starts only when the page has scrolled close to it
    boot() {
      const o = this.o, host = this.host;
      this.r = new THREE.WebGLRenderer({ antialias: true }); this.r.debug.checkShaderErrors = false;
      this.r.setClearColor(o.bg, 1); this.r.outputEncoding = THREE.sRGBEncoding; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = .92; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
      { const g = this.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); this.light = /Intel|SwiftShader|Mali|Adreno|Iris|UHD/.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''); }
      this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.light ? 1.25 : 2));
      host.append(this.r.domElement);
      this.scene.add(new THREE.HemisphereLight(lin('#8d86a6'), lin('#2a2026'), .32));
      const key = this.key = new THREE.DirectionalLight(lin('#ffe2b8'), 1.45); key.position.set(9, 11, 16); key.castShadow = !this.light || !!o.desk; key.shadow.mapSize.setScalar(this.light ? 1024 : 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.radius = 3; this.scene.add(key, key.target);
      const rim = this.rim = new THREE.DirectionalLight(lin('#9a8ff0'), .75); rim.position.set(-14, 5, -7); this.scene.add(rim);
      // The desk the thing stands on, fading into the page
      if (o.desk) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(.55, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
        this.desk = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), polish(new THREE.MeshStandardMaterial({ color: lin('#2b2631'), roughness: .5, metalness: .1, alphaMap: new THREE.CanvasTexture(c), transparent: true }), .2)); this.desk.receiveShadow = true; this.tip.add(this.desk); }
      this.size(); o.start && o.start();
    }
    // k below 1 turns the room lights down and leaves the model to light itself
    room(k) { if (!this.model) return; this.key.intensity = 1.45 * k; this.rim.intensity = .75 * Math.max(k, .3); const f = m => { if (m.userData.shine) m.userData.shine.value = m.userData.bright * k; }; this.model.group.traverse(q => q.material && f(q.material)); if (this.desk) f(this.desk.material); this.wake(); }
    stop() { if (this.idle) { this.yaw += this.sway || 0; this.idle = false; } if (this.to.to && !('flip' in this.to.to)) this.to = {}; if (this.rise < 1) this.glide({ rise: 1 }, 500); }
    turn(a, b) { this.yaw += a; this.tilt = Math.max(0, Math.min(1.45, this.tilt - b)); this.wake(); }
    size() { if (!this.r) return; const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.wake(); }
    show(model) {
      if (this.model) { this.over.remove(this.model.group); this.model.group.traverse(q => { q.geometry && q.geometry.dispose(); if (q.material) { q.material.map && q.material.map.dispose(); q.material.dispose(); } }); }
      this.model = model; this.over.add(model.group); { const q = Math.hypot(model.x, model.y) + model.height(1) * .55, c = this.key.shadow.camera; Object.assign(c, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 60 }); c.updateProjectionMatrix(); if (this.desk) this.desk.scale.setScalar(Math.max(model.x, model.y) * (model.wide || 4.4)); } this.wake();
    }
    glide(to, ms) { if (still) { Object.assign(this, to); this.wake(); return; } const from = {}; for (const k in to) from[k] = this[k]; this.to = { from, to, ms, t0: performance.now() }; this.wake(); }
    pick(e) {
      if (!this.model) return null;
      const b = this.r.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
      const hit = ray.intersectObjects((this.model && this.model.targets) || [], false)[0];
      return hit ? hit.object.userData.part : null;
    }
    wake() { if (!this.raf && this.seen && this.r) this.raf = requestAnimationFrame(t => this.frame(t)); }
    frame(now) {
      this.raf = 0; if (!this.model) return;
      const g = this.to; let more = false;
      if (g.to) { const p = Math.max(0, Math.min(1, (now - g.t0) / g.ms)); more = p < 1; const q = p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2; for (const k in g.to) this[k] = g.from[k] + (g.to[k] - g.from[k]) * q; if (!more) { this.to = {}; more = this.idle; } }
      else if (this.idle) { this.t += Math.min(50, now - (this.prev || now)); more = true; }
      this.prev = now; this.sway = this.idle ? Math.sin(this.t / 5200) * .32 : 0;
      const m = this.model, yaw = this.yaw + this.sway;
      if (m.tick && m.tick(now)) more = true;
      m.spread(this.sep, this.rise); const H = m.height(this.sep);
      this.spin.rotation.z = yaw; this.tip.rotation.x = -this.tilt; this.over.rotation.x = this.flip * Math.PI; m.group.position.z = -H / 2; if (this.desk) this.desk.position.z = -H / 2 - .02 - Math.sin(this.flip * Math.PI) * m.y * 1.1;
      const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), X = m.x * c + m.y * s, Y = m.x * s + m.y * c;
      const ct = Math.cos(this.tilt), st = Math.sin(this.tilt), tan = Math.tan(this.cam.fov * Math.PI / 360);
      const up = Y * ct + H / 2 * st, near = Y * st + H / 2 * ct;
      const d = Math.max(X / (tan * this.cam.aspect), up / tan) * (this.o.pad || 1.08) + near * .75;
      this.cam.position.set(0, 0, d); this.cam.near = Math.max(.1, d - near * 3 - 2); this.cam.far = d + near * 4 + 2; this.cam.updateProjectionMatrix();
      // While it only sways, a small graphics chip draws every other frame
      this.odd = !this.odd; if (this.light && this.odd && this.idle && !this.to.to && this.drawn === m) { this.wake(); return; } this.drawn = m;
      this.r.render(this.scene, this.cam);
      // On a slow graphics card, give up shadows first and sharpness second
      const ms = now - (this.was || 0); this.was = now; if (ms < 200) { this.sum = (this.sum || 0) + ms; if ((this.n = (this.n || 0) + 1) === 45) { if (this.sum / 45 > (this.light ? 48 : 30)) { if (this.key.castShadow) this.key.castShadow = false; else if (this.r.getPixelRatio() > 1) { this.r.setPixelRatio(1); this.size(); } } this.sum = this.n = 0; } }
      if (more) this.wake();
    }
  }
  return Object.assign(Viewer, { mirror, lobes, fill, solid, merge, still, tint, hot, lin });
})();
