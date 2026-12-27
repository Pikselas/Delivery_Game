import * as THREE from 'three';
import { DIRS, TURN_LAMPS, TURN_LEN } from '../config.js';

export function localToWorldXZ(lx, lz, cx, cz, rotY) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return { x: cx + lx * c + lz * s, z: cz - lx * s + lz * c };
}

export function transformBox(box, cx, cz, rotY) {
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

/**
 * Manages spawned 3D city blocks, turn intersections, side-branch scenery,
 * and era-specific roadblock gates inside worldRoot.
 */
export class WorldManager {
  constructor(scene, materialLibrary) {
    this.worldRoot = new THREE.Group();
    scene.add(this.worldRoot);
    this.materials = materialLibrary;

    this.eraTemplates = {};
    this.roadblockTemplates = {};
    this.turnTpl = null;

    this.segments = [];
    this.seqCounter = 0;
  }

  setTemplates({ eraTemplates, roadblockTemplates, turnTpl }) {
    this.eraTemplates = eraTemplates;
    this.roadblockTemplates = roadblockTemplates;
    this.turnTpl = turnTpl;
  }

  clear(preserveBotInkHandle = null) {
    for (const s of this.segments) {
      this.worldRoot.remove(s.group);
    }
    this.segments.length = 0;
    this.seqCounter = 0;
    this.materials.clearDynamicInkGroups();
    if (preserveBotInkHandle) this.materials.registerInkGroup(preserveBotInkHandle);
  }

  spawnEraBlockAt(eraId, cx, cz, dir, isScenery = false) {
    const tpl = this.eraTemplates[eraId];
    const cfg = tpl.cfg;
    const d = DIRS[dir];
    const g = new THREE.Group();
    const sx = cfg.xShift || 0;

    const meshClone = tpl.template.clone(true);
    meshClone.position.set(sx, cfg.yShift, cfg.zShift);
    g.add(meshClone);

    const inkClone = tpl.inkTemplate.clone(true);
    inkClone.position.set(sx, cfg.yShift, cfg.zShift);
    this.materials.registerInkGroup(inkClone);
    g.add(inkClone);

    g.position.set(cx, 0, cz);
    g.rotation.y = d.rotY;
    this.worldRoot.add(g);

    const colliders = isScenery ? [] : tpl.localCols.map((b) => transformBox(b, cx, cz, d.rotY));
    const lamps = tpl.localLamps.map(([lx, ly, lz]) => {
      const w = localToWorldXZ(lx, lz, cx, cz, d.rotY);
      return { x: w.x, y: ly, z: w.z };
    });

    const seg = {
      seqIndex: this.seqCounter++,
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
    this.segments.push(seg);
    return seg;
  }

  spawnTurnAt(cx, cz, entryDir, turnChoice) {
    const d = DIRS[entryDir];
    const g = new THREE.Group();

    const meshClone = this.turnTpl.template.clone(true);
    g.add(meshClone);

    const inkClone = this.turnTpl.inkTemplate.clone(true);
    this.materials.registerInkGroup(inkClone);
    g.add(inkClone);

    g.position.set(cx, 0, cz);
    g.rotation.y = d.rotY;
    this.worldRoot.add(g);

    const colliders = this.turnTpl.localCols.map((b) => transformBox(b, cx, cz, d.rotY));
    const lamps = TURN_LAMPS.map(([lx, ly, lz]) => {
      const w = localToWorldXZ(lx, lz, cx, cz, d.rotY);
      return { x: w.x, y: ly, z: w.z };
    });

    // Side-branch Modern scenery blocks so intersections connect naturally on both sides
    const straightSceneryCx = cx + d.fx * (TURN_LEN * 0.5 + 35.0 * 0.5);
    const straightSceneryCz = cz + d.fz * (TURN_LEN * 0.5 + 35.0 * 0.5);
    this.spawnEraBlockAt('modern', straightSceneryCx, straightSceneryCz, entryDir, true);

    const oppDir = turnChoice === 'LEFT' ? (entryDir + 1) % 4 : (entryDir + 3) % 4;
    const od = DIRS[oppDir];
    const oppSceneryCx = cx + od.fx * (TURN_LEN * 0.5 + 35.0 * 0.5);
    const oppSceneryCz = cz + od.fz * (TURN_LEN * 0.5 + 35.0 * 0.5);
    this.spawnEraBlockAt('modern', oppSceneryCx, oppSceneryCz, oppDir, true);

    const straightBlock = transformBox(
      { name: 'COL_Turn_StraightWall', minX: -3.4, maxX: 3.4, minZ: -TURN_LEN * 0.5 - 0.8, maxZ: -TURN_LEN * 0.5 + 0.1 },
      cx, cz, d.rotY
    );
    const oppX = turnChoice === 'LEFT' ? TURN_LEN * 0.5 : -TURN_LEN * 0.5;
    const oppBlock = transformBox(
      { name: 'COL_Turn_OppWall', minX: oppX - 0.4, maxX: oppX + 0.4, minZ: -3.4, maxZ: 3.4 },
      cx, cz, d.rotY
    );
    colliders.push(straightBlock, oppBlock);

    const seg = {
      seqIndex: this.seqCounter++,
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
    this.segments.push(seg);
    return seg;
  }

  spawnEraGateAt(edgeX, edgeZ, dir, targetEra) {
    const rb = this.roadblockTemplates[targetEra];
    const d = DIRS[dir];
    const gateGroup = new THREE.Group();
    gateGroup.position.set(edgeX, 0.14, edgeZ);
    gateGroup.rotation.y = d.rotY;
    this.worldRoot.add(gateGroup);

    const barGroup = new THREE.Group();
    barGroup.position.set(0, 0, 1.8);
    const barMesh = rb.gateTpl.template.clone(true);
    const barInk = rb.gateTpl.inkTemplate.clone(true);
    this.materials.registerInkGroup(barInk);
    barGroup.add(barMesh, barInk);
    gateGroup.add(barGroup);

    const hoardPositions = [
      { x: -1.85, z: 0.45, ry: 0.22 },
      { x: 1.85, z: 0.45, ry: -0.22 },
    ];
    for (const hp of hoardPositions) {
      const hMesh = rb.hoardTpl.template.clone(true);
      const hInk = rb.hoardTpl.inkTemplate.clone(true);
      this.materials.registerInkGroup(hInk);
      const hg = new THREE.Group();
      hg.position.set(hp.x, 0, hp.z);
      hg.rotation.y = hp.ry;
      hg.add(hMesh, hInk);
      gateGroup.add(hg);
    }

    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 11),
      new THREE.MeshBasicMaterial({ color: '#091126', side: THREE.DoubleSide })
    );
    curtain.position.set(0, 5.2, -0.4);
    gateGroup.add(curtain);

    const gateCol = transformBox(
      { name: 'COL_ERA_GATE', minX: -4.2, maxX: 4.2, minZ: 1.1, maxZ: 2.5 },
      edgeX, edgeZ, d.rotY
    );

    const lastSeg = this.segments[this.segments.length - 1];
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

  removeGate(gate) {
    if (gate && gate.group) this.worldRoot.remove(gate.group);
  }

  findClosestRouteSegment(x, z) {
    let closest = null;
    let bestD = Infinity;
    for (const seg of this.segments) {
      if (seg.isScenery) continue;
      const d = Math.hypot(seg.cx - x, seg.cz - z);
      if (d < bestD) { bestD = d; closest = seg; }
    }
    return closest;
  }

  findUpcomingTurn(x, z) {
    for (const seg of this.segments) {
      if (seg.kind === 'turn') {
        const d = Math.hypot(seg.cx - x, seg.cz - z);
        if (d < 28 && d > 4) {
          return seg.turnDir === 'LEFT' ? '↰ LEFT TURN' : '↱ RIGHT TURN';
        }
      }
    }
    return '';
  }
}
