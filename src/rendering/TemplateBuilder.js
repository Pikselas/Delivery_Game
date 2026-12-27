import * as THREE from 'three';

/**
 * Prepares imported GLTF scenes into reusable templates:
 * - extracts COL_* collider boxes
 * - styles materials via MaterialLibrary
 * - collects glowing lamp positions automatically
 * - generates Grease Pencil-style edge & silhouette hull ink groups
 */
export class TemplateBuilder {
  constructor(materialLibrary) {
    this.materials = materialLibrary;
  }

  build(rootScene, { xShift = 0, zShift = 0, preserveBaked = false, defaultLamps = null, extraCols = null } = {}) {
    rootScene.updateMatrixWorld(true);
    const inkGrp = new THREE.Group();
    const localCols = extraCols ? extraCols.map((c) => ({ ...c })) : [];
    const autoLamps = [];

    rootScene.traverse((obj) => {
      if (!obj.isMesh) return;
      if (obj.name.startsWith('COL_')) {
        const box = new THREE.Box3().setFromObject(obj);
        localCols.push({
          name: obj.name,
          minX: box.min.x + xShift,
          maxX: box.max.x + xShift,
          minZ: box.min.z + zShift,
          maxZ: box.max.z + zShift,
        });
        obj.visible = false;
        return;
      }

      obj.castShadow = true;
      obj.receiveShadow = true;
      this.materials.styleMaterial(obj, preserveBaked);

      const nm = obj.name || '';
      if (nm.includes('LampBulb') || nm.includes('AlleyLamp_Bulb') || nm.includes('Lantern') || (nm.includes('Toro_') && nm.includes('Glow'))) {
        const box = new THREE.Box3().setFromObject(obj);
        const ctr = new THREE.Vector3();
        box.getCenter(ctr);
        autoLamps.push([ctr.x + xShift, Math.max(1.8, ctr.y), ctr.z + zShift]);
      }

      const isFoliage =
        nm.includes('Sakura') || nm.includes('Tree_') || nm.includes('Hedge') || nm.includes('Bamboo_Leaf') ||
        nm.includes('GoldCrown') || nm.includes('Blossom') || nm.includes('RedCrown') || nm.includes('Cone_');
      const isCurvedProp =
        nm.includes('Truck_') || nm.includes('Scoot_') || nm.includes('Pole_') || nm.includes('WaterTank');

      if (isFoliage) {
        const hull = new THREE.Mesh(obj.geometry, this.materials.treeHullMat);
        hull.matrixAutoUpdate = false;
        hull.matrix.copy(obj.matrixWorld);
        inkGrp.add(hull);
      } else {
        const edges = new THREE.EdgesGeometry(obj.geometry, 32);
        const line = new THREE.LineSegments(edges, this.materials.inkMat);
        line.matrixAutoUpdate = false;
        line.matrix.copy(obj.matrixWorld);
        inkGrp.add(line);
        if (isCurvedProp) {
          const hull = new THREE.Mesh(obj.geometry, this.materials.propHullMat);
          hull.matrixAutoUpdate = false;
          hull.matrix.copy(obj.matrixWorld);
          inkGrp.add(hull);
        }
      }
    });

    return {
      template: rootScene,
      inkTemplate: inkGrp,
      localCols,
      localLamps: defaultLamps || autoLamps,
    };
  }

  buildBot(botScene, scale) {
    botScene.scale.setScalar(scale);
    const botInk = [];
    botScene.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      this.materials.styleMaterial(obj, false);
      const edges = new THREE.EdgesGeometry(obj.geometry, 32);
      const line = new THREE.LineSegments(edges, this.materials.inkMat);
      obj.add(line);
      botInk.push(line);
    });
    return {
      root: botScene,
      inkHandle: {
        set visible(v) {
          for (const l of botInk) l.visible = v;
        },
      },
    };
  }
}
