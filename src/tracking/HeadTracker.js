import { calculateYaw } from './calculate.js';
import { createTrigger, stepTrigger, LOCKOUT_MS } from './trigger.js';

// Camera in, page turns out. Runs BlazeFace on every video frame, works out the head's yaw and feeds
// it to the page-turn rule. Readings go to subscribers through a plain callback rather than React
// state, so the gauge can redraw every frame without re-rendering the app.
//
// Yaw is reported as the musician sees it in a mirror: turning to your right is positive, which
// turns the page forward.

let modelPromise = null;

// TensorFlow and the model are loaded on first use, so opening the app costs nothing until the
// camera is switched on.
function loadModel() {
  if (!modelPromise) {
    modelPromise = (async () => {
      const tf = await import('@tensorflow/tfjs-core');
      await import('@tensorflow/tfjs-backend-webgl');
      const blazeface = await import('@tensorflow-models/blazeface');
      await tf.setBackend('webgl');
      await tf.ready();
      const model = await blazeface.load({ maxFaces: 1 });
      // The first run compiles the WebGL shaders and takes seconds. Do it now, while the app still
      // says it is loading, rather than on the first camera frame.
      const blank = document.createElement('canvas');
      blank.width = 128;
      blank.height = 128;
      blank.getContext('2d').fillRect(0, 0, 128, 128);
      await model.estimateFaces(blank, false, false, true);
      return model;
    })().catch((err) => {
      modelPromise = null;
      throw err;
    });
  }
  return modelPromise;
}

const MISSES_BEFORE_RESET = 3;

export class HeadTracker {
  constructor({ onTurn, onStatus }) {
    this.onTurn = onTurn;
    this.onStatus = onStatus;
    this.listeners = new Set();
    this.video = null;
    this.stream = null;
    this.model = null;
    this.running = false;
    this.busy = false;
    this.offset = 0;
    this.lastYaw = null;
    this.misses = 0;
    this.trigger = createTrigger();
    this.loop = this.loop.bind(this);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  status(s, detail) {
    if (this.onStatus) this.onStatus(s, detail);
  }

  async start() {
    if (this.running) return;
    this.running = true;
    this.status('camera');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
    } catch (err) {
      this.running = false;
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      const missing = err && (err.name === 'NotFoundError' || err.name === 'OverconstrainedError');
      this.status(denied ? 'denied' : missing ? 'nocamera' : 'error', err && err.message);
      return;
    }
    if (!this.running) return this.releaseCamera();

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.srcObject = this.stream;
    this.video = video;
    try {
      await video.play();
    } catch {
      // Autoplay rules can reject play() even when muted; frames still arrive once metadata loads.
    }

    this.status('model');
    try {
      this.model = await loadModel();
    } catch (err) {
      this.stop();
      this.status('error', `The face model could not be loaded. ${err && err.message ? err.message : ''}`);
      return;
    }
    if (!this.running) return;
    this.status('tracking');
    this.schedule();
  }

  schedule() {
    if (!this.running) return;
    if (this.video && 'requestVideoFrameCallback' in this.video) this.video.requestVideoFrameCallback(this.loop);
    else requestAnimationFrame(this.loop);
  }

  async loop() {
    if (!this.running || this.busy) return;
    const video = this.video;
    if (!video || video.readyState < 2) return this.schedule();
    this.busy = true;
    let face = null;
    try {
      // returnTensors false: plain arrays, nothing to dispose. annotateBoxes true: include landmarks.
      const faces = await this.model.estimateFaces(video, false, false, true);
      if (faces && faces.length) face = faces[0];
    } catch {
      face = null;
    }
    this.busy = false;
    if (!this.running) return;

    const now = performance.now();
    let yaw = null;
    let raw = null;
    if (face && face.landmarks) {
      raw = calculateYaw(face.landmarks);
      if (raw !== null) yaw = -raw - this.offset;
    }

    if (yaw === null) {
      this.misses += 1;
    } else {
      this.misses = 0;
      this.lastYaw = yaw;
    }
    // A face lost for a moment does not wipe the history; a face lost for three samples does.
    const fed = yaw === null && this.misses < MISSES_BEFORE_RESET ? this.lastYaw : yaw;
    const turn = stepTrigger(this.trigger, fed, now);
    if (turn && this.onTurn) this.onTurn(turn);

    const frame = {
      yaw,
      mean: this.trigger.samples.length ? this.trigger.mean : null,
      lockedFor: Math.max(0, this.trigger.lockedUntil - now),
      lockout: LOCKOUT_MS,
      turn,
      face: face
        ? {
            landmarks: face.landmarks,
            topLeft: face.topLeft,
            bottomRight: face.bottomRight,
          }
        : null,
      width: video.videoWidth,
      height: video.videoHeight,
    };
    this.listeners.forEach((fn) => fn(frame));
    this.schedule();
  }

  // Treat the current head position as straight ahead. Useful when the camera sits off to one side.
  setCenter() {
    if (this.lastYaw !== null) this.offset += this.lastYaw;
    this.trigger = createTrigger();
  }

  resetCenter() {
    this.offset = 0;
    this.trigger = createTrigger();
  }

  getVideo() {
    return this.video;
  }

  releaseCamera() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
    if (this.video) this.video.srcObject = null;
    this.video = null;
  }

  stop() {
    this.running = false;
    this.releaseCamera();
    this.trigger = createTrigger();
    this.lastYaw = null;
    this.misses = 0;
    this.listeners.forEach((fn) => fn(null));
    this.status('idle');
  }
}
