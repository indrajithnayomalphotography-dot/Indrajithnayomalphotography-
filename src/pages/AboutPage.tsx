import { ArrowRight } from 'lucide-react';
import type { AppRoute, SiteSettings } from '../types/studio';
import { StudioImage } from '../components/StudioImage';

interface AboutPageProps {
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ settings, onNavigate }: AboutPageProps) {
  return (
    <div className="bg-[#F7F8F5]">
      {/* Page Header */}
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
          <div className="max-w-3xl space-y-4">
            <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">
              About the Photographer · {settings.location} · Since {settings.sinceYear}
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#171C19] leading-tight">
              {settings.photographerName}
            </h1>
            <blockquote className="font-editorial italic text-xl sm:text-2xl text-[#235347] leading-relaxed pt-2">
              "{settings.aboutQuote}"
            </blockquote>
          </div>
        </div>
      </section>

      {/* Portrait & Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5">
            <StudioImage
              src={settings.photographerPortraitUrl}
              alt={`Portrait of photographer ${settings.photographerName}`}
              placeholderTitle={`${settings.photographerName}`}
              placeholderSubtitle="Photographer portrait placeholder — upload your portrait in Admin -> Homepage & About."
              className="w-full aspect-[4/5]"
              imgClassName="w-full h-full object-cover object-top"
            />
            <div className="mt-4 text-xs text-[#171C19]/60 flex items-center justify-between border-t border-[#171C19]/10 pt-3">
              <span>{settings.brandName}</span>
              <span>{settings.location}</span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-10">
            <div className="space-y-4">
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
                Journey Since {settings.sinceYear}
              </h2>
              <p className="text-base text-[#171C19]/80 leading-relaxed">
                {settings.aboutBio}
              </p>
            </div>

            <div className="pt-8 border-t border-[#171C19]/10 space-y-4">
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
                Photography Philosophy
              </h2>
              <p className="text-base text-[#171C19]/80 leading-relaxed">
                {settings.aboutPhilosophy}
              </p>
            </div>

            <div className="pt-8 border-t border-[#171C19]/10 space-y-4">
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
                Creative Approach &amp; Dedication
              </h2>
              <p className="text-base text-[#171C19]/80 leading-relaxed">
                {settings.aboutApproach}
              </p>
            </div>

            <div className="pt-8 border-t border-[#171C19]/10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/portfolio')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] transition-colors cursor-pointer"
              >
                <span>Explore Portfolio</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium border border-[#171C19]/25 text-[#171C19] hover:border-[#235347] hover:text-[#235347] transition-colors cursor-pointer"
              >
                Book a Session
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
