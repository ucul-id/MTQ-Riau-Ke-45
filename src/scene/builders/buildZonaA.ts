import * as THREE from 'three';
import { KAB_KOTA_RIAU } from '../../config/masterplanData';
import { MaterialLibrary } from '../materials';
import {
  createBeamTexture,
  createFlagTexture,
  createFotoboothTexture,
  createLedScreenTexture,
  createMainGateBannerTexture,
} from '../textures';
import { EditableGroupRegistry } from '../editableRegistry';
import {
  createDomeFinial,
  createFestoonSpan,
  createIslamicDomeGeometry,
  createSelembayung,
} from './helpers';

export interface AnimatedFlagItem {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  phase: number;
}

export interface MovingBeamItem {
  pivot: THREE.Object3D;
  baseRotZ: number;
  phase: number;
  speed: number;
}

export interface ZonaABuildResult {
  group: THREE.Group;
  flags: AnimatedFlagItem[];
  beams: MovingBeamItem[];
  beamMaterials: THREE.MeshBasicMaterial[];
  editableGroups: EditableGroupRegistry;
  extraDisposables: Array<THREE.Texture | THREE.Material>;
}

/**
 * ZONA A — Lapangan Utama Opening/Closing Ceremony:
 * 1. Astaka Utama (refurbish eksisting: 1 kubah silver pusat + 4 menara sudut)
 * 2. Stage Deck 2 Layer (Apron 48x12m +0.65m; Upper 28x8m +1.25m; tangga LED warm-gold)
 *    + Miniatur Tugu Ratib Togak (5 bilah akrilik transparan bercahaya + rantai bola emas)
 * 3. LED Wings lebar kiri & kanan berbingkai sirip lengkung Islami berlapis + truss + moving-head + hidden PA Line-Array
 * 4. Tenda Roders VVIP (45x10m), Tenda Roders Backstage (10x30m), FOH Booth
 * 5. 14 Tiang Bendera LED di sisi timur lapangan (2x12m + 12x8.5m, animasi berkibar)
 * 6. Bangunan Tribun eksisting beratap biru
 * 7. Main Gate (±16.8x8.5m, clearance ≥5.2m, 3 pilar/2 bentang, 2 kubah putih eksisting)
 * 8. Koridor 7 Gerbang (2 jalur x 7 portal, 5.5x3.5m, jarak 4m, fluid curves, neon-LED, ballast planter, festoon, tanpa karpet merah)
 * 9. Fotobooth Tematik (8.2x4.5m, podium +0.35m) di plaza depan tribun
 */
