import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppRoute } from '../types/studio';

interface NavbarProps {
  currentRoute: AppRoute;
  brandName: string;
  logoUrl?: string;
  onNavigate: (route: AppRoute) => void;
}

const NAV_LINKS: { label: string; route: AppRoute }[] = [
  { label: 'Home', route: '/' },
  { label: 'About', route: '/about' },
  { label: 'Portfolio', route: '/portfolio' },
  { label: 'Packages', route: '/packages' },
  { label: 'Gallery', route: '/gallery' },
  { label: 'Contact', route: '/contact' },
];

export function Navbar({ currentRoute, brandName, logoUrl, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFFFF] border-b border-[#171C19]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-16 lg:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark & Emblem */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="flex items-center gap-3 font-editorial text-base sm:text-xl font-semibold tracking-tight text-[#171C19] whitespace-nowrap shrink-0 hover:text-[#235347] transition-colors"
        >
          {logoUrl && (
            <img
              src={logoUrl}
              alt=""
              aria-hidden="true"
              className="h-11 lg:h-14 w-auto object-contain brightness-105 contrast-110 mix-blend-multiply shrink-0"
            />
          )}
          <span>{brandName}</span>
        </a>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#171C19]/75"
        >
          {NAV_LINKS.map((item) => {
            const active = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.route);
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-[#235347] font-semibold'
                    : 'hover:text-[#171C19]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#235347]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('/book')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-[#235347] hover:bg-[#1a3e35] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Book Now
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-[#171C19] hover:bg-[#F7F8F5] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden bg-[#FFFFFF] border-t border-[#171C19]/10 px-4 py-4 space-y-1"
        >
          {NAV_LINKS.map((item) => {
            const active = currentRoute === item.route;
            return (
              <a
                key={item.route}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.route);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center min-h-[44px] px-3 text-base transition-colors ${
                  active
                    ? 'bg-[#DAF1DE]/60 text-[#235347] font-medium'
                    : 'text-[#171C19]/85 hover:bg-[#F7F8F5]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <div className="pt-3 border-t border-[#171C19]/10">
            <button
              type="button"
              onClick={() => handleLinkClick('/book')}
              className="w-full min-h-[44px] px-5 py-3 text-sm font-medium text-white bg-[#235347] hover:bg-[#1a3e35] transition-colors cursor-pointer"
            >
              Book Now
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
