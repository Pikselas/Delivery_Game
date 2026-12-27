import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const wrap = document.getElementById('canvas-wrap');
const loaderEl = document.getElementById('loader');
const loaderStatus = document.getElementById('loader-status');
const speedNum = document.getElementById('speed-num');
const distNum = document.getElementById('dist-num');
const scoreNum = document.getElementById('score-num');
const hitPill = document.getElementById('hit-pill');
const turnPill = document.getElementById('turn-pill');
const modeLabel = document.getElementById('mode-label');

const missionTagEl = document.getElementById('mission-tag');
const eraBadgeEl = document.getElementById('era-badge');
const navNextEl = document.getElementById('nav-next');
const navStepsEl = document.getElementById('nav-steps');

const gatePanelEl = document.getElementById('gate-panel');
const gateFeedbackEl = document.getElementById('gate-feedback');
const gateButtonsEl = document.getElementById('gate-buttons');

const completeCardEl = document.getElementById('complete-card');
const completeTitleEl = document.getElementById('complete-title');
const completeSubEl = document.getElementById('complete-sub');
const btnNextMission = document.getElementById('btn-next-mission');

// ------------------------------------------------------------
// 1. Renderer, Scene & Post-Processing
// ------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#070d22');
scene.fog = new THREE.FogExp2('#09112b', 0.015);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 240);
camera.position.set(0, 2.8, 16);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34, // strength
  0.48, // radius
  1.05  // threshold
);
composer.addPass(bloomPass);

// ------------------------------------------------------------
// 2. Sky Dome, Moon/Sun & Starfield (Follows Player!)
// ------------------------------------------------------------
const skyGroup = new THREE.Group();
scene.add(skyGroup);

