import {
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Info,
  LayoutGrid,
  Moon,
  RotateCw,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CAMERA_PRESETS,
  CameraPreset,
  CameraPresetId,
  LIGHTING_LABELS,
  LightingMode,
} from '../config/masterplanData';
import { EDITABLE_ELEMENTS, EditableElementId } from '../utils/georeference';
import { HoveredElementState } from './HoverPhotoPreview';

const PRESET_TO_DETAIL_ELEMENT: Partial<Record<CameraPresetId, EditableElementId>> = {
  astaka: 'astaka',
  main_gate: 'main_gate',
  koridor_7: 'koridor_7_kiri',
  fotobooth: 'fotobooth',
  tiang_bendera: 'tiang_bendera',
  booth_kabkota: 'paviliun_kabkota',
  bazar_umkm: 'bazar_umkm',
  simpul_cahaya: 'simpul_cahaya',
};

interface ControlDockProps {
  activePreset: CameraPresetId;
  lightingMode: LightingMode;
  orbitMode: boolean;
  autoRotate: boolean;
  showInfoCard: boolean;
  dockCollapsed: boolean;
  deletedElements: EditableElementId[];
  isAdmin: boolean;
  onSelectPreset: (id: CameraPresetId) => void;
  onSelectLighting: (mode: LightingMode) => void;
  onToggleOrbitMode: () => void;
  onToggleAutoRotate: () => void;
  onToggleInfoCard: () => void;
  onToggleDockCollapsed: () => void;
  onHoverElement?: (hovered: HoveredElementState | null) => void;
  onOpenElementDetail?: (id: EditableElementId) => void;
}

