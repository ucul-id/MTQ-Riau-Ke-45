import * as THREE from 'three';
import { MaterialLibrary } from '../materials';
import { EditableGroupRegistry } from '../editableRegistry';

export interface ZonaDBuildResult {
  group: THREE.Group;
  knotPivot: THREE.Object3D;
  fountainJets: THREE.Mesh[];
  mushafPivot: THREE.Object3D;
  editableGroups: EditableGroupRegistry;
  extraDisposables: Array<THREE.Texture | THREE.Material>;
}

/**
 * ZONA D — Elemen Pendukung:
 * Landmark Air Mancur "Simpul Cahaya Al-Qur'an" di Bundaran Utama:
 * - Kolam ber-LED biru-emas (diameter 22m)
 * - Patung simpul emas Melayu berputar pelan
 * - Ikon Mushaf Al-Qur'an bercahaya di atas rehal
 * - Animasi semburan air mancur
 */
export function buildZonaD(
  mats: MaterialLibrary,
  _maxAnisotropy: number,
): ZonaDBuildResult {
  const group = new THREE.Group();
  group.name = 'ZonaD_LandmarkWayfinding';
  const fountainJets: THREE.Mesh[] = [];
  const editableGroups: EditableGroupRegistry = {};
  const extraDisposables: Array<THREE.Texture | THREE.Material> = [];

  // =========================================================================
  // 1. LANDMARK AIR MANCUR "SIMPUL CAHAYA AL-QUR'AN" (Bundaran Utama: 0, 0, 134)
  // =========================================================================
  const landmark = new THREE.Group();
  landmark.position.set(0, 0.08, 134);

  // Outer stepped circular planter & granite basin coping (radius 11m)
  const outerCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(11.4, 11.9, 0.65, 48),
    mats.cleanWhite,
  );
  outerCurb.position.y = 0.325;
  outerCurb.receiveShadow = true;
  outerCurb.castShadow = true;
  landmark.add(outerCurb);

  const basinRim = new THREE.Mesh(
    new THREE.TorusGeometry(11.0, 0.42, 12, 48),
    mats.royalBlueGloss,
  );
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 0.72;
  landmark.add(basinRim);

  // Outer & Inner Underwater LED Rings (Blue & Warm-Gold)
  const outerLedRing = new THREE.Mesh(new THREE.TorusGeometry(10.55, 0.12, 8, 48), mats.ledBlue);
  outerLedRing.rotation.x = Math.PI / 2;
  outerLedRing.position.y = 0.68;
  const innerLedRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.14, 8, 40), mats.ledGold);
  innerLedRing.rotation.x = Math.PI / 2;
  innerLedRing.position.y = 0.72;
  landmark.add(outerLedRing, innerLedRing);

  // Luminous Water Pool Disk
  const waterDisk = new THREE.Mesh(new THREE.CylinderGeometry(10.7, 10.7, 0.35, 48), mats.waterPool);
  waterDisk.position.y = 0.52;
  landmark.add(waterDisk);

  // Central Tiered Monumental Pedestal
  const pedTier1 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 1.1, 16), mats.royalBlueGloss);
  pedTier1.position.y = 1.05;
  pedTier1.castShadow = true;
  const pedTier2 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 1.2, 8), mats.cleanWhite);
  pedTier2.position.y = 2.1;
  pedTier2.castShadow = true;
  const pedGoldCrown = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.14, 10, 24), mats.malayGold);
  pedGoldCrown.rotation.x = Math.PI / 2;
  pedGoldCrown.position.y = 2.7;
  landmark.add(pedTier1, pedTier2, pedGoldCrown);

  // 12 Animated Water Fountain Jets arcing inward around the pool
  const jetMat = new THREE.MeshStandardMaterial({
    color: 0xbbeeff,
    emissive: new THREE.Color(0x26a6e8),
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.72,
    roughness: 0.1,
    depthWrite: false,
  });
  extraDisposables.push(jetMat);

  const jetGeo = new THREE.CylinderGeometry(0.06, 0.22, 3.6, 8);
  jetGeo.translate(0, 1.8, 0); // Pivot at bottom nozzle

  for (let i = 0; i < 12; i++) {
    const ang = (i * Math.PI * 2) / 12;
    const rx = Math.cos(ang) * 7.8;
    const rz = Math.sin(ang) * 7.8;

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.3, 8), mats.malayGold);
    nozzle.position.set(rx, 0.72, rz);
    landmark.add(nozzle);

    const jet = new THREE.Mesh(jetGeo, jetMat);
    jet.position.set(rx, 0.8, rz);
    // Tilt jet gracefully toward monument center
    jet.lookAt(0, 3.2, 0);
    jet.rotateX(Math.PI / 2);
    landmark.add(jet);
    fountainJets.push(jet);
  }

  // --- SLOWLY ROTATING GOLDEN KNOT SCULPTURE ("Simpul Cahaya") ---
  const knotPivot = new THREE.Group();
  knotPivot.position.y = 5.4;

  // Main brushed Malay Gold TorusKnot (symbolic endless Malay weave / seribu suluk)
  const goldKnot = new THREE.Mesh(
    new THREE.TorusKnotGeometry(2.15, 0.32, 96, 16, 2, 3),
    mats.malayGold,
  );
  goldKnot.castShadow = true;
  knotPivot.add(goldKnot);

  // Intersecting luminous blue meridian rings embracing the golden knot
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.09, 10, 48), mats.ledBlue);
  ringA.rotation.x = Math.PI * 0.35;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.09, 10, 48), mats.ledGold);
  ringB.rotation.x = -Math.PI * 0.35;
  ringB.rotation.y = Math.PI * 0.5;
  knotPivot.add(ringA, ringB);

  landmark.add(knotPivot);

  // --- GLOWING MUSHAF AL-QUR'AN ICON ON REHAL AT THE SUMMIT ---
  const mushafPivot = new THREE.Group();
  mushafPivot.position.y = 9.4;

  // Golden Rehal (X-shaped wooden/gold Qur'an stand)
  const rehalLeft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.5), mats.malayGold);
  rehalLeft.rotation.z = 0.45;
  rehalLeft.position.set(-0.32, 0.25, 0);
  const rehalRight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.5), mats.malayGold);
  rehalRight.rotation.z = -0.45;
  rehalRight.position.set(0.32, 0.25, 0);
  mushafPivot.add(rehalLeft, rehalRight);

  // Radiant Open Mushaf Pages
  const pageLeft = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 1.85), mats.ledMushaf);
  pageLeft.rotation.z = -0.34;
  pageLeft.position.set(-0.72, 0.92, 0);
  const pageRight = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 1.85), mats.ledMushaf);
  pageRight.rotation.z = 0.34;
  pageRight.position.set(0.72, 0.92, 0);

  // Royal blue gold-trimmed book covers beneath pages
  const coverLeft = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 1.92), mats.royalBlueGloss);
  coverLeft.rotation.z = -0.34;
  coverLeft.position.set(-0.72, 0.84, 0);
  const coverRight = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 1.92), mats.royalBlueGloss);
  coverRight.rotation.z = 0.34;
  coverRight.position.set(0.72, 0.84, 0);

  // Radiant halo ring behind Mushaf
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 8, 36), mats.ledGold);
  halo.position.set(0, 1.2, 0);
  mushafPivot.add(pageLeft, pageRight, coverLeft, coverRight, halo);

  landmark.add(mushafPivot);
  group.add(landmark);
  editableGroups.simpul_cahaya = {
    object: landmark,
    baseX: 0,
    baseY: 0.08,
    baseZ: 134,
    baseRotY: 0,
  };

  return {
    group,
    knotPivot,
    fountainJets,
    mushafPivot,
    editableGroups,
    extraDisposables,
  };
}
