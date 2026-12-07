import { loadDefaultPhotoItems, createPhotoItem } from './postcards.js';
import { WinterMusicBox } from './music.js';
import { WinterTreeScene, TREE_THEMES } from './tree-scene.js';
import { GestureController, classifyHandLandmarks } from './gesture.js';

const DEFAULT_CONFIG = {
  to: '想一起过圣诞的你',
  message:
    '见信如晤。\n这一年走过很多忙碌的日子，但想起冬天有初雪、热可可和你的笑容，心里就会亮起一盏暖灯。\n点亮这棵属于我们的圣诞树，愿新年每一程都平安顺遂、星光满途。',
  from: '一直想陪你过冬的人',
  theme: 'emerald',
  snow: 2,
};

function encodeStateToHash(state) {
  const payload = JSON.stringify({
    to: state.to,
    message: state.message,
    from: state.from,
    theme: state.theme,
    snow: state.snow,
  });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64url = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#letter=${base64url}`;
}

function decodeStateFromHash(hashStr) {
  if (!hashStr || !hashStr.includes('letter=')) return null;
  try {
    const raw = hashStr.split('letter=')[1].split('&')[0];
    let base64 = raw.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) base64 += '=';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return {
      to: typeof parsed.to === 'string' && parsed.to.trim() ? parsed.to.trim() : DEFAULT_CONFIG.to,
      message:
        typeof parsed.message === 'string' && parsed.message.trim()
          ? parsed.message.trim()
          : DEFAULT_CONFIG.message,
      from: typeof parsed.from === 'string' && parsed.from.trim() ? parsed.from.trim() : DEFAULT_CONFIG.from,
      theme: TREE_THEMES[parsed.theme] ? parsed.theme : DEFAULT_CONFIG.theme,
      snow: Number.isFinite(Number(parsed.snow)) ? Math.max(0, Math.min(3, Number(parsed.snow))) : DEFAULT_CONFIG.snow,
    };
  } catch {
    return null;
  }
}

