/**
 * True 3D perspective particle Christmas tree + floating Polaroid memory gallery.
 * Zero external runtime dependencies: renders smoothly on desktop, mobile, and Bilibili Toy.
 */

export const TREE_THEMES = {
  emerald: {
    name: '经典松绿',
    skyTop: '#06121b',
    skyBottom: '#102433',
    glow: 'rgba(16, 185, 129, 0.22)',
    palette: ['#10b981', '#34d399', '#6ee7b7', '#f8d57e', '#ef4444'],
    garland: '#ffd166',
    starCore: '#fff7cc',
    starGlow: '#f6c453',
  },
  champagne: {
    name: '香槟金夜',
    skyTop: '#070b1d',
    skyBottom: '#141d3c',
    glow: 'rgba(248, 213, 126, 0.24)',
    palette: ['#f8d57e', '#ffd166', '#fef3c7', '#fbbf24', '#93c5fd'],
    garland: '#fff3c4',
    starCore: '#ffffff',
    starGlow: '#ffd166',
  },
  frost: {
    name: '冰晶星蓝',
    skyTop: '#050f20',
    skyBottom: '#10294a',
    glow: 'rgba(125, 211, 252, 0.24)',
    palette: ['#38bdf8', '#7dd3fc', '#bae6fd', '#e0f2fe', '#ffffff'],
    garland: '#e0f2fe',
    starCore: '#ffffff',
    starGlow: '#7dd3fc',
  },
  berry: {
    name: '圣诞莓红',
    skyTop: '#16080f',
    skyBottom: '#2d111d',
    glow: 'rgba(244, 63, 94, 0.22)',
    palette: ['#fb7185', '#e11d48', '#f43f5e', '#fcd34d', '#fef3c7'],
    garland: '#fde68a',
    starCore: '#fff7ed',
    starGlow: '#fda4af',
  },
  rose: {
    name: '樱雾玫瑰',
    skyTop: '#160d1e',
    skyBottom: '#2b1838',
    glow: 'rgba(249, 168, 212, 0.22)',
    palette: ['#f9a8d4', '#fbcfe8', '#f472b6', '#fde68a', '#ffffff'],
    garland: '#fef3c7',
    starCore: '#ffffff',
    starGlow: '#f9a8d4',
  },
};

