export const RENDER_MODES = ['night', 'soft', 'day'];

export const MODE_LABELS = {
  night: 'Nighttime Render',
  soft: 'Soft Material Preview',
  day: 'Normal Daylight Render',
};

export const MODE_BUTTON_TEXT = {
  night: 'Night Mode',
  soft: 'Soft Preview',
  day: 'Day Mode',
};

export const ERA_CONFIGS = {
  modern: {
    id: 'modern',
    label: 'Modern Era',
    title: 'Modern Era (Present)',
    dropName: 'Modern Urban Cafe',
    blockLen: 35.0,
    zShift: 5.0,
    yShift: 0.0,
    url: './japanese_city_block_v2.glb',
    hoardUrl: './assets/modern_construction_hoarding.glb',
    gateUrl: './assets/modern_road_blocked.glb',
    dropLocal: [1.5, -3.5],
    preserveBaked: false,
  },
  y2k: {
    id: 'y2k',
    label: 'Year-2000 Era',
    title: 'Year-2000 Era (Heisei)',
    dropName: 'Heisei High School & Sento',
    blockLen: 68.0,
    zShift: 0.0,
    yShift: 0.14,
    url: './assets/y2k_city_block_night.glb',
    hoardUrl: './assets/y2k_construction_hoarding.glb',
    gateUrl: './assets/y2k_road_blocked.glb',
    dropLocal: [-1.8, -6.0],
    preserveBaked: true,
  },
  wartime: {
    id: 'wartime',
    label: 'Wartime Era',
    title: 'Wartime Era (1940s)',
    dropName: 'Wartime Relief Shelter',
    blockLen: 28.0,
    zShift: 1.5,
    yShift: -0.02,
    url: './assets/wartime_era_city_block.glb',
    hoardUrl: './assets/wartime_construction_hoarding.glb',
    gateUrl: './assets/wartime_road_blocked.glb',
    dropLocal: [1.4, -3.0],
    preserveBaked: true,
  },
  old: {
    id: 'old',
    label: 'Old Era',
    title: 'Old Era (1920s)',
    dropName: 'Old Era Teahouse & Shrine',
    blockLen: 28.5,
    zShift: 1.5,
    yShift: -0.02,
    url: './assets/old_era_city_block_night.glb',
    hoardUrl: './assets/old_era_construction_hoarding.glb',
    gateUrl: './assets/old_era_road_blocked.glb',
    dropLocal: [-1.4, -3.5],
    preserveBaked: true,
  },
};

export const ASSET_PATHS = {
  turn: './city_turn_intersection.glb',
  bot: './delivery_robobot_75lkl.glb',
};

export const BLOCK_LAMPS_MODERN = [
  [-2.2, 4.25, 14.2], [2.2, 4.25, 10.2], [-2.2, 4.25, 3.4],
  [2.2, 4.25, -0.2], [-2.2, 4.25, -4.6], [2.2, 4.25, -9.8],
  [-2.2, 4.25, -14.2],
];

export const TURN_LAMPS = [[2.95, 4.25, -3.35]];
export const TURN_LEN = 20.4;

// Cardinal directions: 0=North(-Z), 1=East(+X), 2=South(+Z), 3=West(-X)
export const DIRS = [
  { fx: 0, fz: -1, rotY: 0 },
  { fx: 1, fz: 0, rotY: -Math.PI * 0.5 },
  { fx: 0, fz: 1, rotY: Math.PI },
  { fx: -1, fz: 0, rotY: Math.PI * 0.5 },
];

export const PLAYER_CONFIG = {
  scale: 0.19,
  spawnX: 0.0,
  spawnY: 0.14,
  spawnZ: 10.0,
  startEdgeZ: 27.5,
  halfX: 0.14,
  halfZ: 0.24,
  maxFwdSpeed: 9.5,
  maxRevSpeed: -4.5,
  steerRate: 2.15,
};

export const CAMERA_CONFIG = {
  fov: 48,
  near: 0.1,
  far: 240,
  chaseDist: 2.35,
  chaseHeight: 1.12,
  lookAhead: 2.2,
  lookHeight: 0.36,
};

export const LAMP_POOL_SIZE = 6;
export const GATE_TRIGGER_DIST = 10.5;
export const GATE_EXIT_DIST = 13.0;
export const DROPOFF_RADIUS = 2.2;
