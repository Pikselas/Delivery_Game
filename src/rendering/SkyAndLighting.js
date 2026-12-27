import * as THREE from 'three';
import { LAMP_POOL_SIZE } from '../config.js';

/**
 * Manages sky dome, stars, crescent moon, sun disc, global lights,
 * dynamic streetlamp PointLight pool, and player headlight beams.
 */
export class SkyAndLighting {
  constructor(scene) {
    this.scene = scene;

    this.skyGroup = new THREE.Group();
    scene.add(this.skyGroup);

    this.skyMat = new THREE.ShaderMaterial({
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
    this.skyGroup.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), this.skyMat));

    this.stars = this._createStars();
    this.skyGroup.add(this.stars);

    this.moonGroup = this._createMoon();
    this.skyGroup.add(this.moonGroup);

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 32),
      new THREE.MeshBasicMaterial({ color: '#fff4c4' })
    );
    this.sunDisc.position.set(-18, 28, -72);
    this.sunDisc.visible = false;
    this.skyGroup.add(this.sunDisc);

    this.hemiLight = new THREE.HemisphereLight('#5c82c8', '#1c182c', 0.55);
    scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#7ea8ff', 1.35);
    this.keyLight.position.set(-14, 26, 12);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -28;
    this.keyLight.shadow.camera.right = 28;
    this.keyLight.shadow.camera.top = 28;
    this.keyLight.shadow.camera.bottom = -28;
    scene.add(this.keyLight, this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight('#6b9dff', 0.95);
    this.rimLight.position.set(14, 18, -22);
    scene.add(this.rimLight, this.rimLight.target);

    this.lampPool = [];
    for (let i = 0; i < LAMP_POOL_SIZE; i++) {
      const pl = new THREE.PointLight('#ffbd5c', 36, 16, 1.6);
      pl.position.set(0, 4.25, 0);
      scene.add(pl);
      this.lampPool.push({ light: pl, phase: i * 1.13 });
    }

    this.eyeBeamL = null;
    this.eyeBeamR = null;
  }

  _createStars() {
    const count = 460;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 88 + Math.random() * 14;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.random() * Math.PI * 0.42 + 0.08;
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) + 4;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: '#eef4ff', size: 0.34, transparent: true, opacity: 0.9 }));
  }

  _createMoon() {
    const grp = new THREE.Group();
    grp.position.set(12, 22, -62);
    grp.add(new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: '#fff8e3' })));
    const cut = new THREE.Mesh(new THREE.CircleGeometry(2.7, 32), new THREE.MeshBasicMaterial({ color: '#0a1434' }));
    cut.position.set(1.05, 0.45, 0.08);
    grp.add(cut);
    return grp;
  }

  attachHeadlights(playerGroup) {
    this.eyeBeamL = new THREE.SpotLight('#a8ecff', 14, 12, Math.PI * 0.28, 0.65, 1.4);
    this.eyeBeamL.position.set(-0.08, 0.22, -0.26);
    this.eyeBeamL.target.position.set(-0.22, 0.02, -4.5);

    this.eyeBeamR = new THREE.SpotLight('#a8ecff', 14, 12, Math.PI * 0.28, 0.65, 1.4);
    this.eyeBeamR.position.set(0.08, 0.22, -0.26);
    this.eyeBeamR.target.position.set(0.22, 0.02, -4.5);

    playerGroup.add(this.eyeBeamL, this.eyeBeamL.target, this.eyeBeamR, this.eyeBeamR.target);
  }

  applyRenderMode(mode) {
    if (mode === 'night') {
      this.scene.background.set('#070d22');
      this.scene.fog.color.set('#09112b');
      this.scene.fog.density = 0.015;
      this.skyMat.uniforms.topColor.value.set('#060c24');
      this.skyMat.uniforms.midColor.value.set('#0d193f');
      this.skyMat.uniforms.botColor.value.set('#131b36');
      this.stars.visible = true;
      this.moonGroup.visible = true;
      this.sunDisc.visible = false;

      this.hemiLight.color.set('#5c82c8');
      this.hemiLight.groundColor.set('#1c182c');
      this.hemiLight.intensity = 0.55;
      this.keyLight.color.set('#7ea8ff');
      this.keyLight.intensity = 1.35;
      this.keyLight.castShadow = true;
      this.rimLight.color.set('#6b9dff');
      this.rimLight.intensity = 0.95;

      if (this.eyeBeamL) this.eyeBeamL.visible = true;
      if (this.eyeBeamR) this.eyeBeamR.visible = true;
      for (const lp of this.lampPool) lp.light.visible = true;
    } else if (mode === 'soft') {
      this.scene.background.set('#737a86');
      this.scene.fog.color.set('#848c99');
      this.scene.fog.density = 0.003;
      this.skyMat.uniforms.topColor.value.set('#5e6570');
      this.skyMat.uniforms.midColor.value.set('#737b87');
      this.skyMat.uniforms.botColor.value.set('#8e96a3');
      this.stars.visible = false;
      this.moonGroup.visible = false;
      this.sunDisc.visible = false;

      this.hemiLight.color.set('#f4f7fc');
      this.hemiLight.groundColor.set('#c4ccd8');
      this.hemiLight.intensity = 1.55;
      this.keyLight.color.set('#fffaf0');
      this.keyLight.intensity = 1.55;
      this.keyLight.castShadow = true;
      this.keyLight.shadow.radius = 4.5;
      this.rimLight.color.set('#dce8fa');
      this.rimLight.intensity = 0.72;

      if (this.eyeBeamL) this.eyeBeamL.visible = false;
      if (this.eyeBeamR) this.eyeBeamR.visible = false;
      for (const lp of this.lampPool) lp.light.visible = false;
    } else {
      this.scene.background.set('#9ecbfa');
      this.scene.fog.color.set('#c9e4ff');
      this.scene.fog.density = 0.009;
      this.skyMat.uniforms.topColor.value.set('#4c93e8');
      this.skyMat.uniforms.midColor.value.set('#92c7fc');
      this.skyMat.uniforms.botColor.value.set('#dceeff');
      this.stars.visible = false;
      this.moonGroup.visible = false;
      this.sunDisc.visible = true;

      this.hemiLight.color.set('#eef6ff');
      this.hemiLight.groundColor.set('#706b63');
      this.hemiLight.intensity = 1.15;
      this.keyLight.color.set('#fff3d6');
      this.keyLight.intensity = 2.45;
      this.keyLight.castShadow = true;
      this.rimLight.color.set('#a8d0ff');
      this.rimLight.intensity = 0.65;

      if (this.eyeBeamL) this.eyeBeamL.visible = false;
      if (this.eyeBeamR) this.eyeBeamR.visible = false;
      for (const lp of this.lampPool) lp.light.visible = false;
    }
  }

  followTarget(targetPos) {
    this.skyGroup.position.set(targetPos.x, 0, targetPos.z);
    this.keyLight.position.set(targetPos.x - 14, 26, targetPos.z + 12);
    this.keyLight.target.position.copy(targetPos);
    this.rimLight.position.set(targetPos.x + 14, 18, targetPos.z - 22);
    this.rimLight.target.position.copy(targetPos);
  }

  updateStreetLamps(segments, targetPos, elapsed, isNight) {
    if (!isNight) return;
    const candidates = [];
    for (const seg of segments) {
      for (const l of seg.lamps) {
        const d = Math.hypot(l.x - targetPos.x, l.z - targetPos.z);
        if (d < 44) candidates.push({ x: l.x, y: l.y, z: l.z, d });
      }
    }
    candidates.sort((a, b) => a.d - b.d);
    for (let i = 0; i < this.lampPool.length; i++) {
      const lp = this.lampPool[i];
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
}