const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color('#060c24') },
    midColor: { value: new THREE.Color('#0d193f') },
    botColor: { value: new THREE.Color('#131b36') },
  },
  vertexShader: `
    varying vec3 vWorld;
    void main() {
      vWorld = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 midColor;
    uniform vec3 botColor;
    varying vec3 vWorld;
    void main() {
      float h = normalize(vWorld).y;
      vec3 col = mix(botColor, midColor, smoothstep(-0.15, 0.25, h));
      col = mix(col, topColor, smoothstep(0.25, 0.85, h));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
skyGroup.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), skyMat));

const starCount = 460;
const starPos = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const r = 88 + Math.random() * 14;
  const th = Math.random() * Math.PI * 2;
  const ph = Math.random() * Math.PI * 0.42 + 0.08;
  starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
  starPos[i * 3 + 1] = r * Math.cos(ph) + 4;
  starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#eef4ff', size: 0.34, transparent: true, opacity: 0.9 }));
skyGroup.add(stars);

const moonGroup = new THREE.Group();
moonGroup.position.set(12, 22, -62);
moonGroup.add(new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: '#fff8e3' })));
const moonCut = new THREE.Mesh(new THREE.CircleGeometry(2.7, 32), new THREE.MeshBasicMaterial({ color: '#0a1434' }));
moonCut.position.set(1.05, 0.45, 0.08);
moonGroup.add(moonCut);
skyGroup.add(moonGroup);

const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({ color: '#fff4c4' }));
sunDisc.position.set(-18, 28, -72);
sunDisc.visible = false;
skyGroup.add(sunDisc);

// ------------------------------------------------------------
// 3. Global Lights (Switched by Night / Soft / Day mode)
// ------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight('#5c82c8', '#1c182c', 0.55);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight('#7ea8ff', 1.35);
keyLight.position.set(-14, 26, 12);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -28;
keyLight.shadow.camera.right = 28;
keyLight.shadow.camera.top = 28;
keyLight.shadow.camera.bottom = -28;
scene.add(keyLight);
scene.add(keyLight.target);

const rimLight = new THREE.DirectionalLight('#6b9dff', 0.95);
rimLight.position.set(14, 18, -22);
scene.add(rimLight);
scene.add(rimLight.target);

// ------------------------------------------------------------
// 4. Painterly Material Lookup + Baked GLTF Preservation
// ------------------------------------------------------------
const COLOR_MAP = {
  Red_Stucco:'#cc4538', Teal_Wood:'#297a7a', Teal_Cornice:'#1a5759', Teal_Door:'#2e6b5c',
  Quoin_Ochre:'#e0a652', Awning_Blue:'#294dc2', Awning_White:'#ebe6db', WaterTank_Blue:'#3d57ad',
  Wood_Bench:'#8f5230', Wood_Tower:'#664233', Sidewalk_Stone:'#b88f70', Street_Asphalt:'#473842',
  Hydrant_Red:'#d63829', Mailbox_Blue:'#335cd1', Cone_Orange:'#e65924', Dumpster_Teal:'#246666',
  Poster_Orange:'#eb8f3d', Poster_Yellow:'#e6c75c', Vermilion_Wood:'#db3824', Dark_Timber:'#422b24',
  Shrine_Plaster:'#e0d4bd', Roof_Slate:'#2e3857', Shrine_Gold:'#ebb342', Mossy_Stone:'#8a8a80',
  Dark_Basalt:'#33333d', Deep_Moss:'#386b38', Pond_Water:'#1f4775', Sakura_Bark:'#3d2926',
  Sakura_Pink:'#f5a3bd', Sakura_Light:'#facce0', Dark_Cedar:'#4d2e1f', Warm_Hinoki:'#ad7040',
  Izakaya_Stucco:'#dbccad', Noren_Indigo:'#243d8a', Crate_Red:'#c73329', Crate_Blue:'#2e61bd',
  Bamboo_Green:'#3d7a42', Sake_White:'#ebe3d1', Bike_Teal:'#2e8f8a', House_Cream:'#dbd1bd',
  Lower_Sage:'#70857a', Roof_TileBlue:'#334261', Garden_Hedge:'#38703d', Block_Fence:'#99948a',
  Mail_Red:'#d1382e', Towel_White:'#ebe6db', Towel_Blue:'#669edb', Sento_Pave:'#5c5961',
  Sento_Tile:'#c2c7c2', Sento_BlueTile:'#38708f', Closed_Shutter:'#5c6670', Sento_Roof:'#294257',
  Chimney_Brick:'#8a4738', Vend_Blue:'#3875d1', Bucket_Yellow:'#e6bd33', Sign_Wood:'#c2ad8a',
  Lot_Asphalt:'#424552', Sidewalk_Apron:'#b3ada3', Shop_Wall:'#dbd6c7', Shop_Roof:'#4d525c',
  Bin_Red:'#d1382e', Bin_Green:'#2e9e5c', Bin_Blue:'#3875d1', Bumper_Yellow:'#ebb82e',
  Paint_White:'#f0ede6', AC_White:'#d1d1cc', AC_Cream:'#d1ccc2', AC_Grey:'#bdc2c7',
  Dark_Iron:'#242630', Dark_Metal:'#292e38', Shop_Metal:'#2e333d', Rusted_Iron:'#2e2e38',
  Sign_White:'#ebe6db', Window_Frame:'#e0d9cc', Window_Sill:'#cc6b52',
  Apt_Road:'#333642', Apt_Concrete:'#ada89e', Apt_Cream:'#d6ccb8', Apt_BlueGrey:'#4d6380',
  Apt_Metal:'#292e38', Apt_TankBlue:'#3d70c7', Apt_ACWhite:'#d1d1cc', Apt_Hedge:'#38753d',
  Apt_BinBlue:'#387ac7', Apt_Mailbox:'#a8adb8', Apt_Towel:'#ebd6bd', Apt_Wood:'#8a5733',
  Park_Concrete:'#948f8a', Park_Asphalt:'#383847', Shelter_Steel:'#3d5761', Shelter_Roof:'#476675',
  Bike_Tire:'#1f1f24', Bike_Seat:'#5c3824', Bike_Chrome:'#c2c7d1', Line_White:'#ebe8e0',
  Sign_Blue:'#296bcc', Bike_Red:'#d6382e', Bike_Blue:'#3870d6', Bike_Yel:'#ebbd2e',
  Bike_Cream:'#e6dbbd', Bike_Green:'#3d9452', Bike_Coral:'#eb7057',
  Truck_Teal:'#2e948f', Truck_Cream:'#f0e6d1', Truck_Org:'#eb702e', Crate_Wood:'#996138',
  Prop_Tire:'#1f1f26', Prop_Chrome:'#c7ccd6', Prop_Glass:'#3d5c80', Scoot_Mint:'#75ccb8',
  Prop_Seat:'#5c3824', Cycle_Coral:'#e65c47', Postbox_Red:'#db2e24', Mail_Steel:'#adb8c2',
  City_Road:'#1d2230', City_Sidewalk:'#343442', City_White:'#dad7ce', City_Yellow:'#d6a428',
  City_Bark:'#3d2924', City_Sakura1:'#f5a3bf', City_Sakura2:'#faccde',
  City_Green1:'#387a42', City_Green2:'#4d944d', City_Pole:'#473d38', City_Iron:'#242630',
  Bot_Ivory:'#e6e8eb', Bot_Charcoal:'#333842', Bot_MidGrey:'#616670', Bot_Tire:'#24262e',
  Bot_Rim:'#bdc2cc', Bot_Lens:'#0d1424', Bot_Amber:'#f58f29',
};

const EM_MAP = {
  Glow_Amber:['#ffad3d',2.3], Glow_Cafe_Window:['#ff9938',1.8], Glow_Warm_Room:['#ff8f38',1.5],
  Glow_Door:['#ffa847',1.9], Glow_Dim_Room:['#335785',1.1], Glow_Shoji:['#ffad47',1.8],
  Glow_Candle:['#ffa838',2.3], Glow_Chochin:['#ff471f',2.2], Glow_ShopWin:['#ffa842',1.8],
  Glow_RedLn:['#ff3d1a',2.2], Glow_CreamLn:['#ffc761',2.0], Glow_Kanban:['#ffad2e',2.0],
  Glow_AlleyLmp:['#ffc25c',2.5], Glow_WarmWin:['#ffad47',1.7], Glow_CoolWin:['#3d6199',1.1],
  Glow_SubLamp:['#ffc25c',2.5], Glow_Clerestory:['#427aa3',1.25], Glow_Vending:['#c2e0ff',1.9],
  Glow_AlleyLamp:['#ffb852',2.5], Stripe_Green:['#24d66b',1.9], Stripe_Org:['#ff7a1a',2.0],
  Stripe_Red:['#fa2e29',2.0], Sign_GlowW:['#fffaeb',1.4], Shop_Bright:['#fff0c7',1.8],
  Vend_Cool:['#c7e6ff',1.8], City_LampGlow:['#ffc257',2.6], Glow_AptWarm:['#ffad47',1.7],
  Glow_AptCool:['#5c94e0',1.2], Glow_AptDark:['#1a243d',0.5], Glow_Lobby:['#ffc261',1.8],
  Glow_Strip:['#fff0c7',2.2], Glow_Head:['#ffe094',2.4], Glow_Tail:['#ff2e1f',2.0],
  Glow_EyeRing:['#b3f0ff',2.6], Glow_Screen:['#ffa833',1.8],
};

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334254';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 3 + Math.random() * 11;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(98, 120, 148, 0.42)' : 'rgba(30, 39, 52, 0.44)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 12);
  return tex;
}
const asphaltTex = makeAsphaltTexture();

function makeInkHullMat(thickness = 0.038) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      color: { value: new THREE.Color('#12121a') },
      thickness: { value: thickness },
    },
    vertexShader: `
      uniform float thickness;
      void main() {
        vec3 displaced = position + normalize(normal) * thickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      void main() {
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}
const treeHullMat = makeInkHullMat(0.036);
const propHullMat = makeInkHullMat(0.022);

const emissiveRecords = [];
const modeTintRecords = [];
const SOFT_OVERRIDE = {
  City_Road: ['#6e8096', 0.78], City_Sidewalk: ['#a6aab5', 0.85], City_Bark: ['#8f6f60', 0.84],
  City_Pole: ['#8d7d76', 0.84], City_Sakura1: ['#f4d2dc', 0.84], City_Sakura2: ['#f9e2ea', 0.84],
  City_Green1: ['#86be82', 0.86], City_Green2: ['#9cd296', 0.86], City_White: ['#f2f0ea', 0.78],
  City_Yellow: ['#e6cc6e', 0.78], Dark_Iron: ['#5e6572', 0.62], Dark_Metal: ['#68707d', 0.62],
  City_Iron: ['#5e6572', 0.62], Apt_Metal: ['#68707d', 0.62], Shop_Metal: ['#68707d', 0.62],
  Bot_Charcoal: ['#585f6c', 0.60], Bot_Tire: ['#464c58', 0.80], Prop_Tire: ['#464c58', 0.80],
  Truck_Teal: ['#5cbcb4', 0.54], Y2K_Asphalt: ['#5d6b7d', 0.78],
};
const inkMat = new THREE.LineBasicMaterial({ color: '#111119', transparent: true, opacity: 0.90 });
let showInk = true;
const inkGroups = [];

function styleMaterial(obj, preserveBaked = false) {
  const mat = obj.material;
  if (!mat) return;
  const base = (mat.name || '').split('.')[0];

  if (EM_MAP[base]) {
    const [hex, intensity] = EM_MAP[base];
    const m = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: intensity, roughness: 0.3 });
    emissiveRecords.push({ mat: m, nightIntensity: intensity });
    obj.material = m;
    return;
  }

  if (COLOR_MAP[base]) {
    const isRoad = base === 'City_Road';
    const isWater = base === 'Pond_Water';
    const isMetal = base.includes('Metal') || base.includes('Iron') || base.includes('Gold') || base.includes('Chrome') || base.includes('Rim');
    const nightRough = (isRoad || isWater) ? 0.28 : isMetal ? 0.42 : 0.78;
    const m = new THREE.MeshStandardMaterial({
      color: COLOR_MAP[base],
      roughness: nightRough,
      metalness: isMetal ? 0.62 : (isRoad || isWater) ? 0.12 : 0.0,
    });
    const soft = SOFT_OVERRIDE[base];
    modeTintRecords.push({
      mat: m,
      nightColor: new THREE.Color(COLOR_MAP[base]),
      softColor: soft ? new THREE.Color(soft[0]) : new THREE.Color(COLOR_MAP[base]).lerp(new THREE.Color('#f4f6fa'), 0.28),
      nightRough,
      softRough: soft ? soft[1] : 0.80,
      nightMetal: m.metalness,
      softMetal: isMetal ? 0.22 : 0.0,
      isRoad,
    });
    obj.material = m;
    return;
  }

  // Handle baked GLB materials (Old, Wartime, Y2K, Era Roadblocks)
  if (preserveBaked) {
    const emLum = mat.emissive ? (mat.emissive.r + mat.emissive.g + mat.emissive.b) : 0;
    const lname = base.toLowerCase();
    const isGlow = emLum > 0.12 || lname.includes('glow') || lname.includes('led_') || lname.includes('lantern');
    if (isGlow) {
      const col = emLum > 0.12 ? mat.emissive.clone() : mat.color.clone();
      const intensity = Math.min(2.4, Math.max(1.4, mat.emissiveIntensity || 1.9));
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: intensity, roughness: 0.3 });
      emissiveRecords.push({ mat: m, nightIntensity: intensity });
      obj.material = m;
    } else {
      const isRoad = lname.includes('road') || lname.includes('asphalt');
      const nightCol = mat.color ? mat.color.clone() : new THREE.Color('#b0b0b0');
      const m = new THREE.MeshStandardMaterial({
        color: nightCol,
        roughness: isRoad ? 0.42 : 0.82,
        metalness: 0.04,
      });
      const soft = SOFT_OVERRIDE[base];
      modeTintRecords.push({
        mat: m,
        nightColor: nightCol.clone(),
        softColor: soft ? new THREE.Color(soft[0]) : nightCol.clone().lerp(new THREE.Color('#f4f6fa'), 0.24),
        nightRough: m.roughness,
        softRough: soft ? soft[1] : 0.80,
        nightMetal: m.metalness,
        softMetal: 0.0,
        isRoad,
      });
      obj.material = m;
    }
  }
}

