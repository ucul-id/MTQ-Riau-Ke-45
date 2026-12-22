import * as THREE from 'three';
import { PALETTE } from '../config/masterplanData';
import {
  createAsphaltTexture,
  createCheckeredPavingTexture,
  createSuluoKekaikTexture,
  createTurfTexture,
} from './textures';

export interface MaterialLibrary {
  royalBlue: THREE.MeshStandardMaterial;
  royalBlueGloss: THREE.MeshPhysicalMaterial;
  luminousBlue: THREE.MeshStandardMaterial;
  deepNavy: THREE.MeshStandardMaterial;
  cleanWhite: THREE.MeshStandardMaterial;
  whiteFabric: THREE.MeshStandardMaterial;
  malayGold: THREE.MeshPhysicalMaterial;
  malayRed: THREE.MeshStandardMaterial;
  malayGreen: THREE.MeshStandardMaterial;
  masjidGreenDome: THREE.MeshPhysicalMaterial;
  silverDome: THREE.MeshPhysicalMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  pavingCheckered: THREE.MeshStandardMaterial;
  pavingStone: THREE.MeshStandardMaterial;
  turfField: THREE.MeshStandardMaterial;
  grassOuter: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  waterPool: THREE.MeshPhysicalMaterial;
  acrylicGlowing: THREE.MeshPhysicalMaterial;
  ledBlue: THREE.MeshStandardMaterial;
  ledGold: THREE.MeshStandardMaterial;
  ledWarmBulb: THREE.MeshStandardMaterial;
  ledMushaf: THREE.MeshStandardMaterial;
  suluoPanelRoyal: THREE.MeshStandardMaterial;
  suluoPanelWhite: THREE.MeshStandardMaterial;
  woodAccent: THREE.MeshStandardMaterial;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  dispose: () => void;
}

