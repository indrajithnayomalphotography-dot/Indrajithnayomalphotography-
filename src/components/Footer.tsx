import { Mail, MapPin } from 'lucide-react';
import type { AppRoute, SiteSettings } from '../types/studio';
import { buildFacebookPageUrl, buildWhatsAppUrl, isSafeHttpUrl } from '../utils/studioLogic';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const facebookUrl = buildFacebookPageUrl(settings);
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.brandName}, I would like to inquire about photography availability.`
  );
  const hasInstagram = isSafeHttpUrl(settings.instagramUrl);

  const navLink = (label: string, route: AppRoute) => (
    <a
      href={route}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(route);
      }}
      className="text-sm text-[#FFFFFF]/75 hover:text-[#DAF1DE] transition-colors"
    >
      {label}
    </a>
  );

  return (
    <footer className="bg-[#171C19] text-[#FFFFFF] border-t border-[#FFFFFF]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-4">
            {settings.logoUrl && (
              <img
                src={settings.logoUrl}
                alt={`${settings.brandName} signature logo`}
                className="h-24 w-auto object-contain invert mix-blend-screen"
              />
            )}
            <p className="font-editorial text-2xl font-medium tracking-tight text-white">
              {settings.brandName}
            </p>
            <p className="text-sm text-[#DAF1DE]/90 italic font-editorial">
              "{settings.slogan}"
            </p>
            <p className="text-sm text-[#FFFFFF]/65 leading-relaxed max-w-md">
              Professional wedding, pre-wedding, homecoming, graduation, and portrait photography
              serving {settings.location} and celebrations across Sri Lanka since {settings.sinceYear}.
            </p>
          </div>

          {/* Quick Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-medium tracking-widest uppercase text-[#DAF1DE]/80">
              Explore
            </h2>
            <ul className="space-y-2.5 flex flex-col">
              <li>{navLink('Home', '/')}</li>
              <li>{navLink('About Indrajith', '/about')}</li>
              <li>{navLink('Portfolio', '/portfolio')}</li>
              <li>{navLink('Packages', '/packages')}</li>
              <li>{navLink('Gallery', '/gallery')}</li>
              <li>{navLink('Online Booking', '/book')}</li>
              <li>{navLink('Contact', '/contact')}</li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div className="md:col-span-4 space-y-4">
            <h2 className="text-xs font-medium tracking-widest uppercase text-[#DAF1DE]/80">
              Studio &amp; Inquiries
            </h2>
            <div className="space-y-3 text-sm text-[#FFFFFF]/75">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#DAF1DE] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{settings.location}</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#DAF1DE] shrink-0 mt-0.5" aria-hidden="true" />
                <a
                  href={`mailto:${settings.email}`}
                  className="hover:text-[#DAF1DE] transition-colors break-all"
                >
                  {settings.email}
                </a>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-5 text-sm">
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#DAF1DE] hover:underline underline-offset-4"
              >
                Facebook Page
              </a>
              {hasInstagram && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#DAF1DE] hover:underline underline-offset-4"
                >
                  Instagram
                </a>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#DAF1DE] hover:underline underline-offset-4"
                >
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Quiet Legal & Studio Admin Row */}
        <div className="mt-14 pt-6 border-t border-[#FFFFFF]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FFFFFF]/55">
          <p>
            © {settings.sinceYear}–{new Date().getFullYear()} {settings.brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className="hover:text-[#FFFFFF] transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="hover:text-[#FFFFFF] transition-colors"
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/deployment-guide"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/deployment-guide');
              }}
              className="hover:text-[#FFFFFF] transition-colors"
            >
              Netlify &amp; Content Guide
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/admin');
              }}
              className="hover:text-[#DAF1DE] transition-colors"
            >
              Admin Studio
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
