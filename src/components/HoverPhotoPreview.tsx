import { memo, useEffect, useRef, useState } from 'react';
import { ELEMENT_DETAILS } from '../config/elementDetails';
import {
  getCachedElement3DThumbnail,
  renderElement3DThumbnail,
} from '../scene/elementPreviewStudio';
import {
  CloudPhotosByElement,
  getDefaultConceptPhotos,
  HiddenDefaultPhotosByElement,
  RENDER_3D_PHOTO_KEY,
} from '../utils/cloudPhotoStore';
import { EDITABLE_ELEMENTS_BY_ID, EditableElementId } from '../utils/georeference';

export interface HoveredElementState {
  id: EditableElementId;
  x: number;
  y: number;
}

interface HoverPhotoPreviewProps {
  hovered: HoveredElementState | null;
  cloudPhotos: CloudPhotosByElement;
  hiddenDefaultPhotos: HiddenDefaultPhotosByElement;
}

const CARD_WIDTH = 288;
const CARD_HEIGHT = 236;
const CURSOR_OFFSET_X = 20;
const CURSOR_OFFSET_Y = 18;
const VIEWPORT_MARGIN = 14;

function computeCardPosition(clientX: number, clientY: number): { left: number; top: number } {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;

  let left = clientX + CURSOR_OFFSET_X;
  if (left + CARD_WIDTH + VIEWPORT_MARGIN > vw) {
    left = clientX - CARD_WIDTH - CURSOR_OFFSET_X;
  }
  left = Math.max(VIEWPORT_MARGIN, Math.min(vw - CARD_WIDTH - VIEWPORT_MARGIN, left));

  let top = clientY - CARD_HEIGHT * 0.42;
  if (top + CARD_HEIGHT + VIEWPORT_MARGIN > vh) {
    top = clientY - CARD_HEIGHT - CURSOR_OFFSET_Y;
  }
  top = Math.max(VIEWPORT_MARGIN, Math.min(vh - CARD_HEIGHT - VIEWPORT_MARGIN, top));

  return { left: Math.round(left), top: Math.round(top) };
}

export const HoverPhotoPreview = memo(function HoverPhotoPreview({
  hovered,
  cloudPhotos,
  hiddenDefaultPhotos,
}: HoverPhotoPreviewProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [liveThumb, setLiveThumb] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const elementId = hovered?.id ?? null;
  const meta = elementId ? EDITABLE_ELEMENTS_BY_ID[elementId] : null;
  const detail = elementId ? ELEMENT_DETAILS[elementId] : null;
  const hiddenKeys = elementId ? hiddenDefaultPhotos[elementId] ?? [] : [];
  const userPhoto = elementId ? cloudPhotos[elementId]?.[0]?.dataUrl ?? null : null;
  const visibleConceptPhotos = elementId
    ? getDefaultConceptPhotos(elementId).filter((photo) => !hiddenKeys.includes(photo.key))
    : [];
  const conceptPhoto = visibleConceptPhotos[0]?.src ?? null;
  const hideRender3D = hiddenKeys.includes(RENDER_3D_PHOTO_KEY);

  useEffect(() => {
    setImgFailed(false);
    if (!elementId) {
      setLiveThumb(null);
      return;
    }

    if (userPhoto || conceptPhoto || hideRender3D) {
      setLiveThumb(null);
      return;
    }

    const cached = getCachedElement3DThumbnail(elementId);
    if (cached) {
      setLiveThumb(cached);
      return;
    }

    let cancelled = false;
    setLiveThumb(null);
    void renderElement3DThumbnail(elementId).then((url) => {
      if (!cancelled && url) {
        setLiveThumb(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [elementId, userPhoto, conceptPhoto, hideRender3D]);

  // Ikuti pergerakan kursor secara mulus di level GPU transform (rAF) tanpa memicu re-render React
  useEffect(() => {
    if (!elementId) return;

    let rafId = 0;
    let latestX = hovered?.x ?? 0;
    let latestY = hovered?.y ?? 0;

    const applyTransform = () => {
      rafId = 0;
      const el = cardRef.current;
      if (!el) return;
      const { left, top } = computeCardPosition(latestX, latestY);
      el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    };

    applyTransform();

    const onPointerMove = (e: PointerEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(applyTransform);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [elementId]);

  if (!hovered || !meta || !detail) return null;

  const photoSrc = !imgFailed ? userPhoto ?? conceptPhoto ?? liveThumb : null;
  const photoSourceLabel = userPhoto
    ? 'Foto Desain Anda'
    : conceptPhoto
      ? 'Visualisasi Arsitektur'
      : 'Preview Desain 3D';

  const initialPos = computeCardPosition(hovered.x, hovered.y);

  return (
    <div
      ref={cardRef}
      role="tooltip"
      aria-hidden="true"
      style={{
        width: `${CARD_WIDTH}px`,
        transform: `translate3d(${initialPos.left}px, ${initialPos.top}px, 0)`,
        willChange: 'transform',
        contain: 'layout style paint',
      }}
      className="pointer-events-none fixed top-0 left-0 z-50 overflow-hidden rounded-xl border border-white/15 bg-[#0A1322]/96 shadow-2xl"
    >
      {/* Bingkai Foto 16:10 */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0F1B2E]">
        {photoSrc ? (
          <img
            src={photoSrc}
            alt={`Preview ${meta.title}`}
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0D5EA6]/35 via-[#0A1322] to-[#0F1D33] p-4 text-center">
            <div className="font-mono-num text-xs font-semibold text-[#F5C400]">
              {meta.zone} · {meta.code}
            </div>
            <div className="mt-1 text-xs font-medium text-slate-300">
              {hideRender3D ? 'Belum ada foto desain' : 'Menyiapkan preview 3D...'}
            </div>
          </div>
        )}

        {/* Scrim Kontras Terukur */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0A1322] via-[#0A1322]/55 to-transparent" />

        <div className="absolute right-3 bottom-2 left-3 flex items-center justify-between gap-2 text-[10px]">
          <span className="font-mono-num font-semibold text-[#F5C400]">
            {meta.zone} · {meta.code}
          </span>
          <span className="text-slate-300">{photoSourceLabel}</span>
        </div>
      </div>

      {/* Ringkasan Elemen */}
      <div className="px-3.5 py-2.5">
        <div className="font-display text-[13px] font-semibold leading-snug text-white line-clamp-1">
          {meta.title}
        </div>
        <div className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
          {meta.dimensions}
        </div>
        <div className="mt-2 border-t border-white/10 pt-1.5 text-[10px] font-medium text-[#7DD3FC]">
          Klik untuk membuka detail &amp; preview 3D
        </div>
      </div>
    </div>
  );
});
