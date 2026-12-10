import { useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, Mail, MapPin, MessageCircle } from 'lucide-react';
import type { SiteSettings } from '../types/studio';
import {
  buildFacebookPageUrl,
  buildWhatsAppUrl,
  isSafeHttpUrl,
  validateContactInput,
  type ContactValidationErrors,
} from '../utils/studioLogic';

interface ContactPageProps {
  settings: SiteSettings;
}

export function ContactPage({ settings }: ContactPageProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactValidationErrors>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentRef, setSentRef] = useState<string | null>(null);

  const facebookUrl = buildFacebookPageUrl(settings);
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.brandName}, I have a photography inquiry.`
  );
  const hasInstagram = isSafeHttpUrl(settings.instagramUrl);
  const hasSafeMap = isSafeHttpUrl(settings.googleMapsEmbedUrl);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');
    const validation = validateContactInput({ fullName, email, phone, message });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType: 'contact',
          fullName,
          email,
          phone,
          message,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        inquiry?: { referenceCode: string };
      };
      if (!response.ok) {
        setServerError(data.error || 'Could not send message. Please try again.');
        return;
      }
      setSentRef(data.inquiry?.referenceCode || 'SAVED');
      setFullName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch {
      setServerError('Network error while sending your message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F7F8F5] min-h-screen">
      <section className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-3">
          <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">
            Get in Touch
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#171C19]">
            Contact {settings.brandName}
          </h1>
          <p className="text-base text-[#171C19]/70 max-w-2xl leading-relaxed">
            Reach out directly for availability, custom event quotes, or studio consultations in{' '}
            {settings.location}.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Direct Contact Details */}
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-[#FFFFFF] border border-[#171C19]/12 p-8 space-y-6">
            <div className="space-y-1">
              <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
                {settings.brandName}
              </h2>
              <p className="text-sm text-[#235347]">
                Lead Photographer: {settings.photographerName}
              </p>
            </div>

            <div className="space-y-4 text-sm text-[#171C19]/80 border-t border-[#171C19]/10 pt-5">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#235347] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#171C19]">Location</p>
                  <p>{settings.location}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#235347] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#171C19]">Email</p>
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-[#235347] hover:underline break-all"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#171C19]/10">
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Chat on WhatsApp</span>
                </a>
              ) : (
                <p className="text-xs text-[#171C19]/60 bg-[#F7F8F5] p-3 border border-[#171C19]/10">
                  WhatsApp direct chat button activates once a WhatsApp number is configured in Admin
                  -&gt; Settings.
                </p>
              )}

              <div className="flex flex-wrap gap-3">
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium border border-[#171C19]/20 text-[#171C19] hover:border-[#235347] hover:text-[#235347] transition-colors whitespace-nowrap"
                >
                  <span>Facebook Page</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                {hasInstagram && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium border border-[#171C19]/20 text-[#171C19] hover:border-[#235347] hover:text-[#235347] transition-colors whitespace-nowrap"
                  >
                    <span>Instagram</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Configurable Google Maps Location */}
          {hasSafeMap && (
            <div className="bg-[#FFFFFF] border border-[#171C19]/12 overflow-hidden">
              <div className="px-5 py-3 border-b border-[#171C19]/10 text-xs font-medium text-[#171C19]/70">
                Service Area · {settings.location}
              </div>
              <iframe
                title={`Map of ${settings.location}`}
                src={settings.googleMapsEmbedUrl}
                className="w-full h-64 border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-[#FFFFFF] border border-[#171C19]/12 p-8 sm:p-10">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19] mb-2">
              Send a Direct Message
            </h2>
            <p className="text-sm text-[#171C19]/65 mb-6">
              Messages submitted here are stored safely in our studio inbox.
            </p>

            {sentRef ? (
              <div
                role="status"
                className="p-6 bg-[#DAF1DE]/45 border border-[#235347]/30 space-y-3"
              >
                <div className="flex items-center gap-2 text-[#235347] font-medium text-sm">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  <span>Message Received · Reference {sentRef}</span>
                </div>
                <p className="text-sm text-[#171C19]/80">
                  Thank you for reaching out. {settings.photographerName} will respond via email or
                  phone shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSentRef(null)}
                  className="text-xs font-medium text-[#235347] underline underline-offset-4 cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {serverError && (
                  <div role="alert" className="p-3 bg-red-50 border border-red-200 text-sm text-red-800">
                    {serverError}
                  </div>
                )}

                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#171C19] mb-1.5">
                    Your Name <span className="text-[#235347]">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 focus:border-[#235347]"
                  />
                  {errors.fullName && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-medium text-[#171C19] mb-1.5">
                      Email Address <span className="text-[#235347]">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 focus:border-[#235347]"
                    />
                    {errors.email && (
                      <p role="alert" className="mt-1 text-xs text-red-700">
                        {errors.email}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="contact-phone" className="block text-sm font-medium text-[#171C19] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 focus:border-[#235347]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-[#171C19] mb-1.5">
                    Message <span className="text-[#235347]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 focus:border-[#235347]"
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1 text-xs text-red-700">
                      {errors.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