// ------------------------------------------------------------
// 5. Era Specifications, Templates & City Streaming
// ------------------------------------------------------------
const ERA_CONFIGS = {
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
  },
};

const BLOCK_LAMPS_MODERN = [
  [-2.2, 4.25, 14.2], [2.2, 4.25, 10.2], [-2.2, 4.25, 3.4],
  [2.2, 4.25, -0.2], [-2.2, 4.25, -4.6], [2.2, 4.25, -9.8],
  [-2.2, 4.25, -14.2],
];
const TURN_LAMPS = [[2.95, 4.25, -3.35]];
const TURN_LEN = 20.4;

// Cardinal directions: 0=North(-Z), 1=East(+X), 2=South(+Z), 3=West(-X)
const DIRS = [
  { fx: 0, fz: -1, rotY: 0 },
  { fx: 1, fz: 0, rotY: -Math.PI * 0.5 },
  { fx: 0, fz: 1, rotY: Math.PI },
  { fx: -1, fz: 0, rotY: Math.PI * 0.5 },
];

const worldRoot = new THREE.Group();
scene.add(worldRoot);

const eraTemplates = {}; // era -> { template, inkTemplate, localCols, localLamps, cfg }
const roadblockTemplates = {}; // era -> { gateTpl, gateInk, hoardTpl, hoardInk }
let turnTemplate = null;
let turnInkTemplate = null;
const turnLocalCols = [];

const segments = [];
let seqCounter = 0;

// Dynamic lighting pool (6 nearest streetlamps)
const LAMP_POOL_SIZE = 6;
const lampPool = [];
for (let i = 0; i < LAMP_POOL_SIZE; i++) {
  const pl = new THREE.PointLight('#ffbd5c', 36, 16, 1.6);
  pl.position.set(0, 4.25, 0);
  scene.add(pl);
  lampPool.push({ light: pl, phase: i * 1.13 });
}

// Player RoboBot 75LK-L
const BOT_SCALE = 0.19;
const player = new THREE.Group();
player.position.set(0.0, 0.14, 10.0);
scene.add(player);

const botVisual = new THREE.Group();
botVisual.rotation.y = Math.PI;
player.add(botVisual);

const eyeBeamL = new THREE.SpotLight('#a8ecff', 14, 12, Math.PI * 0.28, 0.65, 1.4);
eyeBeamL.position.set(-0.08, 0.22, -0.26);
eyeBeamL.target.position.set(-0.22, 0.02, -4.5);
player.add(eyeBeamL, eyeBeamL.target);

const eyeBeamR = new THREE.SpotLight('#a8ecff', 14, 12, Math.PI * 0.28, 0.65, 1.4);
eyeBeamR.position.set(0.08, 0.22, -0.26);
eyeBeamR.target.position.set(0.22, 0.02, -4.5);
player.add(eyeBeamR, eyeBeamR.target);

function localToWorldXZ(lx, lz, cx, cz, rotY) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c };
}

function transformBox(box, cx, cz, rotY) {
  const p1 = localToWorldXZ(box.minX, box.minZ, cx, cz, rotY);
  const p2 = localToWorldXZ(box.maxX, box.maxZ, cx, cz, rotY);
  return {
    name: box.name,
    minX: Math.min(p1.x, p2.x),
    maxX: Math.max(p1.x, p2.x),
    minZ: Math.min(p1.z, p2.z),
    maxZ: Math.max(p1.z, p2.z),
  };
}

function spawnEraBlockAt(eraId, cx, cz, dir, isScenery = false) {
  const tpl = eraTemplates[eraId];
  const cfg = tpl.cfg;
  const d = DIRS[dir];
  const g = new THREE.Group();

  const meshClone = tpl.template.clone(true);
  meshClone.position.set(0, cfg.yShift, cfg.zShift);
  g.add(meshClone);

  const inkClone = tpl.inkTemplate.clone(true);
  inkClone.position.set(0, cfg.yShift, cfg.zShift);
  inkClone.visible = showInk;
  g.add(inkClone);
  inkGroups.push(inkClone);

  g.position.set(cx, 0, cz);
  g.rotation.y = d.rotY;
  worldRoot.add(g);

  const colliders = isScenery ? [] : tpl.localCols.map((b) => transformBox(b, cx, cz, d.rotY));
  const lamps = tpl.localLamps.map(([lx, ly, lz]) => {
    const w = localToWorldXZ(lx, lz, cx, cz, d.rotY);
    return { x: w.x, y: ly, z: w.z };
  });

  const seg = {
    seqIndex: seqCounter++,
    group: g,
    ink: inkClone,
    era: eraId,
    cx, cz, dir,
    len: cfg.blockLen,
    kind: 'block',
    isScenery,
    colliders,
    lamps,
  };
  segments.push(seg);
  return seg;
}