const SNOW_LEVEL_CONFIG = [
  { count: 0, speed: 0 },
  { count: 70, speed: 0.72 },
  { count: 160, speed: 1.0 },
  { count: 280, speed: 1.38 },
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

function seededRandom(seed) {
  let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export class WinterTreeScene {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onPhotoFocusChange = options.onPhotoFocusChange || (() => {});

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;

    this.themeKey = options.theme && TREE_THEMES[options.theme] ? options.theme : 'emerald';
    this.snowLevel = Number.isFinite(options.snow) ? clamp(options.snow, 0, 3) : 2;
    this.mode = 'tree'; // 'tree' | 'nebula'
    this.treeVisible = false;
    this.unfoldProgress = 0;
    this.unfoldStartedAt = 0;
    this.unfoldDurationMs = 3100;

    this.yaw = 0.25;
    this.pitch = 0.08;
    this.targetYaw = 0.25;
    this.targetPitch = 0.08;
    this.zoom = 1.0;
    this.targetZoom = 1.0;

    this.zoomedPhotoIndex = -1;
    this.photoZoomBlend = 0;
    this.lastFocusedPhotoIndex = 0;
    this.photoHitBoxes = [];

    this.photos = [];
    this.particles = [];
    this.garland = [];
    this.stars = [];
    this.snowflakes = [];

    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointer = { x: 0, y: 0 };

    this.initStars();
    this.initParticles();
    this.initSnowflakes();
    this.resize();
    this.bindEvents();

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  initStars() {
    this.stars = Array.from({ length: 140 }, (_, i) => ({
      x: seededRandom(i * 3 + 1),
      y: seededRandom(i * 3 + 2),
      r: 0.6 + seededRandom(i * 3 + 3) * 1.5,
      phase: seededRandom(i * 7 + 5) * Math.PI * 2,
      speed: 0.7 + seededRandom(i * 11 + 2) * 1.4,
    }));
  }

  initParticles() {
    const total = 2000;
    const tierCount = 7;
    this.particles = [];

    for (let i = 0; i < total; i++) {
      const r1 = seededRandom(i * 17 + 1);
      const r2 = seededRandom(i * 17 + 2);
      const r3 = seededRandom(i * 17 + 3);
      const r4 = seededRandom(i * 17 + 4);

      // Height factor 0 (bottom) -> 1 (top)
      const h = Math.pow(r1, 0.86);
      // Add subtle layered pine-branch tier silhouettes
      const tierFrac = (h * tierCount) % 1;
      const tierFlare = 0.76 + (1 - tierFrac) * 0.34;
      const baseRadius = (1 - h) * 178 * tierFlare + 5;
      const radialSpread = 0.35 + 0.65 * Math.sqrt(r2);
      const radius = baseRadius * radialSpread;
      const theta = i * 2.39996 + r3 * 0.45; // golden-angle spiral

      const treePos = {
        x: Math.cos(theta) * radius,
        y: (0.45 - h) * 390,
        z: Math.sin(theta) * radius,
      };

      // Nebula spherical dispersion
      const phi = Math.acos(2 * r2 - 1);
      const nebAngle = r3 * Math.PI * 2;
      const nebRadius = 185 + r4 * 240;
      const nebulaPos = {
        x: Math.sin(phi) * Math.cos(nebAngle) * nebRadius * 1.25,
        y: Math.cos(phi) * nebRadius * 0.82,
        z: Math.sin(phi) * Math.sin(nebAngle) * nebRadius * 1.25,
      };

      const isOrnament = i % 16 === 0;
      const colorIndex = isOrnament ? (r4 > 0.45 ? 3 : 4) : Math.floor(r4 * 3);

      this.particles.push({
        treePos,
        nebulaPos,
        pos: { ...treePos },
        size: isOrnament ? 3.2 + r3 * 2.0 : 1.3 + r3 * 1.8,
        phase: r4 * Math.PI * 2,
        colorIndex,
        isOrnament,
        birthHeight: h,
      });
    }

    // 180 golden spiral garland lights
    this.garland = [];
    for (let i = 0; i < 180; i++) {
      const h = i / 180;
      const turns = 6.2;
      const angle = h * Math.PI * 2 * turns;
      const radius = (1 - h) * 184 + 7;
      const treePos = {
        x: Math.cos(angle) * radius,
        y: (0.45 - h) * 390,
        z: Math.sin(angle) * radius,
      };
      const nebAngle = angle + 1.1;
      const nebRadius = 210 + (i % 5) * 35;
      const nebulaPos = {
        x: Math.cos(nebAngle) * nebRadius,
        y: (h - 0.5) * 320,
        z: Math.sin(nebAngle) * nebRadius,
      };
      this.garland.push({
        treePos,
        nebulaPos,
        pos: { ...treePos },
        phase: i * 0.25,
        birthHeight: h,
      });
    }
  }

  initSnowflakes() {
    const maxSnow = 280;
    this.snowflakes = Array.from({ length: maxSnow }, (_, i) => ({
      x: seededRandom(i * 19 + 1),
      y: seededRandom(i * 19 + 2),
      r: 1.1 + seededRandom(i * 19 + 3) * 2.8,
      vy: 0.06 + seededRandom(i * 19 + 4) * 0.14,
      drift: (seededRandom(i * 19 + 5) - 0.5) * 0.04,
      phase: seededRandom(i * 19 + 6) * Math.PI * 2,
      alpha: 0.32 + seededRandom(i * 19 + 7) * 0.55,
    }));
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  bindEvents() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onPointerDown = (e) => {
      if (!this.treeVisible) return;
      if (e.button !== undefined && e.button !== 0) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    };

    this._onPointerMove = (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
      this.targetYaw += dx * 0.0075;
      this.targetPitch = clamp(this.targetPitch + dy * 0.005, -0.55, 0.65);
      this.lastPointer = { x: e.clientX, y: e.clientY };
    };

    this._onPointerUp = (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (!this.dragMoved && this.treeVisible) {
        this.handleCanvasClick(e.clientX, e.clientY);
      }
    };

    this._onWheel = (e) => {
      if (!this.treeVisible) return;
      e.preventDefault();
      this.adjustZoom(-e.deltaY * 0.0008);
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
  }

  handleCanvasClick(clientX, clientY) {
    if (this.zoomedPhotoIndex !== -1) {
      this.releasePhotoZoom();
      return;
    }
    // Check topmost projected Polaroid hit box
    for (let i = this.photoHitBoxes.length - 1; i >= 0; i--) {
      const box = this.photoHitBoxes[i];
      if (
        clientX >= box.left &&
        clientX <= box.right &&
        clientY >= box.top &&
        clientY <= box.bottom
      ) {
        this.pinchZoomPhoto(box.index);
        return;
      }
    }
  }

  setPhotos(photoItems) {
    this.photos = Array.isArray(photoItems) ? photoItems : [];
    if (this.zoomedPhotoIndex >= this.photos.length) {
      this.releasePhotoZoom();
    }
  }

  setTheme(themeKey) {
    if (TREE_THEMES[themeKey]) {
      this.themeKey = themeKey;
    }
  }

  setSnowLevel(level) {
    this.snowLevel = clamp(Math.round(Number(level) || 0), 0, 3);
  }

  setTreeVisible(visible) {
    this.treeVisible = Boolean(visible);
    if (!this.treeVisible) {
      this.releasePhotoZoom();
    }
  }

  startUnfold() {
    this.treeVisible = true;
    this.mode = 'tree';
    this.zoomedPhotoIndex = -1;
    this.photoZoomBlend = 0;
    this.unfoldProgress = 0;
    this.unfoldStartedAt = performance.now();
  }

  setMode(mode) {
    if (mode !== 'tree' && mode !== 'nebula') return;
    this.mode = mode;
    if (mode === 'tree') {
      this.unfoldProgress = 1;
    }
  }

  setTargetRotation(yawDelta, pitchDelta = 0) {
    this.targetYaw += yawDelta;
    this.targetPitch = clamp(this.targetPitch + pitchDelta, -0.55, 0.65);
  }

  setNormalizedPalmPosition(palmX, palmY) {
    // Map normalized hand center [0..1] to gentle orbital camera look
    const offsetX = (0.5 - clamp(palmX, 0, 1)) * 3.2;
    const offsetY = (clamp(palmY, 0, 1) - 0.5) * 0.85;
    this.targetYaw = offsetX;
    this.targetPitch = clamp(offsetY, -0.5, 0.55);
  }

  adjustZoom(delta) {
    this.targetZoom = clamp(this.targetZoom + delta, 0.65, 1.75);
  }

  findFrontmostPhotoIndex() {
    if (this.photos.length === 0) return -1;
    let bestIdx = 0;
    let bestZ = Infinity;
    const total = this.photos.length;
    for (let i = 0; i < total; i++) {
      const orbitAngle = (i / total) * Math.PI * 2 + this.yaw;
      const z = Math.sin(orbitAngle);
      if (z < bestZ) {
        bestZ = z;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  pinchZoomPhoto(explicitIndex) {
    if (this.photos.length === 0) return -1;
    if (typeof explicitIndex === 'number' && explicitIndex >= 0 && explicitIndex < this.photos.length) {
      this.zoomedPhotoIndex = explicitIndex;
    } else if (this.zoomedPhotoIndex === -1) {
      const candidate = this.findFrontmostPhotoIndex();
      this.zoomedPhotoIndex = candidate >= 0 ? candidate : this.lastFocusedPhotoIndex % this.photos.length;
    }
    this.lastFocusedPhotoIndex = this.zoomedPhotoIndex;
    this.onPhotoFocusChange(this.zoomedPhotoIndex, this.photos[this.zoomedPhotoIndex] || null);
    return this.zoomedPhotoIndex;
  }

  cycleNextPhoto() {
    if (this.photos.length === 0) return -1;
    const nextIdx = (this.zoomedPhotoIndex + 1) % this.photos.length;
    return this.pinchZoomPhoto(nextIdx);
  }

  releasePhotoZoom() {
    if (this.zoomedPhotoIndex === -1) return;
    this.zoomedPhotoIndex = -1;
    this.onPhotoFocusChange(-1, null);
  }

  getMetrics() {
    let radiusSum = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i].pos;
      radiusSum += Math.hypot(p.x, p.y, p.z);
    }
    return {
      mode: this.mode,
      treeVisible: this.treeVisible,
      unfoldProgress: Number(this.unfoldProgress.toFixed(3)),
      zoomedPhotoIndex: this.zoomedPhotoIndex,
      photoZoomBlend: Number(this.photoZoomBlend.toFixed(3)),
      avgParticleRadius: Number((radiusSum / Math.max(1, this.particles.length)).toFixed(2)),
      photoCount: this.photos.length,
      theme: this.themeKey,
      snowLevel: this.snowLevel,
    };
  }

  project(p, camDist, fov) {
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);

    const x1 = p.x * cosY - p.z * sinY;
    const z1 = p.x * sinY + p.z * cosY;

    const y2 = p.y * cosP - z1 * sinP;
    const z2 = p.y * sinP + z1 * cosP;

    const depth = camDist + z2;
    if (depth <= 40) return null;
    const scale = fov / depth;
    return {
      x: this.width * 0.5 + x1 * scale,
      y: this.height * 0.51 + y2 * scale,
      scale,
      depth,
    };
  }

  tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.update(dt, now);
    this.render(now);

    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  update(dt, now) {
    // Smooth unfold progress from zero
    if (this.treeVisible && this.unfoldProgress < 1) {
      const elapsed = now - this.unfoldStartedAt;
      this.unfoldProgress = clamp(elapsed / this.unfoldDurationMs, 0, 1);
    }

    // Gentle idle spin when not dragging or zoomed
    if (this.treeVisible && !this.isDragging && this.zoomedPhotoIndex === -1 && !this.reducedMotion) {
      this.targetYaw += dt * (this.mode === 'nebula' ? 0.14 : 0.24);
    }

    const camEase = 1 - Math.exp(-dt * 6.5);
    this.yaw = lerp(this.yaw, this.targetYaw, camEase);
    this.pitch = lerp(this.pitch, this.targetPitch, camEase);
    this.zoom = lerp(this.zoom, this.targetZoom, camEase);

    const zoomTarget = this.zoomedPhotoIndex >= 0 ? 1 : 0;
    this.photoZoomBlend = lerp(this.photoZoomBlend, zoomTarget, 1 - Math.exp(-dt * 8));

    // Particle spring interpolation toward target shape (tree vs nebula)
    const particleEase = 1 - Math.exp(-dt * 4.8);
    const isTree = this.mode === 'tree';
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      const target = isTree ? pt.treePos : pt.nebulaPos;
      pt.pos.x = lerp(pt.pos.x, target.x, particleEase);
      pt.pos.y = lerp(pt.pos.y, target.y, particleEase);
      pt.pos.z = lerp(pt.pos.z, target.z, particleEase);
    }

    for (let i = 0; i < this.garland.length; i++) {
      const g = this.garland[i];
      const target = isTree ? g.treePos : g.nebulaPos;
      g.pos.x = lerp(g.pos.x, target.x, particleEase);
      g.pos.y = lerp(g.pos.y, target.y, particleEase);
      g.pos.z = lerp(g.pos.z, target.z, particleEase);
    }

    // Snowfall motion
    const snowCfg = SNOW_LEVEL_CONFIG[this.snowLevel] || SNOW_LEVEL_CONFIG[2];
    if (snowCfg.count > 0) {
      const speedMul = (this.reducedMotion ? 0.35 : 1) * snowCfg.speed;
      for (let i = 0; i < snowCfg.count; i++) {
        const s = this.snowflakes[i];
        s.y += s.vy * speedMul * dt;
        s.x += (Math.sin(now * 0.001 + s.phase) * 0.014 + s.drift) * dt;
        if (s.y > 1.03) {
          s.y = -0.03;
          s.x = (s.x + 1.37) % 1;
        }
        if (s.x < -0.02) s.x = 1.02;
        if (s.x > 1.02) s.x = -0.02;
      }
    }
  }

  render(now) {
    const ctx = this.ctx;
    const theme = TREE_THEMES[this.themeKey] || TREE_THEMES.emerald;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Deep twilight gradient sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Ambient radial glow behind tree
    const aura = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      10,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.45
    );
    aura.addColorStop(0, theme.glow);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Twinkling background stars
    const tSec = now * 0.001;
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      const twinkle = this.reducedMotion ? 0.6 : 0.35 + 0.65 * Math.abs(Math.sin(tSec * st.speed + st.phase));
      ctx.fillStyle = `rgba(255, 252, 240, ${twinkle * 0.72})`;
      ctx.beginPath();
      ctx.arc(st.x * this.width, st.y * this.height, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Tree + Polaroids (only once Act 3 unveils)
    if (this.treeVisible) {
      this.renderTreeAndPhotos(ctx, theme, tSec);
    }

    // 4. Depth snowfall foreground
    const snowCfg = SNOW_LEVEL_CONFIG[this.snowLevel] || SNOW_LEVEL_CONFIG[2];
    if (snowCfg.count > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < snowCfg.count; i++) {
        const s = this.snowflakes[i];
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.arc(s.x * this.width, s.y * this.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 5. Focused Zoomed Polaroid Overlay (pinch or click)
    if (this.zoomedPhotoIndex >= 0 && this.photos[this.zoomedPhotoIndex]) {
      this.renderFocusedPhoto(ctx, this.photos[this.zoomedPhotoIndex]);
    }
  }

  renderTreeAndPhotos(ctx, theme, tSec) {
    const minDim = Math.min(this.width, this.height);
    const fov = clamp(minDim * 0.92, 420, 860) * this.zoom;
    const camDist = 610;
    const unfoldEased = easeOutCubic(this.unfoldProgress);
    const dimFactor = 1 - this.photoZoomBlend * 0.55;

    const drawList = [];

    // Tree / Nebula Particles
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      // Bottom-to-top reveal threshold during unfold
      const revealWindow = clamp((unfoldEased * 1.18 - pt.birthHeight) * 4.5, 0, 1);
      if (revealWindow <= 0.01) continue;

      const proj = this.project(pt.pos, camDist, fov);
      if (!proj) continue;

      const twinkle = this.reducedMotion ? 0.88 : 0.65 + 0.35 * Math.sin(tSec * 2.6 + pt.phase);
      const radius = Math.max(0.8, pt.size * proj.scale * (0.75 + 0.25 * revealWindow));
      drawList.push({
        kind: 'particle',
        depth: proj.depth,
        x: proj.x,
        y: proj.y,
        r: radius,
        color: theme.palette[pt.colorIndex % theme.palette.length],
        alpha: revealWindow * twinkle * dimFactor * (pt.isOrnament ? 0.95 : 0.82),
        glow: pt.isOrnament,
      });
    }

    // Spiral Garland Lights
    for (let i = 0; i < this.garland.length; i++) {
      const g = this.garland[i];
      const revealWindow = clamp((unfoldEased * 1.16 - g.birthHeight) * 4.2, 0, 1);
      if (revealWindow <= 0.01) continue;
      const proj = this.project(g.pos, camDist, fov);
      if (!proj) continue;
      const pulse = this.reducedMotion ? 0.85 : 0.55 + 0.45 * Math.sin(tSec * 3.4 + g.phase);
      drawList.push({
        kind: 'particle',
        depth: proj.depth,
        x: proj.x,
        y: proj.y,
        r: Math.max(1.2, 2.7 * proj.scale),
        color: theme.garland,
        alpha: revealWindow * pulse * dimFactor,
        glow: true,
      });
    }

    // Tree Topper Star
    if (unfoldEased > 0.72) {
      const starReveal = clamp((unfoldEased - 0.72) / 0.28, 0, 1);
      const starPos = this.mode === 'tree'
        ? { x: 0, y: -234, z: 0 }
        : { x: 0, y: -120, z: 0 };
      const starProj = this.project(starPos, camDist, fov);
      if (starProj) {
        drawList.push({
          kind: 'star',
          depth: starProj.depth,
          x: starProj.x,
          y: starProj.y,
          size: 24 * starProj.scale * starReveal,
          alpha: starReveal * dimFactor,
        });
      }
    }

    // Floating Polaroid Photos orbiting the tree
    this.photoHitBoxes = [];
    if (unfoldEased > 0.55 && this.photos.length > 0) {
      const photoReveal = clamp((unfoldEased - 0.55) / 0.45, 0, 1);
      const count = this.photos.length;
      for (let i = 0; i < count; i++) {
        if (i === this.zoomedPhotoIndex) continue;
        const frac = i / count;
        const angle = frac * Math.PI * 2 + (this.mode === 'nebula' ? 0.4 : 0);
        const heightLevel = 0.25 + (i % 3) * 0.23; // staggered heights
        const orbitR = this.mode === 'tree' ? (1 - heightLevel) * 185 + 72 : 245 + (i % 2) * 55;
        const pos = {
          x: Math.cos(angle) * orbitR,
          y: (0.48 - heightLevel) * 330 + Math.sin(tSec * 1.4 + i) * 6,
          z: Math.sin(angle) * orbitR,
        };
        const proj = this.project(pos, camDist, fov);
        if (!proj) continue;
        drawList.push({
          kind: 'photo',
          index: i,
          photo: this.photos[i],
          depth: proj.depth,
          x: proj.x,
          y: proj.y,
          cardW: clamp(68 * proj.scale, 38, 104),
          alpha: photoReveal * dimFactor,
        });
      }
    }

    // Painter's depth sort (far -> near)
    drawList.sort((a, b) => b.depth - a.depth);

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      if (item.kind === 'particle') {
        ctx.globalAlpha = item.alpha;
        if (item.glow) {
          ctx.fillStyle = item.color;
          ctx.beginPath();
          ctx.arc(item.x, item.y, item.r * 2.1, 0, Math.PI * 2);
          ctx.globalAlpha = item.alpha * 0.25;
          ctx.fill();
          ctx.globalAlpha = item.alpha;
        }
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.kind === 'star') {
        this.drawTopperStar(ctx, item.x, item.y, item.size, item.alpha, theme, tSec);
      } else if (item.kind === 'photo') {
        this.drawMiniPolaroid(ctx, item);
      }
    }
    ctx.globalAlpha = 1;
  }

  drawTopperStar(ctx, x, y, size, alpha, theme, tSec) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const pulse = this.reducedMotion ? 1 : 0.92 + 0.1 * Math.sin(tSec * 3.5);
    const rOuter = size * pulse;
    const rInner = rOuter * 0.42;

    const halo = ctx.createRadialGradient(x, y, 2, x, y, rOuter * 2.4);
    halo.addColorStop(0, theme.starCore);
    halo.addColorStop(0.35, theme.starGlow);
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, rOuter * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = theme.starCore;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? rOuter : rInner;
      const px = x + Math.cos(angle) * rad;
      const py = y + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawMiniPolaroid(ctx, item) {
    const { x, y, cardW, alpha, photo, index } = item;
    const cardH = cardW * 1.2;
    const pad = Math.max(4, cardW * 0.08);
    const left = x - cardW * 0.5;
    const top = y - cardH * 0.5;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;

    // Frame
    ctx.fillStyle = '#fcfaf4';
    ctx.beginPath();
    ctx.roundRect(left, top, cardW, cardH, 6);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(248, 213, 126, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Photo image inside Polaroid window
    const imgSize = cardW - pad * 2;
    if (photo && photo.image) {
      this.drawImageCover(ctx, photo.image, left + pad, top + pad, imgSize, imgSize, 3);
    }

    // Subtle caption bar
    ctx.fillStyle = '#5c4b3b';
    ctx.font = `${Math.max(8, Math.round(cardW * 0.11))}px sans-serif`;
    ctx.textAlign = 'center';
    const label = (photo?.date || '').slice(0, 10);
    if (cardW >= 48 && label) {
      ctx.fillText(label, x, top + cardH - pad * 0.9);
    }
    ctx.restore();

    this.photoHitBoxes.push({
      index,
      left,
      top,
      right: left + cardW,
      bottom: top + cardH,
    });
  }

  renderFocusedPhoto(ctx, photo) {
    const blend = easeOutCubic(clamp(this.photoZoomBlend, 0.12, 1));
    ctx.save();

    // Soft dark vignette backdrop
    ctx.fillStyle = `rgba(5, 9, 20, ${0.62 * blend})`;
    ctx.fillRect(0, 0, this.width, this.height);

    const maxCardW = Math.min(this.width * 0.78, this.height * 0.56, 360);
    const cardW = maxCardW * (0.65 + 0.35 * blend);
    const cardH = cardW * 1.22;
    const pad = cardW * 0.065;
    const cx = this.width * 0.5;
    const cy = this.height * 0.46;
    const left = cx - cardW * 0.5;
    const top = cy - cardH * 0.5;

    ctx.shadowColor = 'rgba(248, 213, 126, 0.28)';
    ctx.shadowBlur = 42;
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    ctx.roundRect(left, top, cardW, cardH, 12);
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(248, 213, 126, 0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const imgW = cardW - pad * 2;
    if (photo.image) {
      this.drawImageCover(ctx, photo.image, left + pad, top + pad, imgW, imgW, 6);
    }

    ctx.fillStyle = '#2d241c';
    ctx.textAlign = 'center';
    ctx.font = `600 ${Math.round(cardW * 0.056)}px 'PingFang SC', 'Microsoft YaHei', sans-serif`;
    ctx.fillText(photo.caption || '冬日记忆', cx, top + pad + imgW + cardW * 0.095);

    ctx.fillStyle = '#8b7355';
    ctx.font = `${Math.round(cardW * 0.038)}px Georgia, serif`;
    ctx.fillText(photo.date || '12.25', cx, top + pad + imgW + cardW * 0.155);

    ctx.restore();
  }

  drawImageCover(ctx, img, dx, dy, dw, dh, radius = 4) {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(dw / iw, dh / ih);
    const sw = dw / scale;
    const sh = dh / scale;
    const sx = (iw - sw) * 0.5;
    const sy = (ih - sh) * 0.5;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(dx, dy, dw, dh, radius);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
  }
}
