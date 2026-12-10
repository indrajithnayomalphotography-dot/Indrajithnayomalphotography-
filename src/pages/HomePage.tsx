import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import type {
  AppRoute,
  PortfolioCategory,
  PortfolioProject,
  StudioState,
} from '../types/studio';
import { formatLkrPrice } from '../utils/studioLogic';
import { StudioImage } from '../components/StudioImage';

interface HomePageProps {
  studio: StudioState;
  onNavigate: (route: AppRoute) => void;
  onSelectPortfolioCategory: (cat: PortfolioCategory | 'All') => void;
  onOpenProjectLightbox: (project: PortfolioProject) => void;
}

const WHY_CHOOSE_US = [
  {
    index: '01',
    title: 'Creative Storytelling',
    description:
      'Every celebration unfolds with its own rhythm. We frame genuine interactions and quiet gestures into a cohesive visual narrative.',
  },
  {
    index: '02',
    title: 'Professional Photography',
    description:
      'Calm direction, dependable preparation, and refined camera craft across weddings, pre-shoots, homecomings, and milestones.',
  },
  {
    index: '03',
    title: 'Attention to Detail',
    description:
      'From heirloom jewellery and bridal drapery to fleeting family expressions, no meaningful detail passes unnoticed.',
  },
  {
    index: '04',
    title: 'Timeless Editing Style',
    description:
      'True-to-life skin tones, balanced natural contrast, and restrained colour grading built to feel classic decades from now.',
  },
  {
    index: '05',
    title: 'Personalized Experience',
    description:
      'Tailored consultation from Horana to venues across Sri Lanka so every session reflects your personalities and traditions.',
  },
  {
    index: '06',
    title: 'Memorable Moments',
    description:
      'Unscripted laughter, quiet vows, and proud family embraces preserved with sincerity and emotional warmth.',
  },
];

const FEATURED_CATEGORY_LABELS: Record<PortfolioCategory, string> = {
  Weddings: 'Wedding Photography',
  'Pre-Weddings': 'Pre-Wedding Photography',
  Homecoming: 'Homecoming',
  Birthdays: 'Birthday Photography',
  Graduations: 'Graduation Photography',
  Portraits: 'Portrait Photography',
};

