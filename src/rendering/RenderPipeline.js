import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { CAMERA_CONFIG, RENDER_MODES } from '../config.js';
import { MaterialLibrary } from './MaterialLibrary.js';
import { SkyAndLighting } from './SkyAndLighting.js';

/**
 * Owns WebGLRenderer, Scene, PerspectiveCamera, Bloom post-processing,
 * MaterialLibrary, SkyAndLighting, and render mode state.
 */
export class RenderPipeline {
  constructor(mountEl, bus) {
    this.bus = bus;
    this.mountEl = mountEl;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070d22');
    this.scene.fog = new THREE.FogExp2('#09112b', 0.015);

    this.camera = new THREE.PerspectiveCamera(
      CAMERA_CONFIG.fov,
      window.innerWidth / window.innerHeight,
      CAMERA_CONFIG.near,
      CAMERA_CONFIG.far
    );
    this.camera.position.set(0, 2.8, 16);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.34,
      0.48,
      1.05
    );
    this.composer.addPass(this.bloomPass);

    this.materials = new MaterialLibrary();
    this.sky = new SkyAndLighting(this.scene);

    this.modeIdx = 0;
    this.bloomEnabled = true;

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    // Subscribe to UI toggle commands via EventBus
    this.bus.on('render:cycleMode', () => this.cycleMode());
    this.bus.on('render:toggleInk', () => this.toggleInk());
    this.bus.on('render:toggleBloom', () => this.toggleBloom());
  }

  get mode() {
    return RENDER_MODES[this.modeIdx];
  }

  get isNight() {
    return this.mode === 'night';
  }

  cycleMode() {
    this.modeIdx = (this.modeIdx + 1) % RENDER_MODES.length;
    this.applyMode();
  }

  applyMode() {
    const mode = this.mode;
    if (mode === 'night') {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;
      this.bloomPass.enabled = this.bloomEnabled;
    } else if (mode === 'soft') {
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.toneMappingExposure = 1.0;
      this.bloomPass.enabled = false;
    } else {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.98;
      this.bloomPass.enabled = false;
    }

    this.sky.applyRenderMode(mode);
    this.materials.applyRenderMode(mode);
    this.bus.emit('render:modeChanged', { mode, bloomEnabled: this.bloomEnabled });
  }

  toggleInk() {
    const next = !this.materials.showInk;
    this.materials.setInkVisible(next);
    this.bus.emit('render:inkChanged', { showInk: next });
  }

  toggleBloom() {
    this.bloomEnabled = !this.bloomEnabled;
    if (this.isNight) this.bloomPass.enabled = this.bloomEnabled;
    this.bus.emit('render:bloomChanged', { bloomEnabled: this.bloomEnabled });
  }

  resize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
  }

  render() {
    this.composer.render();
  }
}
