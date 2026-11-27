// Gobble Dash — the screenshot scenes behind ?shot=start|play|kitchen|end.
// Each one plays the real rules forward from a fresh world for a fixed
// stretch, steered by a simple autopilot (jump the hazard ahead, hide when
// the farmer is breathing down the turkey's neck), so the frame is what a
// real run looks like and the same seed always gives the same frame. The
// end scene steers badly on purpose, so the farmer catches the turkey.
import { TURKEY } from './config.js';

const STEP = 1 / 60;
const START_SECONDS = 5;
const PLAY_SECONDS = 14;
const KITCHEN_METRE = 1050;
const LIMIT_SECONDS = 90;

/** The nearest hazard ahead of the turkey, in screen pixels. */
function nextHazard(game) {
  let nearest = null;
  for (const obstacle of game.world.visibleObstacles()) {
    if (obstacle.kind === 'haystack') continue;
    const ahead = obstacle.screenX + obstacle.width - game.turkey.x;
    if (ahead < -20) continue;
    if (nearest === null || obstacle.screenX < nearest.screenX) nearest = obstacle;
  }
  return nearest;
}

/**
 * Jump late, not early: a jump carries the turkey about 250 px, so starting
 * it when the hazard is ~150 px away puts the turkey over the hazard at the
 * top of the arc instead of landing on it. Wide ovens need a dash-jump:
 * the dash carries the turkey over the whole oven in one long leap.
 */
function autopilot(game) {
  const turkey = game.turkey;
  const actions = { jump: false, dash: false, hide: false };
  const hazard = nextHazard(game);
  if (hazard) {
    const distance = hazard.screenX - turkey.x;
    if (hazard.kind === 'oven') {
      if (distance < 200 && turkey.onGround && turkey.dashCooldown <= 0 && turkey.stumbleTimer <= 0) {
        actions.jump = true;
        actions.dash = true;
      } else if (distance < 115 && turkey.onGround && turkey.stumbleTimer <= 0) {
        actions.jump = true;
      }
    } else if (hazard.kind === 'pumpkin') {
      // Pumpkins roll toward the turkey, so jump for them a little earlier.
      if (distance < 200 && turkey.onGround && turkey.stumbleTimer <= 0) actions.jump = true;
    } else if (hazard.kind === 'knife') {
      // Only jump a knife that has landed; a hanging one is still in the air.
      if (hazard.state !== 'hanging' && distance < 170 && turkey.onGround && turkey.stumbleTimer <= 0) actions.jump = true;
    } else if (distance < 150 && turkey.onGround && turkey.stumbleTimer <= 0) {
      actions.jump = true;
    }
    // No mid-air second jump here: the first jump already clears the hazard,
    // and a second one would only stretch the arc onto the next hazard.
    // Except one case: already airborne and clearly falling (vy well past the
    // apex) onto a hazard still fully ahead of the turkey — then a double
    // jump is the save, and it must not be wasted at the apex, where the
    // hazard is already underneath and harmless. Any hazard ahead counts,
    // not just the nearest: a pumpkin rolling in behind the fence the turkey
    // just jumped is exactly the threat that ends runs.
    if (!actions.jump && !turkey.onGround && turkey.vy > 200 && turkey.jumpsUsed === 1) {
      for (const obstacle of game.world.visibleObstacles()) {
        if (obstacle.kind === 'haystack' || obstacle.state === 'hanging') continue;
        const ahead = obstacle.screenX - turkey.x;
        if (ahead > 80 && ahead < 150) { actions.jump = true; break; }
      }
    }
  }
  // Open ground and a rested dash: spend it to pull away from the farmer.
  if (!hazard && game.farmer.gap < 90 && turkey.dashCooldown <= 0 && turkey.onGround) actions.dash = true;
  if (game.farmer.gap < 55 && game.world.haystackUnder(turkey) && turkey.onGround) actions.hide = true;
  return actions;
}

/** No steering at all: the turkey runs straight into trouble. */
function noPilot() {
  return { jump: false, dash: false, hide: false };
}

/**
 * Set the game to the named scene and return the screen to draw. The game
 * is left paused on that exact frame, ready for a screenshot.
 */
export function stageShot(name, game, seed) {
  if (name === 'end') {
    game.resetRun(seed);
    for (let t = 0; t < LIMIT_SECONDS; t += STEP) {
      game.step(STEP, noPilot());
      if (game.screen === 'caught') break;
    }
    return game.screen;
  }
  if (name === 'kitchen') {
    game.resetRun(seed);
    for (let t = 0; t < LIMIT_SECONDS; t += STEP) {
      game.step(STEP, autopilot(game));
      if (game.screen !== 'play') break;
      if (game.world.distance >= KITCHEN_METRE) break;
    }
    return game.screen;
  }
  if (name === 'play') {
    game.resetRun(seed);
    for (let t = 0; t < PLAY_SECONDS; t += STEP) game.step(STEP, autopilot(game));
    return game.screen;
  }
  // start: a lively run behind the title panel, then back to the title.
  // Demo mode keeps the backdrop run from costing lives or ending the run.
  game.demo = true;
  game.resetRun(seed);
  for (let t = 0; t < START_SECONDS; t += STEP) game.step(STEP, autopilot(game));
  game.demo = false;
  game.screen = 'title';
  game.turkey.hidden = false;
  game.lives = 3;
  return 'title';
}
