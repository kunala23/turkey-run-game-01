// Gobble Dash — the turkey itself: where it is, how it moves, and the little
// animation state (run cycle, wing flap, squash on landing) the renderer reads.
import { RUN, TURKEY, VIEW } from './config.js';

export const POSE = { RUN: 'run', JUMP: 'jump', FALL: 'fall', HIDE: 'hide', STUMBLE: 'stumble', CAUGHT: 'caught', FREE: 'free' };

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = TURKEY.x;
    this.y = VIEW.groundY - TURKEY.height;
    this.width = TURKEY.width;
    this.height = TURKEY.height;
    this.vy = 0;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.pose = POSE.RUN;
    this.runPhase = 0; // 0..1, the legs' cycle while running
    this.wingPhase = 0; // flap while airborne
    this.squash = 0; // 0..1, landing squash that eases back to 0
    this.hideTimer = 0; // >0 while tucked inside a haystack
    this.stumbleTimer = 0;
    this.invulnerableTimer = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.hidden = false; // truly concealed: inside a haystack right now
  }

  get bottom() { return this.y + this.height; }
  get centreX() { return this.x + this.width / 2; }

  tryJump(sound) {
    if (this.stumbleTimer > 0 || this.hideTimer > 0) return false;
    if (this.onGround) {
      this.vy = RUN.jumpVelocity;
      this.onGround = false;
      this.jumpsUsed = 1;
      this.pose = POSE.JUMP;
      if (sound) sound.jump();
      return true;
    }
    if (this.jumpsUsed < 2) {
      this.vy = RUN.doubleJumpVelocity;
      this.jumpsUsed = 2;
      this.pose = POSE.JUMP;
      if (sound) sound.doubleJump();
      return true;
    }
    return false;
  }

  tryDash(sound) {
    if (this.dashCooldown > 0 || this.stumbleTimer > 0 || this.hideTimer > 0) return false;
    this.dashTimer = RUN.dashSeconds;
    this.dashCooldown = RUN.dashCooldownSeconds;
    if (sound) sound.dash();
    return true;
  }

  /** Duck into a haystack the turkey is overlapping; returns true if it hid. */
  tryHide(nearHaystack, sound) {
    if (!nearHaystack || !this.onGround || this.stumbleTimer > 0) return false;
    this.hideTimer = RUN.hideSeconds;
    this.pose = POSE.HIDE;
    this.hidden = true;
    if (sound) sound.hide();
    return true;
  }

  stumble() {
    this.stumbleTimer = RUN.stumbleSeconds;
    this.invulnerableTimer = RUN.invulnerableSeconds;
    this.pose = POSE.STUMBLE;
    this.vy = Math.min(this.vy, -260); // a small hop backwards off the hit
    this.onGround = false;
  }

  update(dt, speed) {
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.hideTimer > 0) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) {
        this.hidden = false;
        this.pose = POSE.RUN;
      }
      return; // tucked away: no gravity, no running
    }
    if (this.pose === POSE.STUMBLE && this.stumbleTimer <= 0) this.pose = this.onGround ? POSE.RUN : POSE.FALL;

    this.vy += RUN.gravity * dt;
    this.y += this.vy * dt;
    const floor = VIEW.groundY - this.height;
    if (this.y >= floor) {
      if (!this.onGround && this.vy > 500) this.squash = 1; // hard landing
      this.y = floor;
      this.vy = 0;
      this.onGround = true;
      this.jumpsUsed = 0;
      if (this.pose === POSE.JUMP || this.pose === POSE.FALL) this.pose = POSE.RUN;
    } else if (this.vy > 0 && this.pose === POSE.JUMP) {
      this.pose = POSE.FALL;
    }

    if (this.onGround && this.pose === POSE.RUN) {
      this.runPhase = (this.runPhase + (dt * speed) / 90) % 1;
    }
    if (!this.onGround) this.wingPhase += dt * 14;
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 5);
  }
}
