import * as THREE from 'three';
import { DIRS, DROPOFF_RADIUS, ERA_CONFIGS, GATE_EXIT_DIST, GATE_TRIGGER_DIST, PLAYER_CONFIG, SCHOOL_CONFIG, TURN_LEN } from '../config.js';
import { localToWorldXZ } from './WorldManager.js';

/**
 * Owns randomized multi-turn delivery route planning, Era gate state machine,
 * delivery progression, and score tracking. Communicates purely via EventBus.
 */
export class MissionManager {
  constructor(bus, world, beacon) {
    this.bus = bus;
    this.world = world;
    this.beacon = beacon;

    this.missionNumber = 0;
    this.deliveriesDone = 0;
    this.mission = null;
    this.gateAnimActive = false;

    this.bus.on('gate:selectEra', ({ era }) => this.tryUnlockGate(era));
    this.bus.on('input:digit', ({ digit }) => {
      if (!this.mission || this.mission.phase !== 'AT_GATE') return;
      const map = { 1: 'old', 2: 'wartime', 3: 'y2k', 4: 'modern' };
      if (map[digit]) this.tryUnlockGate(map[digit]);
    });
  }

  get activeEraTitle() {
    if (this.mission && this.mission.phase === 'ENTERED_ERA') {
      return ERA_CONFIGS[this.mission.targetEra].title;
    }
    return 'Modern City';
  }

  _buildPlan() {
    const numTurns = this.missionNumber === 1 ? 3 : (2 + Math.floor(Math.random() * 2));
    const legs = [];
    for (let i = 0; i < numTurns; i++) {
      const blocks = i === 0 ? (1 + Math.floor(Math.random() * 2)) : 1;
      const turn = Math.random() < 0.5 ? 'LEFT' : 'RIGHT';
      legs.push({ blocks, turn });
    }
    return { legs, finalApproachBlocks: 1 };
  }

  startNewMission(preserveBotInkHandle) {
    if (this.mission && this.mission.gate) {
      this.world.removeGate(this.mission.gate);
    }
    this.world.clear(preserveBotInkHandle);
    this.beacon.hide();
    this.gateAnimActive = false;
    this.missionNumber++;

    const pool = this.missionNumber === 1 ? ['old', 'wartime', 'y2k'] : ['old', 'wartime', 'y2k', 'modern'];
    const targetEra = pool[Math.floor(Math.random() * pool.length)];

    const plan = this._buildPlan();
    let curX = 0;
    let curZ = PLAYER_CONFIG.startEdgeZ;
    let curDir = 0;

    const milestones = [];
    const stepLabels = [];

    for (let li = 0; li < plan.legs.length; li++) {
      const leg = plan.legs[li];
      for (let b = 0; b < leg.blocks; b++) {
        const d = DIRS[curDir];
        this.world.spawnEraBlockAt('modern', curX + d.fx * 17.5, curZ + d.fz * 17.5, curDir, false);
        curX += d.fx * 35.0;
        curZ += d.fz * 35.0;
      }
      const dTurn = DIRS[curDir];
      const tcx = curX + dTurn.fx * (TURN_LEN * 0.5);
      const tcz = curZ + dTurn.fz * (TURN_LEN * 0.5);
      const turnSeg = this.world.spawnTurnAt(tcx, tcz, curDir, leg.turn);
      curDir = leg.turn === 'LEFT' ? (curDir + 3) % 4 : (curDir + 1) % 4;
      const nd = DIRS[curDir];
      curX = tcx + nd.fx * (TURN_LEN * 0.5);
      curZ = tcz + nd.fz * (TURN_LEN * 0.5);

      const blkText = leg.blocks === 1 ? '1 block' : `${leg.blocks} blocks`;
      const arrow = leg.turn === 'LEFT' ? 'LEFT ↰' : 'RIGHT ↱';
      stepLabels.push(`${li === 0 ? 'After' : 'Pass'} ${blkText}, turn ${arrow}`);
      milestones.push({ turnSeq: turnSeg.seqIndex, stepIdx: li });
    }

    for (let b = 0; b < plan.finalApproachBlocks; b++) {
      const d = DIRS[curDir];
      this.world.spawnEraBlockAt('modern', curX + d.fx * 17.5, curZ + d.fz * 17.5, curDir, false);
      curX += d.fx * 35.0;
      curZ += d.fz * 35.0;
    }

    const gateStepIdx = stepLabels.length;
    stepLabels.push('Reach roadblock & unlock destination Era');
    const deliverStepIdx = stepLabels.length;
    stepLabels.push('Enter Era block & drop off delivery');

    const gate = this.world.spawnEraGateAt(curX, curZ, curDir, targetEra);

    this.mission = {
      targetEra,
      legs: plan.legs,
      milestones,
      gateStepIdx,
      deliverStepIdx,
      stepLabels,
      activeStepIdx: 0,
      phase: 'NAVIGATING',
      gate,
      edgeX: curX,
      edgeZ: curZ,
      edgeDir: curDir,
      dropPos: null,
    };

    this.bus.emit('gate:visibility', { visible: false });
    this.bus.emit('complete:hide');
    this.bus.emit('era:changed', { eraTitle: 'Modern City' });
    this._emitNavState();
  }

