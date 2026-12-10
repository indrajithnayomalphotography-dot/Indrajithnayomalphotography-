import { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type {
  AdditionalService,
  PackageCategory,
  PhotographyPackage,
} from '../types/studio';
import {
  PACKAGE_CATEGORIES,
  filterPackagesByCategory,
  formatLkrPrice,
} from '../utils/studioLogic';

interface PackagesPageProps {
  packages: PhotographyPackage[];
  additionalServices: AdditionalService[];
  onBookPackage: (pkg: PhotographyPackage) => void;
}

export function PackagesPage({
  packages,
  additionalServices,
  onBookPackage,
}: PackagesPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<PackageCategory | 'All'>('All');

  const visiblePackages = useMemo(
    () => filterPackagesByCategory(packages, selectedCategory),
    [packages, selectedCategory]
  );

  return (
    <div className="bg-[#F7F8F5] min-h-screen">
      {/* Header & Category Filter */}
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">
              Collections &amp; Pricing
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#171C19]">
              Photography Packages
            </h1>
            <p className="text-base text-[#171C19]/70 leading-relaxed">
              Every collection is tailored around your event schedule and deliverables. Placeholder
              package outlines can be updated with real LKR rates in the Admin Dashboard.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Package categories"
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
              All Packages
            </button>
            {PACKAGE_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === category
                    ? 'bg-[#235347] text-white'
                    : 'bg-[#F7F8F5] text-[#171C19]/75 border border-[#171C19]/10 hover:text-[#171C19]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Package Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-16">
        {visiblePackages.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-12 text-center space-y-2">
            <p className="font-editorial text-2xl text-[#171C19]">
              No packages listed in {selectedCategory} yet
            </p>
            <p className="text-sm text-[#171C19]/65">
              Create or edit packages inside Admin -&gt; Packages.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {visiblePackages.map((pkg) => (
              <article
                key={pkg.id}
                className="bg-[#FFFFFF] border border-[#171C19]/12 p-8 sm:p-10 flex flex-col justify-between gap-8"
              >
                <div className="space-y-6">
                  <div className="space-y-2 border-b border-[#171C19]/10 pb-6">
                    <p className="text-xs font-medium text-[#235347]">{pkg.category}</p>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
                      {pkg.name}
                    </h2>
                    <p className="text-base sm:text-lg font-semibold text-[#235347] tabular-nums pt-1">
                      {formatLkrPrice(pkg.priceLkr, pkg.priceLabel)}
                    </p>
                  </div>

                  {/* Structured Specifications */}
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                    <div>
                      <dt className="text-xs text-[#171C19]/55">Photographers</dt>
                      <dd className="mt-0.5 text-[#171C19] font-medium">{pkg.photographersCount}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#171C19]/55">Event Coverage</dt>
                      <dd className="mt-0.5 text-[#171C19] font-medium">{pkg.coverageDetails}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#171C19]/55">Printed Photographs</dt>
                      <dd className="mt-0.5 text-[#171C19] font-medium">{pkg.printedPhotos}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#171C19]/55">Frames &amp; Albums</dt>
                      <dd className="mt-0.5 text-[#171C19] font-medium">
                        {pkg.frames} · {pkg.albums}
                      </dd>
                    </div>
                  </dl>

                  {/* Included Services */}
                  {pkg.includedServices.length > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-[#171C19]/10">
                      <p className="text-xs font-medium text-[#171C19]/60 uppercase tracking-wider">
                        Included Services
                      </p>
                      <ul className="space-y-2 text-sm text-[#171C19]/80">
                        {pkg.includedServices.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-[#235347] shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {pkg.additionalNotes && (
                    <p className="text-xs text-[#171C19]/60 leading-relaxed bg-[#F7F8F5] p-3.5 border border-[#171C19]/10">
                      {pkg.additionalNotes}
                    </p>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onBookPackage(pkg)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] transition-colors cursor-pointer"
                  >
                    <span>Book This Package</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Comparison Table when multiple packages are displayed */}
        {visiblePackages.length >= 2 && (
          <div className="space-y-5 pt-4">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
                Package Comparison
              </h2>
              <p className="text-sm text-[#171C19]/65">
                Side-by-side overview of deliverables across available collections.
              </p>
            </div>

            <div className="overflow-x-auto bg-[#FFFFFF] border border-[#171C19]/12">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#171C19]/12 bg-[#F7F8F5] text-xs uppercase tracking-wider text-[#171C19]/65">
                    <th className="py-4 px-5 font-medium">Collection</th>
                    <th className="py-4 px-5 font-medium">Investment (LKR)</th>
                    <th className="py-4 px-5 font-medium">Photographers</th>
                    <th className="py-4 px-5 font-medium">Coverage</th>
                    <th className="py-4 px-5 font-medium">Prints &amp; Albums</th>
                    <th className="py-4 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171C19]/10">
                  {visiblePackages.map((pkg) => (
                    <tr key={pkg.id} className="hover:bg-[#F7F8F5]/60">
                      <td className="py-4 px-5">
                        <p className="font-medium text-[#171C19]">{pkg.name}</p>
                        <p className="text-xs text-[#171C19]/55">{pkg.category}</p>
                      </td>
                      <td className="py-4 px-5 font-medium text-[#235347] tabular-nums whitespace-nowrap">
                        {formatLkrPrice(pkg.priceLkr, pkg.priceLabel)}
                      </td>
                      <td className="py-4 px-5 text-[#171C19]/80">{pkg.photographersCount}</td>
                      <td className="py-4 px-5 text-[#171C19]/80">{pkg.coverageDetails}</td>
                      <td className="py-4 px-5 text-[#171C19]/80">
                        {pkg.printedPhotos} · {pkg.albums}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onBookPackage(pkg)}
                          className="text-xs font-medium text-[#235347] hover:underline underline-offset-4 cursor-pointer"
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Additional Services */}
        {additionalServices.length > 0 && (
          <div className="space-y-6 pt-4">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
                Additional Services &amp; Upgrades
              </h2>
              <p className="text-sm text-[#171C19]/65">
                Optional add-ons available alongside any wedding or event collection.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {additionalServices.map((service) => (
                <div
                  key={service.id}
                  className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 space-y-2.5"
                >
                  <h3 className="font-editorial text-xl font-medium text-[#171C19]">
                    {service.name}
                  </h3>
                  <p className="text-sm text-[#171C19]/70 leading-relaxed">{service.description}</p>
                  <p className="text-xs font-medium text-[#235347] tabular-nums pt-1">
                    {service.priceLabel}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