function spawnTurnAt(cx, cz, entryDir, turnChoice) {
  const d = DIRS[entryDir];
  const g = new THREE.Group();
  const meshClone = turnTemplate.clone(true);
  g.add(meshClone);

  const inkClone = turnInkTemplate.clone(true);
  inkClone.visible = showInk;
  g.add(inkClone);
  inkGroups.push(inkClone);

  g.position.set(cx, 0, cz);
  g.rotation.y = d.rotY;
  worldRoot.add(g);

  const colliders = turnLocalCols.map((b) => transformBox(b, cx, cz, d.rotY));
  const lamps = TURN_LAMPS.map(([lx, ly, lz]) => {
    const w = localToWorldXZ(lx, lz, cx, cz, d.rotY);
    return { x: w.x, y: ly, z: w.z };
  });

  // Connect Modern city blocks along straight & opposite side branches so intersections feel natural
  const straightSceneryCx = cx + d.fx * (TURN_LEN * 0.5 + 35.0 * 0.5);
  const straightSceneryCz = cz + d.fz * (TURN_LEN * 0.5 + 35.0 * 0.5);
  spawnEraBlockAt('modern', straightSceneryCx, straightSceneryCz, entryDir, true);

  const oppDir = turnChoice === 'LEFT' ? (entryDir + 1) % 4 : (entryDir + 3) % 4;
  const od = DIRS[oppDir];
  const oppSceneryCx = cx + od.fx * (TURN_LEN * 0.5 + 35.0 * 0.5);
  const oppSceneryCz = cz + od.fz * (TURN_LEN * 0.5 + 35.0 * 0.5);
  spawnEraBlockAt('modern', oppSceneryCx, oppSceneryCz, oppDir, true);

  // Place Modern hoarding barriers slightly recessed inside closed dead-end branches so turns read clearly!
  const straightBlock = transformBox({ name: 'COL_Turn_StraightWall', minX: -3.4, maxX: 3.4, minZ: -TURN_LEN * 0.5 - 0.8, maxZ: -TURN_LEN * 0.5 + 0.1 }, cx, cz, d.rotY);
  const oppX = turnChoice === 'LEFT' ? TURN_LEN * 0.5 : -TURN_LEN * 0.5;
  const oppBlock = transformBox({ name: 'COL_Turn_OppWall', minX: oppX - 0.4, maxX: oppX + 0.4, minZ: -3.4, maxZ: 3.4 }, cx, cz, d.rotY);
  colliders.push(straightBlock, oppBlock);

  const seg = {
    seqIndex: seqCounter++,
    group: g,
    ink: inkClone,
    era: 'modern',
    cx, cz, dir: entryDir,
    len: TURN_LEN,
    kind: 'turn',
    turnDir: turnChoice,
    isScenery: false,
    colliders,
    lamps,
  };
  segments.push(seg);
  return seg;
}

// ------------------------------------------------------------
// 6. Multi-Era Delivery Mission, Road-Block Gate & Drop-Off Zone
// ------------------------------------------------------------
let missionNumber = 0;
let deliveriesDone = 0;
let mission = null;       // { targetEra, legs, milestones, currentStep, phase, gateObj, dropZone }
let gateGateAnim = 0;
let dropOffBeacon = null;

function createDropOffBeacon() {
  const grp = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: '#5be89f', transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.15, 32), ringMat);
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.03;
  grp.add(ring);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.52, 24), new THREE.MeshBasicMaterial({ color: '#7ce8ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.y = 0.04;
  grp.add(innerRing);

  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({ color: '#7ce8ff', emissive: '#4de8b4', emissiveIntensity: 2.0, roughness: 0.25 })
  );
  diamond.position.y = 1.15;
  grp.add(diamond);

  const pl = new THREE.PointLight('#64ffd0', 18, 10, 1.6);
  pl.position.y = 1.4;
  grp.add(pl);

  grp.userData = { diamond, ring, innerRing };
  grp.visible = false;
  scene.add(grp);
  return grp;
}
dropOffBeacon = createDropOffBeacon();

function clearWorld() {
  for (const s of segments) {
    worldRoot.remove(s.group);
  }
  segments.length = 0;
  inkGroups.length = 0;
  seqCounter = 0;
  if (mission && mission.gateGroup) {
    worldRoot.remove(mission.gateGroup);
  }
  if (dropOffBeacon) dropOffBeacon.visible = false;
  gatePanelEl.classList.add('hidden');
  completeCardEl.classList.add('hidden');
}

function buildRandomizedRoutePlan() {
  // Build 2 or 3 randomized turns (3 on Mission 1 to match "after 3 turning points")
  const numTurns = missionNumber === 1 ? 3 : (2 + Math.floor(Math.random() * 2));
  const legs = [];
  for (let i = 0; i < numTurns; i++) {
    const blocks = i === 0 ? (1 + Math.floor(Math.random() * 2)) : 1; // e.g. 2 blocks then turn, 1 block then turn...
    const turn = Math.random() < 0.5 ? 'LEFT' : 'RIGHT';
    legs.push({ blocks, turn });
  }
  // Final approach block after the last turn leading straight up to the Era Construction Gate
  return { legs, finalApproachBlocks: 1 };
}

function spawnEraGateAt(edgeX, edgeZ, dir, targetEra) {
  const rb = roadblockTemplates[targetEra];
  const d = DIRS[dir];
  const gateGroup = new THREE.Group();
  gateGroup.position.set(edgeX, 0.14, edgeZ);
  gateGroup.rotation.y = d.rotY;
  worldRoot.add(gateGroup);

  // Center Road Blocked Barricade slightly inside the Modern block edge (z = +1.8m toward incoming traffic)
  const barGroup = new THREE.Group();
  barGroup.position.set(0, 0, 1.8);
  const barMesh = rb.gateTpl.clone(true);
  const barInk = rb.gateInk.clone(true);
  barInk.visible = showInk;
  inkGroups.push(barInk);
  barGroup.add(barMesh, barInk);
  gateGroup.add(barGroup);

  // Left & Right Under Construction Hoarding Signboards flanking & angled slightly inward
  const hoardPositions = [
    { x: -1.85, z: 0.45, ry: 0.22 },
    { x: 1.85, z: 0.45, ry: -0.22 },
  ];
  for (const hp of hoardPositions) {
    const hMesh = rb.hoardTpl.clone(true);
    const hInk = rb.hoardInk.clone(true);
    hInk.visible = showInk;
    inkGroups.push(hInk);
    const hg = new THREE.Group();
    hg.position.set(hp.x, 0, hp.z);
    hg.rotation.y = hp.ry;
    hg.add(hMesh, hInk);
    gateGroup.add(hg);
  }

  // Opaque mist curtain right behind the construction gate so the hidden Era block stays a surprise until unlocked!
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 11),
    new THREE.MeshBasicMaterial({ color: '#091126', side: THREE.DoubleSide })
  );
  curtain.position.set(0, 5.2, -0.4);
  gateGroup.add(curtain);

  // Gate collider box blocking the road until unlocked
  const gateCol = transformBox(
    { name: 'COL_ERA_GATE', minX: -4.2, maxX: 4.2, minZ: 1.1, maxZ: 2.5 },
    edgeX, edgeZ, d.rotY
  );

  // Attach gate collider to the last spawned block so resolveCollisions stops the robot!
  const lastSeg = segments[segments.length - 1];
  lastSeg.colliders.push(gateCol);

  return {
    group: gateGroup,
    barGroup,
    curtain,
    posX: edgeX,
    posZ: edgeZ,
    dir,
    collider: gateCol,
    colliderSeg: lastSeg,
    unlocked: false,
  };
}