  tryUnlockGate(selectedEra) {
    if (!this.mission || this.mission.gate.unlocked) return;

    if (selectedEra !== this.mission.targetEra) {
      this.bus.emit('gate:mismatch', {
        message: 'Mismatch! Look closely at the 3D hoarding & barrier materials.',
      });
      return;
    }

    const m = this.mission;
    m.gate.unlocked = true;
    m.phase = 'ENTERED_ERA';
    m.activeStepIdx = m.deliverStepIdx;
    this.gateAnimActive = true;

    const colIdx = m.gate.colliderSeg.colliders.indexOf(m.gate.collider);
    if (colIdx !== -1) m.gate.colliderSeg.colliders.splice(colIdx, 1);
    m.gate.curtain.visible = false;

    const cfg = ERA_CONFIGS[m.targetEra];
    const d = DIRS[m.edgeDir];
    let cx = m.edgeX;
    let cz = m.edgeZ;
    const bcx = cx + d.fx * (cfg.blockLen * 0.5);
    const bcz = cz + d.fz * (cfg.blockLen * 0.5);
    this.world.spawnEraBlockAt(m.targetEra, bcx, bcz, m.edgeDir, false);
    const dropW = localToWorldXZ(cfg.dropLocal[0], cfg.dropLocal[1], bcx, bcz, d.rotY);
    m.dropPos = new THREE.Vector3(dropW.x, 0.14, dropW.z);
    this.beacon.showAt(m.dropPos);

    cx += d.fx * cfg.blockLen;
    cz += d.fz * cfg.blockLen;
    this.world.spawnEraBlockAt('school', cx + d.fx * (SCHOOL_CONFIG.blockLen * 0.5), cz + d.fz * (SCHOOL_CONFIG.blockLen * 0.5), m.edgeDir, false);

    this.bus.emit('gate:visibility', { visible: false });
    this.bus.emit('era:changed', { eraTitle: cfg.title });
    this._emitNavState();
  }

  startSchoolExtension(preserveBotInkHandle) {
    if (this.mission && this.mission.gate) {
      this.world.removeGate(this.mission.gate);
    }
    this.world.clear(preserveBotInkHandle);
    this.beacon.hide();
    this.gateAnimActive = false;
    this.missionNumber++;

    this.world.spawnEraBlockAt('modern', 0, 0, 0, false);
    const schoolCenterZ = -17.5 - SCHOOL_CONFIG.blockLen * 0.5;
    this.world.spawnEraBlockAt('school', 0, schoolCenterZ, 0, false);

    const dropPos = new THREE.Vector3(SCHOOL_CONFIG.dropLocal[0], 0.14, schoolCenterZ + SCHOOL_CONFIG.dropLocal[1]);
    this.beacon.showAt(dropPos);

    this.mission = {
      targetEra: 'school',
      legs: [],
      milestones: [],
      gateStepIdx: 0,
      deliverStepIdx: 1,
      stepLabels: [
        'Leave Modern block onto School Road',
        'Turn RIGHT into open School Gate to portico',
      ],
      activeStepIdx: 0,
      phase: 'ENTERED_ERA',
      gate: { unlocked: true, group: null },
      edgeX: 0,
      edgeZ: -17.5,
      edgeDir: 0,
      dropPos,
    };

    this.bus.emit('gate:visibility', { visible: false });
    this.bus.emit('complete:hide');
    this.bus.emit('era:changed', { eraTitle: SCHOOL_CONFIG.title });
    this._emitNavState();
  }

