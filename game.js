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
const hitPill = document.getElementById('hit-pill');
const turnPill = document.getElementById('turn-pill');
const modeLabel = document.getElementById('mode-label');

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

// Starfield (night only)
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

// Crescent Moon (night)
const moonGroup = new THREE.Group();
moonGroup.position.set(12, 22, -62);
moonGroup.add(new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: '#fff8e3' })));
const moonCut = new THREE.Mesh(new THREE.CircleGeometry(2.7, 32), new THREE.MeshBasicMaterial({ color: '#0a1434' }));
moonCut.position.set(1.05, 0.45, 0.08);
moonGroup.add(moonCut);
skyGroup.add(moonGroup);

// Sun disc (day)
const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({ color: '#fff4c4' }));
sunDisc.position.set(-18, 28, -72);
sunDisc.visible = false;
skyGroup.add(sunDisc);

// ------------------------------------------------------------
// 3. Global Lights (Switched by Night / Day mode)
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
// 4. Painterly Material Lookup (Matches All Blender Assets!)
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
  // RoboBot materials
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

// Subtle hand-painted mottled asphalt texture (matches Blender's rich slate-blue City_Road!)
function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334254';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const r = 3 + Math.random() * 11;
    const light = Math.random() > 0.45;
    ctx.fillStyle = light ? 'rgba(98, 120, 148, 0.42)' : 'rgba(30, 39, 52, 0.44)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 12);
  return tex;
}
const asphaltTex = makeAsphaltTexture();

// Inverted-hull Grease Pencil silhouette shader (crisp bold ink outlines on smooth trees & blobs!)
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

const emissiveRecords = []; // { mat, nightIntensity }
const modeTintRecords = []; // { mat, nightColor, softColor, nightRough, softRough, nightMetal, softMetal, isRoad }
const SOFT_OVERRIDE = {
  City_Road:     ['#6e8096', 0.78],
  City_Sidewalk: ['#a6aab5', 0.85],
  City_Bark:     ['#8f6f60', 0.84],
  City_Pole:     ['#8d7d76', 0.84],
  City_Sakura1:  ['#f4d2dc', 0.84],
  City_Sakura2:  ['#f9e2ea', 0.84],
  City_Green1:   ['#86be82', 0.86],
  City_Green2:   ['#9cd296', 0.86],
  City_White:    ['#f2f0ea', 0.78],
  City_Yellow:   ['#e6cc6e', 0.78],
  Dark_Iron:     ['#5e6572', 0.62],
  Dark_Metal:    ['#68707d', 0.62],
  City_Iron:     ['#5e6572', 0.62],
  Apt_Metal:     ['#68707d', 0.62],
  Shop_Metal:    ['#68707d', 0.62],
  Bot_Charcoal:  ['#585f6c', 0.60],
  Bot_Tire:      ['#464c58', 0.80],
  Prop_Tire:     ['#464c58', 0.80],
  Truck_Teal:    ['#5cbcb4', 0.54],
};
const inkMat = new THREE.LineBasicMaterial({ color: '#111119', transparent: true, opacity: 0.90 });
let showInk = true;
const inkGroups = [];

function styleMaterial(obj) {
  const mat = obj.material;
  if (!mat || !mat.name) return;
  const base = mat.name.split('.')[0];
  if (EM_MAP[base]) {
    const [hex, intensity] = EM_MAP[base];
    const m = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: intensity,
      roughness: 0.3,
    });
    emissiveRecords.push({ mat: m, nightIntensity: intensity });
    obj.material = m;
  } else if (COLOR_MAP[base]) {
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
  }
}

// ------------------------------------------------------------
// 5. Infinite Winding City Generator (Straight Blocks + Random Left/Right Turns!)
// ------------------------------------------------------------
const BLOCK_LEN = 35.0;
const TURN_LEN = 20.4;
const BLOCK_SHIFT_Z = 5.0; // centers Blender Y:[-12.5, +22.5] -> glTF Z:[-17.5, +17.5]

