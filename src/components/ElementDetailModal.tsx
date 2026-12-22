import {
  AlertCircle,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  FileBox,
  HelpCircle,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  Move,
  Navigation,
  RotateCcw,
  RotateCw,
  Settings2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ELEMENT_DETAILS } from '../config/elementDetails';
import { LightingMode } from '../config/masterplanData';
import {
  disposeObject3DDeep,
  parseCustomModelBuffer,
  suggestInitialModelScale,
} from '../scene/customModelLoader';
import {
  getCachedElement3DThumbnail,
  renderElement3DThumbnail,
} from '../scene/elementPreviewStudio';
import {
  CustomModelRecord,
  CustomModelsMap,
  detectModelFormat,
  formatFileSize,
} from '../utils/customModelStore';
import {
  CloudPhotosByElement,
  compressImageFileForFirestore,
  getDefaultConceptPhotos,
  HiddenDefaultPhotosByElement,
  RENDER_3D_PHOTO_KEY,
} from '../utils/cloudPhotoStore';
import {
  EDITABLE_ELEMENTS,
  EDITABLE_ELEMENTS_BY_ID,
  EditableElementId,
  ElementOffsetMap,
  getTotalElementOffset,
  localXZToLatLng,
  SiteGeoTransform,
} from '../utils/georeference';
import { Element3DPreview } from './Element3DPreview';

export type CustomModelPatch = Partial<
  Pick<CustomModelRecord, 'scale' | 'rotationYDeg' | 'offsetY' | 'showOnMap'>
>;

interface ElementDetailModalProps {
  elementId: EditableElementId | null;
  lightingMode: LightingMode;
  geoTransform: SiteGeoTransform | null;
  elementOffsets: ElementOffsetMap;
  deletedElements: EditableElementId[];
  cloudPhotos: CloudPhotosByElement;
  hiddenDefaultPhotos: HiddenDefaultPhotosByElement;
  customModels: CustomModelsMap;
  isAdmin: boolean;
  onClose: () => void;
  onSelectElement: (id: EditableElementId) => void;
  onAddCloudPhoto: (id: EditableElementId, dataUrl: string, caption?: string) => Promise<void>;
  onRemoveCloudPhoto: (id: EditableElementId, photoId: string) => Promise<void>;
  onUpdateHiddenDefaultPhotos: (id: EditableElementId, nextHiddenKeys: string[]) => Promise<void>;
  onSaveCustomModel: (record: CustomModelRecord) => Promise<void>;
  onUpdateCustomModel: (id: EditableElementId, patch: CustomModelPatch) => Promise<void>;
  onDeleteCustomModel: (id: EditableElementId) => Promise<void>;
  onFocusElement: (id: EditableElementId) => void;
  onEditElementPosition: (id: EditableElementId) => void;
}

type DetailVisualTab = '3d' | 'gallery';

interface GallerySlide {
  id: string;
  src: string;
  caption: string;
  source: 'custom' | 'concept' | 'render3d';
  cloudPhotoId?: string;
  defaultKey?: string;
}

