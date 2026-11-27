// Gobble Dash — tuning constants. One place for every number the rest of the
// game balances against, so difficulty and feel can be retuned without hunting
// through the world, turkey or render code.
export const VIEW = { width: 1280, height: 720, groundY: 612 };

export const RUN = {
  baseSpeed: 300, // world pixels per second at the start line
  topSpeed: 560, // fastest the world scrolls, reached near the forest gate
  speedGainPerMetre: 0.16, // extra px/s per metre already run
  gravity: 2600, // px/s^2 pulling the turkey down
  jumpVelocity: -1080, // first jump off the ground
  doubleJumpVelocity: -860, // second jump, only while airborne
  dashSpeed: 920, // burst speed while dashing
  dashSeconds: 0.45, // how long a dash lasts
  dashCooldownSeconds: 3.0, // wait between dashes
  hideSeconds: 1.1, // farmer loses the trail for this long after a hide
  stumbleSeconds: 0.9, // control lost after hitting something
  invulnerableSeconds: 1.6, // grace period after a hit
  pixelsPerMetre: 14, // world scroll distance that counts as one metre
};

export const TURKEY = {
  x: 230, // the turkey stays near this screen x; the world scrolls past it
  width: 74,
  height: 62,
  startLives: 3,
  startGap: 150, // farmer starts this many pixels behind the turkey
  catchGap: 0, // gap at or below this means the farmer grabs the turkey
  maxGap: 260, // the farmer can never fall further behind than this
  gapPerCorn: 6, // each corn cob buys a little breathing room
  gapPerFeather: 14, // a golden feather buys a lot
  gapPerStumble: 34, // each hit lets the farmer close in this much
  gapPerDash: 26, // a well-timed dash opens the gap
  gapPerSecond: -3, // the farmer slowly gains even on a clean run
};

export const STAGES = [
  { name: 'Farmyard', fromMetre: 0, sky: ['#ffd9a0', '#ff9e5e'], hill: '#c98a3d', ground: '#8a5a2b' },
  { name: 'Barn', fromMetre: 500, sky: ['#f7b267', '#d95d39'], hill: '#7d4a21', ground: '#6e4423' },
  { name: 'Kitchen', fromMetre: 1000, sky: ['#e07856', '#8e3b2f'], hill: '#5d2f1d', ground: '#54301c' },
  { name: 'Forest Gate', fromMetre: 1450, sky: ['#a8d08d', '#4e7a3a'], hill: '#3e6b2f', ground: '#4a6b2f' },
];

export const ESCAPE_METRE = 1500; // reach the forest gate and the turkey is free
export const SCORE_PER_METRE = 10;
export const SCORE_CORN = 50;
export const SCORE_FEATHER = 150;
export const SCORE_PIE = 200;

export const SPAWN = {
  firstObstacleAt: 420, // px of scroll before the first hazard appears
  // Hazards stay at least one jump's travel apart, so landing from one jump
  // never lands the turkey on the next hazard; the gap grows with speed.
  gapSpeedFactor: 1.35, // minimum gap = current speed x this, in px
  gapExtraMax: 160, // extra random gap on top of the minimum, in px
  cornChance: 0.55, // a corn cob rides along with most hazards
  featherChance: 0.1, // golden feathers are rare
  pieChance: 0.05, // a pie slice rarer still, and it heals a life
  haystackEvery: 3, // roughly every third hazard slot is a haystack to hide in
};

export const AUDIO = { musicBpm: 112, masterGain: 0.5 };
