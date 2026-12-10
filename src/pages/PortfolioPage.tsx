import { useMemo, useState } from 'react';
import { Eye, Images } from 'lucide-react';
import type { PortfolioCategory, PortfolioProject } from '../types/studio';
import {
  PORTFOLIO_CATEGORIES,
  filterProjectsByCategory,
  type GallerySlide,
} from '../utils/studioLogic';
import { StudioImage } from '../components/StudioImage';
import { LightboxModal } from '../components/LightboxModal';

interface PortfolioPageProps {
  projects: PortfolioProject[];
  activeCategory: PortfolioCategory | 'All';
  onSelectCategory: (cat: PortfolioCategory | 'All') => void;
}

export function PortfolioPage({
  projects,
  activeCategory,
  onSelectCategory,
}: PortfolioPageProps) {
  const [lightboxSlides, setLightboxSlides] = useState<GallerySlide[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredProjects = useMemo(
    () => filterProjectsByCategory(projects, activeCategory),
    [projects, activeCategory]
  );

  const openProjectLightbox = (project: PortfolioProject, startIdx = 0) => {
    const slides: GallerySlide[] = project.photos
      .filter((p) => Boolean(p.url))
      .map((p) => ({
        ...p,
        projectId: project.id,
        projectTitle: project.title,
        category: project.category,
        eventDate: project.eventDate,
      }));
    if (slides.length === 0) return;
    setLightboxSlides(slides);
    setLightboxIndex(startIdx);
  };

  return (
    <div className="bg-[#F7F8F5] min-h-screen">
      {/* Header & Category Filter */}
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">
              Curated Stories
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#171C19]">
              Portfolio
            </h1>
            <p className="text-base text-[#171C19]/70 leading-relaxed">
              Browse selected celebrations and portrait commissions. Select any collection to inspect
              full-resolution photographs in the lightbox viewer.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Portfolio categories"
            className="flex flex-wrap items-center gap-2 pt-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'All'}
              onClick={() => onSelectCategory('All')}
              className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeCategory === 'All'
                  ? 'bg-[#235347] text-white'
                  : 'bg-[#F7F8F5] text-[#171C19]/75 hover:text-[#171C19] border border-[#171C19]/10'
              }`}
            >
              All Stories
            </button>
            {PORTFOLIO_CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(category)}
                  className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#235347] text-white'
                      : 'bg-[#F7F8F5] text-[#171C19]/75 hover:text-[#171C19] border border-[#171C19]/10'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Masonry Portfolio Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
        {filteredProjects.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-12 text-center space-y-2">
            <p className="font-editorial text-2xl text-[#171C19]">
              No collections in {activeCategory} yet
            </p>
            <p className="text-sm text-[#171C19]/65">
              New projects and photographs can be added anytime from the Admin Dashboard.
            </p>
          </div>
        ) : (
          <div className="editorial-masonry">
            {filteredProjects.map((project) => {
              const photoCount = project.photos.filter((p) => Boolean(p.url)).length;
              return (
                <article
                  key={project.id}
                  className="editorial-masonry-item bg-[#FFFFFF] border border-[#171C19]/10 overflow-hidden group"
                >
                  <div className="relative">
                    <StudioImage
                      src={project.coverImage}
                      alt={project.photos[0]?.alt || project.title}
                      placeholderTitle={project.category}
                      placeholderSubtitle="Add original photographs to this project in Admin -> Portfolio."
                      className="w-full aspect-[4/5]"
                      imgClassName="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                    />
                    {photoCount > 0 && (
                      <button
                        type="button"
                        onClick={() => openProjectLightbox(project, 0)}
                        aria-label={`Open gallery for ${project.title}`}
                        className="absolute inset-0 bg-[#171C19]/0 group-hover:bg-[#171C19]/30 transition-colors flex items-end justify-end p-4 cursor-pointer"
                      >
                        <span className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#171C19]/90 text-white">
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View Gallery</span>
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="p-6 space-y-2.5">
                    <div className="text-xs text-[#235347] font-medium flex flex-wrap items-center gap-2">
                      <span>{project.category}</span>
                      {project.eventDate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{project.eventDate}</span>
                        </>
                      )}
                      {photoCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums inline-flex items-center gap-1">
                            <Images className="w-3 h-3" aria-hidden="true" />
                            {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
                      {project.title}
                    </h2>
                    <p className="text-sm text-[#171C19]/70 leading-relaxed">
                      {project.description}
                    </p>

                    {photoCount > 0 && (
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => openProjectLightbox(project, 0)}
                          className="text-xs font-medium text-[#235347] hover:text-[#171C19] underline underline-offset-4 cursor-pointer"
                        >
                          Open Fullscreen Lightbox ({photoCount})
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <LightboxModal
        slides={lightboxSlides}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelectIndex={(idx) => setLightboxIndex(idx)}
      />
    </div>
  );
}
