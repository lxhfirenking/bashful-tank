/**
 * Multi-touch World of Tanks Blitz-style virtual twin-stick & fire controller.
 * Strictly isolated to touch/mobile devices (`body.touch-ui`) so desktop PC
 * keyboard + mouse UI and controls remain 100% untouched.
 */
export class TouchController {
  constructor({ onFirePress, onCenterTurret, onCanvasTouchAim, onActivateTouch } = {}) {
    this.onFirePress = onFirePress || (() => {});
    this.onCenterTurret = onCenterTurret || (() => {});
    this.onCanvasTouchAim = onCanvasTouchAim || (() => {});
    this.onActivateTouch = onActivateTouch || (() => {});

    this.active = false;
    this.throttle = 0; // -1..+1 (forward/reverse)
    this.steer = 0; // -1..+1 (+1 left, -1 right)
    this.fireHeld = false;

    this.aimActive = false;
    this.aimWorldYaw = 0;
    this.aimMagnitude = 0;

    this.drivePointerId = null;
    this.aimPointerId = null;
    this.firePointerId = null;
    this.canvasAimPointerId = null;

    this.container = document.getElementById('touch-controls');
    this.drivePad = document.getElementById('joy-drive');
    this.driveKnob = document.getElementById('joy-drive-knob');
    this.aimPad = document.getElementById('joy-aim');
    this.aimKnob = document.getElementById('joy-aim-knob');
    this.fireBtn = document.getElementById('btn-touch-fire');
    this.fireRing = document.getElementById('touch-fire-ring');
    this.fireStatus = document.getElementById('touch-fire-status');
    this.centerBtn = document.getElementById('btn-touch-center');

    this._ringCircumference = 2 * Math.PI * 36;
    if (this.fireRing) {
      this.fireRing.style.strokeDasharray = `${this._ringCircumference}`;
      this.fireRing.style.strokeDashoffset = '0';
    }

    this._detectInitialTouchMode();
    this._bindEvents();
  }