class WinterLetterApp {
  constructor() {
    this.config = { ...DEFAULT_CONFIG, ...(decodeStateFromHash(window.location.hash) || {}) };
    this.stage = 'envelope'; // 'envelope' | 'letter' | 'tree'
    this.photos = [];
    this.hasCustomPhotos = false;
    this.toastTimer = null;

    this.els = {
      canvas: document.getElementById('sceneCanvas'),
      stageEnvelope: document.getElementById('stageEnvelope'),
      stageLetter: document.getElementById('stageLetter'),
      stageTree: document.getElementById('stageTree'),
      envelopeBox: document.getElementById('envelopeBox'),
      waxSealBtn: document.getElementById('waxSealBtn'),
      envRecipient: document.getElementById('envRecipient'),
      envCustomizeBtn: document.getElementById('envCustomizeBtn'),
      letterTo: document.getElementById('letterTo'),
      letterBody: document.getElementById('letterBody'),
      letterFrom: document.getElementById('letterFrom'),
      openTreeBtn: document.getElementById('openTreeBtn'),
      letterCustomizeBtn: document.getElementById('letterCustomizeBtn'),
      backEnvelopeBtn: document.getElementById('backEnvelopeBtn'),
      treeOwnerTitle: document.getElementById('treeOwnerTitle'),
      rereadLetterBtn: document.getElementById('rereadLetterBtn'),
      treeCustomizeBtn: document.getElementById('treeCustomizeBtn'),
      toggleHudBtn: document.getElementById('toggleHudBtn'),
      restoreHudBtn: document.getElementById('restoreHudBtn'),
      statusPill: document.getElementById('statusPill'),
      photoFocusBar: document.getElementById('photoFocusBar'),
      photoFocusCaption: document.getElementById('photoFocusCaption'),
      prevPhotoBtn: document.getElementById('prevPhotoBtn'),
      nextPhotoBtn: document.getElementById('nextPhotoBtn'),
      closePhotoBtn: document.getElementById('closePhotoBtn'),
      cameraPip: document.getElementById('cameraPip'),
      gestureVideo: document.getElementById('gestureVideo'),
      gestureOverlay: document.getElementById('gestureOverlay'),
      gestureReadout: document.getElementById('gestureReadout'),
      stopCameraBtn: document.getElementById('stopCameraBtn'),
      modeTreeBtn: document.getElementById('modeTreeBtn'),
      modeNebulaBtn: document.getElementById('modeNebulaBtn'),
      pinchPhotoBtn: document.getElementById('pinchPhotoBtn'),
      gestureToggleBtn: document.getElementById('gestureToggleBtn'),
      musicToggleBtn: document.getElementById('musicToggleBtn'),
      shareLinkBtn: document.getElementById('shareLinkBtn'),
      toastBanner: document.getElementById('toastBanner'),
      dialog: document.getElementById('customizeDialog'),
      closeDialogBtn: document.getElementById('closeDialogBtn'),
      inputTo: document.getElementById('inputTo'),
      inputMessage: document.getElementById('inputMessage'),
      inputFrom: document.getElementById('inputFrom'),
      themePicker: document.getElementById('themePicker'),
      snowPicker: document.getElementById('snowPicker'),
      photoUpload: document.getElementById('photoUpload'),
      resetPhotosBtn: document.getElementById('resetPhotosBtn'),
      photoPreviewStrip: document.getElementById('photoPreviewStrip'),
      replayFromEnvelopeBtn: document.getElementById('replayFromEnvelopeBtn'),
      applyAndShareBtn: document.getElementById('applyAndShareBtn'),
    };

    this.music = new WinterMusicBox();
    this.scene = new WinterTreeScene(this.els.canvas, {
      theme: this.config.theme,
      snow: this.config.snow,
      onPhotoFocusChange: (index, photo) => this.handlePhotoFocusChange(index, photo),
    });

    this.gesture = new GestureController({
      videoEl: this.els.gestureVideo,
      overlayCanvas: this.els.gestureOverlay,
      callbacks: {
        onFist: () => {
          this.setMode('tree');
          this.updateGestureReadout('✊ 握拳 · 聚成圣诞树');
          this.setStatus('手势识别：已握拳聚成圣诞树');
        },
        onOpenPalm: () => {
          this.setMode('nebula');
          this.updateGestureReadout('🖐 张掌 · 星云散开');
          this.setStatus('手势识别：星云漫游中，移动手掌可转动视角');
        },
        onOpenMove: (palmX, palmY) => {
          this.scene.setNormalizedPalmPosition(palmX, palmY);
        },
        onPinch: () => {
          this.pinchZoomPhoto();
          this.updateGestureReadout('🤏 捏合 · 放大照片');
          this.setStatus('手势识别：已捏合放大记忆照片');
        },
        onPinchRelease: () => {
          this.releasePhotoZoom();
          this.updateGestureReadout('松开捏合 · 返回树旁');
        },
      },
    });
  }

  async init() {
    this.photos = await loadDefaultPhotoItems();
    this.scene.setPhotos(this.photos);
    this.syncTextToDom();
    this.renderPhotoPreviewStrip();
    this.bindUiEvents();
    this.setupDialogLightDismissFallback();
  }

  syncTextToDom() {
    this.els.envRecipient.textContent = this.config.to;
    this.els.letterTo.textContent = this.config.to;
    this.els.letterBody.textContent = this.config.message;
    this.els.letterFrom.textContent = this.config.from;
    this.els.treeOwnerTitle.textContent = `致 ${this.config.to}`;
  }

  setStage(nextStage) {
    this.stage = nextStage;
    document.body.dataset.stage = nextStage;

    this.els.stageEnvelope.hidden = nextStage !== 'envelope';
    this.els.stageLetter.hidden = nextStage !== 'letter';
    this.els.stageTree.hidden = nextStage !== 'tree';

    if (nextStage === 'envelope') {
      this.els.envelopeBox.classList.remove('is-opening');
      this.scene.setTreeVisible(false);
    } else if (nextStage === 'letter') {
      this.scene.setTreeVisible(false);
    } else if (nextStage === 'tree') {
      this.scene.startUnfold();
      this.setMode('tree');
      this.setStatus('圣诞树正在从零星光点展开…');
      window.setTimeout(() => {
        if (this.stage === 'tree' && this.scene.zoomedPhotoIndex === -1) {
          this.setStatus('拖拽可环绕欣赏 · 握拳聚树 · 捏合放大照片');
        }
      }, 3100);
    }
  }

