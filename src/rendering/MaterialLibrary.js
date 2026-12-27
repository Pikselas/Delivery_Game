import * as THREE from 'three';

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

const SOFT_OVERRIDE = {
  City_Road: ['#6e8096', 0.78], City_Sidewalk: ['#a6aab5', 0.85], City_Bark: ['#8f6f60', 0.84],
  City_Pole: ['#8d7d76', 0.84], City_Sakura1: ['#f4d2dc', 0.84], City_Sakura2: ['#f9e2ea', 0.84],
  City_Green1: ['#86be82', 0.86], City_Green2: ['#9cd296', 0.86], City_White: ['#f2f0ea', 0.78],
  City_Yellow: ['#e6cc6e', 0.78], Dark_Iron: ['#5e6572', 0.62], Dark_Metal: ['#68707d', 0.62],
  City_Iron: ['#5e6572', 0.62], Apt_Metal: ['#68707d', 0.62], Shop_Metal: ['#68707d', 0.62],
  Bot_Charcoal: ['#585f6c', 0.60], Bot_Tire: ['#464c58', 0.80], Prop_Tire: ['#464c58', 0.80],
  Truck_Teal: ['#5cbcb4', 0.54], Y2K_Asphalt: ['#5d6b7d', 0.78],
  Dist_AsphaltRoad: ['#6e8096', 0.78], Dist_RoadLine: ['#f2f0ea', 0.78],
  Dist_SideCurb: ['#9aa0ad', 0.84], HS_DirtYard: ['#cfa878', 0.86],
  HS_YardGrassEdge: ['#6f9f63', 0.86], Dist_BaseGreen: ['#6f9e65', 0.86],
  Dist_HedgeGreen: ['#5d8f58', 0.86], Dist_GreenTree: ['#64995c', 0.86],
  Hill_OliveNear: ['#6d9164', 0.88], Hill_SageFar: ['#809e8d', 0.90],
  Sakura_PinkSoft: ['#eb9cb8', 0.84], Sakura_PinkLight: ['#f5c2d4', 0.84],
  HS_CreamStucco: ['#e0d2ba', 0.82], HS_WeatheredWood: ['#9e714c', 0.82],
  HS_DarkTimber: ['#634a38', 0.80], HS_CharcoalRoof: ['#5d6272', 0.76],
  HS_RustBrownRoof: ['#9e634b', 0.78], HS_FenceGreen: ['#5a876c', 0.78],
  HS_ShedMintDoor: ['#78b39e', 0.80], HS_WinGlass: ['#648cae', 0.45],
  HS_WinWarmReflect: ['#d4a46a', 0.55], HS_ChalkWhite: ['#f2efe6', 0.80],
};

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334254';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 3 + Math.random() * 11;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(98, 120, 148, 0.42)' : 'rgba(30, 39, 52, 0.44)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 12);
  return tex;
}

function makeInkHullMaterial(thickness = 0.038) {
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

/**
 * Owns painterly material creation, Grease Pencil ink materials,
 * and Night/Soft/Day material tint/emission registries.
 */
export class MaterialLibrary {
  constructor() {
    this.asphaltTex = makeAsphaltTexture();
    this.treeHullMat = makeInkHullMaterial(0.036);
    this.propHullMat = makeInkHullMaterial(0.022);
    this.inkMat = new THREE.LineBasicMaterial({ color: '#111119', transparent: true, opacity: 0.90 });

    this.emissiveRecords = [];
    this.modeTintRecords = [];
    this.inkGroups = [];
    this.showInk = true;
  }

  registerInkGroup(group) {
    group.visible = this.showInk;
    this.inkGroups.push(group);
  }

  setInkVisible(visible) {
    this.showInk = visible;
    for (const g of this.inkGroups) g.visible = visible;
  }

  clearDynamicInkGroups() {
    this.inkGroups.length = 0;
  }

  styleMaterial(obj, preserveBaked = false) {
    const mat = obj.material;
    if (!mat) return;
    const base = (mat.name || '').split('.')[0];

    if (EM_MAP[base]) {
      const [hex, intensity] = EM_MAP[base];
      const m = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: intensity,
        roughness: 0.3,
      });
      this.emissiveRecords.push({ mat: m, nightIntensity: intensity });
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
      this.modeTintRecords.push({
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

    if (preserveBaked) {
      const emLum = mat.emissive ? (mat.emissive.r + mat.emissive.g + mat.emissive.b) : 0;
      const lname = base.toLowerCase();
      const isGlow = emLum > 0.12 || lname.includes('glow') || lname.includes('led_') || lname.includes('lantern');
      if (isGlow) {
        const col = emLum > 0.12 ? mat.emissive.clone() : mat.color.clone();
        const intensity = Math.min(2.4, Math.max(1.4, mat.emissiveIntensity || 1.9));
        const m = new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: intensity,
          roughness: 0.3,
        });
        this.emissiveRecords.push({ mat: m, nightIntensity: intensity });
        obj.material = m;
      } else {
        const isRoad = (lname.includes('road') || lname.includes('asphalt')) &&
          !lname.includes('line') && !lname.includes('stripe') && !lname.includes('dash') && !lname.includes('mark');
        const nightCol = mat.color ? mat.color.clone() : new THREE.Color('#b0b0b0');
        const m = new THREE.MeshStandardMaterial({
          color: nightCol,
          roughness: isRoad ? 0.42 : 0.82,
          metalness: 0.04,
        });
        const soft = SOFT_OVERRIDE[base];
        this.modeTintRecords.push({
          mat: m,
          nightColor: nightCol.clone(),
          softColor: soft ? new THREE.Color(soft[0]) : nightCol.clone().lerp(new THREE.Color('#f4f6fa'), 0.06),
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

  applyRenderMode(mode) {
    if (mode === 'night') {
      for (const r of this.emissiveRecords) r.mat.emissiveIntensity = r.nightIntensity;
      for (const t of this.modeTintRecords) {
        t.mat.color.copy(t.nightColor);
        t.mat.roughness = t.nightRough;
        t.mat.metalness = t.nightMetal;
        if (t.isRoad && t.mat.map) { t.mat.map = null; t.mat.needsUpdate = true; }
      }
    } else if (mode === 'soft') {
      for (const r of this.emissiveRecords) r.mat.emissiveIntensity = r.nightIntensity * 0.30;
      for (const t of this.modeTintRecords) {
        t.mat.color.copy(t.softColor);
        t.mat.roughness = t.softRough;
        t.mat.metalness = t.softMetal;
        if (t.isRoad && t.mat.map !== this.asphaltTex) {
          t.mat.map = this.asphaltTex;
          t.mat.color.set('#7a8799');
          t.mat.needsUpdate = true;
        }
      }
    } else {
      for (const r of this.emissiveRecords) r.mat.emissiveIntensity = r.nightIntensity * 0.14;
      for (const t of this.modeTintRecords) {
        t.mat.color.copy(t.nightColor);
        t.mat.roughness = t.nightRough;
        t.mat.metalness = t.nightMetal;
        if (t.isRoad && t.mat.map) { t.mat.map = null; t.mat.needsUpdate = true; }
      }
    }
  }
}