function updateNavHUD() {
  if (!mission) return;
  const info = ERA_CONFIGS[mission.targetEra];
  missionTagEl.textContent = `DISPATCH #${missionNumber}`;

  if (mission.phase === 'NAVIGATING') {
    eraBadgeEl.textContent = 'ERA: INSPECT GATE';
  } else if (mission.phase === 'AT_GATE') {
    eraBadgeEl.textContent = 'GATE LOCKED · CHOOSE ERA';
  } else if (mission.phase === 'ENTERED_ERA') {
    eraBadgeEl.textContent = info.title.toUpperCase();
  } else {
    eraBadgeEl.textContent = 'DELIVERY COMPLETE';
  }

  const items = [];
  for (let i = 0; i < mission.stepLabels.length; i++) {
    const cls = i < mission.activeStepIdx ? 'done' : (i === mission.activeStepIdx ? 'active' : '');
    const prefix = i < mission.activeStepIdx ? '✓' : (i === mission.activeStepIdx ? '▶' : '•');
    items.push(`<li class="${cls}"><span>${prefix}</span><span>${mission.stepLabels[i]}</span></li>`);
  }
  navStepsEl.innerHTML = items.join('');

  if (mission.phase === 'AT_GATE') {
    navNextEl.textContent = 'Road blocked! Match the construction signboard to unlock Era.';
  } else if (mission.phase === 'ENTERED_ERA') {
    navNextEl.textContent = `Entered ${info.label}! Drive to the glowing Drop-Off Pad.`;
  } else if (mission.phase === 'COMPLETE') {
    navNextEl.textContent = `Delivered to ${info.dropName}!`;
  } else {
    navNextEl.textContent = mission.stepLabels[mission.activeStepIdx] || 'Follow the street ahead';
  }
}

function startNewMission() {
  clearWorld();
  missionNumber++;

  // Reset player & heading cleanly in Modern City Block 0
  player.position.set(0.0, 0.14, 10.0);
  heading = 0;
  speed = 0;
  smoothSteer = 0;
  player.rotation.y = 0;

  // Pick a random destination Era (guarantee non-modern on #1 so user immediately experiences Era selection!)
  const pool = missionNumber === 1 ? ['old', 'wartime', 'y2k'] : ['old', 'wartime', 'y2k', 'modern'];
  const targetEra = pool[Math.floor(Math.random() * pool.length)];

  const plan = buildRandomizedRoutePlan();
  let curX = 0;
  let curZ = 27.5; // Start edge behind Block 0 (Block 0 center = 10.0, spans Z [+27.5 .. -7.5])
  let curDir = 0;

  const milestones = []; // { triggerSeq, stepIdx }
  const stepLabels = [];

  for (let li = 0; li < plan.legs.length; li++) {
    const leg = plan.legs[li];
    const startSeq = seqCounter;
    for (let b = 0; b < leg.blocks; b++) {
      const d = DIRS[curDir];
      const cx = curX + d.fx * (35.0 * 0.5);
      const cz = curZ + d.fz * (35.0 * 0.5);
      spawnEraBlockAt('modern', cx, cz, curDir, false);
      curX += d.fx * 35.0;
      curZ += d.fz * 35.0;
    }
    const dTurn = DIRS[curDir];
    const tcx = curX + dTurn.fx * (TURN_LEN * 0.5);
    const tcz = curZ + dTurn.fz * (TURN_LEN * 0.5);
    const turnSeg = spawnTurnAt(tcx, tcz, curDir, leg.turn);
    curDir = leg.turn === 'LEFT' ? (curDir + 3) % 4 : (curDir + 1) % 4;
    const nd = DIRS[curDir];
    curX = tcx + nd.fx * (TURN_LEN * 0.5);
    curZ = tcz + nd.fz * (TURN_LEN * 0.5);

    const blkText = leg.blocks === 1 ? '1 block' : `${leg.blocks} blocks`;
    const arrow = leg.turn === 'LEFT' ? 'LEFT ↰' : 'RIGHT ↱';
    const prefixWord = li === 0 ? 'After' : 'Pass';
    stepLabels.push(`${prefixWord} ${blkText}, turn ${arrow}`);
    milestones.push({ minSeq: startSeq, turnSeq: turnSeg.seqIndex, stepIdx: li });
  }

  // Spawn final Modern block leading right up to the Construction Roadblock Edge
  const finalStartSeq = seqCounter;
  for (let b = 0; b < plan.finalApproachBlocks; b++) {
    const d = DIRS[curDir];
    const cx = curX + d.fx * (35.0 * 0.5);
    const cz = curZ + d.fz * (35.0 * 0.5);
    spawnEraBlockAt('modern', cx, cz, curDir, false);
    curX += d.fx * 35.0;
    curZ += d.fz * 35.0;
  }
  const gateStepIdx = stepLabels.length;
  stepLabels.push('Reach roadblock & unlock destination Era');
  const deliverStepIdx = stepLabels.length;
  stepLabels.push('Enter Era block & drop off delivery');

  const gate = spawnEraGateAt(curX, curZ, curDir, targetEra);

  mission = {
    targetEra,
    legs: plan.legs,
    milestones,
    finalStartSeq,
    gateStepIdx,
    deliverStepIdx,
    stepLabels,
    activeStepIdx: 0,
    phase: 'NAVIGATING',
    gate,
    gateGroup: gate.group,
    edgeX: curX,
    edgeZ: curZ,
    edgeDir: curDir,
    dropPos: null,
  };

  modeLabel.textContent = 'Modern City · Nighttime Render';
  updateNavHUD();
}

function unlockEraGate(selectedEra) {
  if (!mission || mission.gate.unlocked) return;
  if (selectedEra !== mission.targetEra) {
    gatePanelEl.classList.remove('shake');
    void gatePanelEl.offsetWidth;
    gatePanelEl.classList.add('shake');
    gateFeedbackEl.textContent = `Mismatch! Look closely at the 3D hoarding & barrier materials.`;
    return;
  }

  // Correct Era selected!
  mission.gate.unlocked = true;
  gateFeedbackEl.textContent = '';
  gatePanelEl.classList.add('hidden');
  mission.phase = 'ENTERED_ERA';
  mission.activeStepIdx = mission.deliverStepIdx;
  gateGateAnim = 1.0;

  // Remove gate collider & mist curtain
  const colIdx = mission.gate.colliderSeg.colliders.indexOf(mission.gate.collider);
  if (colIdx !== -1) mission.gate.colliderSeg.colliders.splice(colIdx, 1);
  mission.gate.curtain.visible = false;

  // Stream in 2 consecutive blocks of the unlocked Era seamlessly right beyond the gate!
  const cfg = ERA_CONFIGS[mission.targetEra];
  const d = DIRS[mission.edgeDir];
  let cx = mission.edgeX;
  let cz = mission.edgeZ;
  for (let i = 0; i < 2; i++) {
    const bcx = cx + d.fx * (cfg.blockLen * 0.5);
    const bcz = cz + d.fz * (cfg.blockLen * 0.5);
    spawnEraBlockAt(mission.targetEra, bcx, bcz, mission.edgeDir, false);
    if (i === 0) {
      // Place Delivery Drop-Off Pad cleanly inside the first unlocked Era block!
      const dropW = localToWorldXZ(cfg.dropLocal[0], cfg.dropLocal[1], bcx, bcz, d.rotY);
      mission.dropPos = new THREE.Vector3(dropW.x, 0.14, dropW.z);
      dropOffBeacon.position.copy(mission.dropPos);
      dropOffBeacon.visible = true;
    }
    cx += d.fx * cfg.blockLen;
    cz += d.fz * cfg.blockLen;
  }

  modeLabel.textContent = `${cfg.title} · ${['Nighttime', 'Soft Preview', 'Daylight'][modeIdx]}`;
  updateNavHUD();
}

