// Gobble Dash — the world: the scrolling farmyard, barn and kitchen, the
// hazards in it (fences, rolling pumpkins, falling carving knives, hot ovens),
// the haystacks to hide in, the corn and feathers to grab, and every rule
// that turns a run into a score, a stumble or an escape.
import { ESCAPE_METRE, RUN, SCORE_CORN, SCORE_FEATHER, SCORE_PIE, SCORE_PER_METRE, SPAWN, STAGES, TURKEY, VIEW } from './config.js';
import { chance, makeRandom, pick, range, rangeInt } from './random.js';

export const OBSTACLE = { FENCE: 'fence', PUMPKIN: 'pumpkin', KNIFE: 'knife', OVEN: 'oven', HAYSTACK: 'haystack' };
export const PICKUP = { CORN: 'corn', FEATHER: 'feather', PIE: 'pie' };

function stageFor(metres) {
  let current = STAGES[0];
  for (const stage of STAGES) if (metres >= stage.fromMetre) current = stage;
  return current;
}

function obstacleHeight(kind) {
  if (kind === OBSTACLE.FENCE) return 66;
  if (kind === OBSTACLE.KNIFE) return 74;
  if (kind === OBSTACLE.OVEN) return 78;
  if (kind === OBSTACLE.HAYSTACK) return 80;
  return 52; // pumpkin
}

function obstacleWidth(kind) {
  if (kind === OBSTACLE.OVEN) return 100;
  if (kind === OBSTACLE.HAYSTACK) return 116;
  if (kind === OBSTACLE.KNIFE) return 30;
  if (kind === OBSTACLE.FENCE) return 44;
  return 56; // pumpkin
}

export class World {
  constructor() {
    this.reset(1);
  }

  reset(seed) {
    this.random = makeRandom(seed);
    this.scrollX = 0; // world pixels the turkey has run past
    this.distance = 0; // metres, derived from scrollX
    this.score = 0;
    this.corn = 0;
    this.feathers = 0;
    this.nextSpawnX = SPAWN.firstObstacleAt;
    this.obstacles = []; // { kind, x, y, state, ... } in world coordinates
    this.pickups = []; // { kind, x, y, taken }
    this.stage = STAGES[0];
    this.escaped = false;
    this.time = 0;
  }

  get speed() {
    const base = RUN.baseSpeed + Math.min(RUN.topSpeed - RUN.baseSpeed, this.distance * RUN.speedGainPerMetre);
    return base;
  }

  kindsForStage() {
    if (this.distance < 500) return [OBSTACLE.FENCE, OBSTACLE.PUMPKIN];
    if (this.distance < 1000) return [OBSTACLE.FENCE, OBSTACLE.PUMPKIN, OBSTACLE.KNIFE];
    return [OBSTACLE.FENCE, OBSTACLE.PUMPKIN, OBSTACLE.KNIFE, OBSTACLE.OVEN];
  }

  spawnPattern(atX) {
    const kinds = this.kindsForStage();
    const kind = pick(this.random, kinds);
    const obstacle = {
      kind,
      x: atX,
      width: obstacleWidth(kind),
      height: obstacleHeight(kind),
      // Knives hang high above the ground until the turkey runs under them.
      y: kind === OBSTACLE.KNIFE ? 60 : VIEW.groundY - obstacleHeight(kind),
      state: kind === OBSTACLE.KNIFE ? 'hanging' : 'grounded',
      fallSpeed: 0,
      flame: this.random(),
      seed: this.random(),
    };
    this.obstacles.push(obstacle);

    // Most hazards carry a corn cob just above them, a reason to jump well.
    if (chance(this.random, SPAWN.cornChance) && kind !== OBSTACLE.HAYSTACK) {
      this.pickups.push({ kind: PICKUP.CORN, x: atX + obstacle.width / 2 - 14, y: VIEW.groundY - obstacle.height - 92, taken: false, bob: this.random() * 6 });
    }
    if (chance(this.random, SPAWN.featherChance)) {
      this.pickups.push({ kind: PICKUP.FEATHER, x: atX + 130, y: VIEW.groundY - 250, taken: false, bob: this.random() * 6 });
    }
    if (chance(this.random, SPAWN.pieChance)) {
      this.pickups.push({ kind: PICKUP.PIE, x: atX + 220, y: VIEW.groundY - 44, taken: false, bob: 0 });
    }

    // Every few slots, a haystack to duck into instead of a hazard.
    if (this.obstacles.length % SPAWN.haystackEvery === 0) {
      this.obstacles.push({
        kind: OBSTACLE.HAYSTACK, x: atX + 260, width: obstacleWidth(OBSTACLE.HAYSTACK),
        height: obstacleHeight(OBSTACLE.HAYSTACK), y: VIEW.groundY - obstacleHeight(OBSTACLE.HAYSTACK),
        state: 'grounded', fallSpeed: 0, flame: 0, seed: this.random(),
      });
    }
  }

