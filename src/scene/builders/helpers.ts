import * as THREE from 'three';
import { MaterialLibrary } from '../materials';

/**
 * Menciptakan kubah bawang/Islami elegan menggunakan LatheGeometry
 */
export function createIslamicDomeGeometry(radius: number, height: number, segments = 28): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let r: number;
    let y: number;
    if (t < 0.15) {
      // Slight lower swell / neck
      const lt = t / 0.15;
      r = radius * (0.92 + 0.12 * Math.sin(lt * Math.PI * 0.5));
      y = height * t * 0.85;
    } else if (t < 0.82) {
      // Onion / pointed curve
      const lt = (t - 0.15) / 0.67;
      r = radius * 1.04 * Math.cos(lt * Math.PI * 0.46);
      y = height * (0.1275 + lt * 0.72);
    } else {
      // Pointed ogee finial crown
      const lt = (t - 0.82) / 0.18;
      r = radius * 0.13 * (1 - lt);
      y = height * (0.8475 + lt * 0.1525);
    }
    points.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return new THREE.LatheGeometry(points, segments);
}

/**
 * Ornamen Selembayung Melayu Riau (tanduk bersilang ujung atap berlapis emas)
 */
export function createSelembayung(mats: MaterialLibrary, scale = 1): THREE.Group {
  const group = new THREE.Group();

  const hornShape = new THREE.Shape();
  hornShape.moveTo(0, 0);
  hornShape.bezierCurveTo(0.18 * scale, 0.6 * scale, 0.55 * scale, 1.35 * scale, 1.05 * scale, 1.95 * scale);
  hornShape.bezierCurveTo(1.22 * scale, 2.15 * scale, 0.92 * scale, 2.28 * scale, 0.72 * scale, 2.02 * scale);
  hornShape.bezierCurveTo(0.35 * scale, 1.48 * scale, 0.08 * scale, 0.8 * scale, -0.14 * scale, 0.08 * scale);
  hornShape.closePath();

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: 0.12 * scale,
    bevelEnabled: true,
    bevelThickness: 0.03 * scale,
    bevelSize: 0.03 * scale,
    bevelSegments: 2,
  };

  const hornGeo = new THREE.ExtrudeGeometry(hornShape, extrudeSettings);
  hornGeo.translate(0, 0, -0.06 * scale);

  const rightHorn = new THREE.Mesh(hornGeo, mats.malayGold);
  rightHorn.castShadow = true;

  const leftHorn = new THREE.Mesh(hornGeo, mats.malayGold);
  leftHorn.scale.x = -1;
  leftHorn.castShadow = true;

  // Central pointed Malay jewel spire
  const centerSpire = new THREE.Mesh(
    new THREE.ConeGeometry(0.11 * scale, 0.95 * scale, 6),
    mats.malayGold,
  );
  centerSpire.position.y = 1.05 * scale;

  // Subtle decorative base finial orb
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 10, 10), mats.malayGold);
  orb.position.y = 0.52 * scale;

  group.add(rightHorn, leftHorn, centerSpire, orb);
  return group;
}

/**
 * Finial bulan sabit / mustaka di puncak kubah
 */
export function createDomeFinial(mats: MaterialLibrary, height = 2.4): THREE.Group {
  const group = new THREE.Group();
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.09, height, 8),
    mats.malayGold,
  );
  rod.position.y = height * 0.5;
  group.add(rod);

  const orb1 = new THREE.Mesh(new THREE.SphereGeometry(height * 0.12, 10, 10), mats.malayGold);
  orb1.position.y = height * 0.32;
  group.add(orb1);

  const orb2 = new THREE.Mesh(new THREE.SphereGeometry(height * 0.09, 10, 10), mats.malayGold);
  orb2.position.y = height * 0.62;
  group.add(orb2);

  // Crescent at top
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(height * 0.16, height * 0.035, 8, 16, Math.PI * 1.45),
    mats.malayGold,
  );
  crescent.position.y = height * 0.98;
  crescent.rotation.z = Math.PI * 0.78;
  group.add(crescent);

  return group;
}