// Cardinal directions: 0=North(-Z), 1=East(+X), 2=South(+Z), 3=West(-X)
const DIRS = [
  { fx:  0, fz: -1, rotY:  0 },
  { fx:  1, fz:  0, rotY: -Math.PI * 0.5 },
  { fx:  0, fz:  1, rotY:  Math.PI },
  { fx: -1, fz:  0, rotY:  Math.PI * 0.5 },
];

const worldRoot = new THREE.Group();
scene.add(worldRoot);

let blockTemplate = null;
let blockInkTemplate = null;
let blockLocalCols = [];

let turnTemplate = null;
let turnInkTemplate = null;
let turnLocalCols = [];

const segments = [];     // active road segments [{ group, ink, cx, cz, dir, kind, turnDir, colliders, lamps }]
let cursor = { x: 0, z: 27.5 };
let cursorDir = 0;
let straightsRemaining = 2;

const BOT_SCALE = 0.19;     // 75% smaller than original 0.76
const player = new THREE.Group();
player.position.set(0.0, 0.14, 10.0); // Grounded on top of Main_Road (Y=0.14)
scene.add(player);

const botVisual = new THREE.Group();
botVisual.rotation.y = Math.PI; // Blender -Y front -> glTF +Z -> flip to face -Z down street!
player.add(botVisual);

// Headlight beams projected from tiny RoboBot's adorable cyan ring eyes (night only)
const eyeBeamL = new THREE.SpotLight('#a8ecff', 14, 12, Math.PI * 0.28, 0.65, 1.4);
eyeBeamL.position.set(-0.08, 0.22, -0.26);
eyeBeamL.target.position.set(-0.22, 0.02, -4.5);
player.add(eyeBeamL, eyeBeamL.target);

const eyeBeamR = new THREE.SpotLight('#a8ecff', 14, 12, Math.PI * 0.28, 0.65, 1.4);
eyeBeamR.position.set(0.08, 0.22, -0.26);
eyeBeamR.target.position.set(0.22, 0.02, -4.5);
player.add(eyeBeamR, eyeBeamR.target);

// Local Blender streetlamp bulb positions
const BLOCK_LAMPS = [
  [-2.2, 4.25,  14.2], [ 2.2, 4.25,  10.2], [-2.2, 4.25,   3.4],
  [ 2.2, 4.25,  -0.2], [-2.2, 4.25,  -4.6], [ 2.2, 4.25,  -9.8],
  [-2.2, 4.25, -14.2],
];
const TURN_LAMPS = [[2.95, 4.25, -3.35]];

// Pool of 6 real dynamic warm PointLights that always illuminate the 6 nearest streetlamps!
const LAMP_POOL_SIZE = 6;
const lampPool = [];
for (let i = 0; i < LAMP_POOL_SIZE; i++) {
  const pl = new THREE.PointLight('#ffbd5c', 36, 16, 1.6);
  pl.position.set(0, 4.25, 0);
  scene.add(pl);
  lampPool.push({ light: pl, phase: i * 1.13 });
}

function localToWorldXZ(lx, lz, cx, cz, rotY) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    x: cx + lx * c + lz * s,
    z: cz - lx * s + lz * c,
  };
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