  _detectInitialTouchMode() {
    // Only activate automatically on genuine coarse-pointer (phone/tablet) viewports
    // (or explicit `?touch=1` preview flag), keeping desktop PCs in pure PC mode!
    const forceTouch =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('touch') === '1';
    const isCoarse =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse || forceTouch) {
      this.enableTouchUI();
    }
  }

  enableTouchUI() {
    if (this.active) return;
    this.active = true;
    document.body.classList.add('touch-ui');
    this.onActivateTouch();
  }

  resetInputs() {
    this.throttle = 0;
    this.steer = 0;
    this.fireHeld = false;
    this.aimActive = false;
    this.drivePointerId = null;
    this.aimPointerId = null;
    this.firePointerId = null;
    this.canvasAimPointerId = null;
    if (this.driveKnob) this.driveKnob.style.transform = 'translate(-50%, -50%)';
    if (this.aimKnob) this.aimKnob.style.transform = 'translate(-50%, -50%)';
    if (this.drivePad) this.drivePad.classList.remove('engaged');
    if (this.aimPad) this.aimPad.classList.remove('engaged');
    if (this.fireBtn) this.fireBtn.classList.remove('pressed');
  }

  _updateStick(pad, knob, clientX, clientY) {
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    knob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    return {
      nx: dx / maxR, // -1 left .. +1 right
      ny: dy / maxR, // -1 up .. +1 down
      mag: Math.min(1, dist / maxR),
    };
  }

  _bindEvents() {
    // Dynamically enable touch UI on first genuine finger touch (never triggered by mouse!)
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') {
          this.enableTouchUI();
        }
      },
      { passive: true }
    );

    // 1. Left Drive Joystick
    if (this.drivePad && this.driveKnob) {
      const updateDrive = (e) => {
        const { nx, ny } = this._updateStick(this.drivePad, this.driveKnob, e.clientX, e.clientY);
        const dead = 0.14;
        const rawThrottle = -ny;
        const rawSteer = -nx;
        this.throttle = Math.abs(rawThrottle) < dead ? 0 : Math.sign(rawThrottle) * ((Math.abs(rawThrottle) - dead) / (1 - dead));
        this.steer = Math.abs(rawSteer) < dead ? 0 : Math.sign(rawSteer) * ((Math.abs(rawSteer) - dead) / (1 - dead));
      };

      this.drivePad.addEventListener('pointerdown', (e) => {
        if (this.drivePointerId !== null) return;
        e.preventDefault();
        e.stopPropagation();
        this.enableTouchUI();
        this.drivePointerId = e.pointerId;
        this.drivePad.setPointerCapture?.(e.pointerId);
        this.drivePad.classList.add('engaged');
        updateDrive(e);
      });

      this.drivePad.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.drivePointerId) return;
        e.preventDefault();
        updateDrive(e);
      });

      const endDrive = (e) => {
        if (e.pointerId !== this.drivePointerId) return;
        this.drivePointerId = null;
        this.throttle = 0;
        this.steer = 0;
        this.driveKnob.style.transform = 'translate(-50%, -50%)';
        this.drivePad.classList.remove('engaged');
      };
      this.drivePad.addEventListener('pointerup', endDrive);
      this.drivePad.addEventListener('pointercancel', endDrive);
    }

    // 2. Right 360° Turret Aim Joystick
    if (this.aimPad && this.aimKnob) {
      const updateAim = (e) => {
        const { nx, ny, mag } = this._updateStick(this.aimPad, this.aimKnob, e.clientX, e.clientY);
        if (mag > 0.16) {
          this.aimActive = true;
          this.aimMagnitude = mag;
          // Camera sits at +Z looking toward -Z: screen right = +X, screen down = +Z -> atan2(nx, ny)
          this.aimWorldYaw = Math.atan2(nx, ny);
        }
      };

      this.aimPad.addEventListener('pointerdown', (e) => {
        if (this.aimPointerId !== null) return;
        e.preventDefault();
        e.stopPropagation();
        this.enableTouchUI();
        this.aimPointerId = e.pointerId;
        this.aimPad.setPointerCapture?.(e.pointerId);
        this.aimPad.classList.add('engaged');
        updateAim(e);
      });

      this.aimPad.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.aimPointerId) return;
        e.preventDefault();
        updateAim(e);
      });

      const endAim = (e) => {
        if (e.pointerId !== this.aimPointerId) return;
        this.aimPointerId = null;
        this.aimKnob.style.transform = 'translate(-50%, -50%)';
        this.aimPad.classList.remove('engaged');
        // Keep `aimWorldYaw` locked at last aimed heading so tapping FIRE shoots right where you aimed!
      };
      this.aimPad.addEventListener('pointerup', endAim);
      this.aimPad.addEventListener('pointercancel', endAim);
    }

    // 3. Dedicated Tactile 152mm FIRE Button
    if (this.fireBtn) {
      this.fireBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.enableTouchUI();
        this.firePointerId = e.pointerId;
        this.fireHeld = true;
        this.fireBtn.setPointerCapture?.(e.pointerId);
        this.fireBtn.classList.add('pressed');
        this.onFirePress();
        if (navigator.vibrate) {
          try { navigator.vibrate(22); } catch (_) {}
        }
      });

      const endFire = (e) => {
        if (e.pointerId !== this.firePointerId) return;
        this.firePointerId = null;
        this.fireHeld = false;
        this.fireBtn.classList.remove('pressed');
      };
      this.fireBtn.addEventListener('pointerup', endFire);
      this.fireBtn.addEventListener('pointercancel', endFire);
    }

    // 4. Center Turret Button (like pressing R on PC)
    if (this.centerBtn) {
      this.centerBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.enableTouchUI();
        this.aimActive = false;
        this.onCenterTurret();
      });
    }

    // 5. Optional WoT Blitz-style canvas slide-aim (touch-dragging open battlefield aims WITHOUT firing!)
    const canvas = document.getElementById('game-canvas');
    if (canvas) {
      canvas.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        if (this.canvasAimPointerId !== null) return;
        e.preventDefault();
        this.enableTouchUI();
        this.canvasAimPointerId = e.pointerId;
        this.onCanvasTouchAim(e.clientX, e.clientY);
      });

      canvas.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'touch' || e.pointerId !== this.canvasAimPointerId) return;
        e.preventDefault();
        this.onCanvasTouchAim(e.clientX, e.clientY);
      });

      const endCanvasAim = (e) => {
        if (e.pointerId !== this.canvasAimPointerId) return;
        this.canvasAimPointerId = null;
      };
      canvas.addEventListener('pointerup', endCanvasAim);
      canvas.addEventListener('pointercancel', endCanvasAim);
    }
  }

  /**
   * Syncs the FIRE button's live circular reload ring & ready glow.
   */
  updateReloadUI(reloadRatio, hasSuperHe = false) {
    if (!this.active || !this.fireBtn) return;
    const clamped = Math.max(0, Math.min(1, reloadRatio));
    const ready = clamped >= 0.999;
    this.fireBtn.classList.toggle('ready', ready);
    this.fireBtn.classList.toggle('super-he', hasSuperHe);
    if (this.fireRing) {
      this.fireRing.style.strokeDashoffset = `${this._ringCircumference * (1 - clamped)}`;
    }
    if (this.fireStatus) {
      this.fireStatus.textContent = ready ? (hasSuperHe ? 'SUPER!' : 'FIRE') : `${Math.round(clamped * 100)}%`;
    }
  }
}
