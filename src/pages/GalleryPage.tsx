import { useMemo, useState } from 'react';
import type { PortfolioCategory, PortfolioProject } from '../types/studio';
import { PORTFOLIO_CATEGORIES, flattenGalleryPhotos } from '../utils/studioLogic';
import { StudioImage } from '../components/StudioImage';
import { LightboxModal } from '../components/LightboxModal';

interface GalleryPageProps {
  projects: PortfolioProject[];
}

export function GalleryPage({ projects }: GalleryPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<PortfolioCategory | 'All'>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const slides = useMemo(
    () => flattenGalleryPhotos(projects, selectedCategory),
    [projects, selectedCategory]
  );

  return (
    <div className="bg-[#F7F8F5] min-h-screen">
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">
              Visual Archive
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#171C19]">
              Gallery
            </h1>
            <p className="text-base text-[#171C19]/70 leading-relaxed">
              Every photograph in the studio archive. Click any frame to inspect in fullscreen with
              keyboard and touch navigation.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Gallery category filter"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'All'}
              onClick={() => setSelectedCategory('All')}
              className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === 'All'
                  ? 'bg-[#235347] text-white'
                  : 'bg-[#F7F8F5] text-[#171C19]/75 border border-[#171C19]/10 hover:text-[#171C19]'
              }`}
            >
              All Photographs
            </button>
            {PORTFOLIO_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#235347] text-white'
                    : 'bg-[#F7F8F5] text-[#171C19]/75 border border-[#171C19]/10 hover:text-[#171C19]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
        {slides.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-12 text-center space-y-2">
            <p className="font-editorial text-2xl text-[#171C19]">
              No photographs uploaded for {selectedCategory} yet
            </p>
            <p className="text-sm text-[#171C19]/65">
              Upload original photography in Admin -&gt; Portfolio to populate this category.
            </p>
          </div>
        ) : (
          <div className="editorial-masonry">
            {slides.map((slide, index) => (
              <figure key={slide.id} className="editorial-masonry-item group bg-[#FFFFFF] border border-[#171C19]/10">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`Open ${slide.projectTitle} photograph ${index + 1}`}
                  className="block w-full text-left cursor-pointer"
                >
                  <StudioImage
                    src={slide.url}
                    alt={slide.alt}
                    className="w-full"
                    imgClassName="w-full h-auto object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                  />
                  <figcaption className="p-4 flex items-center justify-between gap-3 text-xs text-[#171C19]/70">
                    <span className="font-medium text-[#171C19] truncate">{slide.projectTitle}</span>
                    <span className="shrink-0 text-[#235347]">{slide.category}</span>
                  </figcaption>
                </button>
              </figure>
            ))}
          </div>
        )}
      </section>

      <LightboxModal
        slides={slides}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelectIndex={(idx) => setLightboxIndex(idx)}
      />
    </div>
  );
}
