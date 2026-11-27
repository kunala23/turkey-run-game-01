// Gobble Dash — everything you see, drawn with the canvas 2D API: the
// autumn farmyard, barn and kitchen scrolling past, the turkey and the
// farmer, the hazards, the pickups, the HUD and the title and end screens.
// No images, no fonts from the network; every shape is drawn in code.
import { ESCAPE_METRE, TURKEY, VIEW } from './config.js';
import { OBSTACLE, PICKUP } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.flash = 0; // red hit flash, 0..1, set by the game
    this.shake = 0; // screen shake after a hit, in pixels
  }

  draw(state) {
    const { ctx } = this;
    ctx.save();
    if (this.shake > 0.3) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    this.drawBackground(state);
    this.drawGround(state);
    if (state.screen === 'title') this.drawTitle(state);
    else {
      this.drawPickups(state);
      this.drawObstacles(state);
      this.drawFarmer(state);
      this.drawTurkey(state);
      this.drawHud(state);
      if (state.screen === 'caught') this.drawCaught(state);
      if (state.screen === 'escaped') this.drawEscaped(state);
      if (state.screen === 'paused') this.drawPaused(state);
    }
    ctx.restore();
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(200, 30, 20, ${this.flash * 0.35})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      this.flash = Math.max(0, this.flash - 0.03);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);
  }

  drawBackground(state) {
    const { ctx } = this;
    const stage = state.world.stage;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.groundY + 2);

    // The kitchen is indoors: no sun, clouds or hills — the dressing below
    // paints its tiled wall instead. Everywhere else, an autumn sky.
    const indoors = stage.name === 'Kitchen';
    if (!indoors) {
      // Low autumn sun.
      ctx.fillStyle = '#fff3c4';
      ellipse(ctx, 1080, 110, 54, 54);
      ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
      ellipse(ctx, 1080, 110, 78, 78);

      // Drifting clouds, two parallax layers.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      const scroll = state.world.scrollX;
      for (let i = 0; i < 5; i += 1) {
        const cx = ((i * 317 - scroll * 0.12) % 1500 + 1500) % 1500 - 110;
        const cy = 60 + (i % 3) * 52;
        ellipse(ctx, cx, cy, 62, 20);
        ellipse(ctx, cx + 44, cy + 8, 46, 16);
        ellipse(ctx, cx - 44, cy + 8, 40, 14);
      }

      // Rolling hills, a slower layer.
      ctx.fillStyle = stage.hill;
      ctx.beginPath();
      ctx.moveTo(0, VIEW.groundY);
      for (let x = 0; x <= VIEW.width; x += 40) {
        const hillX = x + scroll * 0.25;
        ctx.lineTo(x, VIEW.groundY - 70 - Math.sin(hillX * 0.006) * 42 - Math.sin(hillX * 0.013) * 18);
      }
      ctx.lineTo(VIEW.width, VIEW.groundY);
      ctx.closePath();
      ctx.fill();
    }

    this.drawStageDressing(state, state.world.scrollX);
  }

  drawStageDressing(state, scroll) {
    const { ctx } = this;
    const name = state.world.stage.name;
    ctx.save();
    if (name === 'Farmyard') {
      // A red barn and a fence line in the distance.
      const barnX = 900 - ((scroll * 0.4) % 1600);
      ctx.fillStyle = '#a63d2f';
      ctx.fillRect(barnX, VIEW.groundY - 190, 220, 130);
      ctx.fillStyle = '#7e2d22';
      ctx.beginPath();
      ctx.moveTo(barnX - 14, VIEW.groundY - 190);
      ctx.lineTo(barnX + 110, VIEW.groundY - 258);
      ctx.lineTo(barnX + 234, VIEW.groundY - 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4e3c2';
      ctx.fillRect(barnX + 86, VIEW.groundY - 120, 48, 60);
      ctx.fillStyle = '#8a5a2b';
      for (let i = 0; i < 9; i += 1) {
        const fx = ((i * 160 - scroll * 0.55) % 1500 + 1500) % 1500 - 40;
        ctx.fillRect(fx, VIEW.groundY - 66, 8, 66);
      }
      ctx.fillRect(0, VIEW.groundY - 66, VIEW.width, 6);
      ctx.fillRect(0, VIEW.groundY - 40, VIEW.width, 6);
    } else if (name === 'Barn') {
      // Wooden planks and hanging lanterns inside the barn.
      ctx.fillStyle = 'rgba(90, 50, 20, 0.25)';
      for (let x = 0; x < VIEW.width; x += 96) ctx.fillRect(x, 0, 4, VIEW.groundY);
      ctx.fillStyle = '#ffca6a';
      for (let i = 0; i < 4; i += 1) {
        const lx = ((i * 360 - scroll * 0.3) % 1400 + 1400) % 1400 - 60;
        ellipse(ctx, lx, 120, 16, 22);
        ctx.fillStyle = '#fff2b0';
        ellipse(ctx, lx, 122, 8, 11);
        ctx.fillStyle = '#ffca6a';
      }
    } else if (name === 'Kitchen') {
      // Chequered tiles wall to wall, a window, hanging pots.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      for (let row = 0; row < 8; row += 1) {
        for (let col = 0; col < 16; col += 1) {
          if ((row + col) % 2 === 0) ctx.fillRect(col * 84, row * 84, 84, 84);
        }
      }
      ctx.fillStyle = '#7fb3d5';
      ctx.fillRect(180, 90, 190, 150);
      ctx.fillStyle = '#eaf4fb';
      ctx.fillRect(196, 106, 158, 118);
      ctx.fillStyle = '#3d3d3d';
      for (let i = 0; i < 3; i += 1) {
        const px = 760 + i * 130;
        ellipse(ctx, px, 150, 34, 26);
        ctx.fillRect(px - 3, 96, 6, 34);
      }
    } else {
      // Forest gate: pine trees and the wooden arch the turkey runs for.
      ctx.fillStyle = '#2f5d2a';
      for (let i = 0; i < 8; i += 1) {
        const tx = ((i * 190 - scroll * 0.5) % 1500 + 1500) % 1500 - 60;
        ctx.beginPath();
        ctx.moveTo(tx, VIEW.groundY - 230);
        ctx.lineTo(tx - 52, VIEW.groundY - 60);
        ctx.lineTo(tx + 52, VIEW.groundY - 60);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#6e4423';
      ctx.fillRect(1050, VIEW.groundY - 240, 26, 240);
      ctx.fillRect(1180, VIEW.groundY - 240, 26, 240);
      ctx.fillRect(1040, VIEW.groundY - 252, 176, 26);
    }
    ctx.restore();
  }

  drawGround(state) {
    const { ctx } = this;
    const stage = state.world.stage;
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, VIEW.groundY, VIEW.width, 5);
    // Scattered leaves and pebbles rushing past.
    const scroll = state.world.scrollX;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 22; i += 1) {
      const lx = ((i * 173 - scroll) % 1400 + 1400) % 1400 - 60;
      const ly = VIEW.groundY + 18 + ((i * 47) % 76);
      ellipse(ctx, lx, ly, 7, 3);
    }
    if (state.world.distance < 1000) {
      ctx.fillStyle = '#e8a13c';
      for (let i = 0; i < 8; i += 1) {
        const lx = ((i * 251 - scroll * 0.9) % 1400 + 1400) % 1400 - 60;
        ctx.save();
        ctx.translate(lx, VIEW.groundY + 60);
        ctx.rotate(0.5);
        ellipse(ctx, 0, 0, 12, 5);
        ctx.restore();
      }
    }
  }

  drawTurkey(state) {
    const { ctx } = this;
    const t = state.turkey;
    if (t.hidden) return; // tucked inside the haystack: only the stack shows
    const squashY = 1 - t.squash * 0.18;
    const squashX = 1 + t.squash * 0.14;
    const blink = (state.time % 3.7) < 0.12;
    const bob = t.pose === 'run' ? Math.sin(t.runPhase * Math.PI * 2) * 3 : 0;
    ctx.save();
    ctx.translate(t.centreX, t.bottom);
    ctx.scale(squashX, squashY);
    if (t.invulnerableTimer > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;

    const legSwing = t.pose === 'run' ? Math.sin(t.runPhase * Math.PI * 2) * 14 : 0;
    // Legs.
    ctx.strokeStyle = '#e08a3c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Tail fan.
    ctx.fillStyle = '#7a4a21';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(-6, -34);
      ctx.rotate(i * 0.34 + (t.pose === 'jump' || t.pose === 'fall' ? -0.25 : 0));
      ellipse(ctx, 0, -26, 9, 26);
      ctx.restore();
    }
    ctx.fillStyle = '#a8652f';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(-6, -34);
      ctx.rotate(i * 0.34 + (t.pose === 'jump' || t.pose === 'fall' ? -0.25 : 0));
      ellipse(ctx, 0, -30, 5, 18);
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = '#8d5a2b';
    ellipse(ctx, 0, -34, 30, 26);
    ctx.fillStyle = '#a9743f';
    ellipse(ctx, 4, -30, 22, 18);

    // Wing, flapping hard while airborne.
    const flap = (t.pose === 'jump' || t.pose === 'fall') ? Math.sin(t.wingPhase) * 0.9 : Math.sin(t.runPhase * Math.PI * 2) * 0.18;
    ctx.save();
    ctx.translate(-2, -36);
    ctx.rotate(-0.5 - flap);
    ctx.fillStyle = '#6e4423';
    ellipse(ctx, -14, 0, 20, 10);
    ctx.restore();

    // Head, beak, wattle and eye.
    ctx.fillStyle = '#8d5a2b';
    ellipse(ctx, 24, -58, 15, 14);
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(36, -62);
    ctx.lineTo(52, -57);
    ctx.lineTo(36, -52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9382b';
    ellipse(ctx, 34, -48, 5, 8);
    if (!blink) {
      ctx.fillStyle = '#1c1c1c';
      ellipse(ctx, 28, -62, 3.4, 4.4);
      ctx.fillStyle = '#fff';
      ellipse(ctx, 29, -63.5, 1.2, 1.4);
    } else {
      ctx.strokeStyle = '#1c1c1c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, -62);
      ctx.lineTo(32, -62);
      ctx.stroke();
    }
    // Panic sweat when the farmer is close.
    if (state.farmer.gap < 70) {
      ctx.fillStyle = '#bfe6ff';
      ellipse(ctx, 14, -72, 4, 6);
      ellipse(ctx, 6, -76, 3, 5);
    }
    void bob;
    ctx.restore();
  }

  drawFarmer(state) {
    const { ctx } = this;
    const f = state.farmer;
    if (f.x < -120) return; // off screen to the left: still chasing, just unseen
    const x = f.x;
    const y = f.y;
    const step = Math.sin(f.walkPhase) * 10;
    ctx.save();
    ctx.translate(x + 32, y + 118);
    // Legs, mid-stride.
    ctx.strokeStyle = '#3d4a6b';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -52);
    ctx.lineTo(-8 + step, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - step, 0);
    ctx.stroke();
    // Overalls and plaid shirt.
    ctx.fillStyle = '#c94f3d';
    roundRect(ctx, -24, -108, 48, 58, 8);
    ctx.fill();
    ctx.fillStyle = '#3d4a6b';
    ctx.fillRect(-20, -72, 40, 26);
    ctx.fillStyle = '#2c3550';
    ctx.fillRect(-20, -72, 8, 26);
    ctx.fillRect(12, -72, 8, 26);
    // Arms reaching forward, further when he lunges.
    const reach = 14 + f.lunge * 22;
    ctx.strokeStyle = '#c94f3d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, -96);
    ctx.lineTo(14 + reach, -84 + Math.sin(f.walkPhase) * 3);
    ctx.moveTo(14, -88);
    ctx.lineTo(14 + reach - 4, -72 + Math.sin(f.walkPhase) * 3);
    ctx.stroke();
    // Head, beard, straw hat.
    ctx.fillStyle = '#f2c79b';
    ellipse(ctx, 0, -122, 15, 15);
    ctx.fillStyle = '#e8e0cc';
    ellipse(ctx, 0, -110, 12, 8);
    ctx.fillStyle = '#e8c85a';
    ellipse(ctx, 0, -134, 30, 8);
    ctx.fillRect(-14, -152, 28, 20);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-14, -136, 28, 5);
    // Eyes: narrow when searching, wide when closing in.
    ctx.fillStyle = '#1c1c1c';
    if (f.searching) {
      ctx.fillRect(-10, -126, 7, 2);
      ctx.fillRect(3, -126, 7, 2);
    } else {
      ellipse(ctx, -7, -124, 2.4, 3.2);
      ellipse(ctx, 7, -124, 2.4, 3.2);
    }
    if (f.searching) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('?', 34, -128);
    }
    ctx.restore();
  }

  drawObstacles(state) {
    const { ctx } = this;
    for (const o of state.world.visibleObstacles()) {
      const x = o.screenX;
      const ground = VIEW.groundY;
      if (o.kind === OBSTACLE.FENCE) {
        ctx.fillStyle = '#7a4a21';
        ctx.fillRect(x, ground - 66, 8, 66);
        ctx.fillRect(x + 36, ground - 66, 8, 66);
        ctx.fillStyle = '#9c6a35';
        ctx.fillRect(x - 6, ground - 60, 56, 9);
        ctx.fillRect(x - 6, ground - 34, 56, 9);
      } else if (o.kind === OBSTACLE.PUMPKIN) {
        ctx.save();
        ctx.translate(x + 28, ground - 26);
        ctx.rotate(o.seed * 6 + state.time * 2);
        ctx.fillStyle = '#e87722';
        ellipse(ctx, 0, 0, 28, 24);
        ctx.strokeStyle = '#c85a12';
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.ellipse(0, 0, 12 + Math.abs(i) * 8, 24, 0, -1.2, 1.2);
          ctx.stroke();
        }
        ctx.fillStyle = '#5d7a2a';
        ctx.fillRect(-3, -30, 6, 10);
        ctx.restore();
      } else if (o.kind === OBSTACLE.KNIFE) {
        if (o.state === 'hanging') {
          ctx.strokeStyle = '#d8cdb8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 15, 0);
          ctx.lineTo(x + 15, o.y);
          ctx.stroke();
        }
        ctx.save();
        ctx.translate(x + 15, o.y + 37);
        ctx.rotate(o.state === 'hanging' ? 0.12 : 0.5);
        ctx.fillStyle = '#c8ccd4';
        ctx.beginPath();
        ctx.moveTo(-8, -34);
        ctx.lineTo(8, -34);
        ctx.lineTo(2, 18);
        ctx.lineTo(-2, 18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#4a2c14';
        roundRect(ctx, -7, 16, 14, 20, 4);
        ctx.fill();
        ctx.restore();
        if (o.state === 'falling') {
          ctx.fillStyle = 'rgba(255, 80, 40, 0.8)';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText('!', x + 8, o.y - 12);
        }
      } else if (o.kind === OBSTACLE.OVEN) {
        const flameHigh = Math.sin(o.flame * Math.PI * 2) > 0.2;
        ctx.fillStyle = '#3d3d3d';
        roundRect(ctx, x, ground - 78, 100, 78, 10);
        ctx.fill();
        ctx.fillStyle = '#565656';
        roundRect(ctx, x + 8, ground - 68, 84, 48, 6);
        ctx.fill();
        ctx.fillStyle = flameHigh ? '#ff9d00' : '#7a3b12';
        roundRect(ctx, x + 18, ground - 56, 64, 30, 4);
        ctx.fill();
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(x + 18, ground - 56, 64, 5);
        // Flame jets on top.
        if (flameHigh) {
          ctx.fillStyle = '#ff6a00';
          for (let i = 0; i < 3; i += 1) {
            const fx = x + 20 + i * 30;
            ctx.beginPath();
            ctx.moveTo(fx, ground - 78);
            ctx.quadraticCurveTo(fx + 7, ground - 128, fx + 14, ground - 78);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = '#ffd23f';
          for (let i = 0; i < 3; i += 1) {
            const fx = x + 25 + i * 30;
            ctx.beginPath();
            ctx.moveTo(fx, ground - 78);
            ctx.quadraticCurveTo(fx + 4, ground - 112, fx + 9, ground - 78);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 15px sans-serif';
        // Only label the oven when it fits on screen whole.
        if (x > 8 && x + 100 < VIEW.width) ctx.fillText('OVEN', x + 30, ground - 84);
      } else if (o.kind === OBSTACLE.HAYSTACK) {
        ctx.fillStyle = '#d9a441';
        ctx.beginPath();
        ctx.moveTo(x, ground);
        ctx.quadraticCurveTo(x + 20, ground - 96, x + 58, ground - 80);
        ctx.quadraticCurveTo(x + 96, ground - 96, x + 116, ground);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#b9832e';
        ctx.lineWidth = 3;
        for (let i = 0; i < 7; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + 12 + i * 14, ground - 12 - (i % 3) * 18);
          ctx.lineTo(x + 20 + i * 14, ground - 34 - (i % 3) * 18);
          ctx.stroke();
        }
        if (state.turkey.hidden) {
          ctx.fillStyle = 'rgba(217, 164, 65, 0.9)';
          ellipse(ctx, x + 58, ground - 84, 26, 10);
        }
      }
    }
  }

  drawPickups(state) {
    const { ctx } = this;
    for (const p of state.world.visiblePickups()) {
      const bobY = Math.sin(state.time * 4 + p.bob) * 5;
      const x = p.screenX;
      const y = p.y + bobY;
      if (p.kind === PICKUP.CORN) {
        ctx.fillStyle = '#f7c948';
        ellipse(ctx, x + 14, y + 14, 12, 15);
        ctx.strokeStyle = '#d9a41f';
        ctx.lineWidth = 2;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + 14 + i * 6, y + 2);
          ctx.lineTo(x + 14 + i * 6, y + 26);
          ctx.stroke();
        }
        ctx.fillStyle = '#5d8a2a';
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 26);
        ctx.lineTo(x + 14, y + 34);
        ctx.lineTo(x + 26, y + 26);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === PICKUP.FEATHER) {
        ctx.save();
        ctx.translate(x + 14, y + 14);
        ctx.rotate(-0.5 + Math.sin(state.time * 3) * 0.15);
        ctx.fillStyle = 'rgba(255, 210, 63, 0.35)';
        ellipse(ctx, 0, 0, 24, 24);
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.quadraticCurveTo(14, -4, 0, 20);
        ctx.quadraticCurveTo(-14, -4, 0, -18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(0, 20);
        ctx.stroke();
        ctx.restore();
      } else {
        // Pie slice: a wedge with steam, worth a life.
        ctx.fillStyle = '#e8b04b';
        ctx.beginPath();
        ctx.moveTo(x, y + 26);
        ctx.lineTo(x + 28, y + 26);
        ctx.lineTo(x + 28, y + 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 22);
        ctx.lineTo(x + 24, y + 22);
        ctx.lineTo(x + 24, y + 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 8, y - 2 - Math.sin(state.time * 5) * 2);
        ctx.quadraticCurveTo(x + 12, y - 10, x + 8, y - 14);
        ctx.moveTo(x + 18, y - 2);
        ctx.quadraticCurveTo(x + 22, y - 10, x + 18, y - 14);
        ctx.stroke();
      }
    }
  }

  drawHud(state) {
    const { ctx } = this;
    const world = state.world;
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
    roundRect(ctx, 16, 14, 1248, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(`SCORE ${world.score}`, 34, 46);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`${Math.floor(world.distance)} m / ${ESCAPE_METRE} m`, 330, 46);
    // Escape progress bar.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRect(ctx, 560, 32, 300, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#7ee081';
    roundRect(ctx, 560, 32, Math.max(8, 300 * Math.min(1, world.distance / ESCAPE_METRE)), 16, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(world.stage.name.toUpperCase(), 880, 46);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const hx = 1090 + i * 34;
      const hy = 46;
      ctx.fillStyle = i < state.lives ? '#ff4d6d' : 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 12, hy - 4, hx - 7, hy - 12, hx, hy - 4);
      ctx.bezierCurveTo(hx + 7, hy - 12, hx + 12, hy - 4, hx, hy + 8);
      ctx.fill();
    }
    // Farmer gap meter: how close he is.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('FARMER', 34, 102);
    ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
    roundRect(ctx, 110, 92, 220, 18, 9);
    ctx.fill();
    const danger = 1 - state.farmer.gap / TURKEY.maxGap;
    ctx.fillStyle = danger > 0.7 ? '#ff4d4d' : danger > 0.4 ? '#ffb84d' : '#7ee081';
    roundRect(ctx, 110, 92, Math.max(6, 220 * danger), 18, 9);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(state.farmer.searching ? 'He lost you!' : danger > 0.7 ? "He's right behind you!" : 'Keep running!', 344, 102);
    // Dash cooldown pip, on its own dark pill so it reads over sun or sky.
    ctx.fillStyle = 'rgba(20, 16, 10, 0.55)';
    roundRect(ctx, 1030, 86, 234, 30, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText('DASH [Shift]', 1050, 102);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    roundRect(ctx, 1160, 93, 90, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#6ec6ff';
    const ready = 1 - Math.max(0, state.turkey.dashCooldown) / 3;
    roundRect(ctx, 1160, 93, Math.max(6, 90 * ready), 16, 8);
    ctx.fill();
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.72)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.85)';
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 18);
    ctx.stroke();
  }

  drawTitle(state) {
    const { ctx } = this;
    // A little scene behind the panel: the turkey mid-stride, farmer behind.
    this.drawPickups(state);
    this.drawObstacles(state);
    this.drawFarmer(state);
    this.drawTurkey(state);
    this.panel(ctx, 290, 92, 700, 470);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOBBLE DASH', 640, 190);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText("The turkey's great escape", 640, 238);
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', 640, 288);
    ctx.fillText('Outrun him from the farmyard to the forest gate — 1500 m.', 640, 318);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('SPACE / CLICK — jump (twice for a double jump)', 640, 368);
    ctx.fillText('SHIFT — dash ahead   •   DOWN in a haystack — hide', 640, 398);
    ctx.fillText('Grab corn, dodge knives and ovens, mind the farmer.', 640, 428);
    if (state.best > 0) {
      ctx.fillStyle = '#7ee081';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(`Best score: ${state.best}`, 640, 468);
    }
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px sans-serif';
    const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillText('Press SPACE or CLICK to start', 640, 522);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  drawCaught(state) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(40, 0, 0, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.panel(ctx, 340, 150, 600, 380);
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAUGHT!', 640, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '24px sans-serif';
    ctx.fillText('The farmer got you — dinner is served.', 640, 292);
    ctx.fillText('So close. The forest gate was waiting.', 640, 326);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`Score ${state.world.score}   •   ${Math.floor(state.world.distance)} m`, 640, 384);
    ctx.fillText(`Best ${state.best}`, 640, 420);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px sans-serif';
    ctx.globalAlpha = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.fillText('Press R or CLICK to run again', 640, 486);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  drawEscaped(state) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 40, 10, 0.35)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.panel(ctx, 340, 150, 600, 380);
    ctx.fillStyle = '#7ee081';
    ctx.font = 'bold 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ESCAPED!', 640, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Through the forest gate — no Thanksgiving dinner today!', 640, 292);
    ctx.fillText('The turkey lives to gobble another day.', 640, 326);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(`Score ${state.world.score}   •   ${Math.floor(state.world.distance)} m`, 640, 384);
    ctx.fillText(`Corn ${state.world.corn}   •   Feathers ${state.world.feathers}`, 640, 420);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 26px sans-serif';
    ctx.globalAlpha = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.fillText('Press R or CLICK to run again', 640, 486);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  drawPaused(state) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    this.panel(ctx, 440, 250, 400, 160);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 320);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to keep running', 640, 362);
    ctx.textAlign = 'left';
  }
}
