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
  school: './assets/old_high_school_district.glb',
};

// Old High School District aligned so Road_West center (Blender X=-25.2) sits at game X=0
// and Road_West top (Blender Z=0.02) sits flush at game Y=0.14.
export const SCHOOL_CONFIG = {
  id: 'school',
  label: 'Old High School',
  title: 'Old High School District',
  dropName: 'Old Wooden High School',
  blockLen: 114.0,
  xShift: 25.2,
  zShift: 2.0,
  yShift: 0.12,
  url: ASSET_PATHS.school,
  dropLocal: [25.0, 6.2],
  preserveBaked: true,
  defaultLamps: [
    [2.4, 6.8, 18.8], [2.4, 6.8, 6.0], [2.4, 6.8, -8.0],
    [13.2, 6.8, 19.8], [27.2, 6.8, 19.8], [41.2, 6.8, 19.8],
  ],
  extraCols: [
    // Left side of Road_West
    { name: 'COL_School_RoadLeft', minX: -12.0, maxX: -2.95, minZ: -57.0, maxZ: 57.0 },
    // Right side of Road_West south of School Gate (open gap Z: 7.9 .. 13.1)
    { name: 'COL_School_FenceWS', minX: 2.95, maxX: 4.1, minZ: 13.15, maxZ: 57.0 },
    // Right side of Road_West north of School Gate
    { name: 'COL_School_FenceWN', minX: 2.95, maxX: 4.1, minZ: -57.0, maxZ: 7.85 },
    // Perimeter inside sports yard (South fence, East fence, Main school facade)
    { name: 'COL_School_FenceS', minX: 2.95, maxX: 49.5, minZ: 18.6, maxZ: 20.5 },
    { name: 'COL_School_FenceE', minX: 48.2, maxX: 50.0, minZ: -17.5, maxZ: 20.5 },
    { name: 'COL_School_MainBuilding', minX: 8.5, maxX: 40.0, minZ: -7.5, maxZ: 1.5 },
  ],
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
