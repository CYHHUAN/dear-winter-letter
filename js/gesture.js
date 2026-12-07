/**
 * MediaPipe Hand Gesture classifier & optional webcam controller.
 * Scale-invariant 21-point landmark classification:
 * - Pinch (thumb tip 4 & index tip 8 close relative to palm size): zoom floating photo
 * - Fist (all four fingers curled toward wrist): gather particles into Christmas tree
 * - Open palm (fingers extended): scatter particles into cosmic nebula + rotate camera
 */

const MEDIAPIPE_VISION_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const FINGER_PAIRS = [
  [5, 8],   // index MCP -> tip
  [9, 12],  // middle MCP -> tip
  [13, 16], // ring MCP -> tip
  [17, 20], // pinky MCP -> tip
];

function dist2D(a, b) {
  return Math.hypot((a?.x || 0) - (b?.x || 0), (a?.y || 0) - (b?.y || 0));
}

/**
 * Pure scale-invariant classifier for MediaPipe 21-point hand landmarks.
 * @param {Array<{x: number, y: number, z?: number}>} landmarks
 * @returns {{gesture: 'pinch'|'fist'|'open'|'neutral', palmX: number, palmY: number, pinchRatio: number, curlRatio: number}}
 */
export function classifyHandLandmarks(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) {
    return { gesture: 'neutral', palmX: 0.5, palmY: 0.5, pinchRatio: 1, curlRatio: 1.3 };
  }

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const palmSize = Math.max(0.02, dist2D(wrist, middleMcp));

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const pinchRatio = dist2D(thumbTip, indexTip) / palmSize;

  let extensionSum = 0;
  for (const [mcpIdx, tipIdx] of FINGER_PAIRS) {
    const mcpDist = Math.max(0.015, dist2D(wrist, landmarks[mcpIdx]));
    const tipDist = dist2D(wrist, landmarks[tipIdx]);
    extensionSum += tipDist / mcpDist;
  }
  const curlRatio = extensionSum / FINGER_PAIRS.length;

  let gesture = 'neutral';
  if (pinchRatio < 0.36) {
    gesture = 'pinch';
  } else if (curlRatio < 1.18) {
    gesture = 'fist';
  } else if (curlRatio > 1.52) {
    gesture = 'open';
  }

  return {
    gesture,
    palmX: middleMcp.x,
    palmY: middleMcp.y,
    pinchRatio: Number(pinchRatio.toFixed(3)),
    curlRatio: Number(curlRatio.toFixed(3)),
  };
}

export class GestureController {
  constructor({ videoEl, overlayCanvas, callbacks }) {
    this.videoEl = videoEl;
    this.overlayCanvas = overlayCanvas;
    this.overlayCtx = overlayCanvas?.getContext('2d') || null;
    this.callbacks = callbacks || {};

    this.active = false;
    this.stream = null;
    this.handLandmarker = null;
    this.rafId = null;
    this.lastVideoTime = -1;

    this.stableGesture = 'neutral';
    this.pendingGesture = 'neutral';
    this.pendingSince = 0;
    this.debounceMs = 180;
  }

  isActive() {
    return this.active;
  }

  async start() {
    if (this.active) return { ok: true };
    if (!navigator.mediaDevices?.getUserMedia) {
      return { ok: false, reason: '当前环境不支持摄像头访问，请使用下方按钮或键盘操作。' };
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      this.videoEl.srcObject = this.stream;
      await this.videoEl.play();
    } catch {
      this.stop();
      return { ok: false, reason: '未获得摄像头权限，仍可直接点击按钮或键盘操控圣诞树。' };
    }

    try {
      if (!this.handLandmarker) {
        const vision = await import(/* @vite-ignore */ MEDIAPIPE_VISION_CDN);
        const fileset = await vision.FilesetResolver.forVisionTasks(`${MEDIAPIPE_VISION_CDN}/wasm`);
        this.handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: HAND_MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        });
      }
    } catch {
      this.stop();
      return { ok: false, reason: '手势模型加载失败（可能处于离线状态），已保持按钮与键盘控制可用。' };
    }

    this.active = true;
    this.lastVideoTime = -1;
    this.loop();
    return { ok: true };
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    if (this.overlayCtx && this.overlayCanvas) {
      this.overlayCtx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
    }
    this.stableGesture = 'neutral';
    this.pendingGesture = 'neutral';
  }

  loop() {
    if (!this.active) return;
    if (this.videoEl.readyState >= 2 && this.handLandmarker) {
      const vt = this.videoEl.currentTime;
      if (vt !== this.lastVideoTime) {
        this.lastVideoTime = vt;
        const result = this.handLandmarker.detectForVideo(this.videoEl, performance.now());
        const lm = result?.landmarks?.[0] || null;
        this.drawLandmarks(lm);
        if (lm) {
          this.processLandmarks(lm, false);
        }
      }
    }
    this.rafId = requestAnimationFrame(() => this.loop());
  }

  /**
   * Process 21 hand landmarks through classification + callback dispatch.
   * Setting bypassDebounce=true executes transitions immediately for deterministic verification.
   */
  processLandmarks(landmarks, bypassDebounce = false) {
    const info = classifyHandLandmarks(landmarks);
    const now = performance.now();

    if (bypassDebounce) {
      this.applyGestureTransition(info);
      return info;
    }

    if (info.gesture !== this.pendingGesture) {
      this.pendingGesture = info.gesture;
      this.pendingSince = now;
    } else if (now - this.pendingSince >= this.debounceMs) {
      this.applyGestureTransition(info);
    }

    if (this.stableGesture === 'open' && info.gesture === 'open') {
      this.callbacks.onOpenMove?.(info.palmX, info.palmY);
    }

    return info;
  }

  applyGestureTransition(info) {
    const prev = this.stableGesture;
    this.stableGesture = info.gesture;

    if (prev === 'pinch' && info.gesture !== 'pinch') {
      this.callbacks.onPinchRelease?.(info);
    }

    if (info.gesture === 'fist' && prev !== 'fist') {
      this.callbacks.onFist?.(info);
    } else if (info.gesture === 'open') {
      if (prev !== 'open') {
        this.callbacks.onOpenPalm?.(info);
      }
      this.callbacks.onOpenMove?.(info.palmX, info.palmY);
    } else if (info.gesture === 'pinch' && prev !== 'pinch') {
      this.callbacks.onPinch?.(info);
    }
  }

  drawLandmarks(landmarks) {
    if (!this.overlayCtx || !this.overlayCanvas) return;
    const ctx = this.overlayCtx;
    const w = this.overlayCanvas.width;
    const h = this.overlayCanvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!landmarks) return;

    ctx.fillStyle = '#fde68a';
    for (let i = 0; i < landmarks.length; i++) {
      const x = (1 - landmarks[i].x) * w;
      const y = landmarks[i].y * h;
      ctx.beginPath();
      ctx.arc(x, y, i === 4 || i === 8 ? 4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
