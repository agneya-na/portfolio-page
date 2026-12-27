// A small 3D viewer. Every tone is a fill pattern between two flat colours, never a gradient.
window.Viewer = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PATTERN = `
    float pat(float k, vec2 p){
      if(k<.5) return 0.;
      if(k<1.5) return 1.;
      if(k<2.5) return mod(p.x+p.y,5.)<2. ? 1.:0.;
      if(k<3.5) return (mod(p.x,6.)<1.5&&mod(p.y,6.)<1.5) ? 1.:0.;
      if(k<4.5) return (mod(p.x,3.)<1.&&mod(p.y,3.)<1.) ? 1.:0.;
      if(k<5.5) return (mod(p.x,5.)<1.||mod(p.y,5.)<1.) ? 1.:0.;
      return mod(p.x-p.y,3.)<1. ? 0.:1.;
    }`;
  const dark = (c, f = .42) => new THREE.Color(c).multiplyScalar(f);
  // mode 0: pattern k on top, plain sides. mode 1: lit by a fixed light in three steps.
  const fill = (o) => new THREE.ShaderMaterial({
    uniforms: { k:{value:o.k||0}, mode:{value:o.mode||0}, fg:{value:new THREE.Color(o.fg)}, bg:{value:new THREE.Color(o.bg === undefined ? dark(o.fg) : o.bg)}, dpr:{value:1}, hot:{value:0} },
    vertexShader: 'varying vec3 n; void main(){ n=normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec3 n; uniform float k,mode,dpr,hot; uniform vec3 fg,bg; ${PATTERN}
      void main(){ vec2 p=floor(gl_FragCoord.xy/dpr); float v;
        if(mode<.5) v = n.z>.5 ? pat(k,p) : 0.;
        else { float l=dot(normalize(n),normalize(vec3(-.55,-.35,1.))); v = l>.62?1.: l>.12?1.-pat(4.,p): l>-.35?1.-pat(2.,p):1.-pat(6.,p); }
        vec3 c=mix(bg,fg,v); if(hot>.5) c=mix(c,vec3(1.),mod(p.x+p.y,4.)<2.?.85:.25);
        gl_FragColor=vec4(c,1.); }`,
    polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:1, side:THREE.DoubleSide
  });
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
  const solid = (geos, mat, ink, angle = 30) => {
    const g = new THREE.Group(), mesh = new THREE.Mesh(merge(geos), mat);
    mesh.onBeforeRender = (r) => { if (mat.uniforms) mat.uniforms.dpr.value = r.getPixelRatio(); };
    g.add(mesh);
    if (ink) g.add(new THREE.LineSegments(merge(geos.map(q => new THREE.EdgesGeometry(q, angle))), new THREE.LineBasicMaterial({ color: ink })));
    return g;
  };

  class Viewer {
    constructor(host, o) {
      Object.assign(this, { host, o, yaw: o.yaw, tilt: o.tilt, sep: o.sep || 0, flip: 0, to: {} });
      this.r = new THREE.WebGLRenderer({ antialias: true });
      this.r.setClearColor(o.bg, 1); this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      host.append(this.r.domElement);
      this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(24, 1, .1, 400);
      this.tip = new THREE.Group(); this.spin = new THREE.Group(); this.over = new THREE.Group();
      this.spin.add(this.over); this.tip.add(this.spin); this.scene.add(this.tip);
      this.idle = !still; this.t = 0; this.seen = false;
      new ResizeObserver(() => this.size()).observe(host);
      new IntersectionObserver(e => { this.seen = e[e.length - 1].isIntersecting; this.wake(); }, { rootMargin: '80px' }).observe(host);
      let last = null, moved = 0, held = false;
      host.addEventListener('pointerdown', e => {
        this.stop(); const p = o.onPress && this.pick(e);
        if (p && o.onPress(p)) { held = true; host.setPointerCapture(e.pointerId); return; }
        last = [e.clientX, e.clientY]; moved = 0;
      });
      addEventListener('pointermove', e => {
        if (last) { const dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); last = [e.clientX, e.clientY]; this.turn(dx * .008, e.pointerType === 'touch' ? 0 : dy * .006); }
        else if (!held && e.pointerType !== 'touch' && e.target === this.r.domElement && o.onPoint) o.onPoint(this.pick(e));
      });
      const end = e => { if (held) { held = false; o.onRelease(); } if (last && moved < 6 && o.onPoint && e.type === 'pointerup') o.onPoint(this.pick(e), true); last = null; };
      addEventListener('pointerup', end); addEventListener('pointercancel', end);
      host.addEventListener('contextmenu', e => { if (held) e.preventDefault(); });
      host.addEventListener('keydown', e => {
        const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key];
        if (k) { e.preventDefault(); this.stop(); this.turn(...k); }
      });
      this.size();
    }
    ground(c) { this.r.setClearColor(c, 1); this.host.style.background = c; this.wake(); }
    stop() { if (this.idle) { this.yaw += this.sway || 0; this.idle = false; } if (this.to.to && !('flip' in this.to.to)) this.to = {}; if (this.rise < 1) this.glide({ rise: 1 }, 500); }
    turn(a, b) { this.yaw += a; this.tilt = Math.max(0, Math.min(1.45, this.tilt - b)); this.wake(); }
    size() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.wake(); }
    show(model) {
      if (this.model) { this.over.remove(this.model.group); this.model.group.traverse(q => { q.geometry && q.geometry.dispose(); if (q.material) { q.material.uniforms && q.material.uniforms.map && q.material.uniforms.map.value.dispose(); q.material.dispose(); } }); }
      this.model = model; this.over.add(model.group); this.wake();
    }
    glide(to, ms) { if (still) { Object.assign(this, to); this.wake(); return; } const from = {}; for (const k in to) from[k] = this[k]; this.to = { from, to, ms, t0: performance.now() }; this.wake(); }
    pick(e) {
      const b = this.r.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam);
      const hit = ray.intersectObjects((this.model && this.model.targets) || [], false)[0];
      return hit ? hit.object.userData.part : null;
    }
    wake() { if (!this.raf && this.seen) this.raf = requestAnimationFrame(t => this.frame(t)); }
    frame(now) {
      this.raf = 0; if (!this.model) return;
      const g = this.to; let more = false;
      if (g.to) { const p = Math.max(0, Math.min(1, (now - g.t0) / g.ms)); more = p < 1; const q = p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p + 2, 3) / 2; for (const k in g.to) this[k] = g.from[k] + (g.to[k] - g.from[k]) * q; if (!more) { this.to = {}; more = this.idle; } }
      else if (this.idle) { this.t += Math.min(50, now - (this.prev || now)); more = true; }
      this.prev = now; this.sway = this.idle ? Math.sin(this.t / 5200) * .32 : 0;
      const m = this.model, yaw = this.yaw + this.sway;
      if (m.tick && m.tick(now)) more = true;
      m.spread(this.sep, this.rise); const H = m.height(this.sep);
      this.spin.rotation.z = yaw; this.tip.rotation.x = -this.tilt; this.over.rotation.x = this.flip * Math.PI; m.group.position.z = -H / 2;
      const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), X = m.x * c + m.y * s, Y = m.x * s + m.y * c;
      const ct = Math.cos(this.tilt), st = Math.sin(this.tilt), tan = Math.tan(this.cam.fov * Math.PI / 360);
      const up = Y * ct + H / 2 * st, near = Y * st + H / 2 * ct;
      const d = Math.max(X / (tan * this.cam.aspect), up / tan) * (this.o.pad || 1.08) + near * .75;
      this.cam.position.set(0, 0, d); this.cam.near = Math.max(.1, d - near * 3 - 2); this.cam.far = d + near * 4 + 2; this.cam.updateProjectionMatrix();
      this.r.render(this.scene, this.cam);
      if (more) this.wake();
    }
  }
  return Object.assign(Viewer, { fill, solid, merge, still, dark });
})();