function completeDelivery() {
  if (!mission || mission.phase === 'COMPLETE') return;
  mission.phase = 'COMPLETE';
  mission.activeStepIdx = mission.stepLabels.length;
  deliveriesDone++;
  scoreNum.textContent = deliveriesDone;
  dropOffBeacon.visible = false;

  const info = ERA_CONFIGS[mission.targetEra];
  completeTitleEl.textContent = `Delivered to ${info.dropName}!`;
  completeSubEl.textContent = `Unlocked ${info.title} (${mission.legs.length} turns navigated).`;
  completeCardEl.classList.remove('hidden');
  updateNavHUD();
}

gateButtonsEl.addEventListener('click', (e) => {
  const btn = e.target.closest('.gate-btn');
  if (!btn) return;
  unlockEraGate(btn.dataset.era);
});
btnNextMission.addEventListener('click', () => startNewMission());

// ------------------------------------------------------------
// 7. Build Templates & Load All Assets
// ------------------------------------------------------------
function buildTemplates(rootScene, targetCols, zShift = 0, preserveBaked = false, defaultLamps = null) {
  rootScene.updateMatrixWorld(true);
  const inkGrp = new THREE.Group();
  const autoLamps = [];

  rootScene.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.name.startsWith('COL_')) {
      const box = new THREE.Box3().setFromObject(obj);
      targetCols.push({
        name: obj.name,
        minX: box.min.x,
        maxX: box.max.x,
        minZ: box.min.z + zShift,
        maxZ: box.max.z + zShift,
      });
      obj.visible = false;
      return;
    }
    obj.castShadow = true;
    obj.receiveShadow = true;
    styleMaterial(obj, preserveBaked);

    const nm = obj.name || '';
    // Collect glowing lamp positions automatically for dynamic nighttime point lights
    if (nm.includes('LampBulb') || nm.includes('AlleyLamp_Bulb') || nm.includes('Lantern') || nm.includes('Toro_') && nm.includes('Glow')) {
      const box = new THREE.Box3().setFromObject(obj);
      const ctr = new THREE.Vector3();
      box.getCenter(ctr);
      autoLamps.push([ctr.x, Math.max(1.8, ctr.y), ctr.z + zShift]);
    }

    const isFoliage = nm.includes('Sakura') || nm.includes('Tree_') || nm.includes('Hedge') || nm.includes('Bamboo_Leaf') ||
                      nm.includes('GoldCrown') || nm.includes('Blossom') || nm.includes('RedCrown') || nm.includes('Cone_');
    const isCurvedProp = nm.includes('Truck_') || nm.includes('Scoot_') || nm.includes('Pole_') || nm.includes('WaterTank');
    if (isFoliage) {
      const hull = new THREE.Mesh(obj.geometry, treeHullMat);
      hull.matrixAutoUpdate = false;
      hull.matrix.copy(obj.matrixWorld);
      inkGrp.add(hull);
    } else {
      const edges = new THREE.EdgesGeometry(obj.geometry, 32);
      const line = new THREE.LineSegments(edges, inkMat);
      line.matrixAutoUpdate = false;
      line.matrix.copy(obj.matrixWorld);
      inkGrp.add(line);
      if (isCurvedProp) {
        const hull = new THREE.Mesh(obj.geometry, propHullMat);
        hull.matrixAutoUpdate = false;
        hull.matrix.copy(obj.matrixWorld);
        inkGrp.add(hull);
      }
    }
  });
  return { inkGrp, lamps: defaultLamps || autoLamps };
}

const gltfLoader = new GLTFLoader();

async function loadAll() {
  loaderStatus.textContent = 'Loading Modern, Y2K, Wartime & Old Era cities + roadblocks…';

  const eraKeys = Object.keys(ERA_CONFIGS);
  const [turnGltf, botGltf, ...eraLoaded] = await Promise.all([
    gltfLoader.loadAsync('./city_turn_intersection.glb'),
    gltfLoader.loadAsync('./delivery_robobot_75lkl.glb'),
    ...eraKeys.flatMap((k) => {
      const c = ERA_CONFIGS[k];
      return [
        gltfLoader.loadAsync(c.url),
        gltfLoader.loadAsync(c.gateUrl),
        gltfLoader.loadAsync(c.hoardUrl),
      ];
    }),
  ]);

  for (let i = 0; i < eraKeys.length; i++) {
    const k = eraKeys[i];
    const cfg = ERA_CONFIGS[k];
    const blockGltf = eraLoaded[i * 3];
    const gateGltf = eraLoaded[i * 3 + 1];
    const hoardGltf = eraLoaded[i * 3 + 2];

    const localCols = [];
    const preserve = k !== 'modern';
    const defLamps = k === 'modern' ? BLOCK_LAMPS_MODERN : null;
    const { inkGrp, lamps } = buildTemplates(blockGltf.scene, localCols, cfg.zShift, preserve, defLamps);
    eraTemplates[k] = {
      template: blockGltf.scene,
      inkTemplate: inkGrp,
      localCols,
      localLamps: lamps,
      cfg,
    };

    const gInk = buildTemplates(gateGltf.scene, [], 0, true).inkGrp;
    const hInk = buildTemplates(hoardGltf.scene, [], 0, true).inkGrp;
    roadblockTemplates[k] = {
      gateTpl: gateGltf.scene,
      gateInk: gInk,
      hoardTpl: hoardGltf.scene,
      hoardInk: hInk,
    };
  }

  turnTemplate = turnGltf.scene;
  turnInkTemplate = buildTemplates(turnTemplate, turnLocalCols, 0, false).inkGrp;

  const botRoot = botGltf.scene;
  botRoot.scale.setScalar(BOT_SCALE);
  botRoot.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    styleMaterial(obj, false);
  });
  botVisual.add(botRoot);

  const botInk = [];
  botRoot.traverse((obj) => {
    if (!obj.isMesh) return;
    const edges = new THREE.EdgesGeometry(obj.geometry, 32);
    const line = new THREE.LineSegments(edges, inkMat);
    obj.add(line);
    botInk.push(line);
  });
  inkGroups.push({
    set visible(v) {
      for (const l of botInk) l.visible = v;
    },
  });

  startNewMission();
  console.log('Multi-Era Delivery Ready!');
  loaderEl.classList.add('hidden');
}

loadAll().catch((err) => {
  loaderStatus.textContent = 'Failed to load multi-era GLB assets. Check local HTTP server.';
  console.error(err);
});

// ------------------------------------------------------------
// 8. Render Mode Switch: Night -> Soft Preview -> Day
// ------------------------------------------------------------
const MODES = ['night', 'soft', 'day'];
let modeIdx = 0;
let isNight = true;
let bloomEnabled = true;

const btnMode = document.getElementById('btn-mode');
const btnInk = document.getElementById('btn-ink');
const btnBloom = document.getElementById('btn-bloom');

