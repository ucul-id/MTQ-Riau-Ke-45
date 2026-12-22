import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLockModal } from './components/AdminLockModal';
import { ControlDock } from './components/ControlDock';
import { CustomModelPatch, ElementDetailModal } from './components/ElementDetailModal';
import { GoogleMapsView, ResolvedAnchorPlace } from './components/GoogleMapsView';
import { HoverPhotoPreview, HoveredElementState } from './components/HoverPhotoPreview';
import { IS_PUBLIC_READONLY } from './config/appMode';
import { CameraPresetId, LightingMode } from './config/masterplanData';
import {
  CustomModelRecord,
  CustomModelsMap,
  deleteCustomModel,
  loadAllCustomModels,
  saveCustomModel,
} from './utils/customModelStore';
import {
  CustomElementPhotosMap,
  loadCustomElementPhotos,
  saveCustomElementPhotos,
} from './utils/elementPhotoStore';
import {
  DEFAULT_SITE_AZIMUTH_DEG,
  EDITABLE_ELEMENTS_BY_ID,
  EditableElementId,
  ElementOffset,
  ElementOffsetMap,
  LatLngPoint,
  SiteGeoTransform,
} from './utils/georeference';

const DEFAULT_ANCHOR_LOCATION: LatLngPoint = { lat: 0.895891, lng: 100.308449 };
const ADMIN_TOKEN_STORAGE_KEY = 'mtq45_admin_session_token_v1';
const OFFSETS_STORAGE_KEY = 'mtq45_element_offsets_v1';
const DELETED_STORAGE_KEY = 'mtq45_deleted_elements_v1';
const AZIMUTH_STORAGE_KEY = 'mtq45_site_azimuth_v1';

function loadStoredOffsets(): ElementOffsetMap {
  try {
    const raw = window.localStorage.getItem(OFFSETS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as ElementOffsetMap) : {};
  } catch {
    return {};
  }
}

function loadStoredDeletedElements(): EditableElementId[] {
  try {
    const raw = window.localStorage.getItem(DELETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is EditableElementId =>
        typeof item === 'string' && item in EDITABLE_ELEMENTS_BY_ID,
    );
  } catch {
    return [];
  }
}

