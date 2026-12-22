/// <reference types="google.maps" />
import { FormEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Box,
  Building2,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Eye,
  Hand,
  Layers,
  LocateFixed,
  Lock,
  LockOpen,
  Move,
  Orbit,
  RotateCcw,
  RotateCw,
  Search,
  SlidersHorizontal,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { CameraPresetId, LightingMode } from '../config/masterplanData';
import { GoogleMapsThreeOverlay } from '../scene/GoogleMapsThreeOverlay';
import { CustomModelsMap } from '../utils/customModelStore';
import { HoveredElementState } from './HoverPhotoPreview';
import {
  countModifiedChanges,
  DEFAULT_SITE_AZIMUTH_DEG,
  EDITABLE_ELEMENTS,
  EDITABLE_ELEMENTS_BY_ID,
  EditableElementId,
  ElementOffset,
  ElementOffsetMap,
  formatCorrectionReport,
  getElementPermanentXZ,
  getPresetMapTarget,
  getTotalElementOffset,
  LatLngPoint,
  latLngToLocalXZ,
  localXZToLatLng,
  MASTERPLAN_MAP_MARKERS,
  MASTERPLAN_POLYGONS,
  MASTERPLAN_POLYLINES,
  SiteGeoTransform,
  transformLocalXZWithOffset,
} from '../utils/georeference';

export interface ResolvedAnchorPlace {
  displayName: string;
  formattedAddress: string;
  location: LatLngPoint;
}

interface GoogleMapsViewProps {
  activePreset: CameraPresetId;
  flyTrigger: number;
  lightingMode: LightingMode;
  orbitMode: boolean;
  autoRotate: boolean;
  azimuthDeg: number;
  elementOffsets: ElementOffsetMap;
  deletedElements: EditableElementId[];
  customModels: CustomModelsMap;
  isAdmin: boolean;
  hideAdminControls?: boolean;
  editRequest?: { id: EditableElementId; seq: number } | null;
  onToggleOrbitMode: () => void;
  onStopAutoRotate: () => void;
  onChangeAzimuth: (deg: number) => void;
  onChangeElementOffset: (id: EditableElementId, next: ElementOffset) => void;
  onResetElementOffset: (id: EditableElementId) => void;
  onDeleteElement: (id: EditableElementId) => void;
  onRestoreElement: (id: EditableElementId) => void;
  onResetAllChanges: () => void;
  onSelectPreset: (presetId: CameraPresetId) => void;
  onAnchorResolved?: (place: ResolvedAnchorPlace) => void;
  onHoverElement?: (hovered: HoveredElementState | null) => void;
  onOpenElementDetail?: (id: EditableElementId) => void;
  onRequestAdminUnlock: () => void;
  onLockAdmin: () => void;
}

type MapSurfaceType = 'hybrid' | 'satellite' | 'roadmap';
type DrawerTab = 'elements' | 'global';

const DEFAULT_ANCHOR_QUERY = 'Masjid Agung Madani Islamic Center Rokan Hulu, Riau, Indonesia';
const DEFAULT_ANCHOR_LOCATION: LatLngPoint = { lat: 0.895891, lng: 100.308449 };

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('Quota')
  );
}

/**
 * Layer 3D Three.js + Kontrol Orbit 360° & Raycasting Klik/Hover langsung di atas Google Maps
 */
