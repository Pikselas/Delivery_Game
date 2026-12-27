import * as THREE from 'three';
import { PLAYER_CONFIG } from '../config.js';

/**
 * Handles keyboard driving input, framerate-independent movement/steering/bobbing physics,
 * and AABB collision resolution with smooth sliding along road boundaries.
 */
export class PhysicsController {
  constructor(bus) {
    this.bus = bus;
    this.keys = {};

    this.speed = 0;
    this.heading = 0;
    this.distanceTraveled = 0;
    this.hitTimer = 0;
    this.smoothSteer = 0;
    this.bobPhase = 0;

    this._onKeyDown = (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyR') this.bus.emit('input:reset');
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        this.bus.emit('input:digit', { digit: Number(e.code.replace('Digit', '')) });
      }
      if (e.code === 'Enter') {
        this.bus.emit('input:enter');
      }
    };
    this._onKeyUp = (e) => {
      this.keys[e.code] = false;
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  reset() {
    this.speed = 0;
    this.heading = 0;
    this.smoothSteer = 0;
    this.bobPhase = 0;
    this.hitTimer = 0;
  }

  resolveCollisions(nextX, nextZ, segments) {
    let x = nextX;
    let z = nextZ;
    let hit = false;
    const hx = PLAYER_CONFIG.halfX;
    const hz = PLAYER_CONFIG.halfZ;

    for (const seg of segments) {
      if (seg.colliders.length === 0) continue;
      if (Math.hypot(seg.cx - x, seg.cz - z) > seg.len * 0.75 + 8) continue;
      for (const c of seg.colliders) {
        const overlapX = (x + hx > c.minX) && (x - hx < c.maxX);
        const overlapZ = (z + hz > c.minZ) && (z - hz < c.maxZ);
        if (overlapX && overlapZ) {
          hit = true;
          const pushLeft = (x + hx) - c.minX;
          const pushRight = c.maxX - (x - hx);
          const pushBack = (z + hz) - c.minZ;
          const pushFront = c.maxZ - (z - hz);
          const minPush = Math.min(pushLeft, pushRight, pushBack, pushFront);
          if (minPush === pushLeft) x = c.minX - hx;
          else if (minPush === pushRight) x = c.maxX + hx;
          else if (minPush === pushBack) z = c.minZ - hz;
          else z = c.maxZ + hz;
        }
      }
    }
    return { x, z, hit };
  }

  step(dt, playerGroup, botVisual, segments) {
    const fwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const rawSteer = (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) - (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    const braking = !!this.keys['Space'];
    const damp = (rate) => 1 - Math.exp(-rate * dt);

    if (braking) {
      this.speed *= Math.exp(-7.5 * dt);
      if (Math.abs(this.speed) < 0.02) this.speed = 0;
    } else if (fwd > 0) {
      this.speed = THREE.MathUtils.lerp(this.speed, PLAYER_CONFIG.maxFwdSpeed, damp(2.2));
    } else if (fwd < 0) {
      this.speed = THREE.MathUtils.lerp(this.speed, PLAYER_CONFIG.maxRevSpeed, damp(2.4));
    } else {
      this.speed *= Math.exp(-2.8 * dt);
      if (Math.abs(this.speed) < 0.015) this.speed = 0;
    }

    this.smoothSteer = THREE.MathUtils.lerp(this.smoothSteer, rawSteer, damp(10.0));
    const steerFactor = Math.min(1, Math.abs(this.speed) / 1.4) * (this.speed >= -0.05 ? 1 : -1);
    this.heading += this.smoothSteer * steerFactor * dt * PLAYER_CONFIG.steerRate;

    const dx = -Math.sin(this.heading) * this.speed * dt;
    const dz = -Math.cos(this.heading) * this.speed * dt;
    const res = this.resolveCollisions(playerGroup.position.x + dx, playerGroup.position.z + dz, segments);

    if (res.hit) {
      this.speed *= Math.exp(-1.6 * dt);
      this.hitTimer = 0.22;
    }

    this.distanceTraveled += Math.hypot(res.x - playerGroup.position.x, res.z - playerGroup.position.z);
    playerGroup.position.x = res.x;
    playerGroup.position.z = res.z;
    playerGroup.rotation.y = this.heading;

    const speedRatio = Math.min(1, Math.abs(this.speed) / 6.0);
    this.bobPhase += dt * (2.5 + Math.abs(this.speed) * 1.4);
    botVisual.position.y = THREE.MathUtils.lerp(botVisual.position.y, Math.sin(this.bobPhase) * 0.006 * speedRatio, damp(12.0));
    botVisual.rotation.z = THREE.MathUtils.lerp(botVisual.rotation.z, -this.smoothSteer * steerFactor * 0.06, damp(9.0));
    botVisual.rotation.x = THREE.MathUtils.lerp(botVisual.rotation.x, -fwd * 0.032, damp(8.0));

    this.hitTimer = Math.max(0, this.hitTimer - dt);

    return {
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      distance: Math.round(this.distanceTraveled),
      hitActive: this.hitTimer > 0,
      heading: this.heading,
    };
  }
}
