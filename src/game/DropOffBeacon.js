import * as THREE from 'three';

/**
 * 3D rotating delivery drop-off pad placed inside the unlocked destination Era block.
 */
export class DropOffBeacon {
  constructor(scene) {
    this.group = new THREE.Group();

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 32),
      new THREE.MeshBasicMaterial({ color: '#5be89f', transparent: true, opacity: 0.88, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.03;
    this.group.add(ring);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.52, 24),
      new THREE.MeshBasicMaterial({ color: '#7ce8ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI * 0.5;
    innerRing.position.y = 0.04;
    this.group.add(innerRing);

    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: '#7ce8ff', emissive: '#4de8b4', emissiveIntensity: 2.0, roughness: 0.25 })
    );
    diamond.position.y = 1.15;
    this.group.add(diamond);

    const pl = new THREE.PointLight('#64ffd0', 18, 10, 1.6);
    pl.position.y = 1.4;
    this.group.add(pl);

    this.ring = ring;
    this.innerRing = innerRing;
    this.diamond = diamond;
    this.group.visible = false;
    scene.add(this.group);
  }

  showAt(pos) {
    this.group.position.copy(pos);
    this.group.visible = true;
  }

  hide() {
    this.group.visible = false;
  }

  update(elapsed) {
    if (!this.group.visible) return;
    this.diamond.rotation.y = elapsed * 2.1;
    this.diamond.position.y = 1.15 + Math.sin(elapsed * 3.0) * 0.14;
    const pulse = 1.0 + Math.sin(elapsed * 4.2) * 0.08;
    this.ring.scale.setScalar(pulse);
    this.innerRing.scale.setScalar(2.0 - pulse);
  }
}