function applyRenderMode() {
  const mode = MODES[modeIdx];
  isNight = mode === 'night';
  const eraTitle = (mission && mission.phase === 'ENTERED_ERA') ? ERA_CONFIGS[mission.targetEra].title : 'Modern City';

  if (mode === 'night') {
    document.body.className = 'mode-night';
    btnMode.textContent = 'Night Mode';
    btnMode.classList.add('active');
    modeLabel.textContent = `${eraTitle} · Nighttime Render`;

    scene.background.set('#070d22');
    scene.fog.color.set('#09112b');
    scene.fog.density = 0.015;
    skyMat.uniforms.topColor.value.set('#060c24');
    skyMat.uniforms.midColor.value.set('#0d193f');
    skyMat.uniforms.botColor.value.set('#131b36');
    stars.visible = true;
    moonGroup.visible = true;
    sunDisc.visible = false;

    hemiLight.color.set('#5c82c8');
    hemiLight.groundColor.set('#1c182c');
    hemiLight.intensity = 0.55;
    keyLight.color.set('#7ea8ff');
    keyLight.intensity = 1.35;
    keyLight.castShadow = true;
    rimLight.color.set('#6b9dff');
    rimLight.intensity = 0.95;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    eyeBeamL.visible = true;
    eyeBeamR.visible = true;
    for (const lp of lampPool) lp.light.visible = true;
    bloomPass.enabled = bloomEnabled;
    for (const r of emissiveRecords) r.mat.emissiveIntensity = r.nightIntensity;
    for (const t of modeTintRecords) {
      t.mat.color.copy(t.nightColor);
      t.mat.roughness = t.nightRough;
      t.mat.metalness = t.nightMetal;
      if (t.isRoad && t.mat.map) { t.mat.map = null; t.mat.needsUpdate = true; }
    }
  } else if (mode === 'soft') {
    document.body.className = 'mode-soft';
    btnMode.textContent = 'Soft Preview';
    btnMode.classList.add('active');
    modeLabel.textContent = `${eraTitle} · Soft Material Preview`;

    scene.background.set('#737a86');
    scene.fog.color.set('#848c99');
    scene.fog.density = 0.003;
    skyMat.uniforms.topColor.value.set('#5e6570');
    skyMat.uniforms.midColor.value.set('#737b87');
    skyMat.uniforms.botColor.value.set('#8e96a3');
    stars.visible = false;
    moonGroup.visible = false;
    sunDisc.visible = false;

    hemiLight.color.set('#f4f7fc');
    hemiLight.groundColor.set('#c4ccd8');
    hemiLight.intensity = 1.55;
    keyLight.color.set('#fffaf0');
    keyLight.intensity = 1.55;
    keyLight.castShadow = true;
    keyLight.shadow.radius = 4.5;
    rimLight.color.set('#dce8fa');
    rimLight.intensity = 0.72;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;

    eyeBeamL.visible = false;
    eyeBeamR.visible = false;
    for (const lp of lampPool) lp.light.visible = false;
    bloomPass.enabled = false;
    for (const r of emissiveRecords) r.mat.emissiveIntensity = r.nightIntensity * 0.30;
    for (const t of modeTintRecords) {
      t.mat.color.copy(t.softColor);
      t.mat.roughness = t.softRough;
      t.mat.metalness = t.softMetal;
      if (t.isRoad && t.mat.map !== asphaltTex) {
        t.mat.map = asphaltTex;
        t.mat.color.set('#7a8799');
        t.mat.needsUpdate = true;
      }
    }
  } else {
    document.body.className = 'mode-day';
    btnMode.textContent = 'Day Mode';
    btnMode.classList.remove('active');
    modeLabel.textContent = `${eraTitle} · Normal Daylight Render`;

    scene.background.set('#9ecbfa');
    scene.fog.color.set('#c9e4ff');
    scene.fog.density = 0.009;
    skyMat.uniforms.topColor.value.set('#4c93e8');
    skyMat.uniforms.midColor.value.set('#92c7fc');
    skyMat.uniforms.botColor.value.set('#dceeff');
    stars.visible = false;
    moonGroup.visible = false;
    sunDisc.visible = true;

    hemiLight.color.set('#eef6ff');
    hemiLight.groundColor.set('#706b63');
    hemiLight.intensity = 1.15;
    keyLight.color.set('#fff3d6');
    keyLight.intensity = 2.45;
    keyLight.castShadow = true;
    rimLight.color.set('#a8d0ff');
    rimLight.intensity = 0.65;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;

    eyeBeamL.visible = false;
    eyeBeamR.visible = false;
    for (const lp of lampPool) lp.light.visible = false;
    bloomPass.enabled = false;
    for (const r of emissiveRecords) r.mat.emissiveIntensity = r.nightIntensity * 0.14;
    for (const t of modeTintRecords) {
      t.mat.color.copy(t.nightColor);
      t.mat.roughness = t.nightRough;
      t.mat.metalness = t.nightMetal;
      if (t.isRoad && t.mat.map) { t.mat.map = null; t.mat.needsUpdate = true; }
    }
  }
}

btnMode.addEventListener('click', () => {
  modeIdx = (modeIdx + 1) % MODES.length;
  applyRenderMode();
});

btnInk.addEventListener('click', () => {
  showInk = !showInk;
  btnInk.classList.toggle('active', showInk);
  for (const g of inkGroups) g.visible = showInk;
});

btnBloom.addEventListener('click', () => {
  bloomEnabled = !bloomEnabled;
  btnBloom.classList.toggle('active', bloomEnabled);
  if (isNight) bloomPass.enabled = bloomEnabled;
});