export function ControlDock({
  activePreset,
  lightingMode,
  orbitMode,
  autoRotate,
  showInfoCard,
  dockCollapsed,
  deletedElements,
  isAdmin,
  onSelectPreset,
  onSelectLighting,
  onToggleAutoRotate,
  onToggleInfoCard,
  onToggleDockCollapsed,
  onHoverElement,
  onOpenElementDetail,
}: ControlDockProps) {
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const directoryRef = useRef<HTMLDivElement | null>(null);
  const presetScrollRef = useRef<HTMLDivElement | null>(null);
  const activePresetBtnRef = useRef<HTMLButtonElement | null>(null);

  const updateScrollIndicators = useCallback(() => {
    const el = presetScrollRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(maxScroll - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    if (dockCollapsed) return;
    updateScrollIndicators();
    const el = presetScrollRef.current;
    if (!el) return;
    const onScroll = () => updateScrollIndicators();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScrollIndicators);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateScrollIndicators);
    };
  }, [dockCollapsed, updateScrollIndicators]);

  useEffect(() => {
    if (dockCollapsed) return;
    const el = presetScrollRef.current;
    const btn = activePresetBtnRef.current;
    if (el && btn && el.scrollWidth > el.clientWidth + 4) {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activePreset, dockCollapsed]);

  const scrollPresetsBy = (delta: number) => {
    presetScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const currentPreset: CameraPreset =
    CAMERA_PRESETS.find((p) => p.id === activePreset) ?? CAMERA_PRESETS[0];
  const currentDetailElementId: EditableElementId =
    PRESET_TO_DETAIL_ELEMENT[activePreset] ?? 'astaka';

  const groupedElements = useMemo(() => {
    const deletedSet = new Set(deletedElements);
    const active = EDITABLE_ELEMENTS.filter((el) => !deletedSet.has(el.id));
    const groups = new Map<string, typeof active>();
    for (const el of active) {
      const list = groups.get(el.zone) ?? [];
      list.push(el);
      groups.set(el.zone, list);
    }
    return Array.from(groups.entries());
  }, [deletedElements]);

  useEffect(() => {
    if (!directoryOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (directoryRef.current && !directoryRef.current.contains(e.target as Node)) {
        setDirectoryOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDirectoryOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [directoryOpen]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-3.5 sm:px-4 sm:pb-4">
      {/* Popover Daftar Semua Elemen Kawasan (1-Klik ke Detail 3D / Fokus Kamera) */}
      {directoryOpen && !dockCollapsed && (
        <section
          ref={directoryRef}
          aria-label="Daftar Elemen Masterplan"
          className="pointer-events-auto mb-2.5 flex max-h-[52vh] w-full max-w-[920px] flex-col overflow-hidden rounded-xl border border-white/12 bg-[#0A1322]/96 text-slate-100 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                Daftar Elemen Kawasan
              </h2>
              <p className="text-[11px] text-slate-400">
                {isAdmin
                  ? 'Pilih elemen untuk membuka halaman detail, preview 3D, atau mengunggah model SketchUp.'
                  : 'Pilih elemen untuk membuka halaman detail arsitektur dan preview desain 3D interaktif.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDirectoryOpen(false)}
              aria-label="Tutup daftar elemen"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-4">
            {groupedElements.map(([zoneName, items]) => (
              <div key={zoneName} className="space-y-1.5">
                <div className="border-b border-white/10 pb-1.5 text-[11px] font-semibold text-[#F5C400]">
                  {zoneName}
                </div>
                <div className="space-y-1">
                  {items.map((el) => (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => {
                        setDirectoryOpen(false);
                        onHoverElement?.(null);
                        onSelectPreset(el.presetId);
                        onOpenElementDetail?.(el.id);
                      }}
                      className="group flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8 cursor-pointer"
                    >
                      <span className="font-mono-num mt-0.5 shrink-0 text-[10px] font-semibold text-[#7DD3FC]">
                        {el.code}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium text-slate-100 group-hover:text-white">
                          {el.title}
                        </span>
                        <span className="block truncate text-[10px] text-slate-400">
                          {el.dimensions}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Kartu Ringkasan Spesifikasi Zona */}
      {showInfoCard && !dockCollapsed && (
        <section
          aria-label="Informasi Spesifikasi dan Dimensi Zona"
          className="pointer-events-auto mb-2.5 w-full max-w-[920px] rounded-xl border border-white/12 bg-[#0A1322]/96 p-4 text-slate-100 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-medium text-[#F5C400]">{currentPreset.zone}</span>
                <span aria-hidden="true">·</span>
                <span>{LIGHTING_LABELS[lightingMode].label}</span>
              </div>
              <h2 className="font-display mt-0.5 text-base font-semibold text-white sm:text-lg">
                {currentPreset.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">{currentPreset.subtitle}</p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenElementDetail?.(currentDetailElementId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D5EA6] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1572C2] whitespace-nowrap cursor-pointer"
              >
                <Box className="h-3.5 w-3.5 text-[#F5C400]" />
                <span>Buka Detail 3D</span>
              </button>
              <button
                type="button"
                onClick={onToggleInfoCard}
                aria-label="Tutup kartu spesifikasi"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-5 md:grid-cols-12">
            <dl className="grid grid-cols-2 gap-x-5 gap-y-3 md:col-span-7">
              {currentPreset.specs.map((spec) => (
                <div key={spec.label} className="border-b border-white/8 pb-2">
                  <dt className="text-[11px] text-slate-400">{spec.label}</dt>
                  <dd className="font-mono-num mt-0.5 text-xs font-medium text-white">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="md:col-span-5 md:border-l md:border-white/10 md:pl-5">
              <div className="text-xs font-medium text-[#7DD3FC]">Catatan Arsitektur</div>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
                {currentPreset.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#F5C400]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Tombol Buka / Sembunyikan Panel Navigasi */}
      <button
        type="button"
        onClick={onToggleDockCollapsed}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0A1322]/92 px-3 py-1 text-[11px] font-medium text-slate-300 shadow-lg transition-colors hover:border-white/25 hover:text-white cursor-pointer"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-[#F5C400]" />
            <span>Tampilkan Navigasi</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            <span>Sembunyikan</span>
          </>
        )}
      </button>

      {/* Panel Navigasi Bawah Terpadu */}
      {!dockCollapsed && (
        <nav
          aria-label="Navigasi Kamera dan Pencahayaan"
          className="pointer-events-auto w-full max-w-[920px] rounded-xl border border-white/12 bg-[#0A1322]/94 shadow-2xl"
        >
          {/* Baris 1: Pencahayaan + Aksi Utama */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
            {/* Switch Pencahayaan */}
            <div
              role="group"
              aria-label="Suasana Pencahayaan"
              className="flex items-center gap-0.5 rounded-lg bg-[#050B14] p-0.5"
            >
              {(
                [
                  ['senja', 'Senja', Sunset],
                  ['siang', 'Siang', Sun],
                  ['malam', 'Malam', Moon],
                ] as const
              ).map(([mode, label, Icon]) => {
                const active = lightingMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSelectLighting(mode)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0D5EA6] text-white'
                        : 'text-slate-400 hover:bg-white/6 hover:text-slate-100'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        active ? 'text-[#F5C400]' : 'text-slate-400'
                      }`}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Petunjuk Interaksi Ringkas (hanya di layar lebar) */}
            <div className="hidden items-center gap-1.5 text-[11px] text-slate-400 xl:flex">
              <Compass className="h-3.5 w-3.5 text-slate-500" />
              <span>
                {orbitMode
                  ? 'Seret untuk orbit 360° · Klik elemen untuk detail'
                  : 'Seret untuk geser peta · Klik kanan untuk orbit 3D'}
              </span>
            </div>

            {/* Kontrol Sekunder & CTA Utama */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleAutoRotate}
                title="Putar kamera 360° otomatis mengelilingi kawasan"
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  autoRotate
                    ? 'bg-[#F5C400]/18 text-[#FFE27A]'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                <span>Auto-Putar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDirectoryOpen((v) => !v);
                  if (showInfoCard) onToggleInfoCard();
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  directoryOpen
                    ? 'bg-white/14 text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Daftar Elemen</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (directoryOpen) setDirectoryOpen(false);
                  onToggleInfoCard();
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  showInfoCard
                    ? 'bg-white/14 text-white'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <Info className="h-3.5 w-3.5" />
                <span>Info Zona</span>
              </button>

              <span aria-hidden="true" className="mx-0.5 hidden h-4 w-px bg-white/12 sm:block" />

              <button
                type="button"
                onClick={() => onOpenElementDetail?.(currentDetailElementId)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C400] px-3.5 py-1.5 text-xs font-semibold text-[#071324] whitespace-nowrap transition-colors hover:bg-[#FFD633] cursor-pointer"
              >
                <Box className="h-3.5 w-3.5" />
                <span>Detail &amp; 3D</span>
              </button>
            </div>
          </div>

          {/* Baris 2: Preset Fokus Kamera Kawasan */}
          <div className="relative px-2 py-2">
            {canScrollLeft && (
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center rounded-bl-xl bg-gradient-to-r from-[#0A1322] via-[#0A1322]/90 to-transparent pr-5 pl-1.5">
                <button
                  type="button"
                  onClick={() => scrollPresetsBy(-220)}
                  aria-label="Geser preset ke kiri"
                  className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-[#0D1C33] text-slate-200 shadow-md transition-colors hover:border-[#F5C400]/50 hover:bg-[#0D5EA6] hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            )}

            <div
              ref={presetScrollRef}
              className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:justify-between"
            >
              {CAMERA_PRESETS.map((preset) => {
                const isActive = preset.id === activePreset;
                return (
                  <button
                    key={preset.id}
                    ref={isActive ? activePresetBtnRef : undefined}
                    type="button"
                    title={preset.label}
                    aria-pressed={isActive}
                    onClick={() => {
                      onHoverElement?.(null);
                      onSelectPreset(preset.id);
                    }}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#0D5EA6] text-white shadow-sm'
                        : 'text-slate-300 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>

            {canScrollRight && (
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center rounded-br-xl bg-gradient-to-l from-[#0A1322] via-[#0A1322]/90 to-transparent pr-1.5 pl-5">
                <button
                  type="button"
                  onClick={() => scrollPresetsBy(220)}
                  aria-label="Geser preset ke kanan"
                  className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-[#0D1C33] text-slate-200 shadow-md transition-colors hover:border-[#F5C400]/50 hover:bg-[#0D5EA6] hover:text-white cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