  openEnvelope() {
    if (this.stage !== 'envelope') return;
    this.els.envelopeBox.classList.add('is-opening');
    window.setTimeout(() => {
      this.setStage('letter');
    }, 620);
  }

  enterTree() {
    this.setStage('tree');
  }

  setMode(mode) {
    this.scene.setMode(mode);
    const isTree = mode === 'tree';
    this.els.modeTreeBtn.classList.toggle('is-active', isTree);
    this.els.modeNebulaBtn.classList.toggle('is-active', !isTree);
    if (this.scene.zoomedPhotoIndex === -1) {
      this.setStatus(isTree ? '圣诞树已聚拢成光树' : '星云散开中 · 拖拽或移动手掌可环绕');
    }
  }

  pinchZoomPhoto(index) {
    const idx = this.scene.pinchZoomPhoto(index);
    if (idx >= 0) {
      this.els.pinchPhotoBtn.classList.add('is-active');
    }
    return idx;
  }

  releasePhotoZoom() {
    this.scene.releasePhotoZoom();
    this.els.pinchPhotoBtn.classList.remove('is-active');
  }

  handlePhotoFocusChange(index, photo) {
    const hasPhoto = index >= 0 && Boolean(photo);
    this.els.photoFocusBar.hidden = !hasPhoto;
    this.els.pinchPhotoBtn.classList.toggle('is-active', hasPhoto);
    if (hasPhoto) {
      this.els.photoFocusCaption.textContent = `${photo.caption}（${photo.date}）`;
      this.setStatus(`正在欣赏：${photo.caption}`);
    } else if (this.stage === 'tree') {
      this.setStatus(this.scene.mode === 'tree' ? '圣诞树已聚拢成光树' : '星云散开中');
    }
  }

  setStatus(text) {
    if (this.els.statusPill) {
      this.els.statusPill.textContent = text;
    }
  }

  updateGestureReadout(text) {
    if (this.els.gestureReadout) {
      this.els.gestureReadout.textContent = text;
    }
  }

