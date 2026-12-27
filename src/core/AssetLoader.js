import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASSET_PATHS, ERA_CONFIGS } from '../config.js';

/**
 * Loads all era city blocks, roadblock props, turn intersection, and RoboBot GLBs.
 */
export class AssetLoader {
  constructor() {
    this.loader = new GLTFLoader();
  }

  async loadAll(onStatus = () => {}) {
    onStatus('Loading Modern, Y2K, Wartime, Old Era & High School District…');
    const eraKeys = Object.keys(ERA_CONFIGS);

    const [turnGltf, botGltf, schoolGltf, ...eraLoaded] = await Promise.all([
      this.loader.loadAsync(ASSET_PATHS.turn),
      this.loader.loadAsync(ASSET_PATHS.bot),
      this.loader.loadAsync(ASSET_PATHS.school),
      ...eraKeys.flatMap((key) => {
        const cfg = ERA_CONFIGS[key];
        return [
          this.loader.loadAsync(cfg.url),
          this.loader.loadAsync(cfg.gateUrl),
          this.loader.loadAsync(cfg.hoardUrl),
        ];
      }),
    ]);

    const eras = {};
    for (let i = 0; i < eraKeys.length; i++) {
      const key = eraKeys[i];
      eras[key] = {
        cfg: ERA_CONFIGS[key],
        blockScene: eraLoaded[i * 3].scene,
        gateScene: eraLoaded[i * 3 + 1].scene,
        hoardScene: eraLoaded[i * 3 + 2].scene,
      };
    }

    return {
      eras,
      turnScene: turnGltf.scene,
      botScene: botGltf.scene,
      schoolScene: schoolGltf.scene,
    };
  }
}