export function HomePage({
  studio,
  onNavigate,
  onSelectPortfolioCategory,
  onOpenProjectLightbox,
}: HomePageProps) {
  const { settings, projects, packages } = studio;

  // Ensure one representative project per requested category appears cleanly
  const categoryOrder: PortfolioCategory[] = [
    'Weddings',
    'Pre-Weddings',
    'Homecoming',
    'Graduations',
    'Portraits',
    'Birthdays',
  ];
  const featuredProjects = categoryOrder
    .map((cat) => projects.find((p) => p.category === cat && p.featured) || projects.find((p) => p.category === cat))
    .filter((p): p is PortfolioProject => Boolean(p));

  const featuredPackages = packages.filter((p) => p.featuredOnHome).slice(0, 3);

  return (
    <div>
      {/* 1. Full-Screen Cinematic Hero */}
      <section className="relative bg-[#171C19] text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 min-h-[calc(100vh-5rem)] flex flex-col justify-between gap-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center my-auto">
            {/* Editorial Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs tracking-[0.2em] uppercase text-[#DAF1DE]/85">
                {settings.location} · Since {settings.sinceYear}
              </p>

              <h1 className="font-editorial text-4xl sm:text-5xl xl:text-[3.65rem] font-medium leading-[1.1] tracking-tight text-white">
                {settings.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-white/78 leading-relaxed max-w-xl">
                {settings.heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    onSelectPortfolioCategory('All');
                    onNavigate('/portfolio');
                  }}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium bg-[#DAF1DE] text-[#171C19] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Explore Portfolio</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="inline-flex items-center justify-center px-7 py-3.5 text-sm font-medium border border-white/35 text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Book Your Date
                </button>
              </div>
            </motion.div>

            {/* Editorial Photography Showcase */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 grid grid-cols-12 gap-4 items-stretch"
            >
              <div className="col-span-7 relative">
                <StudioImage
                  src={settings.heroPrimaryImage}
                  alt="Sri Lankan wedding couple portrait captured by Indrajith Nayomal Photography"
                  placeholderTitle="Primary Wedding Photograph"
                  className="w-full h-[380px] sm:h-[460px] lg:h-[520px] border border-white/10"
                  imgClassName="w-full h-full object-cover object-top"
                  loading="eager"
                />
              </div>
              <div className="col-span-5 flex flex-col justify-between gap-4">
                <StudioImage
                  src={settings.heroSecondaryImage}
                  alt="Traditional Sri Lankan homecoming couple portrait"
                  placeholderTitle="Secondary Portrait"
                  className="w-full h-[280px] sm:h-[340px] lg:h-[390px] border border-white/10"
                  imgClassName="w-full h-full object-cover object-top"
                  loading="eager"
                />
                <div className="border-t border-white/15 pt-4 flex flex-col gap-2.5 text-xs text-white/65 leading-relaxed">
                  {settings.logoUrl && (
                    <img
                      src={settings.logoUrl}
                      alt=""
                      aria-hidden="true"
                      className="h-12 w-auto self-start object-contain invert mix-blend-screen"
                    />
                  )}
                  <div>
                    <p className="text-[#DAF1DE] font-medium">{settings.brandName}</p>
                    <p className="mt-0.5 italic font-editorial">"{settings.slogan}"</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Grounding Editorial Strip */}
          <div className="pt-6 border-t border-white/12 flex flex-wrap items-center justify-between gap-4 text-xs text-white/60">
            <span>Weddings · Pre-Weddings · Homecoming · Graduations · Portraits</span>
            <span>Serving Horana &amp; All Across Sri Lanka</span>
          </div>
        </div>
      </section>

      {/* 2. Introduction Section */}
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs tracking-[0.18em] uppercase text-[#235347] font-medium">
                The Studio · {settings.location}
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl lg:text-[2.75rem] font-medium leading-[1.15] text-[#171C19]">
                {settings.introHeading}
              </h2>
              <p className="text-base text-[#171C19]/75 leading-relaxed max-w-xl">
                {settings.introBody}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#235347] hover:text-[#171C19] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  <span>Meet {settings.photographerName}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-xs text-[#171C19]/50">
                  Documenting celebrations since {settings.sinceYear}
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <StudioImage
                src={settings.photographerPortraitUrl}
                alt={`Photographer portrait of ${settings.photographerName}`}
                placeholderTitle={`${settings.photographerName} — Photographer Portrait`}
                placeholderSubtitle="Upload your original portrait or behind-the-scenes studio photograph in Admin -> Homepage & About."
                className="w-full h-[380px] sm:h-[440px]"
                imgClassName="w-full h-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured Portfolio */}
      <section className="bg-[#F7F8F5] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-[0.18em] uppercase text-[#235347] font-medium">
                Selected Works
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171C19]">
                Featured Portfolio Collections
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectPortfolioCategory('All');
                onNavigate('/portfolio');
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#235347] hover:text-[#171C19] transition-colors cursor-pointer self-start md:self-auto"
            >
              <span>View Full Portfolio</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredProjects.map((project, idx) => (
              <article key={project.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => {
                    if (project.photos.length > 0) {
                      onOpenProjectLightbox(project);
                    } else {
                      onSelectPortfolioCategory(project.category);
                      onNavigate('/portfolio');
                    }
                  }}
                  className="text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#235347]"
                >
                  <div className="overflow-hidden bg-[#FFFFFF] border border-[#171C19]/10">
                    <StudioImage
                      src={project.coverImage}
                      alt={project.photos[0]?.alt || project.title}
                      placeholderTitle={FEATURED_CATEGORY_LABELS[project.category]}
                      placeholderSubtitle="Original gallery ready for upload in Admin -> Portfolio."
                      className="w-full aspect-[4/5] transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                      imgClassName="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="pt-4 space-y-1">
                    <p className="text-xs text-[#235347] font-medium flex items-center gap-2">
                      <span className="tabular-nums">0{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{FEATURED_CATEGORY_LABELS[project.category]}</span>
                    </p>
                    <h3 className="font-editorial text-xl font-medium text-[#171C19] group-hover:text-[#235347] transition-colors">
                      {project.title}
                    </h3>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Why Choose Us */}
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-28">
          <div className="max-w-2xl space-y-3 mb-14">
            <p className="text-xs tracking-[0.18em] uppercase text-[#235347] font-medium">
              Our Craft
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171C19]">
              Why Families &amp; Couples Entrust Their Day to Us
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#171C19]/10">
            {WHY_CHOOSE_US.map((item) => (
              <div
                key={item.index}
                className="p-8 border-r border-b border-[#171C19]/10 space-y-3"
              >
                <p className="text-xs font-medium text-[#235347] tabular-nums">{item.index}.</p>
                <h3 className="font-editorial text-xl font-medium text-[#171C19]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#171C19]/70 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Featured Packages Preview */}
      <section className="bg-[#F7F8F5] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-28">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-[0.18em] uppercase text-[#235347] font-medium">
                Collections &amp; Investment
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171C19]">
                Thoughtfully Tailored Photography Packages
              </h2>
              <p className="text-sm text-[#171C19]/65">
                Package outlines below can be customized with exact LKR pricing and deliverables in
                the Admin Dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/packages')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium border border-[#235347] text-[#235347] hover:bg-[#235347] hover:text-white transition-colors cursor-pointer self-start md:self-auto whitespace-nowrap"
            >
              <span>View All Packages</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-[#FFFFFF] border border-[#171C19]/10 p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <p className="text-xs text-[#235347] font-medium">{pkg.category}</p>
                  <h3 className="font-editorial text-2xl font-medium text-[#171C19]">
                    {pkg.name}
                  </h3>
                  <p className="text-sm font-medium text-[#171C19]/85 tabular-nums pt-1 border-t border-[#171C19]/10">
                    {formatLkrPrice(pkg.priceLkr, pkg.priceLabel)}
                  </p>
                  <ul className="space-y-2 text-sm text-[#171C19]/70">
                    {pkg.includedServices.slice(0, 3).map((service, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#235347]" aria-hidden="true">
                          —
                        </span>
                        <span>{service}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('/packages')}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#235347] hover:text-[#171C19] transition-colors cursor-pointer self-start"
                >
                  <span>Inspect Details</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Call To Action */}
      <section className="bg-[#235347] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-20 lg:py-28 text-center space-y-6">
          <p className="text-xs tracking-[0.2em] uppercase text-[#DAF1DE]">
            Reservations Open
          </p>
          <h2 className="font-editorial text-3xl sm:text-5xl font-medium leading-tight text-white">
            {settings.ctaHeading}
          </h2>
          <p className="text-base text-[#DAF1DE]/85 max-w-xl mx-auto leading-relaxed">
            {settings.ctaSubheading}
          </p>
          <div className="pt-3">
            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="inline-flex items-center gap-2.5 px-8 py-4 text-sm font-medium bg-[#DAF1DE] text-[#171C19] hover:bg-white transition-colors cursor-pointer"
            >
              <span>Book Your Photography Session</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