  completeDelivery() {
    if (!this.mission || this.mission.phase === 'COMPLETE') return;
    this.mission.phase = 'COMPLETE';
    this.mission.activeStepIdx = this.mission.stepLabels.length;
    this.deliveriesDone++;
    this.beacon.hide();

    const info = this.mission.targetEra === 'school' ? SCHOOL_CONFIG : ERA_CONFIGS[this.mission.targetEra];
    this.bus.emit('score:changed', { score: this.deliveriesDone });
    this.bus.emit('complete:show', {
      title: `Delivered to ${info.dropName}!`,
      sub: this.mission.targetEra === 'school'
        ? 'Reached the Old High School District!'
        : `Unlocked ${info.title} (${this.mission.legs.length} turns navigated).`,
    });
    this._emitNavState();
  }

  update(playerPos, dt) {
    if (!this.mission) return;
    const m = this.mission;

    if (m.phase === 'NAVIGATING' || m.phase === 'AT_GATE') {
      const closest = this.world.findClosestRouteSegment(playerPos.x, playerPos.z);
      if (closest) {
        let newStep = 0;
        for (const ms of m.milestones) {
          if (closest.seqIndex > ms.turnSeq) newStep = ms.stepIdx + 1;
        }
        newStep = Math.min(newStep, m.gateStepIdx);
        if (newStep !== m.activeStepIdx) {
          m.activeStepIdx = newStep;
          this._emitNavState();
        }
      }

      const distToGate = Math.hypot(m.gate.posX - playerPos.x, m.gate.posZ - playerPos.z);
      if (!m.gate.unlocked && distToGate < GATE_TRIGGER_DIST) {
        if (m.phase !== 'AT_GATE') {
          m.phase = 'AT_GATE';
          m.activeStepIdx = m.gateStepIdx;
          this.bus.emit('gate:visibility', { visible: true });
          this._emitNavState();
        }
      } else if (m.phase === 'AT_GATE' && distToGate > GATE_EXIT_DIST) {
        m.phase = 'NAVIGATING';
        this.bus.emit('gate:visibility', { visible: false });
        this._emitNavState();
      }
    } else if (m.phase === 'ENTERED_ERA' && m.dropPos) {
      if (Math.hypot(m.dropPos.x - playerPos.x, m.dropPos.z - playerPos.z) < DROPOFF_RADIUS) {
        this.completeDelivery();
      }
    }

    if (this.gateAnimActive && m.gate.unlocked) {
      const damp = 1 - Math.exp(-4.5 * dt);
      m.gate.barGroup.position.x = THREE.MathUtils.lerp(m.gate.barGroup.position.x, 3.8, damp);
      m.gate.barGroup.rotation.y = THREE.MathUtils.lerp(m.gate.barGroup.rotation.y, 0.95, damp);
    }
  }

  _emitNavState() {
    if (!this.mission) return;
    const m = this.mission;
    const info = m.targetEra === 'school' ? SCHOOL_CONFIG : ERA_CONFIGS[m.targetEra];

    let eraBadge = 'ERA: INSPECT GATE';
    let nextText = m.stepLabels[m.activeStepIdx] || 'Follow the street ahead';
    if (m.phase === 'AT_GATE') {
      eraBadge = 'GATE LOCKED · CHOOSE ERA';
      nextText = 'Road blocked! Match the construction signboard to unlock Era.';
    } else if (m.phase === 'ENTERED_ERA') {
      eraBadge = info.title.toUpperCase();
      nextText = m.targetEra === 'school'
        ? 'Drive onto School Road & turn right into the open School Gate!'
        : `Entered ${info.label}! Drive to the glowing Drop-Off Pad.`;
    } else if (m.phase === 'COMPLETE') {
      eraBadge = 'DELIVERY COMPLETE';
      nextText = `Delivered to ${info.dropName}!`;
    }

    this.bus.emit('mission:updated', {
      missionNumber: this.missionNumber,
      eraBadge,
      nextText,
      stepLabels: m.stepLabels,
      activeStepIdx: m.activeStepIdx,
    });
  }
}
