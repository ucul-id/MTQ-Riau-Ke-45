import { Camera, Moon, RotateCw, Sun, Sunset } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ELEMENT_DETAILS } from '../config/elementDetails';
import { LightingMode } from '../config/masterplanData';
import {
  applyCustomModelTransform,
  disposeObject3DDeep,
  parseCustomModelBuffer,
} from '../scene/customModelLoader';
import {
  applyStudioLighting,
  buildIsolatedElementModel,
  disposeIsolatedElementBuild,
  IsolatedElementBuild,
} from '../scene/elementPreviewStudio';
import { createMaterialLibrary, MaterialLibrary } from '../scene/materials';
import { CustomModelRecord, getCustomModelFileKey } from '../utils/customModelStore';
import { EditableElementId } from '../utils/georeference';

interface Element3DPreviewProps {
  elementId: EditableElementId;
  initialLighting?: LightingMode;
  customModel?: CustomModelRecord | null;
  onCapturePhoto?: (dataUrl: string) => void;
}

export function Element3DPreview({
  elementId,
  initialLighting = 'senja',
  customModel = null,
  onCapturePhoto,
}: Element3DPreviewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const matsRef = useRef<MaterialLibrary | null>(null);
  const buildRef = useRef<IsolatedElementBuild | null>(null);
  const customRootRef = useRef<THREE.Group | null>(null);
  const lightsRef = useRef<{
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
  } | null>(null);

  const [lighting, setLighting] = useState<LightingMode>(initialLighting);
  const [autoSpin, setAutoSpin] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [isParsingModel, setIsParsingModel] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [activeBoundsText, setActiveBoundsText] = useState<string | null>(null);

  const autoSpinRef = useRef(autoSpin);
  const lightingRef = useRef(lighting);
  const customModelRef = useRef(customModel);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoSpin;
    }
  }, [autoSpin]);

  useEffect(() => {
    lightingRef.current = lighting;
  }, [lighting]);

  useEffect(() => {
    customModelRef.current = customModel;
  }, [customModel]);

  const customModelKey = customModel ? getCustomModelFileKey(customModel) : 'builtin';

  // Inisialisasi studio WebGL setiap kali elemen atau file model 3D berubah
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let rafId = 0;
    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let mats: MaterialLibrary | null = null;
    let build: IsolatedElementBuild | null = null;
    let customRoot: THREE.Group | null = null;
    let controls: OrbitControls | null = null;
    const studioGeos: THREE.BufferGeometry[] = [];
    const studioMats: THREE.Material[] = [];

    setModelError(null);
    setActiveBoundsText(null);

    try {
      const width = Math.max(320, mount.clientWidth);
      const height = Math.max(240, mount.clientHeight);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglError(true);
      };
      const handleContextRestored = () => {
        setWebglError(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1500);

      const hemi = new THREE.HemisphereLight(0x60a5fa, 0x0f172a, 0.95);
      const key = new THREE.DirectionalLight(0xffd59e, 1.65);
      key.position.set(45, 55, 42);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.04;
      const fill = new THREE.DirectionalLight(0x38bdf8, 0.75);
      fill.position.set(-40, 28, -32);
      const rim = new THREE.DirectionalLight(0xf5c400, 0.78);
      rim.position.set(0, 34, -55);
      scene.add(hemi, key, fill, rim);

      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
      mats = createMaterialLibrary(maxAniso, true);

      controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.maxPolarAngle = Math.PI / 2 - 0.03;
      controls.autoRotate = autoSpinRef.current;
      controls.autoRotateSpeed = 1.05;

      const addStudioPlinth = (radius: number) => {
        const plinthRadius = Math.max(6, radius * 1.25);
        const plinthGeo = new THREE.CylinderGeometry(plinthRadius, plinthRadius * 1.04, 0.4, 56);
        const plinthMat = new THREE.MeshStandardMaterial({
          color: 0x0d2140,
          roughness: 0.75,
          metalness: 0.16,
        });
        const plinth = new THREE.Mesh(plinthGeo, plinthMat);
        plinth.position.y = -0.24;
        plinth.receiveShadow = true;
        scene.add(plinth);
        studioGeos.push(plinthGeo);
        studioMats.push(plinthMat);

        const ringGeo = new THREE.RingGeometry(plinthRadius * 0.975, plinthRadius, 56);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x26a6e8,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = -0.02;
        scene.add(ring);
        studioGeos.push(ringGeo);
        studioMats.push(ringMat);

        const gridHelper = new THREE.GridHelper(
          Math.max(12, Math.round(plinthRadius * 1.8)),
          16,
          0x26a6e8,
          0x1e3a5f,
        );
        gridHelper.position.y = -0.015;
        if (Array.isArray(gridHelper.material)) {
          gridHelper.material.forEach((m) => {
            m.transparent = true;
            m.opacity = 0.28;
            m.depthWrite = false;
          });
        } else {
          gridHelper.material.transparent = true;
          gridHelper.material.opacity = 0.28;
          gridHelper.material.depthWrite = false;
        }
        scene.add(gridHelper);
      };

      const frameCameraForBounds = (radius: number, centerY: number) => {
        if (!controls) return;
        const safeRadius = Math.max(2.5, radius);
        const angle = ELEMENT_DETAILS[elementId].previewAngle;
        const dist = safeRadius * angle.distanceMultiplier * 1.72;
        const azRad = (angle.azimuthDeg * Math.PI) / 180;
        const elRad = (angle.elevationDeg * Math.PI) / 180;

        // Perketat near/far kamera sesuai ukuran objek agar presisi depth buffer optimal (bebas Z-fighting)
        camera.near = Math.max(0.15, safeRadius * 0.03);
        camera.far = Math.max(300, safeRadius * 28);
        camera.updateProjectionMatrix();

        // Sesuaikan frustum bayangan agar tidak terjadi shadow acne berkedip
        const shadowExtent = Math.max(12, safeRadius * 1.6);
        key.shadow.camera.left = -shadowExtent;
        key.shadow.camera.right = shadowExtent;
        key.shadow.camera.top = shadowExtent;
        key.shadow.camera.bottom = -shadowExtent;
        key.shadow.camera.near = 2;
        key.shadow.camera.far = Math.max(160, safeRadius * 6);
        key.shadow.camera.updateProjectionMatrix();

        camera.position.set(
          Math.sin(azRad) * Math.cos(elRad) * dist,
          centerY + Math.sin(elRad) * dist,
          Math.cos(azRad) * Math.cos(elRad) * dist,
        );
        controls.minDistance = Math.max(1.5, safeRadius * 0.55);
        controls.maxDistance = Math.max(30, safeRadius * 5.2);
        controls.target.set(0, centerY, 0);
        controls.update();
      };

      const activeCustom = customModelRef.current;
      if (activeCustom) {
        setIsParsingModel(true);
        applyStudioLighting(scene, mats, key, fill, rim, hemi, lightingRef.current, []);

        void parseCustomModelBuffer(activeCustom.data, activeCustom.format)
          .then((parsed) => {
            if (disposed) {
              disposeObject3DDeep(parsed.root);
              return;
            }
            customRoot = parsed.root;
            customRootRef.current = parsed.root;
            const latest = customModelRef.current ?? activeCustom;
            applyCustomModelTransform(parsed.root, latest);
            scene.add(parsed.root);

            parsed.root.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(parsed.root);
            const size = new THREE.Vector3();
            const sphere = new THREE.Sphere();
            box.getSize(size);
            box.getBoundingSphere(sphere);

            addStudioPlinth(sphere.radius);
            frameCameraForBounds(sphere.radius, Math.max(1.0, size.y * 0.45));
            setActiveBoundsText(
              `${size.x.toFixed(1)} × ${size.z.toFixed(1)} × ${size.y.toFixed(1)} m`,
            );
            setIsParsingModel(false);
          })
          .catch((err: unknown) => {
            if (disposed) return;
            setIsParsingModel(false);
            setModelError(
              err instanceof Error ? err.message : 'Gagal memuat model 3D unggahan.',
            );
          });
      } else {
        setIsParsingModel(false);
        build = buildIsolatedElementModel(elementId, mats, maxAniso);
        scene.add(build.wrapper);
        addStudioPlinth(build.boundingRadius);
        frameCameraForBounds(build.boundingRadius, build.centerY);
        setActiveBoundsText(
          `${build.boundingSize.x.toFixed(1)} × ${build.boundingSize.z.toFixed(1)} × ${build.boundingSize.y.toFixed(1)} m`,
        );
        applyStudioLighting(
          scene,
          mats,
          key,
          fill,
          rim,
          hemi,
          lightingRef.current,
          build.beamMaterials,
        );
      }

      rendererRef.current = renderer;
      sceneRef.current = scene;
      cameraRef.current = camera;
      controlsRef.current = controls;
      matsRef.current = mats;
      buildRef.current = build;
      lightsRef.current = { key, fill, rim, hemi };

      const resizeObserver = new ResizeObserver(() => {
        if (!mount || !renderer || !camera) return;
        const w = Math.max(320, mount.clientWidth);
        const h = Math.max(240, mount.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(mount);

      const clock = new THREE.Clock();
      const animate = () => {
        if (disposed) return;
        rafId = window.requestAnimationFrame(animate);
        const t = clock.getElapsedTime();

        if (build) {
          for (let i = 0; i < build.flags.length; i++) {
            const f = build.flags[i];
            const pos = f.mesh.geometry.attributes.position as THREE.BufferAttribute;
            const arr = pos.array as Float32Array;
            const base = f.basePositions;
            for (let v = 0; v < pos.count; v++) {
              const bx = base[v * 3];
              const by = base[v * 3 + 1];
              const wave =
                Math.sin(bx * 2.2 - t * 4.4 + f.phase + by * 0.6) *
                0.14 *
                Math.min(1, bx / 1.8);
              arr[v * 3 + 2] = base[v * 3 + 2] + wave;
            }
            pos.needsUpdate = true;
          }

          for (let i = 0; i < build.beams.length; i++) {
            const b = build.beams[i];
            b.pivot.rotation.z = b.baseRotZ + Math.sin(t * b.speed + b.phase) * 0.24;
          }

          if (build.knotPivot) {
            build.knotPivot.rotation.y = t * 0.4;
          }
          if (build.mushafPivot) {
            build.mushafPivot.position.y = 7.75 + Math.sin(t * 1.8) * 0.12;
          }
        }

        controls?.update();
        renderer?.render(scene, camera);
      };
      animate();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer?.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        controls?.dispose();
        studioGeos.forEach((g) => g.dispose());
        studioMats.forEach((m) => m.dispose());
        if (customRoot) {
          customRoot.removeFromParent();
          disposeObject3DDeep(customRoot);
        }
        if (build && mats) {
          disposeIsolatedElementBuild(build, mats);
        } else if (mats) {
          mats.dispose();
        }
        envTarget?.dispose();
        if (renderer) {
          const gl = renderer.getContext();
          renderer.dispose();
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
        rendererRef.current = null;
        sceneRef.current = null;
        cameraRef.current = null;
        controlsRef.current = null;
        matsRef.current = null;
        buildRef.current = null;
        customRootRef.current = null;
        lightsRef.current = null;
      };
    } catch {
      setWebglError(true);
      return undefined;
    }
  }, [elementId, customModelKey]);

  // Perbarui skala, rotasi, dan elevasi model SketchUp unggahan secara instan tanpa reload WebGL
  useEffect(() => {
    const root = customRootRef.current;
    if (!root || !customModel) return;
    applyCustomModelTransform(root, customModel);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (Number.isFinite(size.x) && size.x > 0) {
      setActiveBoundsText(`${size.x.toFixed(1)} × ${size.z.toFixed(1)} × ${size.y.toFixed(1)} m`);
    }
  }, [customModel?.scale, customModel?.rotationYDeg, customModel?.offsetY, customModel]);

  useEffect(() => {
    const scene = sceneRef.current;
    const mats = matsRef.current;
    const lights = lightsRef.current;
    if (!scene || !mats || !lights) return;
    applyStudioLighting(
      scene,
      mats,
      lights.key,
      lights.fill,
      lights.rim,
      lights.hemi,
      lighting,
      buildRef.current?.beamMaterials ?? [],
    );
  }, [lighting]);

  const handleSnap = () => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera || !onCapturePhoto) return;
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/jpeg', 0.9);
    onCapturePhoto(dataUrl);
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-[#26A6E8]/25 bg-[#08162E]">
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

      {isParsingModel && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#08162E]/85 p-6 text-center">
          <div>
            <p className="font-display text-sm font-semibold text-white">
              Memuat Model 3D SketchUp...
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Menyelaraskan geometri, material, dan skala meter.
            </p>
          </div>
        </div>
      )}

      {(webglError || modelError) && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#08162E]/95 p-6 text-center">
          <p className="max-w-sm text-xs text-slate-200">
            {modelError ??
              'Preview 3D interaktif sedang memulihkan konteks WebGL. Gunakan tab Foto Desain untuk melihat visualisasi.'}
          </p>
        </div>
      )}

      {/* Kontrol Studio 3D Ringkas di Pojok */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-white/15 bg-[#07152B]/90 p-0.5">
          {(
            [
              ['senja', 'Senja', Sunset],
              ['siang', 'Siang', Sun],
              ['malam', 'Malam', Moon],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setLighting(id)}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                lighting === id
                  ? 'bg-[#0D5EA6] text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoSpin((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              autoSpin
                ? 'border-[#F5C400]/70 bg-[#0D5EA6]/90 text-white'
                : 'border-white/15 bg-[#07152B]/90 text-slate-300 hover:text-white'
            }`}
          >
            <RotateCw
              className={`h-3 w-3 ${autoSpin ? 'animate-spin' : ''}`}
              style={{ animationDuration: '6s' }}
            />
            <span>Putar 360°</span>
          </button>

          {onCapturePhoto && (
            <button
              type="button"
              onClick={handleSnap}
              title="Simpan sudut pandang 3D ini sebagai foto desain elemen"
              className="inline-flex items-center gap-1 rounded-lg border border-[#F5C400]/50 bg-[#07152B]/92 px-2.5 py-1 text-[11px] font-medium text-[#F5C400] whitespace-nowrap hover:bg-[#0D5EA6] hover:text-white transition-colors cursor-pointer"
            >
              <Camera className="h-3 w-3" />
              <span>Jadikan Foto</span>
            </button>
          )}
        </div>
      </div>

      {/* Petunjuk Interaksi + Dimensi Aktif */}
      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-2">
        <div className="rounded-md bg-[#07152B]/88 px-2.5 py-1 text-[11px] text-slate-300">
          Seret untuk putar 360° · Gulir untuk zoom
        </div>
        {activeBoundsText && (
          <div className="font-mono-num rounded-md bg-[#07152B]/88 px-2.5 py-1 text-[11px] text-[#7DD3FC]">
            Dimensi 3D: {activeBoundsText}
          </div>
        )}
      </div>
    </div>
  );
}