export function createMaterialLibrary(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): MaterialLibrary {
  const texturesToDispose: THREE.Texture[] = [];

  const pavingTex = createCheckeredPavingTexture(maxAnisotropy);
  const turfTex = createTurfTexture(maxAnisotropy);
  const asphaltTex = createAsphaltTexture(maxAnisotropy, 1, 10);
  const suluoRoyalTex = createSuluoKekaikTexture(maxAnisotropy, 'royal');
  const suluoWhiteTex = createSuluoKekaikTexture(maxAnisotropy, 'white');
  texturesToDispose.push(pavingTex, turfTex, asphaltTex, suluoRoyalTex, suluoWhiteTex);

  const royalBlue = new THREE.MeshStandardMaterial({
    color: PALETTE.royalBlue,
    roughness: 0.42,
    metalness: 0.14,
  });

  const royalBlueGloss = new THREE.MeshPhysicalMaterial({
    color: PALETTE.royalBlue,
    roughness: 0.22,
    metalness: 0.28,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
  });

  const luminousBlue = new THREE.MeshStandardMaterial({
    color: PALETTE.luminousBlue,
    roughness: 0.28,
    metalness: 0.18,
    emissive: new THREE.Color(0x0d5ea6),
    emissiveIntensity: 0.25,
  });

  const deepNavy = new THREE.MeshStandardMaterial({
    color: PALETTE.deepNavy,
    roughness: 0.55,
    metalness: 0.2,
  });

  const cleanWhite = new THREE.MeshStandardMaterial({
    color: PALETTE.cleanWhite,
    roughness: 0.58,
    metalness: 0.04,
  });

  const whiteFabric = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const malayGold = new THREE.MeshPhysicalMaterial({
    color: PALETTE.malayGold,
    roughness: 0.22,
    metalness: 0.88,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
  });

  const malayRed = new THREE.MeshStandardMaterial({
    color: PALETTE.malayRed,
    roughness: 0.45,
    metalness: 0.08,
  });

  const malayGreen = new THREE.MeshStandardMaterial({
    color: PALETTE.malayGreen,
    roughness: 0.48,
    metalness: 0.1,
  });

  const masjidGreenDome = new THREE.MeshPhysicalMaterial({
    color: PALETTE.domeGreen,
    roughness: 0.24,
    metalness: 0.42,
    clearcoat: 0.75,
    clearcoatRoughness: 0.2,
  });

  const silverDome = new THREE.MeshPhysicalMaterial({
    color: PALETTE.silverDome,
    roughness: 0.18,
    metalness: 0.85,
    clearcoat: 0.7,
    clearcoatRoughness: 0.12,
  });

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x263140,
    roughness: 0.38,
    metalness: 0.76,
  });

  const concrete = new THREE.MeshStandardMaterial({
    color: 0xbac4d0,
    roughness: 0.84,
    metalness: 0.02,
  });

  const pavingCheckered = new THREE.MeshStandardMaterial({
    map: pavingTex,
    roughness: 0.82,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const pavingStone = new THREE.MeshStandardMaterial({
    color: 0xcbd4df,
    roughness: 0.78,
    metalness: 0.04,
  });

  const turfField = new THREE.MeshStandardMaterial({
    map: turfTex,
    roughness: 0.92,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const grassOuter = new THREE.MeshStandardMaterial({
    color: PALETTE.grassOuter,
    roughness: 0.96,
    metalness: 0.0,
  });

  const asphalt = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const waterPool = new THREE.MeshPhysicalMaterial({
    color: 0x1680c4,
    roughness: 0.08,
    metalness: 0.1,
    transmission: isSoftwareGl ? 0 : 0.45,
    transparent: true,
    opacity: isSoftwareGl ? 0.78 : 0.88,
    clearcoat: 1.0,
    emissive: new THREE.Color(0x0b4b7a),
    emissiveIntensity: 0.35,
  });

  const acrylicGlowing = new THREE.MeshPhysicalMaterial({
    color: 0x8be2ff,
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.62 : 0.9,
    clearcoat: 1.0,
    ior: 1.49,
    thickness: 0.4,
    emissive: new THREE.Color(0x26a6e8),
    emissiveIntensity: 0.95,
    depthWrite: false,
  });

  const ledBlue = new THREE.MeshStandardMaterial({
    color: 0x6cd4ff,
    roughness: 0.15,
    metalness: 0.0,
    emissive: new THREE.Color(PALETTE.luminousBlue),
    emissiveIntensity: 2.1,
  });

  const ledGold = new THREE.MeshStandardMaterial({
    color: 0xffe482,
    roughness: 0.15,
    metalness: 0.0,
    emissive: new THREE.Color(PALETTE.warmGoldLed),
    emissiveIntensity: 2.0,
  });

  const ledWarmBulb = new THREE.MeshStandardMaterial({
    color: 0xfff0b8,
    roughness: 0.1,
    metalness: 0.0,
    emissive: new THREE.Color(0xffc947),
    emissiveIntensity: 2.4,
  });

  const ledMushaf = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    roughness: 0.2,
    metalness: 0.05,
    emissive: new THREE.Color(0xffe07d),
    emissiveIntensity: 1.7,
  });

  const suluoPanelRoyal = new THREE.MeshStandardMaterial({
    map: suluoRoyalTex,
    roughness: 0.42,
    metalness: 0.18,
  });

  const suluoPanelWhite = new THREE.MeshStandardMaterial({
    map: suluoWhiteTex,
    roughness: 0.48,
    metalness: 0.08,
  });

  const woodAccent = new THREE.MeshStandardMaterial({
    color: 0x7a4f2b,
    roughness: 0.68,
    metalness: 0.05,
  });

  const emissiveMaterials = [ledBlue, ledGold, ledWarmBulb, ledMushaf, acrylicGlowing];

  const allMaterials: THREE.Material[] = [
    royalBlue,
    royalBlueGloss,
    luminousBlue,
    deepNavy,
    cleanWhite,
    whiteFabric,
    malayGold,
    malayRed,
    malayGreen,
    masjidGreenDome,
    silverDome,
    darkSteel,
    concrete,
    pavingCheckered,
    pavingStone,
    turfField,
    grassOuter,
    asphalt,
    waterPool,
    acrylicGlowing,
    ledBlue,
    ledGold,
    ledWarmBulb,
    ledMushaf,
    suluoPanelRoyal,
    suluoPanelWhite,
    woodAccent,
  ];

  return {
    royalBlue,
    royalBlueGloss,
    luminousBlue,
    deepNavy,
    cleanWhite,
    whiteFabric,
    malayGold,
    malayRed,
    malayGreen,
    masjidGreenDome,
    silverDome,
    darkSteel,
    concrete,
    pavingCheckered,
    pavingStone,
    turfField,
    grassOuter,
    asphalt,
    waterPool,
    acrylicGlowing,
    ledBlue,
    ledGold,
    ledWarmBulb,
    ledMushaf,
    suluoPanelRoyal,
    suluoPanelWhite,
    woodAccent,
    emissiveMaterials,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
    },
  };
}