function loadStoredAzimuth(): number {
  try {
    const raw = window.localStorage.getItem(AZIMUTH_STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_AZIMUTH_DEG;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : DEFAULT_SITE_AZIMUTH_DEG;
  } catch {
    return DEFAULT_SITE_AZIMUTH_DEG;
  }
}

function readStoredAdminToken(): string | null {
  try {
    return window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredAdminToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Abaikan kegagalan akses sessionStorage
  }
}

export function App() {
  const [activePreset, setActivePreset] = useState<CameraPresetId>('master');
  const [flyTrigger, setFlyTrigger] = useState(0);
  const [lightingMode, setLightingMode] = useState<LightingMode>('senja');
  const [orbitMode, setOrbitMode] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showInfoCard, setShowInfoCard] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [azimuthDeg, setAzimuthDeg] = useState<number>(() => loadStoredAzimuth());
  const [elementOffsets, setElementOffsets] = useState<ElementOffsetMap>(() =>
    loadStoredOffsets(),
  );
  const [deletedElements, setDeletedElements] = useState<EditableElementId[]>(() =>
    loadStoredDeletedElements(),
  );
  const [anchorLocation, setAnchorLocation] = useState<LatLngPoint>(DEFAULT_ANCHOR_LOCATION);

  const [customPhotos, setCustomPhotos] = useState<CustomElementPhotosMap>(() =>
    loadCustomElementPhotos(),
  );
  const [customModels, setCustomModels] = useState<CustomModelsMap>({});

  const [hoveredElement, setHoveredElement] = useState<HoveredElementState | null>(null);
  const [detailElementId, setDetailElementId] = useState<EditableElementId | null>(null);
  const [editRequest, setEditRequest] = useState<{ id: EditableElementId; seq: number } | null>(
    null,
  );

  const [adminToken, setAdminToken] = useState<string | null>(() => readStoredAdminToken());
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [quotaNotice, setQuotaNotice] = useState(false);

  // Verifikasi ulang token sesi admin terhadap server saat aplikasi dibuka (dilewati di mode publik hanya-lihat)
  useEffect(() => {
    if (IS_PUBLIC_READONLY) {
      setIsAdmin(false);
      return;
    }
    const token = readStoredAdminToken();
    if (!token) {
      setIsAdmin(false);
      return;
    }

    let active = true;
    void fetch('/api/admin/status', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) return { authenticated: false };
        return (await res.json()) as { authenticated?: boolean };
      })
      .then((data) => {
        if (!active) return;
        if (data.authenticated) {
          setAdminToken(token);
          setIsAdmin(true);
        } else {
          writeStoredAdminToken(null);
          setAdminToken(null);
          setIsAdmin(false);
        }
      })
      .catch(() => {
        if (!active) return;
        setIsAdmin(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Muat model 3D unggahan pengguna dari IndexedDB
  useEffect(() => {
    let active = true;
    void loadAllCustomModels().then((models) => {
      if (active) {
        setCustomModels(models);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Tangkap pemberitahuan kuota Google Maps Platform bila terjadi
  useEffect(() => {
    const onQuotaExceeded = () => setQuotaNotice(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Simpan perubahan kalibrasi lokal pengguna ke localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(OFFSETS_STORAGE_KEY, JSON.stringify(elementOffsets));
    } catch {
      // Abaikan jika kuota storage penuh
    }
  }, [elementOffsets]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DELETED_STORAGE_KEY, JSON.stringify(deletedElements));
    } catch {
      // Abaikan jika kuota storage penuh
    }
  }, [deletedElements]);

  useEffect(() => {
    try {
      window.localStorage.setItem(AZIMUTH_STORAGE_KEY, String(azimuthDeg));
    } catch {
      // Abaikan jika kuota storage penuh
    }
  }, [azimuthDeg]);

  const geoTransform: SiteGeoTransform = useMemo(
    () => ({
      anchor: anchorLocation,
      azimuthDeg,
    }),
    [anchorLocation, azimuthDeg],
  );

  const handleSelectPreset = useCallback((presetId: CameraPresetId) => {
    setActivePreset(presetId);
    setFlyTrigger((v) => v + 1);
  }, []);

  const handleToggleOrbitMode = useCallback(() => {
    setOrbitMode((prev) => !prev);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => !prev);
  }, []);

  const handleStopAutoRotate = useCallback(() => {
    setAutoRotate(false);
  }, []);

  const handleToggleInfoCard = useCallback(() => {
    setShowInfoCard((prev) => !prev);
  }, []);

  const handleToggleDockCollapsed = useCallback(() => {
    setDockCollapsed((prev) => !prev);
  }, []);

  const handleAnchorResolved = useCallback((place: ResolvedAnchorPlace) => {
    setAnchorLocation(place.location);
  }, []);

  const handleChangeAzimuth = useCallback(
    (deg: number) => {
      if (!isAdmin) return;
      setAzimuthDeg(deg);
    },
    [isAdmin],
  );

  const handleChangeElementOffset = useCallback(
    (id: EditableElementId, next: ElementOffset) => {
      if (!isAdmin) return;
      setElementOffsets((prev) => ({ ...prev, [id]: next }));
    },
    [isAdmin],
  );

  const handleResetElementOffset = useCallback(
    (id: EditableElementId) => {
      if (!isAdmin) return;
      setElementOffsets((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    },
    [isAdmin],
  );

  const handleDeleteElement = useCallback(
    (id: EditableElementId) => {
      if (!isAdmin) return;
      setDeletedElements((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setHoveredElement((prev) => (prev?.id === id ? null : prev));
    },
    [isAdmin],
  );

  const handleRestoreElement = useCallback(
    (id: EditableElementId) => {
      if (!isAdmin) return;
      setDeletedElements((prev) => prev.filter((item) => item !== id));
    },
    [isAdmin],
  );

  const handleResetAllChanges = useCallback(() => {
    if (!isAdmin) return;
    setElementOffsets({});
    setDeletedElements([]);
    setAzimuthDeg(DEFAULT_SITE_AZIMUTH_DEG);
  }, [isAdmin]);

  const handleAddCustomPhoto = useCallback(
    (id: EditableElementId, dataUrl: string) => {
      if (!isAdmin) return;
      setCustomPhotos((prev) => {
        const existing = prev[id] ?? [];
        const updated: CustomElementPhotosMap = {
          ...prev,
          [id]: [dataUrl, ...existing],
        };
        saveCustomElementPhotos(updated);
        return updated;
      });
    },
    [isAdmin],
  );

  const handleRemoveCustomPhoto = useCallback(
    (id: EditableElementId, index: number) => {
      if (!isAdmin) return;
      setCustomPhotos((prev) => {
        const existing = prev[id] ?? [];
        const filtered = existing.filter((_, idx) => idx !== index);
        const updated: CustomElementPhotosMap = { ...prev };
        if (filtered.length > 0) {
          updated[id] = filtered;
        } else {
          delete updated[id];
        }
        saveCustomElementPhotos(updated);
        return updated;
      });
    },
    [isAdmin],
  );

  const handleSaveCustomModel = useCallback(
    async (record: CustomModelRecord) => {
      if (!isAdmin) return;
      await saveCustomModel(record);
      setCustomModels((prev) => ({ ...prev, [record.id]: record }));
    },
    [isAdmin],
  );

  const handleUpdateCustomModel = useCallback(
    async (id: EditableElementId, patch: CustomModelPatch) => {
      if (!isAdmin) return;
      const current = customModels[id];
      if (!current) return;
      const updated: CustomModelRecord = {
        ...current,
        ...patch,
        updatedAt: Date.now(),
      };
      await saveCustomModel(updated);
      setCustomModels((prev) => ({ ...prev, [id]: updated }));
    },
    [isAdmin, customModels],
  );

  const handleDeleteCustomModel = useCallback(
    async (id: EditableElementId) => {
      if (!isAdmin) return;
      await deleteCustomModel(id);
      setCustomModels((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    },
    [isAdmin],
  );

  const handleOpenElementDetail = useCallback((id: EditableElementId) => {
    setHoveredElement(null);
    setDetailElementId(id);
  }, []);

  const handleFocusElement = useCallback((id: EditableElementId) => {
    const meta = EDITABLE_ELEMENTS_BY_ID[id];
    if (meta) {
      setActivePreset(meta.presetId);
      setFlyTrigger((v) => v + 1);
    }
  }, []);

  const handleEditElementPosition = useCallback(
    (id: EditableElementId) => {
      if (IS_PUBLIC_READONLY) return;
      if (!isAdmin) {
        setAdminModalOpen(true);
        return;
      }
      setEditRequest((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));
    },
    [isAdmin],
  );

  const handleRequestAdminUnlock = useCallback(() => {
    if (IS_PUBLIC_READONLY) return;
    setAdminModalOpen(true);
  }, []);

  const handleAdminAuthenticated = useCallback((token: string) => {
    if (IS_PUBLIC_READONLY) return;
    writeStoredAdminToken(token);
    setAdminToken(token);
    setIsAdmin(true);
  }, []);

  const handleLockAdmin = useCallback(() => {
    const token = adminToken ?? readStoredAdminToken();
    if (!IS_PUBLIC_READONLY && token) {
      void fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {
        // Sesi lokal tetap dicabut meski jaringan sementara terputus
      });
    }
    writeStoredAdminToken(null);
    setAdminToken(null);
    setIsAdmin(false);
  }, [adminToken]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#071122] text-slate-100">
      <GoogleMapsView
        activePreset={activePreset}
        flyTrigger={flyTrigger}
        lightingMode={lightingMode}
        orbitMode={orbitMode}
        autoRotate={autoRotate}
        azimuthDeg={azimuthDeg}
        elementOffsets={elementOffsets}
        deletedElements={deletedElements}
        customModels={customModels}
        isAdmin={IS_PUBLIC_READONLY ? false : isAdmin}
        hideAdminControls={IS_PUBLIC_READONLY}
        editRequest={editRequest}
        onToggleOrbitMode={handleToggleOrbitMode}
        onStopAutoRotate={handleStopAutoRotate}
        onChangeAzimuth={handleChangeAzimuth}
        onChangeElementOffset={handleChangeElementOffset}
        onResetElementOffset={handleResetElementOffset}
        onDeleteElement={handleDeleteElement}
        onRestoreElement={handleRestoreElement}
        onResetAllChanges={handleResetAllChanges}
        onSelectPreset={handleSelectPreset}
        onAnchorResolved={handleAnchorResolved}
        onHoverElement={setHoveredElement}
        onOpenElementDetail={handleOpenElementDetail}
        onRequestAdminUnlock={handleRequestAdminUnlock}
        onLockAdmin={handleLockAdmin}
      />

      {quotaNotice && (
        <div
          role="alert"
          className="fixed top-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-amber-400/50 bg-[#1B1306]/95 px-4 py-2 text-xs text-amber-100 shadow-2xl"
        >
          <span>Batas kuota atau otorisasi Google Maps sementara tercapai.</span>
          <button
            type="button"
            onClick={() => setQuotaNotice(false)}
            className="rounded px-2 py-0.5 text-[11px] font-semibold text-amber-300 hover:bg-white/10 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      <ControlDock
        activePreset={activePreset}
        lightingMode={lightingMode}
        orbitMode={orbitMode}
        autoRotate={autoRotate}
        showInfoCard={showInfoCard}
        dockCollapsed={dockCollapsed}
        deletedElements={deletedElements}
        isAdmin={isAdmin}
        onSelectPreset={handleSelectPreset}
        onSelectLighting={setLightingMode}
        onToggleOrbitMode={handleToggleOrbitMode}
        onToggleAutoRotate={handleToggleAutoRotate}
        onToggleInfoCard={handleToggleInfoCard}
        onToggleDockCollapsed={handleToggleDockCollapsed}
        onHoverElement={setHoveredElement}
        onOpenElementDetail={handleOpenElementDetail}
      />

      {!detailElementId && (
        <HoverPhotoPreview hovered={hoveredElement} customPhotos={customPhotos} />
      )}

      <ElementDetailModal
        elementId={detailElementId}
        lightingMode={lightingMode}
        geoTransform={geoTransform}
        elementOffsets={elementOffsets}
        deletedElements={deletedElements}
        customPhotos={customPhotos}
        customModels={customModels}
        isAdmin={isAdmin}
        onClose={() => setDetailElementId(null)}
        onSelectElement={setDetailElementId}
        onAddCustomPhoto={handleAddCustomPhoto}
        onRemoveCustomPhoto={handleRemoveCustomPhoto}
        onSaveCustomModel={handleSaveCustomModel}
        onUpdateCustomModel={handleUpdateCustomModel}
        onDeleteCustomModel={handleDeleteCustomModel}
        onFocusElement={handleFocusElement}
        onEditElementPosition={handleEditElementPosition}
      />

      {!IS_PUBLIC_READONLY && (
        <AdminLockModal
          open={adminModalOpen}
          onClose={() => setAdminModalOpen(false)}
          onAuthenticated={handleAdminAuthenticated}
        />
      )}
    </main>
  );
}

export default App;