function spawnBlockAt(cx, cz, dir, isScenery = false) {
  const d = DIRS[dir];
  const g = new THREE.Group();
  const meshClone = blockTemplate.clone(true);
  meshClone.position.z = BLOCK_SHIFT_Z;
  g.add(meshClone);

  const inkClone = blockInkTemplate.clone(true);
  inkClone.position.z = BLOCK_SHIFT_Z;
  inkClone.visible = showInk;
  g.add(inkClone);
  inkGroups.push(inkClone);

  g.position.set(cx, 0, cz);
  g.rotation.y = d.rotY;
  worldRoot.add(g);

  const colliders = isScenery ? [] : blockLocalCols.map((b) => transformBox(b, cx, cz, d.rotY));
  const lamps = BLOCK_LAMPS.map(([lx, ly, lz]) => {
    const w = localToWorldXZ(lx, lz, cx, cz, d.rotY);
    return { x: w.x, y: ly, z: w.z };
  });

  const seg = { group: g, ink: inkClone, cx, cz, dir, kind: 'block', isScenery, colliders, lamps };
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

  // Connect decorative city blocks along the straight-through & opposite side roads
  // so buildings continue naturally on BOTH sides of every turn!
  const straightSceneryCx = cx + d.fx * (TURN_LEN * 0.5 + BLOCK_LEN * 0.5);
  const straightSceneryCz = cz + d.fz * (TURN_LEN * 0.5 + BLOCK_LEN * 0.5);
  spawnBlockAt(straightSceneryCx, straightSceneryCz, entryDir, true);

  const oppDir = turnChoice === 'LEFT' ? (entryDir + 1) % 4 : (entryDir + 3) % 4;
  const od = DIRS[oppDir];
  const oppSceneryCx = cx + od.fx * (TURN_LEN * 0.5 + BLOCK_LEN * 0.5);
  const oppSceneryCz = cz + od.fz * (TURN_LEN * 0.5 + BLOCK_LEN * 0.5);
  spawnBlockAt(oppSceneryCx, oppSceneryCz, oppDir, true);

  // Add soft road-block colliders on the two side-scenery exits so the player stays on the main route
  const straightBlock = transformBox({ name: 'COL_Turn_StraightWall', minX: -3.4, maxX: 3.4, minZ: -TURN_LEN * 0.5 - 0.8, maxZ: -TURN_LEN * 0.5 + 0.1 }, cx, cz, d.rotY);
  const oppX = turnChoice === 'LEFT' ? TURN_LEN * 0.5 : -TURN_LEN * 0.5;
  const oppBlock = transformBox({ name: 'COL_Turn_OppWall', minX: oppX - 0.4, maxX: oppX + 0.4, minZ: -3.4, maxZ: 3.4 }, cx, cz, d.rotY);
  colliders.push(straightBlock, oppBlock);

  const seg = { group: g, ink: inkClone, cx, cz, dir: entryDir, kind: 'turn', turnDir: turnChoice, isScenery: false, colliders, lamps };
  segments.push(seg);
  return seg;
}

function extendCity() {
  const distToEnd = Math.hypot(cursor.x - player.position.x, cursor.z - player.position.z);
  while (Math.hypot(cursor.x - player.position.x, cursor.z - player.position.z) < 115) {
    if (straightsRemaining > 0) {
      const d = DIRS[cursorDir];
      const cx = cursor.x + d.fx * (BLOCK_LEN * 0.5);
      const cz = cursor.z + d.fz * (BLOCK_LEN * 0.5);
      spawnBlockAt(cx, cz, cursorDir, false);
      cursor.x += d.fx * BLOCK_LEN;
      cursor.z += d.fz * BLOCK_LEN;
      straightsRemaining--;
    } else {
      const d = DIRS[cursorDir];
      const cx = cursor.x + d.fx * (TURN_LEN * 0.5);
      const cz = cursor.z + d.fz * (TURN_LEN * 0.5);
      const turnChoice = Math.random() < 0.5 ? 'LEFT' : 'RIGHT';
      spawnTurnAt(cx, cz, cursorDir, turnChoice);
      cursorDir = turnChoice === 'LEFT' ? (cursorDir + 3) % 4 : (cursorDir + 1) % 4;
      const nd = DIRS[cursorDir];
      cursor.x = cx + nd.fx * (TURN_LEN * 0.5);
      cursor.z = cz + nd.fz * (TURN_LEN * 0.5);
      straightsRemaining = 2 + Math.floor(Math.random() * 2); // 2 or 3 blocks between turns!
    }
  }
  // Cull very distant old segments behind player
  while (segments.length > 26) {
    const old = segments[0];
    if (Math.hypot(old.cx - player.position.x, old.cz - player.position.z) < 95) break;
    segments.shift();
    worldRoot.remove(old.group);
    const idx = inkGroups.indexOf(old.ink);
    if (idx !== -1) inkGroups.splice(idx, 1);
  }
}

function buildTemplates(rootScene, targetCols, zShift = 0) {
  rootScene.updateMatrixWorld(true);
  const inkGrp = new THREE.Group();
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
    styleMaterial(obj);

    const nm = obj.name || '';
    const isFoliage = nm.includes('Sakura') || nm.includes('Tree_') || nm.includes('Hedge') || nm.includes('Bamboo_Leaf');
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
  return inkGrp;
}

