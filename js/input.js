// Girdi: sağ sütunda ▲ / ▼ (tezgâh değiştir) ve servis düğmesi, tezgâha dokunma (main.js -> tap('laneN')), klavye.
import { platform } from './platform.js';

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', Numpad8: 'up',
  ArrowDown: 'dn', KeyS: 'dn', Numpad2: 'dn',
  Space: 'sv', Enter: 'sv', KeyJ: 'sv', KeyK: 'sv', ArrowLeft: 'sv', KeyA: 'sv',
  Digit1: 'lane0', Digit2: 'lane1', Digit3: 'lane2', Digit4: 'lane3',
};

export async function fullscreen() {
  if (platform.isNativeApp()) return;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      screen.orientation?.unlock?.();
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      await screen.orientation?.lock?.('landscape');
    }
  } catch {}
}

export class Input {
  /** buttons: { up, dn, sv } DOM düğmeleri */
  constructor(buttons, back, unlock) {
    this.buttons = buttons;
    this.queue = [];
    for (const [act, el] of Object.entries(buttons)) {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        unlock();
        el.classList.add('pressed');
        this.tap(act);
      });
      const up = () => el.classList.remove('pressed');
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, up);
    }
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const k = e.code;
      if (k in KEYS) e.preventDefault();
      if (e.repeat) return;
      unlock();
      if (k === 'KeyO') fullscreen();
      if (k === 'Escape' || k === 'KeyP') back();
      if (k in KEYS) {
        this.tap(KEYS[k]);
        this.light(KEYS[k], true);
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.code in KEYS) this.light(KEYS[e.code], false);
    });
  }
  light(act, on) {
    const el = this.buttons[act];
    if (el) el.classList.toggle('pressed', on);
  }
  tap(act) {
    if (this.queue.length < 3) this.queue.push(act);
  }
  take() {
    return this.queue.length ? this.queue.shift() : null;
  }
  reset() {
    this.queue.length = 0;
    for (const el of Object.values(this.buttons)) el.classList.remove('pressed');
  }
}
