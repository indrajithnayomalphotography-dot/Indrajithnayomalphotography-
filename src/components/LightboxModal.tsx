import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GallerySlide } from '../utils/studioLogic';

interface LightboxModalProps {
  slides: GallerySlide[];
  activeIndex: number | null;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export function LightboxModal({
  slides,
  activeIndex,
  onClose,
  onSelectIndex,
}: LightboxModalProps) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < slides.length;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onSelectIndex((activeIndex + 1) % slides.length);
      } else if (e.key === 'ArrowLeft') {
        onSelectIndex((activeIndex - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, activeIndex, slides.length, onClose, onSelectIndex]);

  if (!isOpen || activeIndex === null) return null;
  const current = slides[activeIndex];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Viewing ${current.projectTitle}`}
      className="fixed inset-0 z-50 bg-[#171C19] flex flex-col justify-between p-4 sm:p-6"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 text-white">
        <div className="min-w-0">
          <p className="font-editorial text-lg sm:text-xl font-medium truncate">
            {current.projectTitle}
          </p>
          <p className="text-xs text-[#DAF1DE]/80 flex items-center gap-2">
            <span>{current.category}</span>
            {current.eventDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{current.eventDate}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {activeIndex + 1} / {slides.length}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close lightbox"
          className="inline-flex items-center justify-center w-11 h-11 text-white border border-white/20 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Image Frame */}
      <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
        {slides.length > 1 && (
          <button
            type="button"
            onClick={() => onSelectIndex((activeIndex - 1 + slides.length) % slides.length)}
            aria-label="Previous photograph"
            className="absolute left-0 sm:left-2 z-10 inline-flex items-center justify-center w-11 h-11 bg-[#171C19]/75 text-white border border-white/20 hover:bg-[#235347] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <img
          src={current.url}
          alt={current.alt}
          referrerPolicy="no-referrer"
          className="max-h-[75vh] max-w-full object-contain select-none"
        />

        {slides.length > 1 && (
          <button
            type="button"
            onClick={() => onSelectIndex((activeIndex + 1) % slides.length)}
            aria-label="Next photograph"
            className="absolute right-0 sm:right-2 z-10 inline-flex items-center justify-center w-11 h-11 bg-[#171C19]/75 text-white border border-white/20 hover:bg-[#235347] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Caption */}
      <div className="text-center text-xs sm:text-sm text-white/75 min-h-[1.5rem]">
        {current.caption || current.alt}
      </div>
    </div>
  );
}