function Masterplan3DMapLayer({
  anchorLat,
  anchorLng,
  azimuthDeg,
  lightingMode,
  elementOffsets,
  deletedElements,
  customModels,
  visible,
  showSurrounding,
  orbitModeActive,
  autoRotate,
  disablePick,
  onStopAutoRotate,
  onHoverElement,
  onOpenElementDetail,
}: {
  anchorLat: number;
  anchorLng: number;
  azimuthDeg: number;
  lightingMode: LightingMode;
  elementOffsets: ElementOffsetMap;
  deletedElements: EditableElementId[];
  customModels: CustomModelsMap;
  visible: boolean;
  showSurrounding: boolean;
  orbitModeActive: boolean;
  autoRotate: boolean;
  disablePick: boolean;
  onStopAutoRotate: () => void;
  onHoverElement?: (hovered: HoveredElementState | null) => void;
  onOpenElementDetail?: (id: EditableElementId) => void;
}) {
  const map = useMap();
  const overlayRef = useRef<GoogleMapsThreeOverlay | null>(null);
  const orbitModeRef = useRef(orbitModeActive);
  const disablePickRef = useRef(disablePick);
  const isOrbitDraggingRef = useRef(false);
  const onStopAutoRotateRef = useRef(onStopAutoRotate);
  const onHoverRef = useRef(onHoverElement);
  const onOpenDetailRef = useRef(onOpenElementDetail);

  useEffect(() => {
    orbitModeRef.current = orbitModeActive;
  }, [orbitModeActive]);

  useEffect(() => {
    disablePickRef.current = disablePick;
  }, [disablePick]);

  useEffect(() => {
    onStopAutoRotateRef.current = onStopAutoRotate;
  }, [onStopAutoRotate]);

  useEffect(() => {
    onHoverRef.current = onHoverElement;
  }, [onHoverElement]);

  useEffect(() => {
    onOpenDetailRef.current = onOpenElementDetail;
  }, [onOpenElementDetail]);

  const initialPropsRef = useRef({
    anchorLat,
    anchorLng,
    azimuthDeg,
    lightingMode,
    elementOffsets,
    deletedElements,
    customModels,
    visible,
    showSurrounding,
  });

  useEffect(() => {
    initialPropsRef.current = {
      anchorLat,
      anchorLng,
      azimuthDeg,
      lightingMode,
      elementOffsets,
      deletedElements,
      customModels,
      visible,
      showSurrounding,
    };
  }, [
    anchorLat,
    anchorLng,
    azimuthDeg,
    lightingMode,
    elementOffsets,
    deletedElements,
    customModels,
    visible,
    showSurrounding,
  ]);

  useEffect(() => {
    if (!map) return;
    if (typeof google === 'undefined' || typeof google.maps?.WebGLOverlayView !== 'function') {
      return;
    }
    const init = initialPropsRef.current;
    let controller: GoogleMapsThreeOverlay | null = null;
    try {
      controller = new GoogleMapsThreeOverlay(map, {
        anchor: { lat: init.anchorLat, lng: init.anchorLng },
        azimuthDeg: init.azimuthDeg,
        lightingMode: init.lightingMode,
        elementOffsets: init.elementOffsets,
        deletedElements: init.deletedElements,
        customModels: init.customModels,
        visible: init.visible,
        showSurrounding: init.showSurrounding,
      });
      overlayRef.current = controller;
    } catch {
      overlayRef.current = null;
    }

    return () => {
      controller?.dispose();
      overlayRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    overlayRef.current?.setTransform({ lat: anchorLat, lng: anchorLng }, azimuthDeg);
  }, [anchorLat, anchorLng, azimuthDeg]);

  useEffect(() => {
    overlayRef.current?.setLightingMode(lightingMode);
  }, [lightingMode]);

  useEffect(() => {
    overlayRef.current?.setElementOffsets(elementOffsets);
  }, [elementOffsets]);

  useEffect(() => {
    overlayRef.current?.setDeletedElements(deletedElements);
  }, [deletedElements]);

  useEffect(() => {
    overlayRef.current?.setCustomModels(customModels);
  }, [customModels]);

  useEffect(() => {
    overlayRef.current?.setVisible(visible);
  }, [visible]);

  useEffect(() => {
    overlayRef.current?.setShowSurrounding(showSurrounding);
  }, [showSurrounding]);

  // Kontrol Orbit 3D (Seret kiri saat Mode Orbit, atau Klik Kanan / Shift+Seret kapan saja) + Hover/Klik Objek 3D
  useEffect(() => {
    if (!map) return;
    const mapDiv = map.getDiv();
    if (!mapDiv) return;

    let activePointerId: number | null = null;
    let isOrbitGesture = false;
    let pointerDownButton = 0;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let totalMove = 0;
    let suppressNextContextMenu = false;
    let lastHoverCheckMs = 0;
    let lastHoveredId: EditableElementId | null = null;

    const isMapUiControl = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest(
          'button, a, input, select, textarea, .gm-control-active, .gm-svpc, .gmnoprint',
        ),
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (isMapUiControl(e.target)) return;
      const rightClick = e.button === 2;
      const shiftLeft = e.button === 0 && e.shiftKey;
      const leftInOrbitMode =
        (e.button === 0 || e.pointerType === 'touch') && orbitModeRef.current && e.isPrimary;

      activePointerId = e.pointerId;
      pointerDownButton = e.button;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalMove = 0;
      isOrbitGesture = rightClick || shiftLeft || leftInOrbitMode;

      if (isOrbitGesture) {
        isOrbitDraggingRef.current = true;
        onHoverRef.current?.(null);
        lastHoveredId = null;
        if (rightClick) suppressNextContextMenu = true;
        // Cegah Google Maps memulai pan saat pengguna sedang mengorbit 3D
        e.stopPropagation();
        if (e.pointerType !== 'touch') {
          e.preventDefault();
        }
        try {
          mapDiv.setPointerCapture(e.pointerId);
        } catch {
          // Abaikan jika browser menolak pointer capture
        }
      }
    };

    const handleMouseDownCapture = (e: MouseEvent) => {
      if (isMapUiControl(e.target)) return;
      const isOrbitMouse =
        e.button === 2 ||
        (e.button === 0 && (e.shiftKey || orbitModeRef.current));
      if (isOrbitMouse) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (activePointerId === e.pointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        totalMove += Math.hypot(dx, dy);

        if (isOrbitGesture) {
          if (totalMove > 3) {
            onStopAutoRotateRef.current();
          }
          const currHeading = map.getHeading() ?? 0;
          const currTilt = map.getTilt() ?? 55;
          const nextHeading = (currHeading + dx * 0.36 + 360) % 360;
          const nextTilt = Math.max(0, Math.min(67.5, currTilt - dy * 0.28));
          map.moveCamera({ heading: nextHeading, tilt: nextTilt });
          return;
        }
      }

      // Deteksi hover langsung pada bangunan 3D (hanya saat kursor tepat berada di kanvas peta)
      if (activePointerId !== null || disablePickRef.current) return;
      const isOverMapCanvas =
        e.target instanceof Node && mapDiv.contains(e.target) && !isMapUiControl(e.target);
      if (!isOverMapCanvas) {
        if (lastHoveredId !== null) {
          lastHoveredId = null;
          onHoverRef.current?.(null);
        }
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheckMs < 110) return;
      lastHoverCheckMs = now;

      const hitId = overlayRef.current?.pickElementAt(e.clientX, e.clientY) ?? null;
      // Hanya kirim perubahan ke React saat elemen yang disorot benar-benar berubah
      if (hitId !== lastHoveredId) {
        lastHoveredId = hitId;
        if (hitId) {
          onHoverRef.current?.({ id: hitId, x: e.clientX, y: e.clientY });
        } else {
          onHoverRef.current?.(null);
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      const wasCleanLeftClick = pointerDownButton === 0 && totalMove < 6;
      const wasOrbit = isOrbitGesture;

      activePointerId = null;
      isOrbitGesture = false;
      isOrbitDraggingRef.current = false;

      if (wasOrbit) {
        try {
          if (mapDiv.hasPointerCapture(e.pointerId)) {
            mapDiv.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Abaikan
        }
      }

      const isOverMapCanvas =
        e.target instanceof Node && mapDiv.contains(e.target) && !isMapUiControl(e.target);
      if (wasCleanLeftClick && !disablePickRef.current && isOverMapCanvas) {
        const hitId = overlayRef.current?.pickElementAt(e.clientX, e.clientY) ?? null;
        if (hitId) {
          onHoverRef.current?.(null);
          lastHoveredId = null;
          onOpenDetailRef.current?.(hitId);
        }
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      activePointerId = null;
      isOrbitGesture = false;
      isOrbitDraggingRef.current = false;
    };

    const clearHover = () => {
      if (lastHoveredId !== null) {
        lastHoveredId = null;
        onHoverRef.current?.(null);
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (suppressNextContextMenu || isOrbitGesture) {
        e.preventDefault();
        suppressNextContextMenu = false;
      }
    };

    mapDiv.addEventListener('pointerdown', handlePointerDown, { capture: true });
    mapDiv.addEventListener('mousedown', handleMouseDownCapture, { capture: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    mapDiv.addEventListener('pointerleave', clearHover);
    mapDiv.addEventListener('wheel', clearHover, { passive: true });
    window.addEventListener('blur', clearHover);
    mapDiv.addEventListener('contextmenu', handleContextMenu);

    return () => {
      mapDiv.removeEventListener('pointerdown', handlePointerDown, { capture: true });
      mapDiv.removeEventListener('mousedown', handleMouseDownCapture, { capture: true });
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      mapDiv.removeEventListener('pointerleave', clearHover);
      mapDiv.removeEventListener('wheel', clearHover);
      window.removeEventListener('blur', clearHover);
      mapDiv.removeEventListener('contextmenu', handleContextMenu);
      isOrbitDraggingRef.current = false;
    };
  }, [map]);

  // Auto-Putar 360° halus mengelilingi titik fokus di Google Maps 3D
  useEffect(() => {
    if (!map || !autoRotate) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.1);
      lastTs = ts;

      if (!isOrbitDraggingRef.current) {
        const currHeading = map.getHeading() ?? 0;
        const currTilt = map.getTilt() ?? 55;
        const targetTilt = currTilt < 20 ? 55 : currTilt;
        map.moveCamera({
          heading: (currHeading + dt * 11) % 360,
          tilt: targetTilt,
        });
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [map, autoRotate]);

  return null;
}

/**
 * Overlay poligon 1:1 meter & polyline sumbu (ikut bergeser & tersembunyi saat elemen dihapus)
 */
function MasterplanVectorOverlay({
  anchorLat,
  anchorLng,
  azimuthDeg,
  elementOffsets,
  deletedElements,
  visible,
  activePreset,
  onSelectPreset,
  onHoverElement,
  onOpenElementDetail,
}: {
  anchorLat: number;
  anchorLng: number;
  azimuthDeg: number;
  elementOffsets: ElementOffsetMap;
  deletedElements: EditableElementId[];
  visible: boolean;
  activePreset: CameraPresetId;
  onSelectPreset: (presetId: CameraPresetId) => void;
  onHoverElement?: (hovered: HoveredElementState | null) => void;
  onOpenElementDetail?: (id: EditableElementId) => void;
}) {
  const map = useMap();
  const polygonsRef = useRef<google.maps.Polygon[]>([]);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const onSelectRef = useRef(onSelectPreset);
  const onHoverRef = useRef(onHoverElement);
  const onDetailRef = useRef(onOpenElementDetail);

  useEffect(() => {
    onSelectRef.current = onSelectPreset;
  }, [onSelectPreset]);

  useEffect(() => {
    onHoverRef.current = onHoverElement;
  }, [onHoverElement]);

  useEffect(() => {
    onDetailRef.current = onOpenElementDetail;
  }, [onOpenElementDetail]);

  useEffect(() => {
    polygonsRef.current.forEach((p) => p.setMap(null));
    polygonsRef.current = [];
    polylinesRef.current.forEach((l) => l.setMap(null));
    polylinesRef.current = [];

    if (!map || !visible) return;

    const deletedSet = new Set(deletedElements);
    const transform: SiteGeoTransform = {
      anchor: { lat: anchorLat, lng: anchorLng },
      azimuthDeg,
    };

    MASTERPLAN_POLYGONS.forEach((def) => {
      if (def.editableId && deletedSet.has(def.editableId)) return;
      const isHighlighted = activePreset !== 'master' && def.presetId === activePreset;
      const path = def.localCorners.map(([x, z]) => {
        const shifted = transformLocalXZWithOffset([x, z], def.editableId, elementOffsets);
        return localXZToLatLng(shifted[0], shifted[1], transform);
      });
      const polygon = new google.maps.Polygon({
        paths: path,
        fillColor: def.fillColor,
        fillOpacity: isHighlighted ? Math.min(0.55, def.fillOpacity + 0.14) : def.fillOpacity,
        strokeColor: isHighlighted ? '#F5C400' : def.strokeColor,
        strokeOpacity: 0.92,
        strokeWeight: isHighlighted ? def.strokeWeight + 1 : def.strokeWeight,
        clickable: true,
        zIndex: isHighlighted ? 20 : 10,
      });
      polygon.addListener('click', () => {
        onSelectRef.current(def.presetId);
        if (def.editableId) onDetailRef.current?.(def.editableId);
      });
      if (def.editableId) {
        const targetId = def.editableId;
        const emitHover = (ev: google.maps.PolyMouseEvent) => {
          const domEv = ev.domEvent as MouseEvent | undefined;
          if (domEv && typeof domEv.clientX === 'number') {
            onHoverRef.current?.({ id: targetId, x: domEv.clientX, y: domEv.clientY });
          }
        };
        polygon.addListener('mouseover', emitHover);
        polygon.addListener('mouseout', () => {
          onHoverRef.current?.(null);
        });
      }
      polygon.setMap(map);
      polygonsRef.current.push(polygon);
    });

    MASTERPLAN_POLYLINES.forEach((def) => {
      if (def.editableId && deletedSet.has(def.editableId)) return;
      const path = def.localPoints.map(([x, z]) => {
        const shifted = transformLocalXZWithOffset([x, z], def.editableId, elementOffsets);
        return localXZToLatLng(shifted[0], shifted[1], transform);
      });
      const polyline = new google.maps.Polyline({
        path,
        strokeColor: def.strokeColor,
        strokeOpacity: 0.92,
        strokeWeight: def.strokeWeight,
        zIndex: 18,
      });
      polyline.setMap(map);
      polylinesRef.current.push(polyline);
    });

    return () => {
      polygonsRef.current.forEach((p) => p.setMap(null));
      polygonsRef.current = [];
      polylinesRef.current.forEach((l) => l.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, anchorLat, anchorLng, azimuthDeg, elementOffsets, deletedElements, visible, activePreset]);

  return null;
}

/**
 * Pengontrol kamera 3D Google Maps (fly-to preset, tilt 3D/2D, dan rotasi heading)
 */
function MapCameraController({
  anchorLat,
  anchorLng,
  azimuthDeg,
  elementOffsets,
  activePreset,
  flyTrigger,
  cameraCommand,
}: {
  anchorLat: number;
  anchorLng: number;
  azimuthDeg: number;
  elementOffsets: ElementOffsetMap;
  activePreset: CameraPresetId;
  flyTrigger: number;
  cameraCommand: { seq: number; tilt?: number; headingDelta?: number; resetView?: boolean };
}) {
  const map = useMap();
  const offsetsRef = useRef(elementOffsets);

  useEffect(() => {
    offsetsRef.current = elementOffsets;
  }, [elementOffsets]);

  useEffect(() => {
    if (!map) return;
    map.setTiltInteractionEnabled?.(true);
    map.setHeadingInteractionEnabled?.(true);
  }, [map]);

  useEffect(() => {
    if (!map) return;
    const { localXZ, zoom, tilt } = getPresetMapTarget(activePreset, offsetsRef.current);
    const targetLatLng = localXZToLatLng(localXZ[0], localXZ[1], {
      anchor: { lat: anchorLat, lng: anchorLng },
      azimuthDeg,
    });
    const currentTilt = map.getTilt() ?? tilt;
    const desiredTilt = currentTilt < 5 ? 0 : tilt;
    const currentHeading = map.getHeading() ?? Math.round((azimuthDeg + 180) % 360);

    map.moveCamera({
      center: targetLatLng,
      zoom,
      tilt: desiredTilt,
      heading: currentHeading,
    });
  }, [map, anchorLat, anchorLng, azimuthDeg, activePreset, flyTrigger]);

  useEffect(() => {
    if (!map || cameraCommand.seq === 0) return;
    if (cameraCommand.resetView) {
      const { localXZ, zoom, tilt } = getPresetMapTarget('master', offsetsRef.current);
      const targetLatLng = localXZToLatLng(localXZ[0], localXZ[1], {
        anchor: { lat: anchorLat, lng: anchorLng },
        azimuthDeg,
      });
      map.moveCamera({
        center: targetLatLng,
        zoom,
        tilt,
        heading: Math.round((azimuthDeg + 180) % 360),
      });
      return;
    }
    const nextCamera: google.maps.CameraOptions = {};
    if (typeof cameraCommand.tilt === 'number') {
      nextCamera.tilt = cameraCommand.tilt;
    }
    if (typeof cameraCommand.headingDelta === 'number') {
      const curr = map.getHeading() ?? Math.round((azimuthDeg + 180) % 360);
      nextCamera.heading = (curr + cameraCommand.headingDelta + 360) % 360;
    }
    map.moveCamera(nextCamera);
  }, [map, cameraCommand, anchorLat, anchorLng, azimuthDeg]);

  return null;
}

function InteractiveMasterplanMap({
  activePreset,
  flyTrigger,
  lightingMode,
  orbitMode,
  autoRotate,
  azimuthDeg,
  elementOffsets,
  deletedElements,
  customModels,
  isAdmin,
  hideAdminControls = false,
  editRequest,
  onToggleOrbitMode,
  onStopAutoRotate,
  onChangeAzimuth,
  onChangeElementOffset,
  onResetElementOffset,
  onDeleteElement,
  onRestoreElement,
  onResetAllChanges,
  onSelectPreset,
  onAnchorResolved,
  onHoverElement,
  onOpenElementDetail,
  onRequestAdminUnlock,
  onLockAdmin,
}: GoogleMapsViewProps) {
  const apiStatus = useApiLoadingStatus();
  const placesLib = useMapsLibrary('places');

  const [anchorPlace, setAnchorPlace] = useState<ResolvedAnchorPlace | null>(null);
  const [customAnchor, setCustomAnchor] = useState<LatLngPoint | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  const [mapType, setMapType] = useState<MapSurfaceType>('satellite');
  const [show3DOnMap, setShow3DOnMap] = useState(true);
  const [showSurrounding, setShowSurrounding] = useState(true);
  const [showFootprints, setShowFootprints] = useState(false);
  const [layersMenuOpen, setLayersMenuOpen] = useState(false);
  const layersMenuRef = useRef<HTMLDivElement | null>(null);

  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('elements');
  const [selectedElementId, setSelectedElementId] = useState<EditableElementId>('astaka');
  const [generalNote, setGeneralNote] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);

  const [anchorPickMode, setAnchorPickMode] = useState(false);
  const [isTopDown, setIsTopDown] = useState(false);
  const [cameraCommand, setCameraCommand] = useState<{
    seq: number;
    tilt?: number;
    headingDelta?: number;
    resetView?: boolean;
  }>({ seq: 0 });

  useEffect(() => {
    if (!layersMenuOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (layersMenuRef.current && !layersMenuRef.current.contains(e.target as Node)) {
        setLayersMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLayersMenuOpen(false);
    };
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [layersMenuOpen]);

  const lastFetchedQueryRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ query: string; promise: Promise<void> } | null>(null);
  const onAnchorResolvedRef = useRef(onAnchorResolved);

  useEffect(() => {
    onAnchorResolvedRef.current = onAnchorResolved;
  }, [onAnchorResolved]);

  useEffect(() => {
    if (!isAdmin) {
      setCorrectionOpen(false);
      setAnchorPickMode(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!editRequest || !isAdmin) return;
    setSelectedElementId(editRequest.id);
    setDrawerTab('elements');
    setCorrectionOpen(true);
  }, [editRequest, isAdmin]);

  const executePlaceLookup = useCallback(
    async (queryText: string, force = false, silentBackground = false) => {
      if (!placesLib) return;
      const trimmed = queryText.trim();
      if (!trimmed) return;
      if (!force && lastFetchedQueryRef.current === trimmed) return;
      if (inFlightRef.current && inFlightRef.current.query === trimmed) {
        return inFlightRef.current.promise;
      }

      if (!silentBackground) {
        setIsSearching(true);
        setLookupError(null);
      }

      const promise = (async () => {
        try {
          const response = await placesLib.Place.searchByText({
            textQuery: trimmed,
            fields: ['displayName', 'formattedAddress', 'location', 'id'],
            maxResultCount: 1,
          });
          lastFetchedQueryRef.current = trimmed;
          const top = response.places?.[0];
          const loc = top?.location;
          if (!top || !loc) {
            if (!silentBackground) {
              setLookupError('Lokasi tidak ditemukan di Google Maps. Coba kata kunci yang lebih spesifik.');
            }
            return;
          }
          const resolved: ResolvedAnchorPlace = {
            displayName: top.displayName ?? trimmed,
            formattedAddress: top.formattedAddress ?? 'Kabupaten Rokan Hulu, Riau',
            location: { lat: loc.lat(), lng: loc.lng() },
          };
          setAnchorPlace(resolved);
          if (!silentBackground) {
            setCustomAnchor(resolved.location);
          }
          onAnchorResolvedRef.current?.(resolved);
        } catch (err: unknown) {
          lastFetchedQueryRef.current = trimmed;
          if (isQuotaError(err)) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            if (!silentBackground) {
              setLookupError('Kuota layanan Google Maps tercapai.');
            }
          } else if (!silentBackground) {
            setLookupError('Gagal mengambil koordinat dari Google Maps Places API.');
          }
        } finally {
          inFlightRef.current = null;
          if (!silentBackground) {
            setIsSearching(false);
          }
        }
      })();

      inFlightRef.current = { query: trimmed, promise };
      return promise;
    },
    [placesLib],
  );

  useEffect(() => {
    if (!placesLib) return;
    if (lastFetchedQueryRef.current === DEFAULT_ANCHOR_QUERY) return;
    void executePlaceLookup(DEFAULT_ANCHOR_QUERY, false, true);
  }, [placesLib, executePlaceLookup]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    void executePlaceLookup(searchInput, true, false);
  };

  // Gunakan jangkar terkalibrasi Masjid Agung Madani sebagai default agar peta 3D langsung tampil tanpa terblokir Places API
  const activeAnchor = customAnchor ?? anchorPlace?.location ?? DEFAULT_ANCHOR_LOCATION;
  const deletedSet = useMemo(() => new Set(deletedElements), [deletedElements]);

  const transform: SiteGeoTransform = useMemo(
    () => ({
      anchor: activeAnchor,
      azimuthDeg,
    }),
    [activeAnchor, azimuthDeg],
  );

  const projectedMarkers = useMemo(() => {
    if (!transform) return [];
    return MASTERPLAN_MAP_MARKERS.filter((m) => !deletedSet.has(m.editableId)).map((m) => {
      const shifted = transformLocalXZWithOffset(m.localXZ, m.editableId, elementOffsets);
      return {
        ...m,
        shiftedXZ: shifted,
        position: localXZToLatLng(shifted[0], shifted[1], transform),
      };
    });
  }, [transform, elementOffsets, deletedSet]);

  const modifiedCount = useMemo(
    () => countModifiedChanges(elementOffsets, deletedElements),
    [elementOffsets, deletedElements],
  );

  const selectedMeta = EDITABLE_ELEMENTS_BY_ID[selectedElementId];
  const selectedIsDeleted = deletedSet.has(selectedElementId);
  const selectedOffset: ElementOffset = elementOffsets[selectedElementId] ?? {
    dx: 0,
    dz: 0,
    rotDeg: 0,
    note: '',
  };

  const selectedElementLatLng = useMemo(() => {
    if (!transform) return null;
    const total = getTotalElementOffset(selectedElementId, elementOffsets);
    return localXZToLatLng(
      selectedMeta.baseXZ[0] + total.dx,
      selectedMeta.baseXZ[1] + total.dz,
      transform,
    );
  }, [transform, selectedElementId, selectedMeta, elementOffsets]);

  const nudgeSelected = (deltaX: number, deltaZ: number, deltaRot = 0) => {
    onChangeElementOffset(selectedElementId, {
      dx: Number((selectedOffset.dx + deltaX).toFixed(1)),
      dz: Number((selectedOffset.dz + deltaZ).toFixed(1)),
      rotDeg: Math.round((selectedOffset.rotDeg + deltaRot) % 360),
      note: selectedOffset.note ?? '',
    });
  };

  const handleCopyReport = async () => {
    if (!transform) return;
    const reportText = formatCorrectionReport({
      transform,
      offsets: elementOffsets,
      deletedElements,
      generalNote,
    });
    try {
      await navigator.clipboard.writeText(reportText);
      setCopySuccess(true);
      window.setTimeout(() => setCopySuccess(false), 3000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = reportText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopySuccess(true);
      window.setTimeout(() => setCopySuccess(false), 3000);
    }
  };

  const handleToggleTopDown = () => {
    const nextTopDown = !isTopDown;
    setIsTopDown(nextTopDown);
    setCameraCommand((prev) => ({
      seq: prev.seq + 1,
      tilt: nextTopDown ? 0 : 55,
    }));
  };

  const handleRotateHeading = (deltaDeg: number) => {
    setCameraCommand((prev) => ({
      seq: prev.seq + 1,
      headingDelta: deltaDeg,
    }));
  };

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#071429] p-6 text-center">
        <div className="max-w-md rounded-xl border border-[#26A6E8]/35 bg-[#0B1E3D] p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Peta Google Maps Tidak Dapat Dimuat
          </h3>
          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
            Periksa koneksi jaringan atau status kunci API Google Maps Platform pada konfigurasi aplikasi.
          </p>
        </div>
      </div>
    );
  }

  const effectiveCorrectionOpen = isAdmin && correctionOpen;
  const effectiveAnchorPickMode = isAdmin && anchorPickMode;
  const footprintsVisible = showFootprints || (effectiveCorrectionOpen && !show3DOnMap);
  const dragModeActive = effectiveCorrectionOpen && drawerTab === 'elements';
  const orbitModeActive = orbitMode && !dragModeActive && !effectiveAnchorPickMode;
  const defaultMapTarget = getPresetMapTarget('master');

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#071429] ${
        orbitModeActive ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {/* Google Maps Vector 3D Canvas dengan WebGLOverlayView Three.js + Orbit 360° */}
      <GoogleMap
        mapId="DEMO_MAP_ID"
        renderingType="VECTOR"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={localXZToLatLng(defaultMapTarget.localXZ[0], defaultMapTarget.localXZ[1], transform)}
        defaultZoom={defaultMapTarget.zoom}
        defaultTilt={defaultMapTarget.tilt}
        defaultHeading={Math.round((azimuthDeg + 180) % 360)}
        tiltInteractionEnabled={true}
        headingInteractionEnabled={true}
        mapTypeId={mapType}
        gestureHandling="greedy"
        disableDefaultUI={false}
        streetViewControl={true}
        mapTypeControl={false}
        fullscreenControl={false}
        zoomControl={true}
        onClick={(ev) => {
          if (effectiveAnchorPickMode && ev.detail.latLng) {
            setCustomAnchor({
              lat: ev.detail.latLng.lat,
              lng: ev.detail.latLng.lng,
            });
            setAnchorPickMode(false);
          }
        }}
        style={{ width: '100%', height: '100%' }}
      >
        <Masterplan3DMapLayer
          anchorLat={activeAnchor.lat}
          anchorLng={activeAnchor.lng}
          azimuthDeg={azimuthDeg}
          lightingMode={lightingMode}
          elementOffsets={elementOffsets}
          deletedElements={deletedElements}
          customModels={customModels}
          visible={show3DOnMap}
          showSurrounding={showSurrounding}
          orbitModeActive={orbitModeActive}
          autoRotate={autoRotate}
          disablePick={dragModeActive || effectiveAnchorPickMode}
          onStopAutoRotate={onStopAutoRotate}
          onHoverElement={onHoverElement}
          onOpenElementDetail={onOpenElementDetail}
        />

        <MapCameraController
          anchorLat={activeAnchor.lat}
          anchorLng={activeAnchor.lng}
          azimuthDeg={azimuthDeg}
          elementOffsets={elementOffsets}
          activePreset={activePreset}
          flyTrigger={flyTrigger}
          cameraCommand={cameraCommand}
        />

        <MasterplanVectorOverlay
          anchorLat={activeAnchor.lat}
          anchorLng={activeAnchor.lng}
          azimuthDeg={azimuthDeg}
          elementOffsets={elementOffsets}
          deletedElements={deletedElements}
          visible={footprintsVisible}
          activePreset={activePreset}
          onSelectPreset={onSelectPreset}
          onHoverElement={onHoverElement}
          onOpenElementDetail={onOpenElementDetail}
        />

        {/* Pin Jangkar Utama Masjid Agung (tampil saat kalibrasi jangkar global dibuka) */}
        {effectiveCorrectionOpen && drawerTab === 'global' && (
          <AdvancedMarker
            position={activeAnchor}
            draggable={true}
            title="Jangkar Global Kawasan (Seret untuk menggeser seluruh kawasan sekaligus)"
            onDragEnd={(e) => {
              if (e.latLng) {
                setCustomAnchor({ lat: e.latLng.lat(), lng: e.latLng.lng() });
              }
            }}
          >
            <Pin background="#15803D" borderColor="#F5C400" glyphColor="#FFFFFF" scale={1.1} />
          </AdvancedMarker>
        )}

        {/* Pin Geser Ringkas (Hanya muncul saat panel Edit & Hapus dibuka — tanpa title nama elemen di tampilan normal) */}
        {dragModeActive &&
          projectedMarkers.map((marker) => {
            const isSelected = selectedElementId === marker.editableId;
            const off = elementOffsets[marker.editableId];
            const isModified =
              off &&
              (Math.abs(off.dx) > 0.05 ||
                Math.abs(off.dz) > 0.05 ||
                Math.abs(off.rotDeg) > 0.1 ||
                Boolean(off.note?.trim()));

            return (
              <AdvancedMarker
                key={marker.id}
                position={marker.position}
                draggable={true}
                title={`Seret untuk menggeser 3D ${marker.title}`}
                onClick={() => {
                  setSelectedElementId(marker.editableId);
                }}
                onDragEnd={(ev) => {
                  if (!ev.latLng) return;
                  const newLocal = latLngToLocalXZ(
                    { lat: ev.latLng.lat(), lng: ev.latLng.lng() },
                    transform,
                  );
                  const permXZ = getElementPermanentXZ(marker.editableId);
                  const existing = elementOffsets[marker.editableId];
                  setSelectedElementId(marker.editableId);
                  onChangeElementOffset(marker.editableId, {
                    dx: Number((newLocal[0] - permXZ[0]).toFixed(1)),
                    dz: Number((newLocal[1] - permXZ[1]).toFixed(1)),
                    rotDeg: existing?.rotDeg ?? 0,
                    note: existing?.note ?? '',
                  });
                }}
              >
                <div
                  onMouseEnter={(e) => {
                    onHoverElement?.({ id: marker.editableId, x: e.clientX, y: e.clientY });
                  }}
                  onMouseLeave={() => {
                    onHoverElement?.(null);
                  }}
                  onDoubleClick={() => {
                    onHoverElement?.(null);
                    onOpenElementDetail?.(marker.editableId);
                  }}
                  className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold shadow-lg transition-transform cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'scale-105 border-[#F5C400] bg-[#0D5EA6] text-white'
                      : isModified
                        ? 'border-[#F5C400] bg-[#78350F]/95 text-[#FEF08A]'
                        : 'border-white/50 bg-[#07152B]/90 text-slate-100 hover:border-[#F5C400]'
                  }`}
                >
                  <Move className="h-3 w-3 text-[#F5C400]" />
                  <span
                    className="font-mono-num text-[10px] font-bold"
                    style={{ color: isSelected || isModified ? '#F5C400' : '#7DD3FC' }}
                  >
                    {marker.code}
                  </span>
                </div>
              </AdvancedMarker>
            );
          })}
      </GoogleMap>

      {/* Top Overlay Bar — Bersih, Minimal & Terkelompok */}
      <header className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 z-10 flex flex-wrap items-start justify-between gap-3">
        {/* Identitas Kawasan Ringkas */}
        <div className="pointer-events-auto max-w-sm rounded-xl border border-white/12 bg-[#0A1322]/92 px-3.5 py-2.5 text-white shadow-xl">
          <h1 className="font-display text-sm font-semibold tracking-tight text-white">
            MTQ ke-45 Provinsi Riau 2027
          </h1>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
            <span className="truncate">
              {anchorPlace?.displayName ?? 'Islamic Center Kabupaten Rokan Hulu'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num shrink-0 text-slate-300">{azimuthDeg}°</span>
          </div>
        </div>

        {/* Kontrol Kamera, Lapisan Peta & Edit Posisi Terpadu */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Grup Interaksi & Sudut Kamera */}
          <div className="flex items-center rounded-xl border border-white/12 bg-[#0A1322]/92 p-1 shadow-xl">
            <div role="group" aria-label="Mode Navigasi" className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  if (!orbitMode) onToggleOrbitMode();
                }}
                title="Seret untuk memutar orbit 360° & kemiringan 3D"
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  orbitMode
                    ? 'bg-[#0D5EA6] text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Orbit className={`h-3.5 w-3.5 ${orbitMode ? 'text-[#F5C400]' : 'text-slate-400'}`} />
                <span>Orbit 3D</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (orbitMode) onToggleOrbitMode();
                }}
                title="Seret untuk menggeser peta (Klik kanan tetap bisa orbit 3D)"
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  !orbitMode
                    ? 'bg-[#0D5EA6] text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                <span>Geser</span>
              </button>
            </div>

            <span aria-hidden="true" className="mx-1.5 h-4 w-px bg-white/12" />

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={handleToggleTopDown}
                title="Ubah sudut pandang antara 3D Miring dan Tampak Atas"
                className="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
              >
                {isTopDown ? 'Atas' : '3D'}
              </button>
              <button
                type="button"
                onClick={() => handleRotateHeading(-45)}
                title="Putar kamera 45° ke kiri"
                aria-label="Putar kamera 45 derajat ke kiri"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleRotateHeading(45)}
                title="Putar kamera 45° ke kanan"
                aria-label="Putar kamera 45 derajat ke kanan"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Menu Popover Tampilan Peta & Lapisan */}
          <div ref={layersMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setLayersMenuOpen((v) => !v);
                if (!layersMenuOpen) setCorrectionOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium shadow-xl whitespace-nowrap transition-colors cursor-pointer ${
                layersMenuOpen
                  ? 'border-white/25 bg-[#132238] text-white'
                  : 'border-white/12 bg-[#0A1322]/92 text-slate-200 hover:border-white/25 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-[#7DD3FC]" />
              <span>Tampilan</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                  layersMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {layersMenuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/12 bg-[#0A1322]/96 p-3.5 text-slate-100 shadow-2xl space-y-3.5">
                <div>
                  <div className="mb-1.5 text-[11px] font-medium text-slate-400">
                    Jenis Peta Dasar
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#050B14] p-0.5">
                    {(
                      [
                        ['satellite', 'Satelit'],
                        ['hybrid', 'Hybrid'],
                        ['roadmap', 'Peta'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMapType(id)}
                        className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          mapType === id
                            ? 'bg-[#0D5EA6] text-white'
                            : 'text-slate-400 hover:bg-white/6 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-white/10 pt-3">
                  <div className="text-[11px] font-medium text-slate-400">Lapisan Visual</div>
                  <label className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs text-slate-200 hover:bg-white/6 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <Box className="h-3.5 w-3.5 text-[#7DD3FC]" />
                      <span>Model Bangunan 3D</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={show3DOnMap}
                      onChange={(e) => setShow3DOnMap(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#F5C400] cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs text-slate-200 hover:bg-white/6 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-[#7DD3FC]" />
                      <span>Bangunan 3D Sekitar</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={showSurrounding}
                      onChange={(e) => setShowSurrounding(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#F5C400] cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs text-slate-200 hover:bg-white/6 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5 text-[#7DD3FC]" />
                      <span>Tapak 2D &amp; Sumbu</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={footprintsVisible}
                      onChange={(e) => setShowFootprints(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#F5C400] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="border-t border-white/10 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsTopDown(false);
                      setCameraCommand((prev) => ({ seq: prev.seq + 1, resetView: true }));
                      setLayersMenuOpen(false);
                    }}
                    className="w-full rounded-lg bg-white/8 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/14 hover:text-white cursor-pointer"
                  >
                    Reset Sudut Kamera
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Panel Atur Posisi (khusus Mode Admin) & Tombol Kunci/Buka Admin */}
          {!hideAdminControls &&
            (isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCorrectionOpen((v) => !v);
                    setLayersMenuOpen(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-xl whitespace-nowrap transition-colors cursor-pointer ${
                    effectiveCorrectionOpen
                      ? 'border-[#F5C400] bg-[#F5C400] text-[#071324]'
                      : 'border-white/12 bg-[#0A1322]/92 text-slate-100 hover:border-[#F5C400]/60 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal
                    className={`h-3.5 w-3.5 ${
                      effectiveCorrectionOpen ? 'text-[#071324]' : 'text-[#F5C400]'
                    }`}
                  />
                  <span>Atur Posisi</span>
                  {modifiedCount > 0 && (
                    <span
                      className={`font-mono-num text-[11px] font-bold ${
                        effectiveCorrectionOpen ? 'text-[#071324]' : 'text-[#F5C400]'
                      }`}
                    >
                      ({modifiedCount})
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onLockAdmin}
                  title="Kunci kembali Mode Admin ke tampilan hanya-lihat"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-[#0A1322]/92 px-3 py-2 text-xs font-medium text-emerald-300 shadow-xl whitespace-nowrap transition-colors hover:border-emerald-300/60 hover:bg-emerald-950/60 hover:text-emerald-200 cursor-pointer"
                >
                  <LockOpen className="h-3.5 w-3.5" />
                  <span>Kunci Admin</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLayersMenuOpen(false);
                  onRequestAdminUnlock();
                }}
                title="Masuk Mode Admin (untuk edit posisi & unggah file)"
                aria-label="Masuk Mode Admin"
                className="flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-white/12 bg-[#0A1322]/92 text-slate-400 shadow-xl transition-colors hover:border-white/25 hover:text-white cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            ))}
        </div>
      </header>

      {/* Indikator Mode Geser Pin Aktif */}
      {dragModeActive && !effectiveAnchorPickMode && (
        <div className="pointer-events-none absolute top-[72px] left-3.5 z-10 max-w-xs rounded-xl border border-[#F5C400]/40 bg-[#0A1322]/94 px-3.5 py-2.5 text-xs text-slate-200 shadow-xl">
          <div className="flex items-center gap-1.5 font-semibold text-[#FFE27A]">
            <Move className="h-3.5 w-3.5 text-[#F5C400]" />
            <span>Mode Edit Posisi Aktif</span>
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
            Seret pin kode elemen di peta atau atur presisi di panel kanan, lalu salin laporan koreksi.
          </p>
        </div>
      )}

      {/* Drawer Atur Posisi, Hapus Elemen & Kalibrasi */}
      {effectiveCorrectionOpen && (
        <aside className="pointer-events-auto absolute top-[68px] right-3.5 z-20 flex max-h-[calc(100%-190px)] w-[344px] max-w-[calc(100%-28px)] flex-col overflow-hidden rounded-xl border border-white/12 bg-[#0A1322]/96 text-slate-100 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Compass className="h-4 w-4 text-[#F5C400]" />
              <span>Atur Posisi &amp; Kalibrasi</span>
            </div>
            <button
              type="button"
              onClick={() => setCorrectionOpen(false)}
              aria-label="Tutup panel koreksi posisi"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="border-b border-white/10 px-3 py-2">
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#050B14] p-0.5">
              <button
                type="button"
                onClick={() => setDrawerTab('elements')}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  drawerTab === 'elements'
                    ? 'bg-[#0D5EA6] text-white'
                    : 'text-slate-400 hover:bg-white/6 hover:text-slate-100'
                }`}
              >
                Elemen{modifiedCount > 0 ? ` (${modifiedCount})` : ''}
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('global')}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  drawerTab === 'global'
                    ? 'bg-[#0D5EA6] text-white'
                    : 'text-slate-400 hover:bg-white/6 hover:text-slate-100'
                }`}
              >
                Jangkar &amp; Arah
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {drawerTab === 'elements' ? (
              <>
                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-slate-400">
                    Pilih Elemen Kawasan
                  </label>
                  <select
                    value={selectedElementId}
                    onChange={(e) => setSelectedElementId(e.target.value as EditableElementId)}
                    className="w-full rounded-lg border border-white/12 bg-[#050B14] px-3 py-2 text-xs text-white focus:border-[#26A6E8] focus:outline-none"
                  >
                    {EDITABLE_ELEMENTS.map((el) => {
                      const isDel = deletedSet.has(el.id);
                      const off = elementOffsets[el.id];
                      const changed =
                        off &&
                        (Math.abs(off.dx) > 0.05 ||
                          Math.abs(off.dz) > 0.05 ||
                          Math.abs(off.rotDeg) > 0.1 ||
                          Boolean(off.note?.trim()));
                      return (
                        <option key={el.id} value={el.id}>
                          [{el.code}] {el.title}{' '}
                          {isDel ? '· Dihapus' : changed ? '· Digeser' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Inspektor Elemen Terpilih */}
                <div className="space-y-3.5 border-t border-white/10 pt-3.5">
                  {selectedIsDeleted ? (
                    <div className="rounded-lg border border-red-500/30 bg-red-950/30 p-3.5 text-center">
                      <p className="text-xs text-red-200">
                        Elemen ini sedang disembunyikan dari peta 3D.
                      </p>
                      <button
                        type="button"
                        onClick={() => onRestoreElement(selectedElementId)}
                        className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#0D5EA6] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1572C2] cursor-pointer"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        <span>Pulihkan Elemen</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400">Koordinat</span>
                        <span className="font-mono-num text-[11px] text-[#7DD3FC]">
                          {selectedElementLatLng
                            ? `${selectedElementLatLng.lat.toFixed(6)}, ${selectedElementLatLng.lng.toFixed(6)}`
                            : '-'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenElementDetail?.(selectedElementId)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/8 px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-[#0D5EA6] hover:text-white cursor-pointer"
                      >
                        <Box className="h-3.5 w-3.5 text-[#F5C400]" />
                        <span>Detail &amp; Model 3D Elemen</span>
                      </button>

                      <div className="space-y-2.5">
                        <div>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Geser Samping (ΔX)</span>
                            <span className="font-mono-num font-semibold text-[#F5C400]">
                              {selectedOffset.dx >= 0 ? '+' : ''}
                              {selectedOffset.dx.toFixed(1)} m
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {[-5, -1, 1, 5].map((step) => (
                              <button
                                key={step}
                                type="button"
                                onClick={() => nudgeSelected(step, 0)}
                                className="font-mono-num rounded-md bg-white/6 py-1.5 text-[11px] text-slate-200 transition-colors hover:bg-[#0D5EA6] hover:text-white cursor-pointer"
                              >
                                {step > 0 ? `+${step}m` : `${step}m`}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Geser Maju/Mundur (ΔZ)</span>
                            <span className="font-mono-num font-semibold text-[#F5C400]">
                              {selectedOffset.dz >= 0 ? '+' : ''}
                              {selectedOffset.dz.toFixed(1)} m
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {[-5, -1, 1, 5].map((step) => (
                              <button
                                key={step}
                                type="button"
                                onClick={() => nudgeSelected(0, step)}
                                className="font-mono-num rounded-md bg-white/6 py-1.5 text-[11px] text-slate-200 transition-colors hover:bg-[#0D5EA6] hover:text-white cursor-pointer"
                              >
                                {step > 0 ? `+${step}m` : `${step}m`}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="text-slate-400">Rotasi Tambahan</span>
                            <span className="font-mono-num font-semibold text-[#F5C400]">
                              {selectedOffset.rotDeg >= 0 ? '+' : ''}
                              {Math.round(selectedOffset.rotDeg)}°
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {[-15, -5, 5, 15].map((step) => (
                              <button
                                key={step}
                                type="button"
                                onClick={() => nudgeSelected(0, 0, step)}
                                className="font-mono-num rounded-md bg-white/6 py-1.5 text-[11px] text-slate-200 transition-colors hover:bg-[#0D5EA6] hover:text-white cursor-pointer"
                              >
                                {step > 0 ? `+${step}°` : `${step}°`}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Catatan Elemen (Opsional)
                        </label>
                        <input
                          type="text"
                          value={selectedOffset.note ?? ''}
                          onChange={(e) =>
                            onChangeElementOffset(selectedElementId, {
                              ...selectedOffset,
                              note: e.target.value,
                            })
                          }
                          placeholder="Contoh: Sejajarkan dengan jalan utama"
                          className="w-full rounded-lg border border-white/12 bg-[#050B14] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-[#26A6E8] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                        <button
                          type="button"
                          onClick={() => onDeleteElement(selectedElementId)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-500/15 px-2.5 py-1.5 text-[11px] font-medium text-red-300 transition-colors hover:bg-red-500/25 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Hapus Elemen</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onResetElementOffset(selectedElementId)}
                          className="text-[11px] text-slate-400 transition-colors hover:text-white cursor-pointer"
                        >
                          Reset Posisi
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Daftar Elemen Dihapus */}
                {deletedElements.length > 0 && (
                  <div className="space-y-2 border-t border-white/10 pt-3.5">
                    <div className="text-[11px] font-medium text-red-300">
                      Elemen Dihapus ({deletedElements.length})
                    </div>
                    <div className="space-y-1">
                      {deletedElements.map((delId) => {
                        const meta = EDITABLE_ELEMENTS_BY_ID[delId];
                        if (!meta) return null;
                        return (
                          <div
                            key={delId}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#050B14] px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="truncate text-slate-300">
                              {meta.code} · {meta.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => onRestoreElement(delId)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0D5EA6] px-2 py-0.5 text-[10px] font-medium text-white hover:bg-[#1572C2] cursor-pointer"
                            >
                              <Undo2 className="h-2.5 w-2.5" />
                              <span>Pulihkan</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="border-t border-white/10 pt-3.5">
                  <label className="mb-1 block text-[11px] text-slate-400">
                    Catatan Revisi Umum (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={generalNote}
                    onChange={(e) => setGeneralNote(e.target.value)}
                    placeholder="Tambahkan catatan revisi bila diperlukan..."
                    className="w-full resize-none rounded-lg border border-white/12 bg-[#050B14] px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-[#26A6E8] focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <>
                <form onSubmit={handleSearchSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Cari lokasi di Rokan Hulu..."
                    className="w-full rounded-lg border border-white/12 bg-[#050B14] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#26A6E8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isSearching}
                    aria-label="Cari lokasi"
                    className="flex shrink-0 items-center justify-center rounded-lg bg-[#0D5EA6] px-3 py-2 text-xs font-medium text-white hover:bg-[#1572C2] disabled:opacity-50 cursor-pointer"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                </form>

                {lookupError && <p className="text-[11px] text-amber-300">{lookupError}</p>}

                <div className="space-y-2 border-t border-white/10 pt-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">Azimuth Sumbu Kawasan</span>
                    <span className="font-mono-num font-semibold text-[#F5C400]">{azimuthDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={359}
                    step={1}
                    value={azimuthDeg}
                    onChange={(e) => onChangeAzimuth(Number(e.target.value))}
                    className="w-full accent-[#F5C400] cursor-pointer"
                  />
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { label: 'MAMIC 113°', deg: 113 },
                      { label: 'Timur 90°', deg: 90 },
                      { label: 'Selatan 180°', deg: 180 },
                    ].map((opt) => (
                      <button
                        key={opt.deg}
                        type="button"
                        onClick={() => onChangeAzimuth(opt.deg)}
                        className={`rounded-md py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          azimuthDeg === opt.deg
                            ? 'bg-[#0D5EA6] text-white'
                            : 'bg-white/6 text-slate-300 hover:bg-white/12'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-white/10 pt-3.5">
                  <button
                    type="button"
                    onClick={() => setAnchorPickMode((v) => !v)}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      anchorPickMode
                        ? 'bg-[#F5C400] text-[#071324]'
                        : 'bg-white/8 text-slate-100 hover:bg-[#0D5EA6] hover:text-white'
                    }`}
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    <span>
                      {anchorPickMode
                        ? 'Klik Kubah Masjid di Peta...'
                        : 'Pilih Titik Jangkar di Peta'}
                    </span>
                  </button>

                  <label className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs text-slate-300 hover:bg-white/6 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <Eye className="h-3.5 w-3.5 text-[#7DD3FC]" />
                      <span>Tampilkan Model Masjid Agung</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={!deletedSet.has('masjid_agung')}
                      onChange={(e) => {
                        if (e.target.checked) {
                          onRestoreElement('masjid_agung');
                        } else {
                          onDeleteElement('masjid_agung');
                        }
                      }}
                      className="h-3.5 w-3.5 accent-[#F5C400] cursor-pointer"
                    />
                  </label>
                </div>
              </>
            )}
          </div>

          <div className="space-y-2 border-t border-white/10 bg-[#060D18] p-3.5">
            <button
              type="button"
              onClick={() => void handleCopyReport()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F5C400] px-3.5 py-2 text-xs font-semibold text-[#071324] transition-colors hover:bg-[#FFD633] cursor-pointer"
            >
              {copySuccess ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Laporan Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Salin Laporan Koreksi</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Tempel di chat untuk permanenkan.</span>
              <button
                type="button"
                onClick={() => {
                  onChangeAzimuth(DEFAULT_SITE_AZIMUTH_DEG);
                  onResetAllChanges();
                  setGeneralNote('');
                  if (anchorPlace) setCustomAnchor(anchorPlace.location);
                }}
                className="ml-2 shrink-0 text-slate-300 underline hover:text-white cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </aside>
      )}

      {effectiveAnchorPickMode && (
        <div className="pointer-events-none absolute bottom-32 left-1/2 z-20 -translate-x-1/2 rounded-xl border border-[#F5C400]/60 bg-[#0A1322]/96 px-4 py-2 text-xs font-medium text-[#FFE27A] shadow-2xl">
          Klik lokasi kubah utama Masjid Agung pada peta satelit untuk mengunci titik jangkar global.
        </div>
      )}
    </div>
  );
}

export const GoogleMapsView = memo(function GoogleMapsView(props: GoogleMapsViewProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#071429] p-6 text-center">
        <div className="max-w-md rounded-xl border border-[#26A6E8]/35 bg-[#0B1E3D] p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Kunci API Google Maps Belum Tersedia
          </h3>
          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
            Pastikan variabel lingkungan <span className="font-mono-num text-[#F5C400]">VITE_GOOGLE_MAPS_API_KEY</span> telah diaktifkan untuk memuat peta satelit Google Maps.
          </p>
        </div>
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language="id"
      region="ID"
      libraries={['places', 'marker']}
    >
      <InteractiveMasterplanMap {...props} />
    </APIProvider>
  );
});
