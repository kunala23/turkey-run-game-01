// Gobble Dash — the game itself: the screens (title, play, paused, caught,
// escaped), the frame loop, and the rules that bind the turkey, the farmer
// and the world together. Open game/index.html in a desktop browser and it
// plays with no network request. Add ?shot=start|play|kitchen|end&seed=N to
// stage one deterministic frame for a screenshot instead.
import { ESCAPE_METRE, RUN, TURKEY } from './config.js';
import { SoundBank } from './audio.js';
import { Farmer } from './farmer.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';
import { Turkey } from './turkey.js';
import { World } from './world.js';

export const SCREEN = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', CAUGHT: 'caught', ESCAPED: 'escaped' };

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World();
    this.screen = SCREEN.TITLE;
    this.lives = TURKEY.startLives;
    this.best = 0;
    this.time = 0;
    this.seed = (Date.now() % 2147483647) || 7;
    this.staged = false; // true while a ?shot= frame is held for capture
    this.demo = false; // true while the title backdrop runs: hits cost nothing
    this.lastTimestamp = 0;
    this.showTitle(this.seed);
  }

  showTitle(seed) {
    this.world.reset(seed);
    this.turkey.reset();
    this.farmer.reset();
    this.lives = TURKEY.startLives;
    this.screen = SCREEN.TITLE;
  }

  resetRun(seed) {
    this.seed = seed;
    this.world.reset(seed);
    this.turkey.reset();
    this.farmer.reset();
    this.lives = TURKEY.startLives;
    this.screen = SCREEN.PLAY;
    this.time = 0;
  }

  startRun() {
    this.sound.unlock();
    this.sound.gobble();
    this.sound.startMusic();
    this.resetRun((Date.now() % 2147483647) || 7);
  }

  /** One fixed step of the run, driven by the autopilot or the player. */
  step(dt, actions) {
    if (this.screen !== SCREEN.PLAY) return;
    this.time += dt;
    const turkey = this.turkey;
    if (actions.jump) turkey.tryJump(this.sound);
    if (actions.dash && turkey.tryDash(this.sound)) this.farmer.fallBehind(TURKEY.gapPerDash);
    if (actions.hide) turkey.tryHide(this.world.haystackUnder(turkey), this.sound);

    turkey.update(dt, this.world.speed);
    const events = this.world.update(dt, turkey, this.farmer, this.sound);
    this.farmer.update(dt, turkey.hidden);

    for (const event of events) {
      if (event.type === 'hit') {
        if (this.demo) continue; // title backdrop: stumble visually, lose nothing
        this.lives -= 1;
        turkey.stumble();
        this.farmer.closeIn(TURKEY.gapPerStumble);
        this.renderer.flash = 1;
        this.renderer.shake = 10;
        this.sound.hit();
      } else if (event.type === 'pie') {
        this.lives = Math.min(TURKEY.startLives, this.lives + 1);
      } else if (event.type === 'escaped') {
        this.finishRun(SCREEN.ESCAPED);
      }
    }
    if (this.demo) return;
    if (this.lives <= 0 && this.screen === SCREEN.PLAY) this.finishRun(SCREEN.CAUGHT);
    else if (this.farmer.caught && this.screen === SCREEN.PLAY) this.finishRun(SCREEN.CAUGHT);
  }

  finishRun(screen) {
    this.screen = screen;
    this.turkey.pose = screen === SCREEN.ESCAPED ? 'free' : 'caught';
    this.best = Math.max(this.best, this.world.score);
    this.sound.stopMusic();
    if (screen === SCREEN.ESCAPED) this.sound.escaped();
    else this.sound.caught();
  }

  /** Read the live controls and advance one frame. */
  frame(dt) {
    const input = this.input;
    if (input.mutePressed) this.sound.toggleMute();
    if (this.screen === SCREEN.TITLE) {
      if (input.startPressed) this.startRun();
    } else if (this.screen === SCREEN.PLAY) {
      if (input.pausePressed) {
        this.screen = SCREEN.PAUSED;
      } else {
        this.step(dt, {
          jump: input.jumpPressed,
          dash: input.dashPressed,
          hide: input.hideHeld && this.world.haystackUnder(this.turkey) !== null,
        });
      }
    } else if (this.screen === SCREEN.PAUSED) {
      if (input.pausePressed || input.startPressed) this.screen = SCREEN.PLAY;
    } else if (this.screen === SCREEN.CAUGHT || this.screen === SCREEN.ESCAPED) {
      if (input.restartPressed || input.pressed.has('Enter')) this.startRun();
    }
    this.time += this.screen === SCREEN.PLAY ? 0 : dt;
    input.consume();
  }

  draw() {
    this.renderer.draw({
      screen: this.screen,
      world: this.world,
      turkey: this.turkey,
      farmer: this.farmer,
      lives: this.lives,
      best: this.best,
      time: this.time,
    });
  }

  loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - this.lastTimestamp) / 1000 || 0.016);
    this.lastTimestamp = timestamp;
    if (!this.staged) this.frame(dt);
    this.draw();
    window.requestAnimationFrame((t) => this.loop(t));
  }

  /** Stage a screenshot scene (?shot=) and hold that exact frame. */
  stageFromQuery() {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (!shot) return false;
    const seed = Number(params.get('seed') || 7);
    stageShot(shot, this, seed);
    this.staged = true;
    this.draw();
    window.__shotReady = true;
    return true;
  }

  start() {
    if (this.stageFromQuery()) return; // screenshot mode: one frame, held
    window.requestAnimationFrame((t) => {
      this.lastTimestamp = t;
      this.loop(t);
    });
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
// A handle for play-testing and for the screenshot tool to read the state.
window.__gobble = game;
game.start();
