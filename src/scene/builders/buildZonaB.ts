import * as THREE from 'three';
import { KAB_KOTA_RIAU } from '../../config/masterplanData';
import { MaterialLibrary } from '../materials';
import { createBoothFasciaTexture } from '../textures';
import { EditableGroupRegistry } from '../editableRegistry';
import {
  createDomeFinial,
  createIslamicDomeGeometry,
  createSelembayung,
} from './helpers';

export interface ZonaBBuildResult {
  group: THREE.Group;
  editableGroups: EditableGroupRegistry;
  extraDisposables: Array<THREE.Texture | THREE.Material>;
}

/**
 * ZONA B — Kawasan Masjid Agung Islamic Center Rokan Hulu:
 * 1. Model megah Masjid Agung (1 kubah hijau utama, 4 kubah sudut, menara pusat tinggi 58m + 4 menara sudut)
 * 2. 12 Paviliun Modular Daerah Kab/Kota (5x5m, tinggi 5.2m) berjejer rapi 2 baris saling berhadapan di pelataran masjid
 */
export function buildZonaB(
  mats: MaterialLibrary,
  maxAnisotropy: number,
): ZonaBBuildResult {
  const group = new THREE.Group();
  group.name = 'ZonaB_MasjidAgung';
  const editableGroups: EditableGroupRegistry = {};
  const extraDisposables: Array<THREE.Texture | THREE.Material> = [];

  // =========================================================================
  // 1. MASJID AGUNG ISLAMIC CENTER ROKAN HULU (centered at 0, 0, -108)
  // =========================================================================
  const masjid = new THREE.Group();
  masjid.position.set(0, 0.18, -108);

  // Grand tiered white marble plinth (64m x 64m)
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(66, 1.2, 66), mats.cleanWhite);
  plinth1.position.y = 0.6;
  plinth1.receiveShadow = true;
  plinth1.castShadow = true;
  masjid.add(plinth1);

  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(62, 1.4, 62), mats.cleanWhite);
  plinth2.position.y = 1.9;
  plinth2.receiveShadow = true;
  plinth2.castShadow = true;
  masjid.add(plinth2);

  // Grand entrance stairs facing South (+Z toward Astaka Utama)
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 0.75), mats.cleanWhite);
    step.position.set(0, 0.25 + s * 0.48, 33.4 + (4 - s) * 0.75);
    step.receiveShadow = true;
    masjid.add(step);
  }

  // Main Sanctuary Building Body (54m x 54m x 14m)
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(54, 14, 54), mats.cleanWhite);
  mainBody.position.y = 2.6 + 7.0;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  masjid.add(mainBody);

  // Ornamental Golden Cornice & Royal Blue Frieze Band around roofline
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(54.8, 1.8, 54.8), mats.royalBlue);
  frieze.position.y = 15.8;
  masjid.add(frieze);

  const corniceGold = new THREE.Mesh(new THREE.BoxGeometry(55.4, 0.45, 55.4), mats.malayGold);
  corniceGold.position.y = 16.85;
  masjid.add(corniceGold);

  const parapetLed = new THREE.Mesh(new THREE.BoxGeometry(55.2, 0.16, 55.2), mats.ledGold);
  parapetLed.position.y = 14.95;
  masjid.add(parapetLed);

  // Perimeter Islamic Arch Colonnades on all 4 facades (front/back/left/right)
  const archColumnGeo = new THREE.CylinderGeometry(0.42, 0.48, 10.5, 10);
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: 0x164a78,
    roughness: 0.15,
    metalness: 0.4,
    emissive: new THREE.Color(0x26a6e8),
    emissiveIntensity: 0.45,
  });
  extraDisposables.push(windowGlassMat);

  for (let side = 0; side < 4; side++) {
    const facade = new THREE.Group();
    facade.rotation.y = (side * Math.PI) / 2;

    // 7 arched bays across each facade
    for (let i = -3; i <= 3; i++) {
      const bx = i * 6.8;
      // Glowing arched window panel
      const win = new THREE.Mesh(new THREE.BoxGeometry(4.2, 8.2, 0.4), windowGlassMat);
      win.position.set(bx, 8.2, 27.05);
      facade.add(win);

      // Gold arch frame over each bay
      const archRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.18, 8, 18, Math.PI),
        mats.malayGold,
      );
      archRing.position.set(bx, 11.4, 27.25);
      facade.add(archRing);

      // Vertical colonnade pillar between bays
      const pil = new THREE.Mesh(archColumnGeo, mats.cleanWhite);
      pil.position.set(bx + 3.4, 7.8, 27.5);
      pil.castShadow = true;
      facade.add(pil);
    }

    // Center Grand Portal Projection (Iwan) on each side
    const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(11.5, 13.8, 2.2), mats.cleanWhite);
    portalFrame.position.set(0, 9.5, 27.9);
    portalFrame.castShadow = true;
    facade.add(portalFrame);

    const portalRecess = new THREE.Mesh(new THREE.BoxGeometry(7.2, 10.6, 0.5), mats.suluoPanelRoyal);
    portalRecess.position.set(0, 8.0, 28.9);
    facade.add(portalRecess);

    const portalArch = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.28, 10, 24, Math.PI),
      mats.malayGold,
    );
    portalArch.position.set(0, 11.0, 29.05);
    facade.add(portalArch);

    masjid.add(facade);
  }

  // --- MAIN CENTRAL GREEN DOME (Kubah Hijau Utama Masjid Agung Rohul) ---
  const mainDrum = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 14.2, 4.8, 32), mats.cleanWhite);
  mainDrum.position.y = 19.0;
  mainDrum.castShadow = true;
  masjid.add(mainDrum);

  const mainDrumBand = new THREE.Mesh(new THREE.CylinderGeometry(13.8, 13.8, 1.1, 32), mats.malayGold);
  mainDrumBand.position.y = 21.1;
  masjid.add(mainDrumBand);

  const mainDrumLed = new THREE.Mesh(new THREE.TorusGeometry(13.9, 0.16, 8, 40), mats.ledGold);
  mainDrumLed.rotation.x = Math.PI / 2;
  mainDrumLed.position.y = 21.65;
  masjid.add(mainDrumLed);

  const mainDomeGeo = createIslamicDomeGeometry(13.6, 15.2, 36);
  const mainDome = new THREE.Mesh(mainDomeGeo, mats.masjidGreenDome);
  mainDome.position.y = 21.4;
  mainDome.castShadow = true;
  masjid.add(mainDome);

  // Ornamental gold ribs along main green dome
  for (let r = 0; r < 12; r++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(13.65, 0.12, 6, 20, Math.PI * 0.45),
      mats.malayGold,
    );
    rib.position.y = 22.8;
    rib.rotation.y = (r * Math.PI * 2) / 12;
    rib.scale.set(1, 1.05, 1);
    masjid.add(rib);
  }

  const mainFinial = createDomeFinial(mats, 5.2);
  mainFinial.position.y = 36.5;
  masjid.add(mainFinial);

  // --- 4 CORNER GREEN DOMES (Kubah Sudut) ---
  const cornerDomeGeo = createIslamicDomeGeometry(5.2, 6.4, 24);
  const cornerOffsets = [
    [-17, -17],
    [17, -17],
    [-17, 17],
    [17, 17],
  ];
  cornerOffsets.forEach(([cx, cz]) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.4, 2.4, 20), mats.cleanWhite);
    drum.position.set(cx, 17.8, cz);
    drum.castShadow = true;
    masjid.add(drum);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.25, 0.1, 8, 24), mats.malayGold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 19.0, cz);
    masjid.add(ring);

    const dome = new THREE.Mesh(cornerDomeGeo, mats.masjidGreenDome);
    dome.position.set(cx, 19.0, cz);
    dome.castShadow = true;
    masjid.add(dome);

    const fin = createDomeFinial(mats, 2.4);
    fin.position.set(cx, 25.3, cz);
    masjid.add(fin);
  });

  // --- HELPER: MENARA MASJID AGUNG (Central 58m + 4 Corner Minarets ~36m) ---
  const buildMinaret = (totalHeight: number, baseRadius: number) => {
    const min = new THREE.Group();

    const baseH = totalHeight * 0.16;
    const midH = totalHeight * 0.56;
    const upperH = totalHeight * 0.15;
    const domeH = totalHeight * 0.13;

    // Octagonal stone base
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(baseRadius * 0.96, baseRadius * 1.15, baseH, 8),
      mats.cleanWhite,
    );
    base.position.y = baseH * 0.5;
    base.castShadow = true;
    min.add(base);

    // Tall tapered shaft
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(baseRadius * 0.72, baseRadius * 0.92, midH, 12),
      mats.cleanWhite,
    );
    shaft.position.y = baseH + midH * 0.5;
    shaft.castShadow = true;
    min.add(shaft);

    // Balcony 1 (midway) & Balcony 2 (observation deck) with warm-gold LED rings
    [baseH + midH * 0.52, baseH + midH].forEach((by, idx) => {
      const rBal = baseRadius * (idx === 0 ? 1.18 : 1.1);
      const bal = new THREE.Mesh(new THREE.CylinderGeometry(rBal, rBal * 0.85, 1.2, 12), mats.royalBlue);
      bal.position.y = by;
      bal.castShadow = true;
      min.add(bal);

      const balGold = new THREE.Mesh(new THREE.TorusGeometry(rBal, 0.11, 8, 24), mats.malayGold);
      balGold.rotation.x = Math.PI / 2;
      balGold.position.y = by + 0.55;
      min.add(balGold);

      const balLed = new THREE.Mesh(new THREE.TorusGeometry(rBal * 0.98, 0.08, 8, 24), mats.ledGold);
      balLed.rotation.x = Math.PI / 2;
      balLed.position.y = by - 0.45;
      min.add(balLed);
    });

    // Upper lantern pavilion with luminous blue glass core
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(baseRadius * 0.62, baseRadius * 0.66, upperH, 12),
      mats.cleanWhite,
    );
    lantern.position.y = baseH + midH + upperH * 0.5;
    min.add(lantern);

    const lanternGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(baseRadius * 0.65, baseRadius * 0.65, upperH * 0.48, 12),
      mats.ledBlue,
    );
    lanternGlow.position.y = baseH + midH + upperH * 0.55;
    min.add(lanternGlow);

    // Green Islamic Dome & Golden Spire reaching exact totalHeight
    const mDomeGeo = createIslamicDomeGeometry(baseRadius * 0.72, domeH * 0.65, 18);
    const mDome = new THREE.Mesh(mDomeGeo, mats.masjidGreenDome);
    mDome.position.y = baseH + midH + upperH;
    mDome.castShadow = true;
    min.add(mDome);

    const mFinial = createDomeFinial(mats, domeH * 0.35);
    mFinial.position.y = baseH + midH + upperH + domeH * 0.63;
    min.add(mFinial);

    return min;
  };

  // Menara Pusat Tinggi 58m (Iconic Rokan Hulu Islamic Center Observation Tower, centered behind/flanking front axis)
  const centralMinaret = buildMinaret(58, 3.2);
  centralMinaret.position.set(0, 0, -34); // Dramatic 58m tower crowning the central axis
  masjid.add(centralMinaret);

  // 4 Menara Sudut (tinggi ~38m di empat sudut Masjid Agung)
  const minaretCorners = [
    [-29.5, -29.5],
    [29.5, -29.5],
    [-29.5, 29.5],
    [29.5, 29.5],
  ];
  minaretCorners.forEach(([mx, mz]) => {
    const cornerMin = buildMinaret(38, 2.2);
    cornerMin.position.set(mx, 0, mz);
    masjid.add(cornerMin);
  });

  group.add(masjid);
  editableGroups.masjid_agung = {
    object: masjid,
    baseX: 0,
    baseY: 0.18,
    baseZ: -108,
    baseRotY: 0,
  };

  // =========================================================================
  // 2. 12 PAVILIUN MODULAR DAERAH KAB/KOTA (5x5m, tinggi 5.2m)
  //    Berjejer rapi 2 baris saling berhadapan di pelataran timur Masjid Agung
  // =========================================================================
  const pavilionsPivot = new THREE.Group();
  pavilionsPivot.position.set(58, 0, -103);
  const pavilionsGroup = new THREE.Group();
  pavilionsGroup.name = 'Paviliun12KabKota';
  pavilionsGroup.position.set(-58, 0, 103);
  pavilionsPivot.add(pavilionsGroup);

  const rowWestX = 48; // 6 units facing +X (East)
  const rowEastX = 68; // 6 units facing -X (West) — 15m wide ceremonial promenade between them
  const zFirst = -124;
  const boothStepZ = 8.4; // 5m booth + 3.4m breathing gap

  // Carpet/Paving central promenade accent ribbon between the two facing rows
  const promenadeBand = new THREE.Mesh(
    new THREE.BoxGeometry(10, 0.04, 52),
    mats.pavingCheckered,
  );
  promenadeBand.position.set(58, 0.2, -103);
  promenadeBand.receiveShadow = true;
  pavilionsGroup.add(promenadeBand);

  const buildModularPavilion = (
    regionName: string,
    accentHex: string,
    facingSign: 1 | -1,
  ) => {
    const booth = new THREE.Group();

    // 5m x 5m raised modular floor deck (+0.2m)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.22, 5.0), mats.cleanWhite);
    deck.position.y = 0.11;
    deck.receiveShadow = true;
    deck.castShadow = true;
    booth.add(deck);

    // Back wall (5m wide x 3.6m high) & 2 partial side Suluo Kekaik exhibition walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 4.9), mats.cleanWhite);
    backWall.position.set(-2.38, 1.92, 0);
    backWall.castShadow = true;
    booth.add(backWall);

    const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 0.2), mats.suluoPanelRoyal);
    sideWallL.position.set(-0.9, 1.82, -2.4);
    sideWallL.castShadow = true;
    const sideWallR = sideWallL.clone();
    sideWallR.position.z = 2.4;
    booth.add(sideWallL, sideWallR);

    // 2 front corner columns (white with gold rings)
    [-2.35, 2.35].forEach((cz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), mats.cleanWhite);
      col.position.set(2.34, 2.02, cz);
      col.castShadow = true;
      booth.add(col);

      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.08), mats.ledBlue);
      led.position.set(2.5, 2.0, cz);
      booth.add(led);
    });

    // Fascia header with procedural Kab/Kota signage (height 3.6m to 4.45m)
    const fasciaTex = createBoothFasciaTexture(maxAnisotropy, regionName, accentHex);
    extraDisposables.push(fasciaTex);
    const fasciaMat = new THREE.MeshStandardMaterial({
      map: fasciaTex,
      emissiveMap: fasciaTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    extraDisposables.push(fasciaMat);

    const roofBox = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 5.2), mats.royalBlueGloss);
    roofBox.position.y = 4.15;
    roofBox.castShadow = true;
    booth.add(roofBox);

    const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.78), fasciaMat);
    signPlane.rotation.y = Math.PI / 2;
    signPlane.position.set(2.62, 4.15, 0);
    booth.add(signPlane);

    // Pyramidal Limas Malay roof cap reaching 5.2m total height + Selembayung accent
    const roofCap = new THREE.Mesh(new THREE.ConeGeometry(3.75, 0.72, 4), mats.royalBlue);
    roofCap.rotation.y = Math.PI / 4;
    roofCap.position.y = 4.92;
    roofCap.castShadow = true;
    booth.add(roofCap);

    const miniSelembayung = createSelembayung(mats, 0.38);
    miniSelembayung.rotation.y = Math.PI / 2;
    miniSelembayung.position.set(2.52, 4.55, 0);
    booth.add(miniSelembayung);

    // Interior exhibition counter + warm LED ceiling bar
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 2.8), mats.royalBlue);
    counter.position.set(0.7, 0.68, 0);
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.08, 2.9), mats.malayGold);
    counterTop.position.set(0.7, 1.18, 0);
    const ceilingGlow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 3.8), mats.ledGold);
    ceilingGlow.position.set(0.4, 3.68, 0);
    booth.add(counter, counterTop, ceilingGlow);

    if (facingSign === -1) {
      booth.rotation.y = Math.PI;
    }
    return booth;
  };

  KAB_KOTA_RIAU.forEach((kab, idx) => {
    const isEastRow = idx >= 6;
    const slot = idx % 6;
    const px = isEastRow ? rowEastX : rowWestX;
    const pz = zFirst + slot * boothStepZ;
    const facing: 1 | -1 = isEastRow ? -1 : 1;

    const pavilion = buildModularPavilion(kab.name, kab.accent, facing);
    pavilion.position.set(px, 0.18, pz);
    pavilionsGroup.add(pavilion);
  });

  group.add(pavilionsPivot);
  editableGroups.paviliun_kabkota = {
    object: pavilionsPivot,
    baseX: 58,
    baseY: 0,
    baseZ: -103,
    baseRotY: 0,
  };

  return {
    group,
    editableGroups,
    extraDisposables,
  };
}
