import * as THREE from 'three';
import { MaterialLibrary } from '../materials';
import { createUmkmGateTexture } from '../textures';
import { EditableGroupRegistry } from '../editableRegistry';
import { createFestoonSpan, createSelembayung } from './helpers';

export interface ZonaCBuildResult {
  group: THREE.Group;
  editableGroups: EditableGroupRegistry;
  extraDisposables: Array<THREE.Texture | THREE.Material>;
}

/**
 * ZONA C — Jl. Komp. Perkantoran Pemda Rohul:
 * - Gate UMKM (9.6 x 6.0m) di gerbang timur bundaran
 * - 24 Tenda Bazar UMKM Sarnavil (3x3m, 12 per sisi, koridor pejalan 6m, lampu festoon gantung)
 */
export function buildZonaC(
  mats: MaterialLibrary,
  maxAnisotropy: number,
): ZonaCBuildResult {
  const group = new THREE.Group();
  group.name = 'ZonaC_BazarUMKM';
  const editableGroups: EditableGroupRegistry = {};
  const extraDisposables: Array<THREE.Texture | THREE.Material> = [];

  const bazarPivot = new THREE.Group();
  bazarPivot.position.set(68, 0, 134);
  const bazarInner = new THREE.Group();
  bazarInner.position.set(-68, 0, -134);
  bazarPivot.add(bazarInner);
  group.add(bazarPivot);
  editableGroups.bazar_umkm = {
    object: bazarPivot,
    baseX: 68,
    baseY: 0,
    baseZ: 134,
    baseRotY: 0,
  };

  // =========================================================================
  // 1. GATE UMKM (9.6m lebar x 6.0m tinggi) di x = 38, z = 134 (menghadap Barat)
  // =========================================================================
  const umkmGate = new THREE.Group();
  umkmGate.position.set(38, 0.08, 134);
  umkmGate.rotation.y = -Math.PI / 2; // Gate spans across Z (width 9.6m), facing West (-X)

  const gateW = 9.6;
  const gateH = 6.0;

  // Two sculpted pillars spaced cleanly for a wide 6.8m clear opening
  [-4.2, 4.2].forEach((px) => {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.75, 1.55), mats.cleanWhite);
    plinth.position.set(px, 0.375, 0);
    plinth.castShadow = true;
    umkmGate.add(plinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, gateH - 1.2, 1.25), mats.royalBlueGloss);
    pillar.position.set(px, (gateH - 1.2) * 0.5 + 0.65, 0);
    pillar.castShadow = true;
    umkmGate.add(pillar);

    // Suluo Kekaik side panel & LED strip
    const suluo = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 3.8), mats.suluoPanelRoyal);
    suluo.position.set(px, 2.8, 0.64);
    const suluoB = suluo.clone();
    suluoB.rotation.y = Math.PI;
    suluoB.position.z = -0.64;
    umkmGate.add(suluo, suluoB);

    const ledVert = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.4, 0.08), mats.ledGold);
    ledVert.position.set(px + (px < 0 ? 0.58 : -0.58), 2.8, 0.64);
    umkmGate.add(ledVert);
  });

  // Upper Gate UMKM fascia beam (total height 6.0m)
  const headerBox = new THREE.Mesh(new THREE.BoxGeometry(gateW, 1.65, 1.3), mats.royalBlueGloss);
  headerBox.position.set(0, gateH - 0.825, 0);
  headerBox.castShadow = true;
  umkmGate.add(headerBox);

  const umkmTex = createUmkmGateTexture(maxAnisotropy);
  extraDisposables.push(umkmTex);
  const umkmMat = new THREE.MeshStandardMaterial({
    map: umkmTex,
    emissiveMap: umkmTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.68,
    roughness: 0.32,
  });
  extraDisposables.push(umkmMat);

  const signF = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.38), umkmMat);
  signF.position.set(0, gateH - 0.825, 0.67);
  const signB = signF.clone();
  signB.rotation.y = Math.PI;
  signB.position.z = -0.67;
  umkmGate.add(signF, signB);

  const headerGold = new THREE.Mesh(new THREE.BoxGeometry(gateW + 0.35, 0.18, 1.5), mats.malayGold);
  headerGold.position.set(0, gateH + 0.05, 0);
  const headerGreen = new THREE.Mesh(new THREE.BoxGeometry(gateW + 0.1, 0.1, 1.4), mats.malayGreen);
  headerGreen.position.set(0, gateH - 1.68, 0);
  umkmGate.add(headerGold, headerGreen);

  const umkmSelembayung = createSelembayung(mats, 0.78);
  umkmSelembayung.position.set(0, gateH + 0.14, 0);
  umkmGate.add(umkmSelembayung);

  bazarInner.add(umkmGate);

  // =========================================================================
  // 2. 24 TENDA BAZAR UMKM SARNAVIL (3x3m, 12 per sisi, koridor pejalan 6m)
  //    North row: z = 129.5 (facing +Z); South row: z = 138.5 (facing -Z)
  //    Clear pedestrian corridor between inner eaves = 137.0 - 131.0 = 6.0m!
  // =========================================================================
  const buildSarnavilTent = (facingDir: 1 | -1, index: number) => {
    const tent = new THREE.Group();

    // Floor mat / pallet base (3x3m)
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 3.0), mats.pavingStone);
    base.position.y = 0.04;
    base.receiveShadow = true;
    tent.add(base);

    // 4 slender white corner posts (2.5m eave height)
    const postGeo = new THREE.CylinderGeometry(0.055, 0.055, 2.5, 6);
    [
      [-1.44, -1.44],
      [1.44, -1.44],
      [-1.44, 1.44],
      [1.44, 1.44],
    ].forEach(([cx, cz]) => {
      const post = new THREE.Mesh(postGeo, mats.cleanWhite);
      post.position.set(cx, 1.25, cz);
      post.castShadow = true;
      tent.add(post);
    });

    // Iconic Sarnavil high-peaked pagoda cone roof (3x3m square base -> 4.2m peak)
    const coneRoof = new THREE.Mesh(new THREE.ConeGeometry(2.18, 1.75, 4), mats.whiteFabric);
    coneRoof.rotation.y = Math.PI / 4;
    coneRoof.position.y = 2.5 + 0.875;
    coneRoof.castShadow = true;
    coneRoof.receiveShadow = true;
    tent.add(coneRoof);

    // Finial gold tip on Sarnavil peak
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mats.malayGold);
    tip.position.y = 4.3;
    tent.add(tip);

    // Royal blue & alternating gold/green valance skirt along eaves
    const valance = new THREE.Mesh(
      new THREE.BoxGeometry(3.04, 0.34, 3.04),
      index % 3 === 0 ? mats.royalBlue : mats.luminousBlue,
    );
    valance.position.y = 2.42;
    tent.add(valance);

    const goldLine = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.06, 3.08), mats.malayGold);
    goldLine.position.y = 2.24;
    tent.add(goldLine);

    // Back half-wall fabric + UMKM display table facing corridor
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.88, 2.2, 0.06), mats.whiteFabric);
    backWall.position.set(0, 1.14, -1.42 * facingDir);
    tent.add(backWall);

    const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.78, 0.65), mats.woodAccent);
    table.position.set(0, 0.42, 0.85 * facingDir);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(2.46, 0.12, 0.7),
      index % 2 === 0 ? mats.royalBlue : mats.malayGreen,
    );
    cloth.position.set(0, 0.82, 0.85 * facingDir);
    tent.add(table, cloth);

    // Warm interior hanging bulb
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.ledWarmBulb);
    bulb.position.set(0, 2.38, 0);
    tent.add(bulb);

    return tent;
  };

  const countPerSide = 12;
  const startX = 44.5;
  const stepX = 5.0; // 3m tent + 2m spacing -> 12 stalls span x=44.5..99.5
  const northZ = 129.5; // Inner edge at 131.0
  const southZ = 138.5; // Inner edge at 137.0 -> 6.0m pedestrian corridor!

  for (let i = 0; i < countPerSide; i++) {
    const tx = startX + i * stepX;

    const northTent = buildSarnavilTent(1, i);
    northTent.position.set(tx, 0.08, northZ);
    bazarInner.add(northTent);

    const southTent = buildSarnavilTent(-1, i + 12);
    southTent.position.set(tx, 0.08, southZ);
    bazarInner.add(southTent);

    // Festive overhead festoon light poles + criss-cross catenary spans across the 6m corridor
    if (i % 2 === 0) {
      [131.1, 136.9].forEach((pz) => {
        const lightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 4.4, 6), mats.darkSteel);
        lightPost.position.set(tx, 2.25, pz);
        bazarInner.add(lightPost);
      });

      // Straight cross-corridor festoon
      bazarInner.add(
        createFestoonSpan(
          new THREE.Vector3(tx, 4.35, 131.1),
          new THREE.Vector3(tx, 4.35, 136.9),
          0.42,
          7,
          mats,
        ),
      );

      // Diagonal criss-cross festoon to next pole pair
      if (i + 2 < countPerSide) {
        const nextX = startX + (i + 2) * stepX;
        bazarInner.add(
          createFestoonSpan(
            new THREE.Vector3(tx, 4.35, 131.1),
            new THREE.Vector3(nextX, 4.35, 136.9),
            0.65,
            9,
            mats,
          ),
        );
        bazarInner.add(
          createFestoonSpan(
            new THREE.Vector3(tx, 4.35, 136.9),
            new THREE.Vector3(nextX, 4.35, 131.1),
            0.65,
            9,
            mats,
          ),
        );
      }
    }
  }

  return {
    group,
    editableGroups,
    extraDisposables,
  };
}