const gltfLoader = new GLTFLoader();

async function loadAll() {
  loaderStatus.textContent = 'Loading City Block v2 & Turn Intersections…';
  const [cityGltf, turnGltf, botGltf] = await Promise.all([
    gltfLoader.loadAsync('./japanese_city_block_v2.glb'),
    gltfLoader.loadAsync('./city_turn_intersection.glb'),
    gltfLoader.loadAsync('./delivery_robobot_75lkl.glb'),
  ]);

  blockTemplate = cityGltf.scene;
  blockInkTemplate = buildTemplates(blockTemplate, blockLocalCols, BLOCK_SHIFT_Z);

  turnTemplate = turnGltf.scene;
  turnInkTemplate = buildTemplates(turnTemplate, turnLocalCols, 0);

  // Seed initial road segments (straight blocks + random left/right turns connected on both sides!)
  extendCity();

  const botRoot = botGltf.scene;
  botRoot.scale.setScalar(BOT_SCALE);
  botRoot.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    styleMaterial(obj);
  });
  botVisual.add(botRoot);

  // Crisp ink edges locked directly as children of each Robo-Bot mesh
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

  console.log(`Ready! Infinite city with Left/Right turns (${segments.length} initial segments, ${blockLocalCols.length} block colliders, ${turnLocalCols.length} turn colliders).`);
  loaderEl.classList.add('hidden');
}

loadAll().catch((err) => {
  loaderStatus.textContent = 'Failed to load GLB assets. Check local HTTP server.';
  console.error(err);
});

// ------------------------------------------------------------
// 6. Render Mode Switch: Night -> Soft Preview (Blender Material Preview) -> Day
// ------------------------------------------------------------
const MODES = ['night', 'soft', 'day'];
let modeIdx = 0; // 'night'
let isNight = true;
let bloomEnabled = true;

const btnMode = document.getElementById('btn-mode');
const btnInk = document.getElementById('btn-ink');
const btnBloom = document.getElementById('btn-bloom');