  /** Move the world one step. Returns the events of this step for the game. */
  update(dt, turkey, farmer, sound) {
    this.time += dt;
    const events = [];
    const dashing = turkey.dashTimer > 0;
    const speed = this.speed * (dashing ? RUN.dashSpeed / this.speed : 1);
    const step = speed * dt;
    this.scrollX += step;
    this.distance = this.scrollX / RUN.pixelsPerMetre;
    this.stage = stageFor(this.distance);
    this.score = Math.floor(this.distance * SCORE_PER_METRE) + this.corn * SCORE_CORN + this.feathers * SCORE_FEATHER;

    // Spawn ahead of the screen, cull far behind it. The gap between hazards
    // grows with the run's speed, so one jump never lands on the next hazard.
    while (this.nextSpawnX < this.scrollX + VIEW.width + 500) {
      this.spawnPattern(this.nextSpawnX);
      this.nextSpawnX += this.speed * SPAWN.gapSpeedFactor + range(this.random, 0, SPAWN.gapExtraMax);
    }
    const cullX = this.scrollX - 320;
    this.obstacles = this.obstacles.filter((o) => o.x + o.width > cullX);
    this.pickups = this.pickups.filter((p) => !p.taken && p.x + 40 > cullX);

    // Knives hang until the turkey runs under them, then drop.
    for (const obstacle of this.obstacles) {
      if (obstacle.kind === OBSTACLE.KNIFE && obstacle.state === 'hanging') {
        const screenX = obstacle.x - this.scrollX;
        // Drop once the turkey is close, but land the blade ahead of it so
        // the player gets a fair chance to jump the stuck knife.
        if (screenX < turkey.x + turkey.width + 320 && screenX > turkey.x - 40) {
          obstacle.state = 'falling';
          obstacle.fallSpeed = 60;
        }
      } else if (obstacle.kind === OBSTACLE.KNIFE && obstacle.state === 'falling') {
        obstacle.fallSpeed += 2400 * dt;
        obstacle.y += obstacle.fallSpeed * dt;
        if (obstacle.y >= VIEW.groundY - obstacle.height) {
          obstacle.y = VIEW.groundY - obstacle.height;
          obstacle.state = 'grounded';
        }
      } else if (obstacle.kind === OBSTACLE.OVEN) {
        obstacle.flame = (obstacle.flame + dt * 0.9) % 1; // the fire breathes
      } else if (obstacle.kind === OBSTACLE.PUMPKIN) {
        obstacle.x -= 90 * dt; // pumpkins roll back toward the turkey
      }
    }

    // Pickups: a small forgiveness box, and feathers need a good jump.
    const turkeyBox = { left: turkey.x + 10, right: turkey.x + turkey.width - 10, top: turkey.y + 6, bottom: turkey.bottom - 4 };
    for (const pickup of this.pickups) {
      const screenX = pickup.x - this.scrollX;
      const box = { left: screenX, right: screenX + 28, top: pickup.y, bottom: pickup.y + 28 };
      if (box.right > turkeyBox.left && box.left < turkeyBox.right && box.bottom > turkeyBox.top && box.top < turkeyBox.bottom && !turkey.hidden) {
        pickup.taken = true;
        if (pickup.kind === PICKUP.CORN) { this.corn += 1; farmer.fallBehind(TURKEY.gapPerCorn); events.push({ type: 'corn' }); if (sound) sound.corn(); }
        if (pickup.kind === PICKUP.FEATHER) { this.feathers += 1; farmer.fallBehind(TURKEY.gapPerFeather); events.push({ type: 'feather' }); if (sound) sound.feather(); }
        if (pickup.kind === PICKUP.PIE) { events.push({ type: 'pie' }); if (sound) sound.feather(); }
      }
    }

    // Hazards: the turkey's box is shrunk a little, so near-misses feel fair.
    if (!turkey.hidden && turkey.invulnerableTimer <= 0 && turkey.stumbleTimer <= 0) {
      for (const obstacle of this.obstacles) {
        if (obstacle.kind === OBSTACLE.HAYSTACK) continue;
        const screenX = obstacle.x - this.scrollX;
        let height = obstacle.height;
        // A falling knife is dangerous exactly where its blade is right now.
        let top = VIEW.groundY - height;
        if (obstacle.kind === OBSTACLE.KNIFE) {
          if (obstacle.state === 'hanging') continue; // still up in the air
          top = obstacle.y;
        }
        if (obstacle.kind === OBSTACLE.OVEN) height += Math.sin(obstacle.flame * Math.PI * 2) > 0.2 ? 20 : 0;
        const box = { left: screenX + 6, right: screenX + obstacle.width - 6, top, bottom: top + height };
        if (box.right > turkeyBox.left && box.left < turkeyBox.right && box.bottom > turkeyBox.top && box.top < turkeyBox.bottom) {
          events.push({ type: 'hit', kind: obstacle.kind });
          break;
        }
      }
    }

    if (this.distance >= ESCAPE_METRE && !this.escaped) {
      this.escaped = true;
      events.push({ type: 'escaped' });
    }
    return events;
  }

  /** The haystack the turkey is standing in, if any. */
  haystackUnder(turkey) {
    for (const obstacle of this.obstacles) {
      if (obstacle.kind !== OBSTACLE.HAYSTACK) continue;
      const screenX = obstacle.x - this.scrollX;
      if (screenX < turkey.centreX && screenX + obstacle.width > turkey.centreX) return obstacle;
    }
    return null;
  }

  /** Screen-space rectangles for the renderer (world x minus scroll). */
  visibleObstacles() {
    return this.obstacles
      .filter((o) => o.x - this.scrollX > -200 && o.x - this.scrollX < VIEW.width + 200)
      .map((o) => ({ ...o, screenX: o.x - this.scrollX }));
  }

  visiblePickups() {
    return this.pickups
      .filter((p) => p.x - this.scrollX > -60 && p.x - this.scrollX < VIEW.width + 60)
      .map((p) => ({ ...p, screenX: p.x - this.scrollX }));
  }
}
