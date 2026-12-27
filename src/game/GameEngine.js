import * as THREE from 'three';
import { CAMERA_CONFIG, BLOCK_LAMPS_MODERN, PLAYER_CONFIG, SCHOOL_CONFIG } from '../config.js';
import { TemplateBuilder } from '../rendering/TemplateBuilder.js';
import { PhysicsController } from './PhysicsController.js';
import { WorldManager } from './WorldManager.js';
import { DropOffBeacon } from './DropOffBeacon.js';
import { MissionManager } from './MissionManager.js';

/**
 * Coordinates the live game loop, player RoboBot hierarchy, chase camera,
 * physics, world streaming, missions, and rendering without touching the DOM.
 */
export class GameEngine {
  constructor(bus, pipeline) {
    this.bus = bus;
    this.pipeline = pipeline;

    this.templateBuilder = new TemplateBuilder(pipeline.materials);
    this.physics = new PhysicsController(bus);
    this.world = new WorldManager(pipeline.scene, pipeline.materials);
    this.beacon = new DropOffBeacon(pipeline.scene);
    this.missions = new MissionManager(bus, this.world, this.beacon);

    this.player = new THREE.Group();
    this.player.position.set(PLAYER_CONFIG.spawnX, PLAYER_CONFIG.spawnY, PLAYER_CONFIG.spawnZ);
    pipeline.scene.add(this.player);

    this.botVisual = new THREE.Group();
    this.botVisual.rotation.y = Math.PI;
    this.player.add(this.botVisual);

    pipeline.sky.attachHeadlights(this.player);

    this.botInkHandle = null;
    this.camLookTarget = new THREE.Vector3(0, 0.35, 6.0);
    this.clock = new THREE.Clock();
    this._running = false;

    this.bus.on('input:reset', () => this.resetMission());
    this.bus.on('mission:next', () => this.resetMission());
    this.bus.on('world:gotoSchool', () => this.visitSchoolDistrict());
    this.bus.on('input:enter', () => {
      if (this.missions.mission && this.missions.mission.phase === 'COMPLETE') {
        this.resetMission();
      }
    });
  }

  initFromAssets(assets) {
    const eraTemplates = {};
    const roadblockTemplates = {};

    for (const [key, entry] of Object.entries(assets.eras)) {
      const cfg = entry.cfg;
      const builtBlock = this.templateBuilder.build(entry.blockScene, {
        zShift: cfg.zShift,
        preserveBaked: cfg.preserveBaked,
        defaultLamps: key === 'modern' ? BLOCK_LAMPS_MODERN : null,
      });
      eraTemplates[key] = { ...builtBlock, cfg };

      roadblockTemplates[key] = {
        gateTpl: this.templateBuilder.build(entry.gateScene, { preserveBaked: true }),
        hoardTpl: this.templateBuilder.build(entry.hoardScene, { preserveBaked: true }),
      };
    }

    // Build Old High School District template as an extendable special location!
    const builtSchool = this.templateBuilder.build(assets.schoolScene, {
      xShift: SCHOOL_CONFIG.xShift,
      zShift: SCHOOL_CONFIG.zShift,
      preserveBaked: SCHOOL_CONFIG.preserveBaked,
      defaultLamps: SCHOOL_CONFIG.defaultLamps,
      extraCols: SCHOOL_CONFIG.extraCols,
    });
    eraTemplates.school = { ...builtSchool, cfg: SCHOOL_CONFIG };

    const turnTpl = this.templateBuilder.build(assets.turnScene, { preserveBaked: false });
    this.world.setTemplates({ eraTemplates, roadblockTemplates, turnTpl });

    const { root, inkHandle } = this.templateBuilder.buildBot(assets.botScene, PLAYER_CONFIG.scale);
    this.botVisual.add(root);
    this.botInkHandle = inkHandle;
    this.pipeline.materials.registerInkGroup(inkHandle);

    this.resetMission();
    this.startLoop();
  }

  resetMission() {
    this.player.position.set(PLAYER_CONFIG.spawnX, PLAYER_CONFIG.spawnY, PLAYER_CONFIG.spawnZ);
    this.player.rotation.y = 0;
    this.physics.reset();
    this.missions.startNewMission(this.botInkHandle);
  }

  visitSchoolDistrict() {
    this.player.position.set(0.0, PLAYER_CONFIG.spawnY, -10.0);
    this.player.rotation.y = 0;
    this.physics.reset();
    this.missions.startSchoolExtension(this.botInkHandle);
  }

  startLoop() {
    if (this._running) return;
    this._running = true;
    const tick = () => {
      if (!this._running) return;
      requestAnimationFrame(tick);
      this._updateFrame();
    };
    tick();
  }

  _updateFrame() {
    const dt = Math.min(this.clock.getDelta(), 0.033);
    const elapsed = this.clock.elapsedTime;
    const damp = (rate) => 1 - Math.exp(-rate * dt);

    const telemetry = this.physics.step(dt, this.player, this.botVisual, this.world.segments);
    this.missions.update(this.player.position, dt);
    this.beacon.update(elapsed);

    this.pipeline.sky.followTarget(this.player.position);
    this.pipeline.sky.updateStreetLamps(this.world.segments, this.player.position, elapsed, this.pipeline.isNight);

    // Smoothly damped chase camera
    const desiredCam = new THREE.Vector3(
      this.player.position.x + Math.sin(telemetry.heading) * CAMERA_CONFIG.chaseDist,
      this.player.position.y + CAMERA_CONFIG.chaseHeight,
      this.player.position.z + Math.cos(telemetry.heading) * CAMERA_CONFIG.chaseDist
    );
    this.pipeline.camera.position.lerp(desiredCam, damp(10.0));

    const desiredLook = new THREE.Vector3(
      this.player.position.x - Math.sin(telemetry.heading) * CAMERA_CONFIG.lookAhead,
      this.player.position.y + CAMERA_CONFIG.lookHeight,
      this.player.position.z - Math.cos(telemetry.heading) * CAMERA_CONFIG.lookAhead
    );
    this.camLookTarget.lerp(desiredLook, damp(14.0));
    this.pipeline.camera.lookAt(this.camLookTarget);

    this.bus.emit('hud:telemetry', {
      speedKmh: telemetry.speedKmh,
      distance: telemetry.distance,
      hitActive: telemetry.hitActive,
      upcomingTurn: this.world.findUpcomingTurn(this.player.position.x, this.player.position.z),
    });

    this.pipeline.render();
  }
}
