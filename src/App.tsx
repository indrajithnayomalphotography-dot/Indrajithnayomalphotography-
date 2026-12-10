import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_STUDIO_STATE } from './data/defaultStudioData';
import type {
  AppRoute,
  PhotographyPackage,
  PortfolioCategory,
  PortfolioProject,
  StudioState,
} from './types/studio';
import type { GallerySlide } from './utils/studioLogic';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LightboxModal } from './components/LightboxModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { GalleryPage } from './pages/GalleryPage';
import { PackagesPage } from './pages/PackagesPage';
import { BookPage } from './pages/BookPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import {
  DeploymentGuidePage,
  PrivacyPolicyPage,
  TermsPage,
} from './pages/LegalAndGuidePages';

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/about',
  '/portfolio',
  '/packages',
  '/gallery',
  '/book',
  '/contact',
  '/admin',
  '/privacy',
  '/terms',
  '/deployment-guide',
];

function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, '') || '/';
  return (VALID_ROUTES.includes(cleaned as AppRoute) ? cleaned : '/') as AppRoute;
}

const ROUTE_SEO: Record<AppRoute, { title: string; description: string }> = {
  '/': {
    title: 'Indrajith Nayomal Photography | Wedding & Event Studio in Horana, Sri Lanka',
    description:
      'Capturing timeless wedding, pre-wedding, homecoming, graduation, and portrait memories in Horana, Sri Lanka since 2020.',
  },
  '/about': {
    title: 'About Indrajith Nayomal | Wedding & Portrait Photographer in Horana',
    description:
      'Discover the philosophy and story behind Indrajith Nayomal Photography, serving Sri Lankan celebrations since 2020.',
  },
  '/portfolio': {
    title: 'Portfolio | Weddings, Pre-Weddings, Homecoming & Portraits',
    description:
      'Explore curated wedding, pre-wedding, homecoming, graduation, and portrait stories by Indrajith Nayomal Photography.',
  },
  '/packages': {
    title: 'Photography Packages (LKR) | Indrajith Nayomal Photography',
    description:
      'Explore wedding, pre-shoot, homecoming, birthday, and graduation photography collections with customizable LKR deliverables.',
  },
  '/gallery': {
    title: 'Gallery | Indrajith Nayomal Photography',
    description:
      'Full visual archive of wedding, homecoming, graduation, and editorial portrait photography.',
  },
  '/book': {
    title: 'Book Your Date | Indrajith Nayomal Photography',
    description:
      'Submit an online photography booking inquiry for your wedding, pre-shoot, homecoming, or event in Sri Lanka.',
  },
  '/contact': {
    title: 'Contact | Indrajith Nayomal Photography, Horana',
    description:
      'Connect with Indrajith Nayomal Photography in Horana, Sri Lanka via email, WhatsApp, or Facebook.',
  },
  '/admin': {
    title: 'Studio Admin | Indrajith Nayomal Photography',
    description: 'Protected studio content and booking management dashboard.',
  },
  '/privacy': {
    title: 'Privacy Policy | Indrajith Nayomal Photography',
    description: 'Privacy policy governing client inquiries and contact information.',
  },
  '/terms': {
    title: 'Terms & Conditions | Indrajith Nayomal Photography',
    description: 'Booking terms, deliverables, and copyright information.',
  },
  '/deployment-guide': {
    title: 'Netlify Deployment & Content Guide | Indrajith Nayomal Photography',
    description:
      'Instructions for Netlify deployment, custom domain DNS setup, and updating studio content.',
  },
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => normalizeRoute(window.location.pathname));
  const [studio, setStudio] = useState<StudioState>(DEFAULT_STUDIO_STATE);
  const [portfolioCategory, setPortfolioCategory] = useState<PortfolioCategory | 'All'>('All');
  const [preselectedPackage, setPreselectedPackage] = useState<PhotographyPackage | null>(null);
  const [homeLightboxSlides, setHomeLightboxSlides] = useState<GallerySlide[]>([]);
  const [homeLightboxIndex, setHomeLightboxIndex] = useState<number | null>(null);

  const refreshStudio = useCallback(async () => {
    try {
      const res = await fetch('/api/studio');
      if (res.ok) {
        const data = (await res.json()) as StudioState;
        setStudio(data);
      }
    } catch {
      // Keep default seed state if API is unreachable (e.g. static Netlify preview)
    }
  }, []);

  useEffect(() => {
    void refreshStudio();
  }, [refreshStudio]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Update document SEO title & meta description per route
  useEffect(() => {
    const seo = ROUTE_SEO[route] || ROUTE_SEO['/'];
    document.title = seo.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', seo.description);
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute(
        'href',
        `https://indrajithnayomalphotography.online${route === '/' ? '/' : route}`
      );
    }
  }, [route]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, '', nextRoute);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBookPackage = (pkg: PhotographyPackage) => {
    setPreselectedPackage(pkg);
    navigate('/book');
  };

  const handleOpenProjectLightbox = (project: PortfolioProject) => {
    const slides: GallerySlide[] = project.photos
      .filter((p) => Boolean(p.url))
      .map((p) => ({
        ...p,
        projectId: project.id,
        projectTitle: project.title,
        category: project.category,
        eventDate: project.eventDate,
      }));
    if (slides.length > 0) {
      setHomeLightboxSlides(slides);
      setHomeLightboxIndex(0);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F5] text-[#171C19]">
      <Navbar
        currentRoute={route}
        brandName={studio.settings.brandName}
        logoUrl={studio.settings.logoUrl}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {route === '/' && (
          <HomePage
            studio={studio}
            onNavigate={navigate}
            onSelectPortfolioCategory={setPortfolioCategory}
            onOpenProjectLightbox={handleOpenProjectLightbox}
          />
        )}
        {route === '/about' && <AboutPage settings={studio.settings} onNavigate={navigate} />}
        {route === '/portfolio' && (
          <PortfolioPage
            projects={studio.projects}
            activeCategory={portfolioCategory}
            onSelectCategory={setPortfolioCategory}
          />
        )}
        {route === '/gallery' && <GalleryPage projects={studio.projects} />}
        {route === '/packages' && (
          <PackagesPage
            packages={studio.packages}
            additionalServices={studio.additionalServices}
            onBookPackage={handleBookPackage}
          />
        )}
        {route === '/book' && (
          <BookPage
            settings={studio.settings}
            packages={studio.packages}
            preselectedPackage={preselectedPackage}
            onNavigate={navigate}
          />
        )}
        {route === '/contact' && <ContactPage settings={studio.settings} />}
        {route === '/admin' && (
          <AdminPage
            studio={studio}
            onRefreshStudio={refreshStudio}
            onNavigate={navigate}
          />
        )}
        {route === '/privacy' && <PrivacyPolicyPage settings={studio.settings} />}
        {route === '/terms' && <TermsPage settings={studio.settings} />}
        {route === '/deployment-guide' && <DeploymentGuidePage settings={studio.settings} />}
      </main>

      <Footer settings={studio.settings} onNavigate={navigate} />

      <LightboxModal
        slides={homeLightboxSlides}
        activeIndex={homeLightboxIndex}
        onClose={() => setHomeLightboxIndex(null)}
        onSelectIndex={(idx) => setHomeLightboxIndex(idx)}
      />
    </div>
  );
}