export function buildZonaA(
  mats: MaterialLibrary,
  maxAnisotropy: number,
): ZonaABuildResult {
  const group = new THREE.Group();
  group.name = 'ZonaA_LapanganUtama';
  const flags: AnimatedFlagItem[] = [];
  const beams: MovingBeamItem[] = [];
  const beamMaterials: THREE.MeshBasicMaterial[] = [];
  const editableGroups: EditableGroupRegistry = {};
  const extraDisposables: Array<THREE.Texture | THREE.Material> = [];

  // =========================================================================
  // 1 & 2. ASTAKA UTAMA + STAGE DECK 2 LAYER + MINIATUR TUGU RATIB TOGAK
  // =========================================================================
  const astakaGroup = new THREE.Group();
  astakaGroup.position.set(0, 0, -28);

  // Stage Layer 1: Apron 48m x 12m, elevasi +0.65m (z local: +4 to +16 -> world z: -24 to -12)
  const stageL1 = new THREE.Mesh(new THREE.BoxGeometry(48, 0.65, 12), mats.cleanWhite);
  stageL1.position.set(0, 0.325, 10);
  stageL1.castShadow = true;
  stageL1.receiveShadow = true;
  astakaGroup.add(stageL1);

  // Royal blue fascia wrap & warm-gold LED lip on Layer 1
  const stageL1Fascia = new THREE.Mesh(new THREE.BoxGeometry(48.16, 0.48, 12.16), mats.royalBlue);
  stageL1Fascia.position.set(0, 0.28, 10);
  astakaGroup.add(stageL1Fascia);

  const stageL1Led = new THREE.Mesh(new THREE.BoxGeometry(48.24, 0.1, 12.24), mats.ledGold);
  stageL1Led.position.set(0, 0.61, 10);
  astakaGroup.add(stageL1Led);

  // Stage Layer 2: Upper Deck 28m x 8m, elevasi +1.25m (z local: 0 to +8 -> world z: -28 to -20)
  const stageL2 = new THREE.Mesh(new THREE.BoxGeometry(28, 1.25, 8), mats.cleanWhite);
  stageL2.position.set(0, 0.625, 4);
  stageL2.castShadow = true;
  stageL2.receiveShadow = true;
  astakaGroup.add(stageL2);

  const stageL2Fascia = new THREE.Mesh(new THREE.BoxGeometry(28.18, 0.56, 8.18), mats.royalBlueGloss);
  stageL2Fascia.position.set(0, 0.92, 4);
  astakaGroup.add(stageL2Fascia);

  const stageL2Led = new THREE.Mesh(new THREE.BoxGeometry(28.26, 0.1, 8.26), mats.ledGold);
  stageL2Led.position.set(0, 1.22, 4);
  astakaGroup.add(stageL2Led);

  // Warm-gold LED stairs: front center & flanks on Layer 1 -> Ground, and Layer 2 -> Layer 1
  const addLedStairs = (x: number, zFront: number, width: number, yBottom: number, yTop: number, steps: number) => {
    const stepH = (yTop - yBottom) / steps;
    const stepD = 0.42;
    for (let i = 0; i < steps; i++) {
      const h = stepH * (i + 1);
      const zPos = zFront + (steps - 1 - i) * stepD;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(width, stepH, stepD), mats.cleanWhite);
      tread.position.set(x, yBottom + h - stepH * 0.5, zPos);
      tread.receiveShadow = true;
      astakaGroup.add(tread);

      const ledRiser = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.045, 0.05), mats.ledGold);
      ledRiser.position.set(x, yBottom + h - 0.025, zPos + stepD * 0.5 + 0.01);
      astakaGroup.add(ledRiser);
    }
  };
  // Layer 1 stairs (center 10m + left/right 4.5m)
  addLedStairs(0, 16.2, 10, 0, 0.65, 3);
  addLedStairs(-16, 16.2, 4.5, 0, 0.65, 3);
  addLedStairs(16, 16.2, 4.5, 0, 0.65, 3);
  // Layer 2 stairs (left & right of Miniatur Ratib Togak)
  addLedStairs(-7.5, 8.2, 5, 0.65, 1.25, 3);
  addLedStairs(7.5, 8.2, 5, 0.65, 1.25, 3);

  // --- Refurbished Astaka Utama Existing Building (1 silver central dome + 4 corner towers) ---
  const astakaCore = new THREE.Group();
  astakaCore.position.set(0, 1.25, -2.2);

  // Main pavilion platform & colonnade (15m x 11m)
  const coreBase = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.8, 11.4), mats.cleanWhite);
  coreBase.position.y = 0.4;
  coreBase.castShadow = true;
  coreBase.receiveShadow = true;
  astakaCore.add(coreBase);

  // Back ceremonial Suluo Kekaik wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14.2, 7.2, 0.7), mats.suluoPanelRoyal);
  backWall.position.set(0, 4.4, -4.5);
  backWall.castShadow = true;
  astakaCore.add(backWall);

  // Golden mihrab arch frame inside Astaka
  const mihrabArch = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.24, 10, 24, Math.PI),
    mats.malayGold,
  );
  mihrabArch.position.set(0, 4.5, -4.05);
  astakaCore.add(mihrabArch);

  const mihrabLed = new THREE.Mesh(
    new THREE.TorusGeometry(2.82, 0.08, 8, 24, Math.PI),
    mats.ledBlue,
  );
  mihrabLed.position.set(0, 4.5, -4.02);
  astakaCore.add(mihrabLed);

  // 4 main front/side white pillars with royal blue capitals & gold bands
  const pillarCoords = [
    [-6.6, 4.4],
    [-2.8, 4.4],
    [2.8, 4.4],
    [6.6, 4.4],
    [-6.6, -4.4],
    [6.6, -4.4],
  ];
  pillarCoords.forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 7.4, 12), mats.cleanWhite);
    col.position.set(px, 4.5, pz);
    col.castShadow = true;
    astakaCore.add(col);

    const ringTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.35, 12), mats.malayGold);
    ringTop.position.set(px, 7.9, pz);
    astakaCore.add(ringTop);

    const ringMid = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.22, 12), mats.luminousBlue);
    ringMid.position.set(px, 1.3, pz);
    astakaCore.add(ringMid);
  });

  // Grand roof fascia / entablature (Royal Blue + Gold + Red Pucuk Rebung line)
  const fasciaMain = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.4, 12.2), mats.royalBlueGloss);
  fasciaMain.position.set(0, 8.7, 0);
  fasciaMain.castShadow = true;
  astakaCore.add(fasciaMain);

  const fasciaGold = new THREE.Mesh(new THREE.BoxGeometry(16.7, 0.24, 12.5), mats.malayGold);
  fasciaGold.position.set(0, 9.42, 0);
  astakaCore.add(fasciaGold);

  const fasciaRed = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.14, 12.4), mats.malayRed);
  fasciaRed.position.set(0, 8.0, 0);
  astakaCore.add(fasciaRed);

  const fasciaLed = new THREE.Mesh(new THREE.BoxGeometry(16.64, 0.12, 12.44), mats.ledBlue);
  fasciaLed.position.set(0, 9.1, 0);
  astakaCore.add(fasciaLed);

  // Front Selembayung Crown on Astaka eaves
  const astakaSelembayung = createSelembayung(mats, 1.15);
  astakaSelembayung.position.set(0, 9.55, 6.0);
  astakaCore.add(astakaSelembayung);

  // Central Silver Dome (existing Astaka signature dome!)
  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, 2.0, 20), mats.cleanWhite);
  domeDrum.position.set(0, 10.4, 0);
  domeDrum.castShadow = true;
  astakaCore.add(domeDrum);

  const drumLedRing = new THREE.Mesh(new THREE.TorusGeometry(4.56, 0.11, 8, 32), mats.ledGold);
  drumLedRing.rotation.x = Math.PI / 2;
  drumLedRing.position.set(0, 11.35, 0);
  astakaCore.add(drumLedRing);

  const silverDomeGeo = createIslamicDomeGeometry(4.45, 5.2, 32);
  const centralSilverDome = new THREE.Mesh(silverDomeGeo, mats.silverDome);
  centralSilverDome.position.set(0, 11.3, 0);
  centralSilverDome.castShadow = true;
  astakaCore.add(centralSilverDome);

  const centralFinial = createDomeFinial(mats, 2.3);
  centralFinial.position.set(0, 16.45, 0);
  astakaCore.add(centralFinial);

  // 4 Small Corner Towers (refurbished existing Astaka minarets)
  const smallDomeGeo = createIslamicDomeGeometry(1.15, 1.6, 18);
  const cornerTowerCoords = [
    [-7.3, 5.1],
    [7.3, 5.1],
    [-7.3, -5.1],
    [7.3, -5.1],
  ];
  cornerTowerCoords.forEach(([tx, tz]) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 9.4, tz);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 3.6, 12), mats.cleanWhite);
    shaft.position.y = 1.8;
    shaft.castShadow = true;
    tower.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.32, 12), mats.royalBlue);
    collar.position.y = 3.55;
    tower.add(collar);

    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.06, 8, 20), mats.ledBlue);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 3.75;
    tower.add(ledRing);

    const miniDome = new THREE.Mesh(smallDomeGeo, mats.silverDome);
    miniDome.position.y = 3.72;
    miniDome.castShadow = true;
    tower.add(miniDome);

    const miniFinial = createDomeFinial(mats, 0.95);
    miniFinial.position.y = 5.3;
    tower.add(miniFinial);

    astakaCore.add(tower);
  });

  // Qori/Qoriah Tilawah Podium inside Astaka
  const mimbar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 1.4), mats.royalBlueGloss);
  mimbar.position.set(0, 1.38, 1.6);
  const mimbarGold = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.5), mats.malayGold);
  mimbarGold.position.set(0, 1.98, 1.6);
  astakaCore.add(mimbar, mimbarGold);

  astakaGroup.add(astakaCore);

  // --- MINIATUR TUGU RATIB TOGAK (5 bilah akrilik transparan bercahaya + rantai bola emas) ---
  const ratibGroup = new THREE.Group();
  ratibGroup.position.set(0, 1.25, 7.1); // Centered prominently on Layer 2 front edge

  // Ornate Malay octagonal pedestal
  const pedBottom = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.42, 8), mats.royalBlueGloss);
  pedBottom.position.y = 0.21;
  const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.9, 0.36, 8), mats.cleanWhite);
  pedTop.position.y = 0.6;
  const pedGoldRim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 8, 24), mats.malayGold);
  pedGoldRim.rotation.x = Math.PI / 2;
  pedGoldRim.position.y = 0.8;
  const pedLedGlow = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 24), mats.ledGold);
  pedLedGlow.rotation.x = Math.PI / 2;
  pedLedGlow.position.y = 0.82;
  ratibGroup.add(pedBottom, pedTop, pedGoldRim, pedLedGlow);

  // 5 translucent glowing acrylic blades fanning like Tugu Ratib Togak
  const bladeHeights = [3.6, 4.4, 5.2, 4.4, 3.6];
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.22, 0);
  bladeShape.lineTo(0.22, 0);
  bladeShape.bezierCurveTo(0.32, 0.55, 0.14, 0.85, 0, 1.0);
  bladeShape.bezierCurveTo(-0.14, 0.85, -0.32, 0.55, -0.22, 0);

  const bladeGeoUnit = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  bladeGeoUnit.translate(0, 0, -0.04);

  for (let i = 0; i < 5; i++) {
    const angle = ((i - 2) / 2) * 0.42;
    const h = bladeHeights[i];
    const bladeWrap = new THREE.Group();
    bladeWrap.position.set((i - 2) * 0.42, 0.78, 0);
    bladeWrap.rotation.z = -angle * 0.45;
    bladeWrap.rotation.y = (i - 2) * 0.18;

    const bladeMesh = new THREE.Mesh(bladeGeoUnit, mats.acrylicGlowing);
    bladeMesh.scale.set(1.0, h, 1.0);
    bladeMesh.renderOrder = 4;
    bladeWrap.add(bladeMesh);

    // Golden spine edge on each acrylic blade
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, h * 0.92, 6), mats.malayGold);
    spine.position.y = h * 0.46;
    bladeWrap.add(spine);

    ratibGroup.add(bladeWrap);
  }

  // Golden beaded chain ("rantai bola emas") looping gracefully across the 5 blades
  const chainPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const x = THREE.MathUtils.lerp(-1.55, 1.55, t);
    const y = 2.6 + Math.sin(t * Math.PI) * 1.15 - Math.abs(Math.sin(t * Math.PI * 2)) * 0.18;
    const z = 0.25 + Math.sin(t * Math.PI) * 0.32;
    chainPts.push(new THREE.Vector3(x, y, z));
  }
  const chainCurve = new THREE.CatmullRomCurve3(chainPts);
  const chainWire = new THREE.Mesh(
    new THREE.TubeGeometry(chainCurve, 24, 0.03, 6, false),
    mats.malayGold,
  );
  ratibGroup.add(chainWire);

  const beadGeo = new THREE.SphereGeometry(0.11, 10, 10);
  for (let i = 0; i <= 14; i++) {
    const p = chainCurve.getPoint(i / 14);
    const bead = new THREE.Mesh(beadGeo, mats.malayGold);
    bead.position.copy(p);
    ratibGroup.add(bead);
  }

  astakaGroup.add(ratibGroup);

  // =========================================================================
  // 3. LED WINGS (KIRI & KANAN) BERBINGKAI SIRIP LENGKUNG ISLAMI BERLAPIS
  //    + TRUSS LIGHTING + MOVING-HEAD BEAMS + HIDDEN PA LINE-ARRAY
  // =========================================================================
  const leftScreenTex = createLedScreenTexture(maxAnisotropy, 'left');
  const rightScreenTex = createLedScreenTexture(maxAnisotropy, 'right');
  const beamTex = createBeamTexture();
  extraDisposables.push(leftScreenTex, rightScreenTex, beamTex);

  const leftScreenMat = new THREE.MeshStandardMaterial({
    map: leftScreenTex,
    emissiveMap: leftScreenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.05,
    roughness: 0.25,
    metalness: 0.1,
  });
  const rightScreenMat = new THREE.MeshStandardMaterial({
    map: rightScreenTex,
    emissiveMap: rightScreenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.05,
    roughness: 0.25,
    metalness: 0.1,
  });
  extraDisposables.push(leftScreenMat, rightScreenMat);

  const buildLedWing = (side: -1 | 1) => {
    const wing = new THREE.Group();
    wing.position.set(side * 16.5, 0.65, 2.2);
    wing.rotation.y = -side * 0.16; // Slightly angled inward to embrace the field

    // Main LED screen panel (13.5m x 6.8m)
    const screenBacking = new THREE.Mesh(new THREE.BoxGeometry(13.8, 7.1, 0.55), mats.deepNavy);
    screenBacking.position.set(0, 4.9, -0.32);
    screenBacking.castShadow = true;
    wing.add(screenBacking);

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(13.4, 6.7),
      side === -1 ? leftScreenMat : rightScreenMat,
    );
    screenMesh.position.set(0, 4.9, 0.0);
    wing.add(screenMesh);

    // Base plinth under LED wing
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(14.6, 1.4, 1.5), mats.royalBlue);
    plinth.position.set(0, 0.7, -0.2);
    wing.add(plinth);
    const plinthLed = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.12, 1.56), mats.ledBlue);
    plinthLed.position.set(0, 1.42, -0.2);
    wing.add(plinthLed);

    // Layered Curved Islamic Fins framing the wing (5 sweeping stepped fins)
    for (let f = 0; f < 5; f++) {
      const finH = 8.4 + f * 0.75;
      const finX = side * (6.7 + f * 0.72);
      const finZ = -0.35 + f * 0.12;

      const finShape = new THREE.Shape();
      finShape.moveTo(0, 0);
      finShape.lineTo(0.65, 0);
      finShape.bezierCurveTo(1.2, finH * 0.35, 1.0, finH * 0.78, -0.45, finH);
      finShape.lineTo(-0.95, finH - 0.35);
      finShape.bezierCurveTo(0.25, finH * 0.72, 0.45, finH * 0.35, 0, 0);

      const finGeo = new THREE.ExtrudeGeometry(finShape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      });
      const finMesh = new THREE.Mesh(
        finGeo,
        f % 2 === 0 ? mats.royalBlueGloss : mats.cleanWhite,
      );
      finMesh.position.set(finX, 0, finZ);
      if (side === -1) finMesh.scale.x = -1;
      finMesh.castShadow = true;
      wing.add(finMesh);

      // Luminous gold/blue LED rim strip on alternating fins
      const ledStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, finH * 0.78, 0.14),
        f % 2 === 0 ? mats.ledBlue : mats.ledGold,
      );
      ledStrip.position.set(finX + side * 0.2, finH * 0.45, finZ + 0.26);
      wing.add(ledStrip);
    }

    // Top curved eyebrow arch spanning above LED screen
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.6, 0.9), mats.malayGold);
    topArch.position.set(0, 8.75, 0.05);
    wing.add(topArch);

    // Hidden PA Line-Array Rigging Tower neatly tucked behind the wing
    const paRig = new THREE.Group();
    paRig.position.set(side * 2.2, 0, -2.5);
    const towerMast = new THREE.Mesh(new THREE.BoxGeometry(0.7, 10.2, 0.7), mats.darkSteel);
    towerMast.position.y = 5.1;
    const outrigger = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 2.2), mats.darkSteel);
    outrigger.position.set(0, 9.8, 0.7);
    paRig.add(towerMast, outrigger);

    // 8 curved Line-Array speaker cabinets hanging in J-curve
    for (let s = 0; s < 8; s++) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 0.55), mats.darkSteel);
      cab.position.set(0, 9.1 - s * 0.4, 1.35 - Math.pow(s / 8, 2) * 0.28);
      cab.rotation.x = s * 0.06;
      paRig.add(cab);
    }
    wing.add(paRig);

    return wing;
  };

  astakaGroup.add(buildLedWing(-1));
  astakaGroup.add(buildLedWing(1));

  // Overhead Lighting Truss Spanning Across Astaka & Wings + Animated Moving-Head Beams
  const trussY = 12.6;
  const trussBarMain = new THREE.Mesh(new THREE.BoxGeometry(46, 0.55, 0.55), mats.darkSteel);
  trussBarMain.position.set(0, trussY, 4.6);
  astakaGroup.add(trussBarMain);

  // 4 truss support columns behind stage line
  [-22.5, -10.5, 10.5, 22.5].forEach((tx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, trussY, 0.55), mats.darkSteel);
    col.position.set(tx, trussY * 0.5, 4.6);
    astakaGroup.add(col);
  });

  // 8 Moving-Head fixtures with sweeping volumetric light cones
  const beamGeo = new THREE.ConeGeometry(2.4, 24, 16, 1, true);
  beamGeo.translate(0, -12, 0); // Apex at origin, opens downward/outward

  const beamXPositions = [-20, -14.5, -9, -3.5, 3.5, 9, 14.5, 20];
  beamXPositions.forEach((bx, idx) => {
    const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.45, 10), mats.darkSteel);
    fixture.position.set(bx, trussY - 0.45, 4.6);
    astakaGroup.add(fixture);

    const pivot = new THREE.Object3D();
    pivot.position.set(bx, trussY - 0.65, 4.6);
    pivot.rotation.x = -0.35; // Aimed out toward field/sky
    const baseRotZ = ((idx - 3.5) / 3.5) * 0.32;
    pivot.rotation.z = baseRotZ;

    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: idx % 2 === 0 ? 0x38bdf8 : 0xffd54f,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    beamMaterials.push(beamMat);
    extraDisposables.push(beamMat);

    const cone = new THREE.Mesh(beamGeo, beamMat);
    cone.renderOrder = 8;
    cone.userData.ignoreRaycast = true;
    pivot.add(cone);
    astakaGroup.add(pivot);

    beams.push({
      pivot,
      baseRotZ,
      phase: idx * 0.85,
      speed: 0.55 + (idx % 3) * 0.14,
    });
  });

  group.add(astakaGroup);
  editableGroups.astaka = {
    object: astakaGroup,
    baseX: 0,
    baseY: 0,
    baseZ: -28,
    baseRotY: 0,
  };

  // =========================================================================
  // 4. TENDA RODERS VVIP (45x10m), BACKSTAGE (10x30m), DAN FOH BOOTH
  // =========================================================================
  const buildRoderTent = (width: number, depth: number, eaveH: number, ridgeH: number) => {
    const tent = new THREE.Group();

    // Floor deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, depth), mats.cleanWhite);
    deck.position.y = 0.12;
    deck.receiveShadow = true;
    tent.add(deck);

    // Gable roof extruded along width
    const gable = new THREE.Shape();
    gable.moveTo(-depth / 2, eaveH);
    gable.lineTo(0, ridgeH);
    gable.lineTo(depth / 2, eaveH);
    gable.lineTo(depth / 2, eaveH - 0.28);
    gable.lineTo(0, ridgeH - 0.28);
    gable.lineTo(-depth / 2, eaveH - 0.28);
    gable.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(gable, { depth: width, bevelEnabled: false });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-width / 2, 0, 0);
    const roof = new THREE.Mesh(roofGeo, mats.whiteFabric);
    roof.castShadow = true;
    roof.receiveShadow = true;
    tent.add(roof);

    // Royal blue & gold valance trim along front/back eaves
    const valanceF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.52, 0.14), mats.royalBlue);
    valanceF.position.set(0, eaveH - 0.35, depth / 2);
    const valanceB = valanceF.clone();
    valanceB.position.z = -depth / 2;
    const goldStripF = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.1, 0.16), mats.malayGold);
    goldStripF.position.set(0, eaveH - 0.62, depth / 2);
    const goldStripB = goldStripF.clone();
    goldStripB.position.z = -depth / 2;
    tent.add(valanceF, valanceB, goldStripF, goldStripB);

    // Structural aluminum Roder columns every 5m
    const cols = Math.max(2, Math.round(width / 5));
    for (let i = 0; i <= cols; i++) {
      const cx = -width / 2 + (i / cols) * width;
      [-depth / 2 + 0.18, depth / 2 - 0.18].forEach((cz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, eaveH, 0.22), mats.cleanWhite);
        post.position.set(cx, eaveH * 0.5, cz);
        post.castShadow = true;
        tent.add(post);
      });
    }

    return tent;
  };

  // Tenda Roders VVIP (45m x 10m) at z = +37 facing Astaka (-Z)
  const vvipTent = buildRoderTent(45, 10, 4.2, 6.1);
  vvipTent.position.set(0, 0.08, 37);
  // VIP seating tiers inside VVIP tent
  for (let row = 0; row < 4; row++) {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(41, 0.25 + row * 0.2, 1.5), mats.royalBlue);
    riser.position.set(0, 0.28 + row * 0.1, -2.5 + row * 1.9);
    vvipTent.add(riser);
  }
  // Warm interior ceiling strip
  const vvipLight = new THREE.Mesh(new THREE.BoxGeometry(42, 0.12, 0.22), mats.ledGold);
  vvipLight.position.set(0, 5.4, 0);
  vvipTent.add(vvipLight);
  group.add(vvipTent);
  editableGroups.tenda_vvip = {
    object: vvipTent,
    baseX: 0,
    baseY: 0.08,
    baseZ: 37,
    baseRotY: 0,
  };

  // Tenda Roders Backstage 10 × 10 m (tertutup tirai kain putih + lis biru-emas)
  const backstage10x10Tent = buildRoderTent(10, 10, 3.6, 5.2);
  backstage10x10Tent.position.set(-34, 0.06, -34);

  const bsGableShape = new THREE.Shape();
  bsGableShape.moveTo(-5, 3.6);
  bsGableShape.lineTo(0, 5.15);
  bsGableShape.lineTo(5, 3.6);
  bsGableShape.closePath();
  const bsGableGeo = new THREE.ShapeGeometry(bsGableShape);
  [-5.02, 5.02].forEach((gx, idx) => {
    const gablePanel = new THREE.Mesh(bsGableGeo, mats.whiteFabric);
    gablePanel.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
    gablePanel.position.set(gx, 0, 0);
    backstage10x10Tent.add(gablePanel);
  });

  // Tirai samping & belakang untuk ruang persiapan tertutup
  const bsDrapeBack = new THREE.Mesh(new THREE.BoxGeometry(10, 3.4, 0.12), mats.whiteFabric);
  bsDrapeBack.position.set(0, 1.8, -4.92);
  const bsDrapeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.4, 10), mats.whiteFabric);
  bsDrapeLeft.position.set(-4.92, 1.8, 0);
  const bsDrapeRight = bsDrapeLeft.clone();
  bsDrapeRight.position.x = 4.92;
  const bsLed = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.1, 0.18), mats.ledGold);
  bsLed.position.set(0, 4.65, 0);
  backstage10x10Tent.add(bsDrapeBack, bsDrapeLeft, bsDrapeRight, bsLed);

  group.add(backstage10x10Tent);
  editableGroups.tenda_backstage_10x10 = {
    object: backstage10x10Tent,
    baseX: -34,
    baseY: 0.06,
    baseZ: -34,
    baseRotY: 0,
  };

  // FOH Booth (Front of House) on central axis at (0, 0, +16)
  const fohGroup = new THREE.Group();
  fohGroup.position.set(0, 0.08, 16);
  const fohDeck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.3, 5.2), mats.royalBlue);
  fohDeck.position.y = 0.65;
  fohDeck.castShadow = true;
  const fohCanopy = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 5.6), mats.cleanWhite);
  fohCanopy.position.y = 4.25;
  fohCanopy.castShadow = true;
  const fohGold = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.12, 5.7), mats.malayGold);
  fohGold.position.y = 4.02;
  const fohConsole = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 1.2), mats.darkSteel);
  fohConsole.position.set(0, 1.75, -1.1);
  const fohConsoleGlow = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.8), mats.ledBlue);
  fohConsoleGlow.position.set(0, 2.22, -1.1);
  fohGroup.add(fohDeck, fohCanopy, fohGold, fohConsole, fohConsoleGlow);
  [
    [-3.0, -2.4],
    [3.0, -2.4],
    [-3.0, 2.4],
    [3.0, 2.4],
  ].forEach(([fx, fz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.0, 8), mats.darkSteel);
    post.position.set(fx, 2.75, fz);
    fohGroup.add(post);
  });
  group.add(fohGroup);
  editableGroups.foh_booth = {
    object: fohGroup,
    baseX: 0,
    baseY: 0.08,
    baseZ: 16,
    baseRotY: 0,
  };

  // Tenda Roders 30 × 20 m (bentang lebar 20 m, panjang 30 m, eave 4.6 m, bubungan 8.2 m)
  const roders30x20Tent = buildRoderTent(30, 20, 4.6, 8.2);
  roders30x20Tent.position.set(0, 0.08, 12);

  // Panel segitiga gable (sisi kiri & kanan bentang 20 m) + lis biru royal & emas
  const gableEndShape = new THREE.Shape();
  gableEndShape.moveTo(-10, 4.6);
  gableEndShape.lineTo(0, 8.15);
  gableEndShape.lineTo(10, 4.6);
  gableEndShape.closePath();
  const gableEndGeo = new THREE.ShapeGeometry(gableEndShape);
  [-15.02, 15.02].forEach((gx, idx) => {
    const gablePanel = new THREE.Mesh(gableEndGeo, mats.whiteFabric);
    gablePanel.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
    gablePanel.position.set(gx, 0, 0);
    roders30x20Tent.add(gablePanel);

    const sideValance = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 20.12), mats.royalBlue);
    sideValance.position.set(gx, 4.25, 0);
    const sideGold = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 20.16), mats.malayGold);
    sideGold.position.set(gx, 3.96, 0);
    roders30x20Tent.add(sideValance, sideGold);
  });

  // 3 jalur lampu plafon LED warm-gold memanjang di dalam tenda 30 × 20 m
  [-5.2, 0, 5.2].forEach((lz) => {
    const ledY = lz === 0 ? 7.45 : 5.75;
    const ceilingLed = new THREE.Mesh(new THREE.BoxGeometry(27.5, 0.12, 0.22), mats.ledGold);
    ceilingLed.position.set(0, ledY, lz);
    roders30x20Tent.add(ceilingLed);
  });

  // Lantai karpet biru royal & jalur sirkulasi tengah di dalam tenda
  const hallCarpet = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.05, 17.6), mats.royalBlue);
  hallCarpet.position.set(0, 0.265, 0);
  hallCarpet.receiveShadow = true;
  const hallAisle = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.06, 2.8), mats.cleanWhite);
  hallAisle.position.set(0, 0.27, 0);
  hallAisle.receiveShadow = true;
  roders30x20Tent.add(hallCarpet, hallAisle);

  group.add(roders30x20Tent);
  editableGroups.tenda_roders_30x20 = {
    object: roders30x20Tent,
    baseX: 0,
    baseY: 0.08,
    baseZ: 12,
    baseRotY: 0,
  };

  // Tenda Roders Khalifa 40 × 20 m (bentang lebar 20 m, panjang 40 m, eave 4.6 m, bubungan 8.2 m)
  const rodersKhalifa40x20Tent = buildRoderTent(40, 20, 4.6, 8.2);
  rodersKhalifa40x20Tent.position.set(0, 0.08, 12);

  // Panel segitiga gable (sisi kiri & kanan bentang 20 m) + lis biru royal & emas
  [-20.02, 20.02].forEach((gx, idx) => {
    const gablePanel = new THREE.Mesh(gableEndGeo, mats.whiteFabric);
    gablePanel.rotation.y = idx === 0 ? -Math.PI / 2 : Math.PI / 2;
    gablePanel.position.set(gx, 0, 0);
    rodersKhalifa40x20Tent.add(gablePanel);

    const sideValance = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 20.12), mats.royalBlue);
    sideValance.position.set(gx, 4.25, 0);
    const sideGold = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 20.16), mats.malayGold);
    sideGold.position.set(gx, 3.96, 0);
    rodersKhalifa40x20Tent.add(sideValance, sideGold);
  });

  // 3 jalur lampu plafon LED warm-gold memanjang di dalam tenda 40 × 20 m
  [-5.2, 0, 5.2].forEach((lz) => {
    const ledY = lz === 0 ? 7.45 : 5.75;
    const ceilingLed = new THREE.Mesh(new THREE.BoxGeometry(37.5, 0.12, 0.22), mats.ledGold);
    ceilingLed.position.set(0, ledY, lz);
    rodersKhalifa40x20Tent.add(ceilingLed);
  });

  // Lantai karpet biru royal & jalur sirkulasi tengah di dalam tenda Khalifa
  const khalifaCarpet = new THREE.Mesh(new THREE.BoxGeometry(37.6, 0.05, 17.6), mats.royalBlue);
  khalifaCarpet.position.set(0, 0.265, 0);
  khalifaCarpet.receiveShadow = true;
  const khalifaAisle = new THREE.Mesh(new THREE.BoxGeometry(37.6, 0.06, 2.8), mats.cleanWhite);
  khalifaAisle.position.set(0, 0.27, 0);
  khalifaAisle.receiveShadow = true;
  rodersKhalifa40x20Tent.add(khalifaCarpet, khalifaAisle);

  group.add(rodersKhalifa40x20Tent);
  editableGroups.tenda_roders_khalifa_40x20 = {
    object: rodersKhalifa40x20Tent,
    baseX: 0,
    baseY: 0.08,
    baseZ: 12,
    baseRotY: 0,
  };

  // =========================================================================
  // 5. 14 TIANG BENDERA LED DI SISI TIMUR LAPANGAN (x = +35)
  //    2 tengah 12m (Merah Putih & MTQ) + 12 tiang 8.5m Kab/Kota ber-LED strip
  // =========================================================================
  const flagsPivot = new THREE.Group();
  flagsPivot.position.set(35, 0, 17);
  const flagsGroup = new THREE.Group();
  flagsGroup.position.set(-35, 0, -17);
  flagsPivot.add(flagsGroup);
  const totalFlags = 14;
  const flagSpacing = 3.9;
  const startZ = 17 - ((totalFlags - 1) * flagSpacing) / 2;

  for (let i = 0; i < totalFlags; i++) {
    const zPos = startZ + i * flagSpacing;
    const isCenterPair = i === 6 || i === 7;
    const poleHeight = isCenterPair ? 12.0 : 8.5;

    const poleGroup = new THREE.Group();
    poleGroup.position.set(35.0, 0.08, zPos);

    // Architectural white pedestal base with gold ring
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.58, 0.85, 8),
      isCenterPair ? mats.royalBlueGloss : mats.cleanWhite,
    );
    base.position.y = 0.425;
    base.castShadow = true;
    poleGroup.add(base);

    const baseLed = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 16), mats.ledGold);
    baseLed.rotation.x = Math.PI / 2;
    baseLed.position.y = 0.88;
    poleGroup.add(baseLed);

    // Metallic pole shaft
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.11, poleHeight, 10),
      mats.silverDome,
    );
    shaft.position.y = poleHeight * 0.5 + 0.5;
    shaft.castShadow = true;
    poleGroup.add(shaft);

    // Blue-Gold LED vertical light strips mounted on pole
    const ledStripBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, poleHeight * 0.72, 0.05),
      mats.ledBlue,
    );
    ledStripBlue.position.set(-0.1, poleHeight * 0.44 + 0.5, 0);
    const ledStripGold = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, poleHeight * 0.72, 0.04),
      mats.ledGold,
    );
    ledStripGold.position.set(0.1, poleHeight * 0.44 + 0.5, 0);
    poleGroup.add(ledStripBlue, ledStripGold);

    // Golden finial sphere at top
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), mats.malayGold);
    finial.position.y = poleHeight + 0.62;
    poleGroup.add(finial);

    // Animated waving cloth flag
    let flagTex: THREE.CanvasTexture;
    if (i === 6) {
      flagTex = createFlagTexture(maxAnisotropy, 'indonesia');
    } else if (i === 7) {
      flagTex = createFlagTexture(maxAnisotropy, 'mtq');
    } else {
      const kabIdx = i < 6 ? i : i - 2;
      const kab = KAB_KOTA_RIAU[kabIdx % KAB_KOTA_RIAU.length];
      flagTex = createFlagTexture(maxAnisotropy, 'kabkota', kab.short, kab.accent);
    }
    extraDisposables.push(flagTex);

    const flagW = isCenterPair ? 2.6 : 2.1;
    const flagH = isCenterPair ? 1.65 : 1.3;
    const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 12, 4);
    flagGeo.translate(flagW * 0.5 + 0.08, 0, 0); // Pivot attached to pole at x=0
    const flagMat = new THREE.MeshStandardMaterial({
      map: flagTex,
      roughness: 0.72,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    extraDisposables.push(flagMat);

    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0, poleHeight - flagH * 0.42, 0);
    flagMesh.rotation.y = Math.PI; // Fly inward toward the field (-X)
    poleGroup.add(flagMesh);

    const posAttr = flagGeo.attributes.position as THREE.BufferAttribute;
    flags.push({
      mesh: flagMesh,
      basePositions: new Float32Array(posAttr.array),
      phase: i * 0.62,
    });

    flagsGroup.add(poleGroup);
  }
  group.add(flagsPivot);
  editableGroups.tiang_bendera = {
    object: flagsPivot,
    baseX: 35,
    baseY: 0,
    baseZ: 17,
    baseRotY: 0,
  };

  // =========================================================================
  // 6. MAIN GATE (±16.8 x 8.5m, clearance ≥5.2m)
  //    Membungkus rangka besi 3 pilar (2 bentang portal) + 2 kubah putih eksisting
  // =========================================================================
  const mainGate = new THREE.Group();
  mainGate.position.set(0, 0.08, 100);

  const gateW = 16.8;
  const clearanceH = 5.45; // >= 5.2m required!

  // 3 Structural Pillars (left, center, right -> creating 2 generous portal spans!)
  const gatePillarX = [-7.5, 0, 7.5];
  gatePillarX.forEach((px, idx) => {
    const isOuter = idx !== 1;
    const pw = isOuter ? 2.1 : 1.7;
    const pd = isOuter ? 2.4 : 2.1;

    // Cladding over steel frame: Royal Blue + White + Gold trim + Suluo Kekaik panel
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.45, 0.9, pd + 0.45), mats.cleanWhite);
    basePlinth.position.set(px, 0.45, 0);
    basePlinth.castShadow = true;
    mainGate.add(basePlinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(pw, clearanceH + 2.2, pd), mats.royalBlueGloss);
    body.position.set(px, (clearanceH + 2.2) * 0.5 + 0.6, 0);
    body.castShadow = true;
    mainGate.add(body);

    // Suluo Kekaik decorative relief on front & back of pillar
    const suluoF = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.35, 4.4), mats.suluoPanelRoyal);
    suluoF.position.set(px, 3.4, pd * 0.5 + 0.02);
    const suluoB = suluoF.clone();
    suluoB.rotation.y = Math.PI;
    suluoB.position.z = -pd * 0.5 - 0.02;
    mainGate.add(suluoF, suluoB);

    // Vertical luminous blue LED corners on each pillar
    [-pw * 0.5, pw * 0.5].forEach((ox) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.1, clearanceH + 1.4, 0.1), mats.ledBlue);
      strip.position.set(px + ox, 3.8, pd * 0.5 + 0.04);
      mainGate.add(strip);
    });

    // Preserved 2 EXISTING WHITE DOMES atop left & right corner towers!
    if (isOuter) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.22, 0.95, 16), mats.cleanWhite);
      drum.position.set(px, 8.7, 0);
      drum.castShadow = true;
      mainGate.add(drum);

      const whiteDomeGeo = createIslamicDomeGeometry(1.12, 1.75, 22);
      const whiteDome = new THREE.Mesh(whiteDomeGeo, mats.cleanWhite);
      whiteDome.position.set(px, 9.15, 0);
      whiteDome.castShadow = true;
      mainGate.add(whiteDome);

      const domeRing = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.06, 8, 22), mats.ledGold);
      domeRing.rotation.x = Math.PI / 2;
      domeRing.position.set(px, 9.18, 0);
      mainGate.add(domeRing);

      const finial = createDomeFinial(mats, 1.1);
      finial.position.set(px, 10.9, 0);
      mainGate.add(finial);
    }
  });

  // 2 Graceful Islamic pointed arch soffits under the 2 portal spans (maintaining >=5.2m clear height)
  [-3.75, 3.75].forEach((spanX) => {
    const soffit = new THREE.Mesh(
      new THREE.TorusGeometry(2.75, 0.14, 8, 20, Math.PI),
      mats.malayGold,
    );
    soffit.scale.set(1.0, 0.36, 1.0);
    soffit.position.set(spanX, clearanceH - 0.1, 0.9);
    mainGate.add(soffit);
  });

  // Main upper beam fascia (height 5.5m to 8.4m -> total gate height ~8.5m)
  const gateBeam = new THREE.Mesh(new THREE.BoxGeometry(gateW, 2.75, 2.2), mats.royalBlueGloss);
  gateBeam.position.set(0, clearanceH + 1.45, 0);
  gateBeam.castShadow = true;
  mainGate.add(gateBeam);

  // Procedural fascia banner text: "MTQ KE-45 TINGKAT PROVINSI RIAU TAHUN 2027"
  const gateBannerTex = createMainGateBannerTexture(maxAnisotropy);
  extraDisposables.push(gateBannerTex);
  const gateBannerMat = new THREE.MeshStandardMaterial({
    map: gateBannerTex,
    emissiveMap: gateBannerTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.72,
    roughness: 0.3,
    metalness: 0.1,
  });
  extraDisposables.push(gateBannerMat);

  const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 2.25), gateBannerMat);
  bannerFront.position.set(0, clearanceH + 1.45, 1.13);
  const bannerBack = bannerFront.clone();
  bannerBack.rotation.y = Math.PI;
  bannerBack.position.z = -1.13;
  mainGate.add(bannerFront, bannerBack);

  // Gold & Luminous Blue upper cornice + central Selembayung Malay crown
  const gateCornice = new THREE.Mesh(new THREE.BoxGeometry(gateW + 0.6, 0.28, 2.55), mats.malayGold);
  gateCornice.position.set(0, 8.35, 0);
  const gateLedTop = new THREE.Mesh(new THREE.BoxGeometry(gateW + 0.2, 0.1, 2.4), mats.ledGold);
  gateLedTop.position.set(0, 5.52, 0);
  mainGate.add(gateCornice, gateLedTop);

  const gateSelembayung = createSelembayung(mats, 1.1);
  gateSelembayung.position.set(0, 8.48, 0);
  mainGate.add(gateSelembayung);

  group.add(mainGate);
  editableGroups.main_gate = {
    object: mainGate,
    baseX: 0,
    baseY: 0.08,
    baseZ: 100,
    baseRotY: 0,
  };

  // =========================================================================
  // 8. KORIDOR 7 GERBANG (FILOSOFI BENTENG 7 LAPIS)
  //    2 jalur (kiri x=-28 & kanan x=+28 tribun), masing-masing 7 portal
  //    5.5m W x 3.5m H, jarak 4.0m, fluid rounded curves, neon-LED, ballast planter, festoon
  //    TANPA karpet merah (lantai paving natural)
  // =========================================================================
  const createFluidPortalGeo = (outerW: number, outerH: number, thickness: number, depth: number) => {
    const hw = outerW / 2;
    const ihw = hw - thickness;
    const rOuter = 1.65;
    const rInner = Math.max(0.4, rOuter - thickness);

    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(-hw, outerH - rOuter);
    shape.absarc(-hw + rOuter, outerH - rOuter, rOuter, Math.PI, Math.PI / 2, true);
    shape.lineTo(hw - rOuter, outerH);
    shape.absarc(hw - rOuter, outerH - rOuter, rOuter, Math.PI / 2, 0, true);
    shape.lineTo(hw, 0);
    shape.lineTo(ihw, 0);
    shape.lineTo(ihw, outerH - thickness - rInner);
    shape.absarc(ihw - rInner, outerH - thickness - rInner, rInner, 0, Math.PI / 2, false);
    shape.lineTo(-ihw + rInner, outerH - thickness);
    shape.absarc(-ihw + rInner, outerH - thickness - rInner, rInner, Math.PI / 2, Math.PI, false);
    shape.lineTo(-ihw, 0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
  };

  const portalOuterGeo = createFluidPortalGeo(5.5, 3.5, 0.56, 0.44);
  const portalLedGeo = createFluidPortalGeo(4.42, 2.98, 0.08, 0.5);

  const shrubGeo = new THREE.DodecahedronGeometry(0.48, 1);

  const corridorConfigs: Array<{ id: 'koridor_7_kiri' | 'koridor_7_kanan'; pathX: number }> = [
    { id: 'koridor_7_kiri', pathX: -28 },
    { id: 'koridor_7_kanan', pathX: 28 },
  ];

  corridorConfigs.forEach(({ id, pathX }) => {
    const corridorPivot = new THREE.Group();
    corridorPivot.position.set(pathX, 0, 56);

    const corridorGroup = new THREE.Group();
    corridorGroup.position.set(0, 0.1, -56);

    const zStart = 68;
    const spacing = 4.0;
    const count = 7;

    for (let i = 0; i < count; i++) {
      const pz = zStart - i * spacing; // 68, 64, 60, 56, 52, 48, 44
      const portal = new THREE.Group();
      portal.position.set(0, 0, pz);

      // Alternating crisp white & royal blue fluid curved frame
      const frameMat = i % 2 === 0 ? mats.royalBlueGloss : mats.cleanWhite;
      const frameMesh = new THREE.Mesh(portalOuterGeo, frameMat);
      frameMesh.castShadow = true;
      frameMesh.receiveShadow = true;
      portal.add(frameMesh);

      // Inner glowing neon-LED strip (alternating luminous blue & warm gold)
      const ledMesh = new THREE.Mesh(portalLedGeo, i % 2 === 0 ? mats.ledBlue : mats.ledGold);
      portal.add(ledMesh);

      // Gold Suluo crest motif on top center of each portal
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.malayGold);
      crest.scale.set(1.2, 0.8, 0.4);
      crest.position.set(0, 3.68, 0);
      portal.add(crest);

      // Ballast Planter Boxes at both feet (weighted + lush shrubs)
      [-2.55, 2.55].forEach((bx) => {
        const planter = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.95), mats.cleanWhite);
        planter.position.set(bx, 0.31, 0);
        planter.castShadow = true;
        planter.receiveShadow = true;
        portal.add(planter);

        const planterBand = new THREE.Mesh(new THREE.BoxGeometry(1.09, 0.12, 0.99), mats.malayGold);
        planterBand.position.set(bx, 0.54, 0);
        portal.add(planterBand);

        const bush1 = new THREE.Mesh(shrubGeo, mats.malayGreen);
        bush1.scale.set(1.0, 0.85, 0.9);
        bush1.position.set(bx, 0.82, 0);
        portal.add(bush1);
      });

      corridorGroup.add(portal);

      // Hanging Festoon string lights zig-zagging between consecutive portals
      if (i < count - 1) {
        const zNext = zStart - (i + 1) * spacing;
        corridorGroup.add(
          createFestoonSpan(
            new THREE.Vector3(-2.1, 3.25, pz),
            new THREE.Vector3(2.1, 3.25, zNext),
            0.35,
            6,
            mats,
          ),
        );
        corridorGroup.add(
          createFestoonSpan(
            new THREE.Vector3(2.1, 3.25, pz),
            new THREE.Vector3(-2.1, 3.25, zNext),
            0.35,
            6,
            mats,
          ),
        );
      }
    }

    corridorPivot.add(corridorGroup);
    group.add(corridorPivot);
    editableGroups[id] = {
      object: corridorPivot,
      baseX: pathX,
      baseY: 0,
      baseZ: 56,
      baseRotY: 0,
    };
  });

  // =========================================================================
  // 9. FOTOBOOTH TEMATIK (8.2 x 4.5m, podium +0.35m) DI PLAZA DEPAN TRIBUN
  // =========================================================================
  const fotobooth = new THREE.Group();
  fotobooth.position.set(0, 0.09, 79);

  // Illuminated +0.35m Podium (8.8m x 3.2m footprint for standing visitors)
  const fbPodium = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.35, 3.2), mats.cleanWhite);
  fbPodium.position.set(0, 0.175, 0.6);
  fbPodium.castShadow = true;
  fbPodium.receiveShadow = true;
  fotobooth.add(fbPodium);

  const fbPodiumLed = new THREE.Mesh(new THREE.BoxGeometry(8.88, 0.07, 3.28), mats.ledGold);
  fbPodiumLed.position.set(0, 0.33, 0.6);
  fotobooth.add(fbPodiumLed);

  // Main Backdrop Wall (8.2m wide x 4.5m high)
  const fbTex = createFotoboothTexture(maxAnisotropy);
  extraDisposables.push(fbTex);
  const fbMat = new THREE.MeshStandardMaterial({
    map: fbTex,
    emissiveMap: fbTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.58,
    roughness: 0.35,
    metalness: 0.08,
  });
  extraDisposables.push(fbMat);

  const fbWallBody = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.5, 0.55), mats.royalBlueGloss);
  fbWallBody.position.set(0, 0.35 + 2.25, -0.5);
  fbWallBody.castShadow = true;
  fotobooth.add(fbWallBody);

  const fbFace = new THREE.Mesh(new THREE.PlaneGeometry(7.9, 4.2), fbMat);
  fbFace.position.set(0, 0.35 + 2.25, -0.21);
  fotobooth.add(fbFace);

  // Layered side decorative Islamic wings on Fotobooth
  [-4.25, 4.25].forEach((fx) => {
    const wingSide = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.7, 1.35), mats.cleanWhite);
    wingSide.position.set(fx, 0.35 + 2.35, -0.2);
    wingSide.castShadow = true;
    fotobooth.add(wingSide);

    const wingLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.5, 0.1), mats.ledBlue);
    wingLed.position.set(fx, 0.35 + 2.35, 0.5);
    fotobooth.add(wingLed);
  });

  // Selembayung crown & gold arch atop Fotobooth
  const fbCrown = createSelembayung(mats, 0.72);
  fbCrown.position.set(0, 4.88, -0.45);
  fotobooth.add(fbCrown);

  // Two decorative glowing lantern bollards at front corners of Fotobooth podium
  [-3.9, 3.9].forEach((bx) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.05, 8), mats.royalBlue);
    bollard.position.set(bx, 0.35 + 0.525, 1.85);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), mats.ledGold);
    orb.position.set(bx, 0.35 + 1.18, 1.85);
    fotobooth.add(bollard, orb);
  });

  group.add(fotobooth);
  editableGroups.fotobooth = {
    object: fotobooth,
    baseX: 0,
    baseY: 0.09,
    baseZ: 79,
    baseRotY: 0,
  };

  return {
    group,
    flags,
    beams,
    beamMaterials,
    editableGroups,
    extraDisposables,
  };
}