// ------------------------------------------------------------
// 9. Vehicle Physics, Collisions & Mission Progress Tracking
// ------------------------------------------------------------
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR') startNewMission();
  if (mission && mission.phase === 'AT_GATE') {
    if (e.code === 'Digit1') unlockEraGate('old');
    if (e.code === 'Digit2') unlockEraGate('wartime');
    if (e.code === 'Digit3') unlockEraGate('y2k');
    if (e.code === 'Digit4') unlockEraGate('modern');
  } else if (mission && mission.phase === 'COMPLETE' && e.code === 'Enter') {
    startNewMission();
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

let speed = 0;
let heading = 0;
let distanceTraveled = 0;
let hitTimer = 0;
let smoothSteer = 0;
let bobPhase = 0;
const camLookTarget = new THREE.Vector3(0, 0.35, 6.0);
const BOT_HALF_X = 0.14;
const BOT_HALF_Z = 0.24;

function resolveCollisions(nextX, nextZ) {
  let x = nextX;
  let z = nextZ;
  let hit = false;

  for (const seg of segments) {
    if (seg.colliders.length === 0) continue;
    if (Math.hypot(seg.cx - x, seg.cz - z) > seg.len * 0.75 + 8) continue;
    for (const c of seg.colliders) {
      const overlapX = (x + BOT_HALF_X > c.minX) && (x - BOT_HALF_X < c.maxX);
      const overlapZ = (z + BOT_HALF_Z > c.minZ) && (z - BOT_HALF_Z < c.maxZ);
      if (overlapX && overlapZ) {
        hit = true;
        const pushLeft = (x + BOT_HALF_X) - c.minX;
        const pushRight = c.maxX - (x - BOT_HALF_X);
        const pushBack = (z + BOT_HALF_Z) - c.minZ;
        const pushFront = c.maxZ - (z - BOT_HALF_Z);
        const minPush = Math.min(pushLeft, pushRight, pushBack, pushFront);
        if (minPush === pushLeft) x = c.minX - BOT_HALF_X;
        else if (minPush === pushRight) x = c.maxX + BOT_HALF_X;
        else if (minPush === pushBack) z = c.minZ - BOT_HALF_Z;
        else z = c.maxZ + BOT_HALF_Z;
      }
    }
  }
  return { x, z, hit };
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// ------------------------------------------------------------
// 10. Main Game Loop
// ------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.033);
  const elapsed = clock.elapsedTime;

  const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
  const rawSteer = (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) - (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
  const braking = !!keys['Space'];
  const damp = (rate) => 1 - Math.exp(-rate * dt);

  if (braking) {
    speed *= Math.exp(-7.5 * dt);
    if (Math.abs(speed) < 0.02) speed = 0;
  } else if (fwd > 0) {
    speed = THREE.MathUtils.lerp(speed, 9.5, damp(2.2));
  } else if (fwd < 0) {
    speed = THREE.MathUtils.lerp(speed, -4.5, damp(2.4));
  } else {
    speed *= Math.exp(-2.8 * dt);
    if (Math.abs(speed) < 0.015) speed = 0;
  }

  smoothSteer = THREE.MathUtils.lerp(smoothSteer, rawSteer, damp(10.0));
  const steerFactor = Math.min(1, Math.abs(speed) / 1.4) * (speed >= -0.05 ? 1 : -1);
  heading += smoothSteer * steerFactor * dt * 2.15;

  const dx = -Math.sin(heading) * speed * dt;
  const dz = -Math.cos(heading) * speed * dt;
  const res = resolveCollisions(player.position.x + dx, player.position.z + dz);

  if (res.hit) {
    speed *= Math.exp(-1.6 * dt);
    hitTimer = 0.22;
  }

  distanceTraveled += Math.hypot(res.x - player.position.x, res.z - player.position.z);
  player.position.x = res.x;
  player.position.z = res.z;
  player.rotation.y = heading;

  const speedRatio = Math.min(1, Math.abs(speed) / 6.0);
  bobPhase += dt * (2.5 + Math.abs(speed) * 1.4);
  botVisual.position.y = THREE.MathUtils.lerp(botVisual.position.y, Math.sin(bobPhase) * 0.006 * speedRatio, damp(12.0));
  botVisual.rotation.z = THREE.MathUtils.lerp(botVisual.rotation.z, -smoothSteer * steerFactor * 0.06, damp(9.0));
  botVisual.rotation.x = THREE.MathUtils.lerp(botVisual.rotation.x, -fwd * 0.032, damp(8.0));

  // Mission progress tracking (current segment -> turn milestones -> road-blocked era gate -> drop-off)
  if (mission && segments.length > 0) {
    let closestSeg = null;
    let bestD = Infinity;
    for (const seg of segments) {
      if (seg.isScenery) continue;
      const d = Math.hypot(seg.cx - player.position.x, seg.cz - player.position.z);
      if (d < bestD) { bestD = d; closestSeg = seg; }
    }

    if (mission.phase === 'NAVIGATING' || mission.phase === 'AT_GATE') {
      if (closestSeg) {
        let newStep = 0;
        for (const m of mission.milestones) {
          if (closestSeg.seqIndex > m.turnSeq) newStep = m.stepIdx + 1;
        }
        newStep = Math.min(newStep, mission.gateStepIdx);
        if (newStep !== mission.activeStepIdx) {
          mission.activeStepIdx = newStep;
          updateNavHUD();
        }
      }

      const distToGate = Math.hypot(mission.gate.posX - player.position.x, mission.gate.posZ - player.position.z);
      if (!mission.gate.unlocked && distToGate < 10.5) {
        if (mission.phase !== 'AT_GATE') {
          mission.phase = 'AT_GATE';
          mission.activeStepIdx = mission.gateStepIdx;
          gatePanelEl.classList.remove('hidden');
          updateNavHUD();
        }
      } else if (mission.phase === 'AT_GATE' && distToGate > 13.0) {
        mission.phase = 'NAVIGATING';
        gatePanelEl.classList.add('hidden');
        updateNavHUD();
      }
    } else if (mission.phase === 'ENTERED_ERA' && mission.dropPos) {
      const distToDrop = Math.hypot(mission.dropPos.x - player.position.x, mission.dropPos.z - player.position.z);
      if (distToDrop < 2.2) completeDelivery();
    }

    // Animate unlocked roadblock barrier sliding neatly to the curb
    if (gateGateAnim > 0 && mission.gate.unlocked) {
      mission.gate.barGroup.position.x = THREE.MathUtils.lerp(mission.gate.barGroup.position.x, 3.8, damp(4.5));
      mission.gate.barGroup.rotation.y = THREE.MathUtils.lerp(mission.gate.barGroup.rotation.y, 0.95, damp(4.5));
    }
  }

  // Animate Drop-off Beacon
  if (dropOffBeacon && dropOffBeacon.visible) {
    const { diamond, ring, innerRing } = dropOffBeacon.userData;
    diamond.rotation.y = elapsed * 2.1;
    diamond.position.y = 1.15 + Math.sin(elapsed * 3.0) * 0.14;
    const pulse = 1.0 + Math.sin(elapsed * 4.2) * 0.08;
    ring.scale.setScalar(pulse);
    innerRing.scale.setScalar(2.0 - pulse);
  }

  // Dynamic 6 nearest streetlamp/lantern PointLights at Night
  if (isNight && lampPool.length > 0) {
    const candidates = [];
    for (const seg of segments) {
      for (const l of seg.lamps) {
        const d = Math.hypot(l.x - player.position.x, l.z - player.position.z);
        if (d < 44) candidates.push({ x: l.x, y: l.y, z: l.z, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    for (let i = 0; i < lampPool.length; i++) {
      const lp = lampPool[i];
      if (i < candidates.length) {
        const c = candidates[i];
        lp.light.position.set(c.x, c.y, c.z);
        lp.light.intensity = 34 + Math.sin(elapsed * 2.8 + lp.phase) * 2.2;
        lp.light.visible = true;
      } else {
        lp.light.visible = false;
      }
    }
  }

  // Upcoming turn badge
  let upcomingTurn = '';
  for (const seg of segments) {
    if (seg.kind === 'turn') {
      const d = Math.hypot(seg.cx - player.position.x, seg.cz - player.position.z);
      if (d < 28 && d > 4) {
        upcomingTurn = seg.turnDir === 'LEFT' ? '↰ LEFT TURN' : '↱ RIGHT TURN';
        break;
      }
    }
  }
  if (upcomingTurn) {
    turnPill.textContent = upcomingTurn;
    turnPill.classList.add('show');
  } else {
    turnPill.classList.remove('show');
  }

  skyGroup.position.set(player.position.x, 0, player.position.z);
  keyLight.position.set(player.position.x - 14, 26, player.position.z + 12);
  keyLight.target.position.copy(player.position);
  rimLight.position.set(player.position.x + 14, 18, player.position.z - 22);
  rimLight.target.position.copy(player.position);

  const desiredCam = new THREE.Vector3(
    player.position.x + Math.sin(heading) * 2.35,
    player.position.y + 1.12,
    player.position.z + Math.cos(heading) * 2.35
  );
  camera.position.lerp(desiredCam, damp(10.0));

  const desiredLook = new THREE.Vector3(
    player.position.x - Math.sin(heading) * 2.2,
    player.position.y + 0.36,
    player.position.z - Math.cos(heading) * 2.2
  );
  camLookTarget.lerp(desiredLook, damp(14.0));
  camera.lookAt(camLookTarget);

  speedNum.textContent = Math.round(Math.abs(speed) * 3.6);
  distNum.textContent = Math.round(distanceTraveled);
  hitTimer = Math.max(0, hitTimer - dt);
  hitPill.classList.toggle('show', hitTimer > 0);

  composer.render();
}

animate();