  showToast(text) {
    const el = this.els.toastBanner;
    el.textContent = text;
    el.hidden = false;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      el.hidden = true;
    }, 2600);
  }

  openCustomizeDialog() {
    this.els.inputTo.value = this.config.to;
    this.els.inputMessage.value = this.config.message;
    this.els.inputFrom.value = this.config.from;

    this.els.themePicker.querySelectorAll('.theme-swatch').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.theme === this.config.theme);
    });
    this.els.snowPicker.querySelectorAll('.snow-btn').forEach((btn) => {
      btn.classList.toggle('is-selected', Number(btn.dataset.snow) === this.config.snow);
    });

    this.els.dialog.showModal();
  }

  applyFormToConfig() {
    const to = this.els.inputTo.value.trim();
    const message = this.els.inputMessage.value.trim();
    const from = this.els.inputFrom.value.trim();
    if (to) this.config.to = to;
    if (message) this.config.message = message;
    if (from) this.config.from = from;

    this.scene.setTheme(this.config.theme);
    this.scene.setSnowLevel(this.config.snow);
    this.syncTextToDom();
    this.updateShareHash();
  }

  updateShareHash() {
    const nextHash = encodeStateToHash(this.config);
    window.history.replaceState(null, '', nextHash);
    return `${window.location.origin}${window.location.pathname}${nextHash}`;
  }

  async copyShareLink() {
    const url = this.updateShareHash();
    try {
      await navigator.clipboard.writeText(url);
      this.showToast('专属来信链接已复制，发给想一起过圣诞的人吧');
    } catch {
      this.showToast('专属链接已更新到地址栏，直接复制网址即可分享');
    }
    return url;
  }

  renderPhotoPreviewStrip() {
    const strip = this.els.photoPreviewStrip;
    strip.innerHTML = '';
    this.photos.forEach((p, idx) => {
      const box = document.createElement('div');
      box.className = 'photo-thumb';
      const img = document.createElement('img');
      img.src = p.src;
      img.alt = p.caption || `照片 ${idx + 1}`;
      box.appendChild(img);
      strip.appendChild(box);
    });
  }

  async handlePhotoFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    const readPromises = files.slice(0, 12).map(
      (file, i) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = async () => {
            const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 16) || `记忆 ${i + 1}`;
            const item = await createPhotoItem({
              src: reader.result,
              caption: cleanName,
              date: '12.25 · 我们的照片',
            });
            resolve(item);
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
    );

    const loaded = (await Promise.all(readPromises)).filter((x) => x && x.image);
    if (loaded.length > 0) {
      this.photos = loaded;
      this.hasCustomPhotos = true;
      this.scene.setPhotos(this.photos);
      this.renderPhotoPreviewStrip();
      this.showToast(`已将 ${loaded.length} 张照片挂上圣诞树`);
    }
  }

  async toggleCameraGesture() {
    if (this.gesture.isActive()) {
      this.gesture.stop();
      this.els.cameraPip.hidden = true;
      this.els.gestureToggleBtn.setAttribute('aria-pressed', 'false');
      this.els.gestureToggleBtn.classList.remove('is-active');
      this.setStatus('已关闭摄像头手势识别');
      return;
    }

    this.setStatus('正在启动摄像头手势识别…');
    const res = await this.gesture.start();
    if (!res.ok) {
      this.showToast(res.reason);
      this.setStatus('当前使用按钮 / 键盘操控模式');
      return;
    }

    this.els.cameraPip.hidden = false;
    this.els.gestureToggleBtn.setAttribute('aria-pressed', 'true');
    this.els.gestureToggleBtn.classList.add('is-active');
    this.updateGestureReadout('识别中：握拳/张掌/捏合');
    this.setStatus('摄像头手势已开启：握拳聚树 · 张掌散开 · 捏合放大照片');
  }

  toggleHudVisibility(forceShow) {
    const nextHidden = typeof forceShow === 'boolean' ? !forceShow : !document.body.classList.contains('hud-hidden');
    document.body.classList.toggle('hud-hidden', nextHidden);
    this.els.restoreHudBtn.hidden = !nextHidden;
    this.els.toggleHudBtn.setAttribute('aria-pressed', String(nextHidden));
  }

  setupDialogLightDismissFallback() {
    const dialog = this.els.dialog;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) {
          dialog.close();
        }
      });
    }
    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });
  }

  bindUiEvents() {
    this.els.waxSealBtn.addEventListener('click', () => this.openEnvelope());
    this.els.envCustomizeBtn.addEventListener('click', () => this.openCustomizeDialog());

    this.els.openTreeBtn.addEventListener('click', () => this.enterTree());
    this.els.letterCustomizeBtn.addEventListener('click', () => this.openCustomizeDialog());
    this.els.backEnvelopeBtn.addEventListener('click', () => this.setStage('envelope'));

    this.els.rereadLetterBtn.addEventListener('click', () => this.setStage('letter'));
    this.els.treeCustomizeBtn.addEventListener('click', () => this.openCustomizeDialog());
    this.els.toggleHudBtn.addEventListener('click', () => this.toggleHudVisibility());
    this.els.restoreHudBtn.addEventListener('click', () => this.toggleHudVisibility(true));

    this.els.modeTreeBtn.addEventListener('click', () => this.setMode('tree'));
    this.els.modeNebulaBtn.addEventListener('click', () => this.setMode('nebula'));
    this.els.pinchPhotoBtn.addEventListener('click', () => {
      if (this.scene.zoomedPhotoIndex >= 0) {
        this.releasePhotoZoom();
      } else {
        this.pinchZoomPhoto();
      }
    });

    this.els.prevPhotoBtn.addEventListener('click', () => {
      const count = this.photos.length;
      if (!count) return;
      const prevIdx = (this.scene.zoomedPhotoIndex - 1 + count) % count;
      this.pinchZoomPhoto(prevIdx);
    });
    this.els.nextPhotoBtn.addEventListener('click', () => this.scene.cycleNextPhoto());
    this.els.closePhotoBtn.addEventListener('click', () => this.releasePhotoZoom());

    this.els.gestureToggleBtn.addEventListener('click', () => this.toggleCameraGesture());
    this.els.stopCameraBtn.addEventListener('click', () => {
      if (this.gesture.isActive()) this.toggleCameraGesture();
    });

    this.els.musicToggleBtn.addEventListener('click', async () => {
      const playing = await this.music.toggle();
      this.els.musicToggleBtn.setAttribute('aria-pressed', String(playing));
      this.els.musicToggleBtn.classList.toggle('is-active', playing);
      this.showToast(playing ? '冬日八音盒已开启' : '冬日八音盒已暂停');
    });

    this.els.shareLinkBtn.addEventListener('click', () => this.copyShareLink());

    // Customizer modal interactions
    this.els.closeDialogBtn.addEventListener('click', () => {
      this.applyFormToConfig();
      this.els.dialog.close();
    });

    this.els.themePicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.theme-swatch');
      if (!btn) return;
      const theme = btn.dataset.theme;
      if (!TREE_THEMES[theme]) return;
      this.config.theme = theme;
      this.scene.setTheme(theme);
      this.els.themePicker.querySelectorAll('.theme-swatch').forEach((b) => {
        b.classList.toggle('is-selected', b === btn);
      });
    });

    this.els.snowPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.snow-btn');
      if (!btn) return;
      this.config.snow = Number(btn.dataset.snow);
      this.scene.setSnowLevel(this.config.snow);
      this.els.snowPicker.querySelectorAll('.snow-btn').forEach((b) => {
        b.classList.toggle('is-selected', b === btn);
      });
    });

    this.els.photoUpload.addEventListener('change', (e) => {
      this.handlePhotoFiles(e.target.files);
      e.target.value = '';
    });

    this.els.resetPhotosBtn.addEventListener('click', async () => {
      this.photos = await loadDefaultPhotoItems();
      this.hasCustomPhotos = false;
      this.scene.setPhotos(this.photos);
      this.renderPhotoPreviewStrip();
      this.showToast('已恢复默认冬日明信片');
    });

    this.els.replayFromEnvelopeBtn.addEventListener('click', () => {
      this.applyFormToConfig();
      this.els.dialog.close();
      this.setStage('envelope');
    });

    this.els.applyAndShareBtn.addEventListener('click', async () => {
      this.applyFormToConfig();
      await this.copyShareLink();
      this.els.dialog.close();
    });

    // Live text binding while editing
    [this.els.inputTo, this.els.inputMessage, this.els.inputFrom].forEach((input) => {
      input.addEventListener('input', () => this.applyFormToConfig());
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.els.dialog.open) return;
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

      const key = e.key.toLowerCase();
      if (this.stage === 'tree') {
        if (key === 't') this.setMode('tree');
        else if (key === 's') this.setMode('nebula');
        else if (key === 'p') {
          if (this.scene.zoomedPhotoIndex >= 0) this.releasePhotoZoom();
          else this.pinchZoomPhoto();
        } else if (key === 'h') this.toggleHudVisibility();
        else if (e.key === 'Escape' && this.scene.zoomedPhotoIndex >= 0) {
          this.releasePhotoZoom();
        }
      }
    });
  }
}

const app = new WinterLetterApp();
app.init();

// Expose clean API for inspection & deterministic gesture/UI testing
window.WinterTreeApp = {
  getState: () => ({
    stage: app.stage,
    config: { ...app.config },
    hasCustomPhotos: app.hasCustomPhotos,
    photoCount: app.photos.length,
  }),
  getMetrics: () => app.scene.getMetrics(),
  openEnvelope: () => app.openEnvelope(),
  enterTree: () => app.enterTree(),
  setMode: (mode) => app.setMode(mode),
  pinchZoomPhoto: (idx) => app.pinchZoomPhoto(idx),
  releasePhotoZoom: () => app.releasePhotoZoom(),
  processTestLandmarks: (landmarks, bypassDebounce = true) =>
    app.gesture.processLandmarks(landmarks, bypassDebounce),
  classifyHandLandmarks,
};
