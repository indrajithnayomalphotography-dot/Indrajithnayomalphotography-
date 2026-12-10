import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Copy, ExternalLink } from 'lucide-react';
import type {
  AppRoute,
  BookingInquiry,
  PhotographyPackage,
  SiteSettings,
} from '../types/studio';
import {
  PACKAGE_CATEGORIES,
  formatLkrPrice,
  validateBookingInput,
  type BookingFormInput,
  type BookingValidationErrors,
} from '../utils/studioLogic';

interface BookPageProps {
  settings: SiteSettings;
  packages: PhotographyPackage[];
  preselectedPackage: PhotographyPackage | null;
  onNavigate: (route: AppRoute) => void;
}

interface BookingResponse {
  ok: boolean;
  inquiry: BookingInquiry;
  whatsappMessage: string;
  whatsappUrl: string | null;
}

export function BookPage({
  settings,
  packages,
  preselectedPackage,
  onNavigate,
}: BookPageProps) {
  const [form, setForm] = useState<BookingFormInput>({
    fullName: '',
    phone: '',
    email: '',
    eventType: preselectedPackage?.category || 'Wedding Photography',
    eventDate: '',
    eventLocation: '',
    selectedPackageId: preselectedPackage?.id || '',
    selectedPackageName: preselectedPackage?.name || '',
    additionalRequirements: '',
    message: '',
    privacyAccepted: false,
  });

  const [errors, setErrors] = useState<BookingValidationErrors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingResponse | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (preselectedPackage) {
      setForm((prev) => ({
        ...prev,
        eventType: preselectedPackage.category,
        selectedPackageId: preselectedPackage.id,
        selectedPackageName: preselectedPackage.name,
      }));
    }
  }, [preselectedPackage]);

  const handlePackageChange = (pkgId: string) => {
    const matched = packages.find((p) => p.id === pkgId);
    setForm((prev) => ({
      ...prev,
      selectedPackageId: pkgId,
      selectedPackageName: matched ? matched.name : pkgId === 'custom' ? 'Custom Consultation' : '',
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const validation = validateBookingInput(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType: 'booking',
          ...form,
        }),
      });
      const data = (await response.json()) as BookingResponse & {
        error?: string;
        errors?: BookingValidationErrors;
      };
      if (!response.ok) {
        if (data.errors) setErrors(data.errors);
        setServerError(data.error || 'Could not submit your booking inquiry. Please try again.');
        return;
      }
      setConfirmation(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setServerError('Network error while submitting your booking inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyWhatsAppText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const minDate = new Date().toISOString().split('T')[0];

  return (
    <div className="bg-[#F7F8F5] min-h-screen">
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-3">
          <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">
            Reserve Your Date · {settings.location}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#171C19]">
            Online Booking Inquiry
          </h1>
          <p className="text-base text-[#171C19]/70 max-w-2xl leading-relaxed">
            Share your celebration details below. Your inquiry is recorded directly in our studio
            schedule and formatted for instant WhatsApp follow-up.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        {confirmation ? (
          <div
            role="status"
            className="bg-[#FFFFFF] border border-[#235347]/30 p-8 sm:p-10 space-y-6"
          >
            <div className="flex items-start gap-3 text-[#235347]">
              <CheckCircle2 className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider font-medium">
                  Inquiry Recorded · Reference {confirmation.inquiry.referenceCode}
                </p>
                <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
                  Thank you, {confirmation.inquiry.fullName}
                </h2>
              </div>
            </div>

            <p className="text-sm text-[#171C19]/75 leading-relaxed">
              Your booking inquiry for <strong>{confirmation.inquiry.eventType}</strong> on{' '}
              <strong className="tabular-nums">{confirmation.inquiry.eventDate}</strong> at{' '}
              <strong>{confirmation.inquiry.eventLocation}</strong> has been saved to the{' '}
              {settings.brandName} studio inbox.
            </p>

            <div className="bg-[#F7F8F5] border border-[#171C19]/10 p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[#235347]">
                  Prepared WhatsApp Booking Message
                </p>
                <button
                  type="button"
                  onClick={() => copyWhatsAppText(confirmation.whatsappMessage)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171C19] hover:text-[#235347] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copied ? 'Copied' : 'Copy Message'}</span>
                </button>
              </div>
              <pre className="text-xs sm:text-sm text-[#171C19]/80 whitespace-pre-wrap font-sans leading-relaxed">
                {confirmation.whatsappMessage}
              </pre>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {confirmation.whatsappUrl ? (
                <a
                  href={confirmation.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] transition-colors"
                >
                  <span>Send via WhatsApp</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <p className="text-xs text-[#171C19]/65">
                  WhatsApp direct launch is awaiting a studio WhatsApp number in Admin Settings. You
                  can copy the prepared message above or email{' '}
                  <a href={`mailto:${settings.email}`} className="underline text-[#235347]">
                    {settings.email}
                  </a>
                  .
                </p>
              )}

              <button
                type="button"
                onClick={() => {
                  setConfirmation(null);
                  setForm({
                    fullName: '',
                    phone: '',
                    email: '',
                    eventType: 'Wedding Photography',
                    eventDate: '',
                    eventLocation: '',
                    selectedPackageId: '',
                    selectedPackageName: '',
                    additionalRequirements: '',
                    message: '',
                    privacyAccepted: false,
                  });
                }}
                className="px-5 py-3 text-sm font-medium border border-[#171C19]/20 text-[#171C19] hover:border-[#235347] transition-colors cursor-pointer"
              >
                Submit Another Inquiry
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 sm:p-10 space-y-6"
          >
            {serverError && (
              <div
                role="alert"
                className="p-4 bg-red-50 border border-red-200 text-sm text-red-800"
              >
                {serverError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="booking-fullName" className="block text-sm font-medium text-[#171C19] mb-1.5">
                  Full Name <span className="text-[#235347]">*</span>
                </label>
                <input
                  id="booking-fullName"
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Kasun & Dilani Perera"
                  className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
                />
                {errors.fullName && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="booking-phone" className="block text-sm font-medium text-[#171C19] mb-1.5">
                  Phone / WhatsApp Number <span className="text-[#235347]">*</span>
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+94 77 123 4567"
                  className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
                />
                {errors.phone && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="booking-email" className="block text-sm font-medium text-[#171C19] mb-1.5">
                  Email Address <span className="text-[#235347]">*</span>
                </label>
                <input
                  id="booking-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
                />
                {errors.email && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="booking-eventType" className="block text-sm font-medium text-[#171C19] mb-1.5">
                  Event Type <span className="text-[#235347]">*</span>
                </label>
                <select
                  id="booking-eventType"
                  required
                  value={form.eventType}
                  onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
                >
                  {PACKAGE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="Portrait Session">Portrait Session</option>
                  <option value="Other Event">Other Event</option>
                </select>
                {errors.eventType && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {errors.eventType}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="booking-eventDate" className="block text-sm font-medium text-[#171C19] mb-1.5">
                  Event Date <span className="text-[#235347]">*</span>
                </label>
                <input
                  id="booking-eventDate"
                  type="date"
                  min={minDate}
                  required
                  value={form.eventDate}
                  onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                  className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
                />
                {errors.eventDate && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {errors.eventDate}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="booking-eventLocation" className="block text-sm font-medium text-[#171C19] mb-1.5">
                  Event Location / Venue <span className="text-[#235347]">*</span>
                </label>
                <input
                  id="booking-eventLocation"
                  type="text"
                  required
                  value={form.eventLocation}
                  onChange={(e) => setForm({ ...form, eventLocation: e.target.value })}
                  placeholder="e.g. Horana / Colombo Hotel"
                  className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
                />
                {errors.eventLocation && (
                  <p role="alert" className="mt-1 text-xs text-red-700">
                    {errors.eventLocation}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="booking-package" className="block text-sm font-medium text-[#171C19] mb-1.5">
                Selected Package
              </label>
              <select
                id="booking-package"
                value={form.selectedPackageId}
                onChange={(e) => handlePackageChange(e.target.value)}
                className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
              >
                <option value="">Select a package (optional)</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name} ({formatLkrPrice(pkg.priceLkr, pkg.priceLabel)})
                  </option>
                ))}
                <option value="custom">Custom Quote / Need Recommendation</option>
              </select>
            </div>

            <div>
              <label htmlFor="booking-requirements" className="block text-sm font-medium text-[#171C19] mb-1.5">
                Additional Requirements
              </label>
              <input
                id="booking-requirements"
                type="text"
                value={form.additionalRequirements}
                onChange={(e) => setForm({ ...form, additionalRequirements: e.target.value })}
                placeholder="e.g. Poruwa ceremony timing, framed enlargements, pre-shoot pairing"
                className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
              />
            </div>

            <div>
              <label htmlFor="booking-message" className="block text-sm font-medium text-[#171C19] mb-1.5">
                Message &amp; Story Details
              </label>
              <textarea
                id="booking-message"
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us a little about your celebration, schedule, or questions..."
                className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 text-[#171C19] focus:border-[#235347]"
              />
            </div>

            {/* Privacy Notice */}
            <div className="bg-[#F7F8F5] border border-[#171C19]/10 p-4 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-[#171C19]/80">
                <input
                  id="booking-privacy"
                  type="checkbox"
                  checked={form.privacyAccepted}
                  onChange={(e) => setForm({ ...form, privacyAccepted: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-[#235347]"
                />
                <span>
                  I agree that {settings.brandName} may use my contact and event details solely to
                  respond to this booking inquiry in accordance with the{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/privacy');
                    }}
                    className="text-[#235347] underline underline-offset-2"
                  >
                    Privacy Policy
                  </a>
                  .
                </span>
              </label>
              {errors.privacyAccepted && (
                <p role="alert" className="text-xs text-red-700 pl-7">
                  {errors.privacyAccepted}
                </p>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3.5 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Submitting Inquiry...' : 'Submit Booking Inquiry'}
              </button>
              <span className="text-xs text-[#171C19]/55">
                Direct inquiries: {settings.email}
              </span>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