function applyRenderMode() {
  const mode = MODES[modeIdx];
  isNight = mode === 'night';

  if (mode === 'night') {
    document.body.className = 'mode-night';
    btnMode.textContent = 'Night Mode';
    btnMode.classList.add('active');
    modeLabel.textContent = 'Infinite City · Nighttime Render';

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
    // Closely matches Blender's bright, airy, pastel Material Preview!
    document.body.className = 'mode-soft';
    btnMode.textContent = 'Soft Preview';
    btnMode.classList.add('active');
    modeLabel.textContent = 'Infinite City · Soft Material Preview';

    scene.background.set('#737a86');
    scene.fog.color.set('#848c99');
    scene.fog.density = 0.003;
    skyMat.uniforms.topColor.value.set('#5e6570');
    skyMat.uniforms.midColor.value.set('#737b87');
    skyMat.uniforms.botColor.value.set('#8e96a3');
    stars.visible = false;
    moonGroup.visible = false;
    sunDisc.visible = false;

    // Bright airy studio-HDRI ambient fill + gentle soft cast shadows (just like Blender!)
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
    // Soft unblown creamy windows like Material Preview
    for (const r of emissiveRecords) r.mat.emissiveIntensity = r.nightIntensity * 0.30;
    // Apply exact bright pastel anime colors + mottled asphalt road texture!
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
    modeLabel.textContent = 'Infinite City · Normal Daylight Render';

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
// 7. Vehicle Physics Controls & AABB Collision Resolution
// ------------------------------------------------------------
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR') resetVehicle();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

let speed = 0;         // m/s along player heading
let heading = 0;       // radians (0 = facing -Z down the street)
let distanceTraveled = 0;
let hitTimer = 0;
let smoothSteer = 0;
let bobPhase = 0;      // accumulated phase (prevents sin-phase jumping when speed changes!)
const camLookTarget = new THREE.Vector3(0, 0.35, 6.0);
const BOT_HALF_X = 0.14;
const BOT_HALF_Z = 0.24;

function resetVehicle() {
  player.position.set(0.0, 0.14, 10.0);
  heading = 0;
  speed = 0;
  smoothSteer = 0;
  player.rotation.y = 0;
  distanceTraveled = 0;
}

function resolveCollisions(nextX, nextZ) {
  let x = nextX;
  let z = nextZ;
  let hit = false;

  for (const seg of segments) {
    if (seg.colliders.length === 0) continue;
    if (Math.hypot(seg.cx - x, seg.cz - z) > 28) continue;
    for (const c of seg.colliders) {
      const overlapX = (x + BOT_HALF_X > c.minX) && (x - BOT_HALF_X < c.maxX);
      const overlapZ = (z + BOT_HALF_Z > c.minZ) && (z - BOT_HALF_Z < c.maxZ);
      if (overlapX && overlapZ) {
        hit = true;
        const pushLeft  = (x + BOT_HALF_X) - c.minX;
        const pushRight = c.maxX - (x - BOT_HALF_X);
        const pushBack  = (z + BOT_HALF_Z) - c.minZ;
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
// 8. Main Game Loop
// ------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.033);
  const elapsed = clock.elapsedTime;

  const fwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
  const rawSteer = (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) - (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
  const braking = !!keys['Space'];

  // Framerate-independent exponential smoothing helper
  const damp = (rate) => 1 - Math.exp(-rate * dt);

  // Smooth acceleration / coast / brake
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

  // Silky-smooth steering response
  smoothSteer = THREE.MathUtils.lerp(smoothSteer, rawSteer, damp(10.0));
  const steerFactor = Math.min(1, Math.abs(speed) / 1.4) * (speed >= -0.05 ? 1 : -1);
  heading += smoothSteer * steerFactor * dt * 2.15;

  // Compute proposed position & slide smoothly along colliders
  const dx = -Math.sin(heading) * speed * dt;
  const dz = -Math.cos(heading) * speed * dt;
  const res = resolveCollisions(player.position.x + dx, player.position.z + dz);

  if (res.hit) {
    speed *= Math.exp(-1.6 * dt);
    hitTimer = 0.22;
  }

  const movedDist = Math.hypot(res.x - player.position.x, res.z - player.position.z);
  distanceTraveled += movedDist;

  player.position.x = res.x;
  player.position.z = res.z;
  player.rotation.y = heading;

  // Silky-smooth phase-accumulated suspension bob (zero jumping/flickering!) & steering lean
  const speedRatio = Math.min(1, Math.abs(speed) / 6.0);
  bobPhase += dt * (2.5 + Math.abs(speed) * 1.4);
  const targetBob = Math.sin(bobPhase) * 0.006 * speedRatio;
  botVisual.position.y = THREE.MathUtils.lerp(botVisual.position.y, targetBob, damp(12.0));
  botVisual.rotation.z = THREE.MathUtils.lerp(botVisual.rotation.z, -smoothSteer * steerFactor * 0.06, damp(9.0));
  botVisual.rotation.x = THREE.MathUtils.lerp(botVisual.rotation.x, -fwd * 0.032, damp(8.0));

  // Dynamically extend winding city blocks & turns ahead of the player!
  if (blockTemplate && turnTemplate) extendCity();

  // Assign the 6 real working warm PointLights to the 6 nearest streetlamps at Night!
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

  // Show subtle turn indicator when approaching an intersection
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

  // Keep sky dome & directional shadow frustum centered on player
  skyGroup.position.set(player.position.x, 0, player.position.z);
  keyLight.position.set(player.position.x - 14, 26, player.position.z + 12);
  keyLight.target.position.copy(player.position);
  rimLight.position.set(player.position.x + 14, 18, player.position.z - 22);
  rimLight.target.position.copy(player.position);

  // Smoothly damped close-up chase camera scaled for the tiny Robo-Box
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

  // Update HUD
  speedNum.textContent = Math.round(Math.abs(speed) * 3.6);
  distNum.textContent = Math.round(distanceTraveled);
  hitTimer = Math.max(0, hitTimer - dt);
  hitPill.classList.toggle('show', hitTimer > 0);

  composer.render();
}

animate();