/**
 * Untaian lampu festoon gantung (catenary cable + warm LED bulbs)
 */
export function createFestoonSpan(
  start: THREE.Vector3,
  end: THREE.Vector3,
  sag: number,
  bulbCount: number,
  mats: MaterialLibrary,
): THREE.Group {
  const group = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  const segments = 12;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = new THREE.Vector3().lerpVectors(start, end, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
  }

  const curve = new THREE.CatmullRomCurve3(pts);
  const cableGeo = new THREE.TubeGeometry(curve, 12, 0.02, 5, false);
  const cable = new THREE.Mesh(cableGeo, mats.darkSteel);
  group.add(cable);

  const bulbGeo = new THREE.SphereGeometry(0.085, 8, 8);
  for (let i = 1; i < bulbCount; i++) {
    const t = i / bulbCount;
    const pos = curve.getPoint(t);
    const bulb = new THREE.Mesh(bulbGeo, mats.ledWarmBulb);
    bulb.position.set(pos.x, pos.y - 0.09, pos.z);
    group.add(bulb);
  }
  return group;
}

/**
 * Sistem Pohon Rindang Tropis Multi-Part menggunakan InstancedMesh
 * (Batang bercabang + tajuk berlapis 3 klaster dengan variasi skala & tint warna)
 */
export function createInstancedTrees(
  positions: Array<{ x: number; z: number; scale?: number }>,
): THREE.Group {
  const group = new THREE.Group();
  const count = positions.length;
  if (count === 0) return group;

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 3.4, 7);
  trunkGeo.translate(0, 1.7, 0);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x5c4330,
    roughness: 0.92,
    metalness: 0.0,
  });

  const canopyLowerGeo = new THREE.IcosahedronGeometry(2.15, 1);
  canopyLowerGeo.scale(1.15, 0.78, 1.15);
  canopyLowerGeo.translate(0, 4.3, 0);

  const canopyUpperGeo = new THREE.IcosahedronGeometry(1.55, 1);
  canopyUpperGeo.scale(1.05, 0.85, 1.05);
  canopyUpperGeo.translate(0.35, 5.65, -0.2);

  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const lowers = new THREE.InstancedMesh(canopyLowerGeo, canopyMat, count);
  const uppers = new THREE.InstancedMesh(canopyUpperGeo, canopyMat, count);

  trunks.castShadow = true;
  lowers.castShadow = true;
  lowers.receiveShadow = true;
  uppers.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  positions.forEach((p, idx) => {
    const s = (p.scale ?? 1) * (0.88 + ((idx * 17) % 25) * 0.01);
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, (idx * 2.39996) % (Math.PI * 2), 0);
    dummy.scale.set(s, s * (0.94 + ((idx * 11) % 13) * 0.01), s);
    dummy.updateMatrix();

    trunks.setMatrixAt(idx, dummy.matrix);
    lowers.setMatrixAt(idx, dummy.matrix);
    uppers.setMatrixAt(idx, dummy.matrix);

    // Subtle foliage hue variation (Malay tropical greens)
    const hue = 0.35 + ((idx * 7) % 10) * 0.004;
    const light = 0.24 + ((idx * 13) % 9) * 0.012;
    color.setHSL(hue, 0.46, light);
    lowers.setColorAt(idx, color);
    color.setHSL(hue + 0.01, 0.48, light + 0.05);
    uppers.setColorAt(idx, color);
  });

  trunks.instanceMatrix.needsUpdate = true;
  lowers.instanceMatrix.needsUpdate = true;
  uppers.instanceMatrix.needsUpdate = true;
  if (lowers.instanceColor) lowers.instanceColor.needsUpdate = true;
  if (uppers.instanceColor) uppers.instanceColor.needsUpdate = true;

  trunks.computeBoundingSphere();
  lowers.computeBoundingSphere();
  uppers.computeBoundingSphere();

  group.add(trunks, lowers, uppers);
  return group;
}