export function ElementDetailModal({
  elementId,
  lightingMode,
  geoTransform,
  elementOffsets,
  deletedElements,
  cloudPhotos,
  hiddenDefaultPhotos,
  customModels,
  isAdmin,
  onClose,
  onSelectElement,
  onAddCloudPhoto,
  onRemoveCloudPhoto,
  onUpdateHiddenDefaultPhotos,
  onSaveCustomModel,
  onUpdateCustomModel,
  onDeleteCustomModel,
  onFocusElement,
  onEditElementPosition,
}: ElementDetailModalProps) {
  const [visualTab, setVisualTab] = useState<DetailVisualTab>('3d');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [live3DThumb, setLive3DThumb] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<{
    tone: 'info' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [isParsingModel, setIsParsingModel] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);
  const [isUpdatingDefaultPhotos, setIsUpdatingDefaultPhotos] = useState(false);
  const [showDefaultPhotoSettings, setShowDefaultPhotoSettings] = useState(false);
  const [showSketchUpGuide, setShowSketchUpGuide] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modelInputRef = useRef<HTMLInputElement | null>(null);

  const activeElements = useMemo(
    () => EDITABLE_ELEMENTS.filter((el) => !deletedElements.includes(el.id)),
    [deletedElements],
  );

  const currentIdx = useMemo(() => {
    if (!elementId) return -1;
    return activeElements.findIndex((el) => el.id === elementId);
  }, [activeElements, elementId]);

  const prevElement =
    currentIdx >= 0 && activeElements.length > 1
      ? activeElements[(currentIdx - 1 + activeElements.length) % activeElements.length]
      : null;
  const nextElement =
    currentIdx >= 0 && activeElements.length > 1
      ? activeElements[(currentIdx + 1) % activeElements.length]
      : null;

  useEffect(() => {
    setActiveSlideIndex(0);
    setLightboxOpen(false);
    setUploadNotice(null);
    if (!elementId) return;

    const cached = getCachedElement3DThumbnail(elementId);
    if (cached) {
      setLive3DThumb(cached);
      return;
    }

    let cancelled = false;
    setLive3DThumb(null);
    void renderElement3DThumbnail(elementId).then((url) => {
      if (!cancelled && url) setLive3DThumb(url);
    });
    return () => {
      cancelled = true;
    };
  }, [elementId]);

  const userPhotoList = elementId ? cloudPhotos[elementId] ?? [] : [];
  const defaultConceptPhotos = elementId ? getDefaultConceptPhotos(elementId) : [];
  const hiddenDefaultKeys = elementId ? hiddenDefaultPhotos[elementId] ?? [] : [];
  const visibleConceptCount = defaultConceptPhotos.filter(
    (photo) => !hiddenDefaultKeys.includes(photo.key),
  ).length;
  const isRender3DHidden = hiddenDefaultKeys.includes(RENDER_3D_PHOTO_KEY);
  const slideCount =
    userPhotoList.length + visibleConceptCount + (live3DThumb && !isRender3DHidden ? 1 : 0);

  useEffect(() => {
    if (!elementId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
          return;
        }
        onClose();
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (lightboxOpen) {
        if (slideCount > 1 && e.key === 'ArrowLeft') {
          setActiveSlideIndex((prev) => (prev - 1 + slideCount) % slideCount);
        } else if (slideCount > 1 && e.key === 'ArrowRight') {
          setActiveSlideIndex((prev) => (prev + 1) % slideCount);
        }
        return;
      }
      if (e.key === 'ArrowLeft' && prevElement) {
        onSelectElement(prevElement.id);
      } else if (e.key === 'ArrowRight' && nextElement) {
        onSelectElement(nextElement.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [elementId, lightboxOpen, slideCount, onClose, onSelectElement, prevElement, nextElement]);

  if (!elementId) return null;

  const meta = EDITABLE_ELEMENTS_BY_ID[elementId];
  const detail = ELEMENT_DETAILS[elementId];
  if (!meta || !detail) return null;
  const totalOffset = getTotalElementOffset(elementId, elementOffsets);
  const worldXZ: [number, number] = [
    meta.baseXZ[0] + totalOffset.dx,
    meta.baseXZ[1] + totalOffset.dz,
  ];
  const gpsCoord = geoTransform
    ? localXZToLatLng(worldXZ[0], worldXZ[1], geoTransform)
    : null;

  const slides: GallerySlide[] = [];
  userPhotoList.forEach((photo) => {
    slides.push({
      id: `cloud-${photo.id}`,
      src: photo.dataUrl,
      caption: photo.caption || `Foto Desain · ${meta.title}`,
      source: 'custom',
      cloudPhotoId: photo.id,
    });
  });
  defaultConceptPhotos.forEach((photo, idx) => {
    if (hiddenDefaultKeys.includes(photo.key)) return;
    slides.push({
      id: `concept-${idx}`,
      src: photo.src,
      caption: photo.caption,
      source: 'concept',
      defaultKey: photo.key,
    });
  });
  if (live3DThumb && !isRender3DHidden) {
    slides.push({
      id: 'render3d',
      src: live3DThumb,
      caption: `Render Studio Model 3D · ${meta.title}`,
      source: 'render3d',
      defaultKey: RENDER_3D_PHOTO_KEY,
    });
  }

  const allManageableDefaults: Array<{ key: string; src: string | null; label: string; isHidden: boolean }> = [
    ...defaultConceptPhotos.map((photo, idx) => ({
      key: photo.key,
      src: photo.src,
      label: photo.caption || `Foto Default ${idx + 1}`,
      isHidden: hiddenDefaultKeys.includes(photo.key),
    })),
    {
      key: RENDER_3D_PHOTO_KEY,
      src: live3DThumb,
      label: `Render Studio Model 3D · ${meta.title}`,
      isHidden: isRender3DHidden,
    },
  ];
  const hiddenCount = allManageableDefaults.filter((item) => item.isHidden).length;
  const visibleDefaultCount = allManageableDefaults.length - hiddenCount;

  const safeSlideIdx = slides.length > 0 ? Math.min(activeSlideIndex, slides.length - 1) : 0;
  const activeSlide = slides[safeSlideIdx] ?? null;

  const goPrevSlide = () => {
    if (slides.length <= 1) return;
    setActiveSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNextSlide = () => {
    if (slides.length <= 1) return;
    setActiveSlideIndex((prev) => (prev + 1) % slides.length);
  };

  const activeCustomModel = customModels[elementId] ?? null;

  const handleUploadChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) {
      e.target.value = '';
      return;
    }
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploadingPhoto(true);
    setUploadNotice(null);
    try {
      let added = 0;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFileForFirestore(file);
        const defaultName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        await onAddCloudPhoto(
          elementId,
          dataUrl,
          defaultName ? `${defaultName} · ${meta.title}` : `Foto Desain · ${meta.title}`,
        );
        added += 1;
      }
      if (added > 0) {
        setVisualTab('gallery');
        setActiveSlideIndex(0);
        setUploadNotice({
          tone: 'info',
          text: `${added} foto berhasil disimpan ke database cloud Firebase dan langsung terlihat oleh semua pengunjung publik.`,
        });
      }
    } catch (err) {
      const reason =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Gagal menyimpan foto ke Firebase. Pastikan Firestore Rules sudah terpasang dan akun Google Anda adalah admin.';
      setUploadNotice({
        tone: 'error',
        text: reason,
      });
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleModelUploadChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!isAdmin) {
      e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    const detected = detectModelFormat(file.name);
    if (detected === 'skp') {
      setShowSketchUpGuide(true);
      setUploadNotice({
        tone: 'warning',
        text: 'File .skp asli bersifat proprietary SketchUp dan tidak dapat dibaca langsung oleh browser. Ekspor dulu di SketchUp melalui File → Export → 3D Model ke format COLLADA (.dae) atau glTF (.glb), lalu unggah hasilnya di sini.',
      });
      e.target.value = '';
      return;
    }

    if (!detected) {
      setUploadNotice({
        tone: 'error',
        text: 'Format file tidak didukung. Gunakan hasil ekspor SketchUp berformat .dae (COLLADA), .glb, .gltf, .obj, atau .fbx.',
      });
      e.target.value = '';
      return;
    }

    setIsParsingModel(true);
    setUploadNotice(null);

    try {
      const buffer = await file.arrayBuffer();
      const parsed = await parseCustomModelBuffer(buffer, detected);
      const suggestedScale = suggestInitialModelScale(parsed.rawMaxDim, detected);
      disposeObject3DDeep(parsed.root);

      const now = Date.now();
      const record: CustomModelRecord = {
        id: elementId,
        fileName: file.name,
        format: detected,
        sizeBytes: file.size,
        data: buffer,
        scale: suggestedScale,
        rotationYDeg: 0,
        offsetY: 0,
        showOnMap: true,
        uploadedAt: now,
        updatedAt: now,
      };

      await onSaveCustomModel(record);
      setVisualTab('3d');
      setShowSketchUpGuide(false);
      setUploadNotice({
        tone: 'info',
        text: `Model 3D "${file.name}" berhasil dimuat (${formatFileSize(file.size)}) dan aktif di Preview 3D serta Google Maps. Sesuaikan skala satuan di bawah bila ukuran belum pas.`,
      });
    } catch (err) {
      const reason =
        err instanceof Error ? err.message : 'Pastikan file hasil ekspor 3D tidak rusak.';
      setUploadNotice({
        tone: 'error',
        text: `Gagal memuat model 3D "${file.name}": ${reason}`,
      });
    } finally {
      setIsParsingModel(false);
      e.target.value = '';
    }
  };

  const handleCaptureFrom3D = (dataUrl: string) => {
    if (!isAdmin) return;
    setIsUploadingPhoto(true);
    setUploadNotice(null);
    void onAddCloudPhoto(elementId, dataUrl, `Tangkapan 3D · ${meta.title}`)
      .then(() => {
        setVisualTab('gallery');
        setActiveSlideIndex(0);
        setUploadNotice({
          tone: 'info',
          text: 'Sudut pandang 3D disimpan permanen ke database cloud Firebase sebagai foto utama elemen ini.',
        });
      })
      .catch(() => {
        setUploadNotice({
          tone: 'error',
          text: 'Gagal menyimpan tangkapan 3D ke Firebase. Pastikan Firestore Rules sudah terpasang.',
        });
      })
      .finally(() => {
        setIsUploadingPhoto(false);
      });
  };

  const handleDeleteCloudSlide = async (cloudPhotoId: string) => {
    if (!isAdmin || isDeletingPhoto) return;
    setIsDeletingPhoto(true);
    setUploadNotice(null);
    try {
      await onRemoveCloudPhoto(elementId, cloudPhotoId);
      setActiveSlideIndex(0);
      setUploadNotice({
        tone: 'info',
        text: 'Foto berhasil dihapus dari database cloud Firebase.',
      });
    } catch {
      setUploadNotice({
        tone: 'error',
        text: 'Gagal menghapus foto dari Firebase.',
      });
    } finally {
      setIsDeletingPhoto(false);
    }
  };

  const applyDefaultPhotoKeys = async (nextKeys: string[], successText: string) => {
    if (!isAdmin || isUpdatingDefaultPhotos) return;
    setIsUpdatingDefaultPhotos(true);
    setUploadNotice(null);
    try {
      await onUpdateHiddenDefaultPhotos(elementId, nextKeys);
      setActiveSlideIndex(0);
      setUploadNotice({
        tone: 'info',
        text: successText,
      });
    } catch (err) {
      let detailReason = '';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          detailReason = parsed.error ?? err.message;
        } catch {
          detailReason = err.message;
        }
      }
      setUploadNotice({
        tone: 'error',
        text: `Gagal menyimpan pengaturan foto default ke Firebase${
          detailReason ? ` (${detailReason})` : ''
        }. Pastikan isi firestore.rules terbaru (termasuk elementSettings) sudah dipublikasikan di tab Security.`,
      });
    } finally {
      setIsUpdatingDefaultPhotos(false);
    }
  };

  const handleHideDefaultSlide = async (defaultKey: string) => {
    const nextKeys = Array.from(new Set([...hiddenDefaultKeys, defaultKey]));
    await applyDefaultPhotoKeys(
      nextKeys,
      'Foto default berhasil dihapus dari tampilan publik. Anda dapat memulihkannya kapan saja di Pengaturan Foto Default.',
    );
  };

  const handleRestoreDefaultKey = async (defaultKey: string) => {
    const nextKeys = hiddenDefaultKeys.filter((k) => k !== defaultKey);
    await applyDefaultPhotoKeys(nextKeys, 'Foto default berhasil ditampilkan kembali.');
  };

  const handleHideAllDefaults = async () => {
    const allKeys = allManageableDefaults.map((item) => item.key);
    await applyDefaultPhotoKeys(
      allKeys,
      'Semua foto default elemen ini berhasil dihapus dari tampilan publik.',
    );
  };

  const handleRestoreAllDefaults = async () => {
    await applyDefaultPhotoKeys([], 'Semua foto default elemen ini berhasil dipulihkan.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Elemen ${meta.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040912]/85 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0A1322] text-slate-100 shadow-2xl">
        {/* Header Halaman Detail */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-[#F5C400]">
              <span className="font-semibold">{meta.zone}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="font-mono-num font-semibold">{meta.code}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-slate-300 truncate">MTQ ke-45 Provinsi Riau 2027</span>
            </div>
            <h2
              className="font-display mt-1 text-lg font-bold tracking-tight text-white sm:text-xl"
              style={{ textWrap: 'balance' }}
            >
              {meta.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {prevElement && nextElement && (
              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B1E3D] p-1">
                <button
                  type="button"
                  onClick={() => onSelectElement(prevElement.id)}
                  title={`Sebelumnya: ${prevElement.title}`}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{prevElement.code}</span>
                </button>
                <span className="font-mono-num px-1.5 text-[11px] text-slate-400">
                  {currentIdx + 1}/{activeElements.length}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectElement(nextElement.id)}
                  title={`Berikutnya: ${nextElement.title}`}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <span className="hidden sm:inline">{nextElement.code}</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup halaman detail"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Konten Utama 2 Kolom */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Kolom Kiri: Preview Desain 3D Interaktif & Galeri Foto */}
          <div className="flex flex-col border-b border-white/10 p-5 sm:p-6 lg:col-span-7 lg:border-r lg:border-b-0">
            {/* Switch Mode Visual + Unggah Model 3D SketchUp & Foto Desain */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B1E3D] p-1">
                <button
                  type="button"
                  onClick={() => setVisualTab('3d')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    visualTab === '3d'
                      ? 'bg-[#0D5EA6] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>Preview Desain 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisualTab('gallery')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    visualTab === 'gallery'
                      ? 'bg-[#0D5EA6] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Foto Desain ({slides.length})</span>
                </button>
              </div>

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={modelInputRef}
                    type="file"
                    accept=".glb,.gltf,.dae,.obj,.fbx,.skp"
                    onChange={handleModelUploadChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isParsingModel}
                    onClick={() => modelInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C400]/60 bg-[#F5C400]/15 px-3 py-1.5 text-xs font-semibold text-[#FFE27A] hover:bg-[#F5C400] hover:text-[#07152B] whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <FileBox className="h-3.5 w-3.5" />
                    <span>
                      {isParsingModel
                        ? 'Memuat Model 3D...'
                        : activeCustomModel
                          ? 'Ganti Model 3D'
                          : 'Unggah Model 3D'}
                    </span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isUploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B1E3D] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#7DD3FC]" />
                    <span>{isUploadingPhoto ? 'Mengunggah...' : 'Unggah Foto'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Panduan Ekspor SketchUp (Hanya tampil pada Mode Admin) */}
            {isAdmin && (
              <div className="mb-3">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>
                    Mendukung hasil ekspor SketchUp: <span className="font-mono-num text-slate-200">.dae · .glb · .gltf · .obj · .fbx</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSketchUpGuide((v) => !v)}
                    className="inline-flex items-center gap-1 text-[#7DD3FC] hover:text-white whitespace-nowrap cursor-pointer"
                  >
                    <HelpCircle className="h-3 w-3" />
                    <span>Cara Ekspor SketchUp</span>
                    {showSketchUpGuide ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>

                {showSketchUpGuide && (
                  <div className="mt-2 rounded-lg border border-[#26A6E8]/30 bg-[#0B1E3D]/90 p-3 text-xs text-slate-200 space-y-1.5">
                    <div className="font-semibold text-[#F5C400]">
                      2 Langkah Ekspor dari SketchUp ke Peta &amp; Preview 3D
                    </div>
                    <ol className="list-decimal pl-4 space-y-1 text-[11px] leading-relaxed text-slate-300">
                      <li>
                        Di SketchUp, buka menu <span className="font-semibold text-white">File → Export → 3D Model</span>.
                      </li>
                      <li>
                        Pilih <span className="font-semibold text-white">COLLADA File (*.dae)</span> (tersedia bawaan di semua versi SketchUp) atau <span className="font-semibold text-white">glTF Binary (*.glb)</span> (disarankan bila tekstur ingin menyatu dalam 1 file), lalu klik <span className="font-semibold text-[#FFE27A]">Unggah Model 3D</span> di atas.
                      </li>
                    </ol>
                    <p className="text-[11px] text-slate-400">
                      Catatan: File <span className="font-mono-num text-slate-300">.skp</span> mentah bersifat tertutup (proprietary) sehingga browser tidak dapat membacanya secara langsung tanpa diekspor ke format 3D standar.
                    </p>
                  </div>
                )}
              </div>
            )}

            {isAdmin && uploadNotice && (
              <div
                className={`mb-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                  uploadNotice.tone === 'warning'
                    ? 'border-[#F5C400]/55 bg-[#78350F]/35 text-[#FEF08A]'
                    : uploadNotice.tone === 'error'
                      ? 'border-red-400/50 bg-red-950/45 text-red-200'
                      : 'border-[#26A6E8]/40 bg-[#0D5EA6]/25 text-slate-100'
                }`}
              >
                {uploadNotice.tone !== 'info' && (
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>{uploadNotice.text}</span>
              </div>
            )}

            {/* Area Viewport 3D atau Galeri Foto */}
            {visualTab === '3d' ? (
              <div className="flex flex-1 flex-col gap-3">
                <div className="h-[320px] w-full sm:h-[380px] lg:flex-1 lg:min-h-[340px]">
                  <Element3DPreview
                    elementId={elementId}
                    initialLighting={lightingMode}
                    customModel={activeCustomModel}
                    onCapturePhoto={isAdmin ? handleCaptureFrom3D : undefined}
                  />
                </div>

                {/* Panel Pengaturan Model 3D SketchUp Unggahan (Khusus Mode Admin) */}
                {isAdmin && activeCustomModel && (
                  <div className="rounded-xl border border-[#26A6E8]/35 bg-[#0B1E3D]/85 p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-white">
                          {activeCustomModel.fileName}
                        </div>
                        <div className="font-mono-num text-[11px] text-slate-400">
                          {activeCustomModel.format.toUpperCase()} · {formatFileSize(activeCustomModel.sizeBytes)} · Tersimpan di browser
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateCustomModel(elementId, {
                              showOnMap: !activeCustomModel.showOnMap,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            activeCustomModel.showOnMap
                              ? 'border-[#26A6E8] bg-[#0D5EA6] text-white'
                              : 'border-white/15 bg-[#07152B] text-slate-300 hover:text-white'
                          }`}
                        >
                          {activeCustomModel.showOnMap ? (
                            <Eye className="h-3.5 w-3.5 text-[#F5C400]" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {activeCustomModel.showOnMap
                              ? 'Aktif di Peta 3D'
                              : 'Hanya di Preview'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            void onDeleteCustomModel(elementId);
                            setUploadNotice({
                              tone: 'info',
                              text: 'Model bawaan masterplan dikembalikan untuk elemen ini.',
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-red-400/35 bg-red-950/50 px-2.5 py-1 text-[11px] font-medium text-red-200 hover:bg-red-900/70 whitespace-nowrap transition-colors cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Model Bawaan</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {/* Skala Satuan */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">Skala Satuan</span>
                          <input
                            type="number"
                            step="any"
                            min={0.0001}
                            max={100}
                            value={activeCustomModel.scale}
                            onChange={(e) => {
                              const parsedVal = Number(e.target.value);
                              if (Number.isFinite(parsedVal) && parsedVal > 0) {
                                void onUpdateCustomModel(elementId, { scale: parsedVal });
                              }
                            }}
                            aria-label="Faktor skala model 3D"
                            className="font-mono-num w-20 rounded border border-white/15 bg-[#07152B] px-1.5 py-0.5 text-right text-[11px] font-semibold text-[#F5C400] focus:border-[#26A6E8] focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {(
                            [
                              [1, '1× m'],
                              [0.01, 'cm'],
                              [0.001, 'mm'],
                              [0.0254, 'inci'],
                            ] as const
                          ).map(([val, label]) => {
                            const active = Math.abs(activeCustomModel.scale - val) < 0.0002;
                            return (
                              <button
                                key={label}
                                type="button"
                                onClick={() => void onUpdateCustomModel(elementId, { scale: val })}
                                className={`rounded border py-1 text-[10px] font-medium whitespace-nowrap cursor-pointer ${
                                  active
                                    ? 'border-[#F5C400] bg-[#0D5EA6] text-white'
                                    : 'border-white/10 bg-[#07152B] text-slate-300 hover:border-white/30 hover:text-white'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Rotasi Y */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">Rotasi Y</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-num font-semibold text-[#F5C400]">
                              {activeCustomModel.rotationYDeg >= 0 ? '+' : ''}
                              {Math.round(activeCustomModel.rotationYDeg)}°
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const nextRot =
                                  ((activeCustomModel.rotationYDeg + 90 + 180) % 360) - 180;
                                void onUpdateCustomModel(elementId, { rotationYDeg: nextRot });
                              }}
                              title="Putar +90°"
                              className="inline-flex items-center gap-0.5 rounded border border-white/15 bg-[#07152B] px-1.5 py-0.5 text-[10px] text-slate-200 hover:bg-white/10 cursor-pointer"
                            >
                              <RotateCw className="h-2.5 w-2.5" />
                              <span>90°</span>
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={activeCustomModel.rotationYDeg}
                          onChange={(e) =>
                            void onUpdateCustomModel(elementId, {
                              rotationYDeg: Number(e.target.value),
                            })
                          }
                          aria-label="Rotasi Y model 3D"
                          className="h-1.5 w-full accent-[#F5C400] cursor-pointer"
                        />
                      </div>

                      {/* Elevasi Y */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">Elevasi Y</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-num font-semibold text-[#F5C400]">
                              {activeCustomModel.offsetY >= 0 ? '+' : ''}
                              {activeCustomModel.offsetY.toFixed(1)} m
                            </span>
                            {Math.abs(activeCustomModel.offsetY) > 0.01 && (
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateCustomModel(elementId, { offsetY: 0 })
                                }
                                className="rounded border border-white/15 bg-[#07152B] px-1.5 py-0.5 text-[10px] text-slate-200 hover:bg-white/10 cursor-pointer"
                              >
                                0 m
                              </button>
                            )}
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-2}
                          max={6}
                          step={0.1}
                          value={activeCustomModel.offsetY}
                          onChange={(e) =>
                            void onUpdateCustomModel(elementId, {
                              offsetY: Number(e.target.value),
                            })
                          }
                          aria-label="Elevasi Y model 3D"
                          className="h-1.5 w-full accent-[#F5C400] cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-1 flex-col gap-3">
                <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#26A6E8]/25 bg-[#0B1E3D]">
                  {activeSlide ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        aria-label={`Lihat foto penuh: ${activeSlide.caption}`}
                        className="block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#F5C400]"
                      >
                        <img
                          src={activeSlide.src}
                          alt={activeSlide.caption}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]"
                        />
                      </button>

                      {/* Indikator jumlah slide & tombol Lihat Penuh */}
                      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                        {slides.length > 1 ? (
                          <span className="font-mono-num rounded-md bg-[#061124]/80 px-2 py-1 text-[11px] font-medium text-slate-100 backdrop-blur-sm">
                            {safeSlideIdx + 1} / {slides.length}
                          </span>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLightboxOpen(true);
                          }}
                          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#061124]/80 px-2.5 py-1 text-[11px] font-medium text-slate-100 backdrop-blur-sm transition-colors hover:border-[#F5C400]/60 hover:bg-[#0B1E3D] hover:text-white cursor-pointer"
                        >
                          <Maximize2 className="h-3.5 w-3.5 text-[#F5C400]" />
                          <span>Lihat Penuh</span>
                        </button>
                      </div>

                      {/* Tombol Sebelumnya / Berikutnya di dalam bingkai foto */}
                      {slides.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              goPrevSlide();
                            }}
                            aria-label="Foto sebelumnya"
                            className="absolute top-1/2 left-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#061124]/75 text-white backdrop-blur-sm transition-colors hover:border-[#F5C400]/60 hover:bg-[#0D5EA6] cursor-pointer"
                          >
                            <ChevronLeft className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              goNextSlide();
                            }}
                            aria-label="Foto berikutnya"
                            className="absolute top-1/2 right-2.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#061124]/75 text-white backdrop-blur-sm transition-colors hover:border-[#F5C400]/60 hover:bg-[#0D5EA6] cursor-pointer"
                          >
                            <ChevronRight className="h-5 w-5" />
                          </button>
                        </>
                      )}

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#061124]/92 via-[#061124]/50 to-transparent px-4 pt-10 pb-3">
                        <div className="flex items-end justify-between gap-3">
                          <p className="text-xs text-slate-100">{activeSlide.caption}</p>
                          {isAdmin &&
                            activeSlide.source === 'custom' &&
                            Boolean(activeSlide.cloudPhotoId) && (
                              <button
                                type="button"
                                disabled={isDeletingPhoto}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleDeleteCloudSlide(activeSlide.cloudPhotoId!);
                                }}
                                className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-red-400/40 bg-red-950/80 px-2 py-1 text-[11px] font-medium text-red-200 hover:bg-red-900 whitespace-nowrap disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>{isDeletingPhoto ? 'Menghapus...' : 'Hapus Foto'}</span>
                              </button>
                            )}
                          {isAdmin &&
                            activeSlide.source !== 'custom' &&
                            Boolean(activeSlide.defaultKey) && (
                              <button
                                type="button"
                                disabled={isUpdatingDefaultPhotos}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleHideDefaultSlide(activeSlide.defaultKey!);
                                }}
                                className="pointer-events-auto inline-flex items-center gap-1 rounded-md border border-red-400/40 bg-red-950/80 px-2 py-1 text-[11px] font-medium text-red-200 hover:bg-red-900 whitespace-nowrap disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>
                                  {isUpdatingDefaultPhotos ? 'Menyimpan...' : 'Hapus Foto Default'}
                                </span>
                              </button>
                            )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-xs text-slate-300">
                      <ImageIcon className="mb-2 h-6 w-6 text-slate-500" />
                      <span>
                        {hiddenCount > 0 && userPhotoList.length === 0
                          ? 'Semua foto default disembunyikan. Unggah foto baru atau pulihkan melalui Pengaturan Foto Default.'
                          : 'Belum ada foto desain untuk elemen ini.'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Strip Thumbnail Foto */}
                {slides.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {slides.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setActiveSlideIndex(idx)}
                        className={`relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                          idx === safeSlideIdx
                            ? 'border-[#F5C400] ring-1 ring-[#F5C400]'
                            : 'border-white/15 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={slide.src}
                          alt={slide.caption}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Pengaturan Foto Default (Khusus Admin) */}
                {isAdmin && (
                  <div className="rounded-xl border border-white/12 bg-[#0B1E3D]/70 px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowDefaultPhotoSettings((v) => !v)}
                        className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
                      >
                        <Settings2 className="h-3.5 w-3.5 text-[#F5C400]" />
                        <span>Pengaturan Foto Default</span>
                        <span className="font-mono-num text-[11px] text-slate-400">
                          ({visibleDefaultCount} aktif{hiddenCount > 0 ? ` · ${hiddenCount} dihapus` : ''})
                        </span>
                        {showDefaultPhotoSettings ? (
                          <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                        )}
                      </button>

                      <div className="flex items-center gap-1.5">
                        {visibleDefaultCount > 0 && (
                          <button
                            type="button"
                            disabled={isUpdatingDefaultPhotos}
                            onClick={() => void handleHideAllDefaults()}
                            className="inline-flex items-center gap-1 rounded-md border border-red-400/35 bg-red-950/60 px-2.5 py-1 text-[11px] font-medium text-red-200 hover:bg-red-900/80 whitespace-nowrap disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Hapus Semua Default</span>
                          </button>
                        )}
                        {hiddenCount > 0 && (
                          <button
                            type="button"
                            disabled={isUpdatingDefaultPhotos}
                            onClick={() => void handleRestoreAllDefaults()}
                            className="inline-flex items-center gap-1 rounded-md border border-[#26A6E8]/40 bg-[#0D5EA6]/35 px-2.5 py-1 text-[11px] font-medium text-[#BAE6FD] hover:bg-[#0D5EA6]/60 whitespace-nowrap disabled:opacity-50 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Pulihkan Semua</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {showDefaultPhotoSettings && (
                      <div className="mt-3 space-y-2 border-t border-white/10 pt-2.5">
                        {allManageableDefaults.map((item) => (
                          <div
                            key={item.key}
                            className="flex items-center justify-between gap-3 rounded-lg border border-white/8 bg-[#07152B]/80 px-2.5 py-2"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              {item.src ? (
                                <img
                                  src={item.src}
                                  alt={item.label}
                                  referrerPolicy="no-referrer"
                                  className={`h-9 w-14 shrink-0 rounded object-cover ${
                                    item.isHidden ? 'opacity-35 grayscale' : ''
                                  }`}
                                />
                              ) : (
                                <div className="flex h-9 w-14 shrink-0 items-center justify-center rounded bg-[#0B1E3D] text-[10px] text-slate-400">
                                  3D
                                </div>
                              )}
                              <div className="min-w-0">
                                <p
                                  className={`truncate text-xs ${
                                    item.isHidden ? 'text-slate-400 line-through' : 'text-slate-200'
                                  }`}
                                >
                                  {item.label}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {item.isHidden ? 'Disembunyikan dari publik' : 'Tampil di galeri & hover'}
                                </p>
                              </div>
                            </div>

                            {item.isHidden ? (
                              <button
                                type="button"
                                disabled={isUpdatingDefaultPhotos}
                                onClick={() => void handleRestoreDefaultKey(item.key)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#26A6E8]/40 bg-[#0D5EA6]/35 px-2 py-1 text-[11px] font-medium text-[#BAE6FD] hover:bg-[#0D5EA6]/60 disabled:opacity-50 cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Pulihkan</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isUpdatingDefaultPhotos}
                                onClick={() => void handleHideDefaultSlide(item.key)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-red-400/35 bg-red-950/60 px-2 py-1 text-[11px] font-medium text-red-200 hover:bg-red-900/80 disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Hapus</span>
                              </button>
                            )}
                          </div>
                        ))}
                        <p className="text-[10px] leading-relaxed text-slate-400">
                          Perubahan disimpan ke cloud Firebase sehingga semua pengunjung publik mengikuti pengaturan terbaru.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-slate-400">
                  Foto pertama pada daftar galeri otomatis tampil saat kursor diarahkan ke posisi elemen di peta maupun tampilan 3D.
                </p>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Informasi Arsitektur, Spesifikasi & Aksi */}
          <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5">
            <div className="space-y-5">
              <div>
                <p className="text-sm font-medium text-[#7DD3FC]">{detail.subtitle}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  {detail.description}
                </p>
              </div>

              {/* Spesifikasi & Georeferensi (Unboxed Hairline Grid) */}
              <div className="border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold text-slate-400">
                  Spesifikasi &amp; Koordinat
                </h3>
                <dl className="mt-3 grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
                  {detail.specs.map((spec) => (
                    <div key={spec.label} className="border-b border-white/8 pb-2">
                      <dt className="text-[11px] text-slate-400">{spec.label}</dt>
                      <dd className="font-mono-num mt-0.5 text-xs font-medium text-white">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                  {gpsCoord && (
                    <div className="border-b border-white/8 pb-2 sm:col-span-2">
                      <dt className="flex items-center gap-1 text-[11px] text-slate-400">
                        <MapPin className="h-3 w-3 text-[#F5C400]" />
                        <span>Koordinat Peta &amp; Orientasi</span>
                      </dt>
                      <dd className="font-mono-num mt-0.5 text-xs font-medium text-white">
                        {gpsCoord.lat.toFixed(6)}, {gpsCoord.lng.toFixed(6)}{' '}
                        <span className="text-slate-500">·</span>{' '}
                        <span className="text-[#F5C400]">
                          Rotasi {totalOffset.rotDeg >= 0 ? '+' : ''}
                          {Math.round(totalOffset.rotDeg)}°
                        </span>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Fitur Utama */}
              <div className="border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                  Keunggulan Desain
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-200">
                  {detail.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono-num text-[#F5C400] shrink-0">0{idx + 1}.</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Material & Tata Cahaya (Unboxed Metadata) */}
              <div className="border-t border-white/10 pt-4">
                <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                  Material & Tata Cahaya
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  {detail.materials.join('  ·  ')}
                </p>
              </div>
            </div>

            {/* Aksi Footer */}
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  onFocusElement(elementId);
                  onClose();
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0D5EA6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1572C2] whitespace-nowrap transition-colors cursor-pointer"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Fokus di Peta 3D</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onEditElementPosition(elementId);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#0B1E3D] px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Move className="h-3.5 w-3.5 text-[#F5C400]" />
                  <span>Koreksi Posisi</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mode Lihat Foto Penuh (Lightbox) — klik foto untuk langsung ke foto berikutnya */}
      {lightboxOpen && activeSlide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Tampilan penuh: ${activeSlide.caption}`}
          className="fixed inset-0 z-[60] flex flex-col bg-[#03070F]/96 p-4 backdrop-blur-sm sm:p-6"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Baris Atas Lightbox */}
          <div
            className="flex items-center justify-between gap-4 pb-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-[#F5C400]">
                  {meta.zone} · {meta.code}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-slate-200">
                  {safeSlideIdx + 1} / {slides.length}
                </span>
              </div>
              <p className="mt-0.5 truncate text-sm font-medium text-white">
                {activeSlide.caption}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Tutup tampilan foto penuh"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-slate-200 transition-colors hover:bg-white/18 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Area Foto Penuh */}
          <div className="relative flex min-h-0 flex-1 items-center justify-center">
            {slides.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrevSlide();
                }}
                aria-label="Foto sebelumnya"
                className="absolute left-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0A1322]/85 text-white transition-colors hover:border-[#F5C400]/60 hover:bg-[#0D5EA6] cursor-pointer sm:left-4"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            <img
              src={activeSlide.src}
              alt={activeSlide.caption}
              referrerPolicy="no-referrer"
              onClick={(e) => {
                e.stopPropagation();
                if (slides.length > 1) {
                  goNextSlide();
                }
              }}
              title={
                slides.length > 1
                  ? 'Klik foto untuk lanjut ke foto berikutnya'
                  : activeSlide.caption
              }
              className={`max-h-[76vh] max-w-[92vw] rounded-xl object-contain shadow-2xl select-none ${
                slides.length > 1 ? 'cursor-pointer' : ''
              }`}
            />

            {slides.length > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNextSlide();
                }}
                aria-label="Foto berikutnya"
                className="absolute right-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#0A1322]/85 text-white transition-colors hover:border-[#F5C400]/60 hover:bg-[#0D5EA6] cursor-pointer sm:right-4"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
          </div>

          {/* Strip Thumbnail Bawah + Petunjuk Singkat */}
          <div
            className="mt-3 flex flex-col items-center gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {slides.length > 1 && (
              <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                {slides.map((slide, idx) => (
                  <button
                    key={`lb-${slide.id}`}
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className={`relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                      idx === safeSlideIdx
                        ? 'border-[#F5C400] ring-1 ring-[#F5C400]'
                        : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={slide.src}
                      alt={slide.caption}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
            <p className="text-[11px] text-slate-400">
              {slides.length > 1
                ? 'Klik foto atau tekan panah kiri/kanan untuk berpindah · Tekan Esc untuk menutup'
                : 'Klik area gelap atau tekan Esc untuk menutup'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
