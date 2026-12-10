import type {
  PackageCategory,
  PhotographyPackage,
  PortfolioCategory,
  PortfolioProject,
  ProjectPhoto,
  SiteSettings,
} from '../types/studio';

export const PORTFOLIO_CATEGORIES: readonly PortfolioCategory[] = [
  'Weddings',
  'Pre-Weddings',
  'Homecoming',
  'Birthdays',
  'Graduations',
  'Portraits',
] as const;

export const PACKAGE_CATEGORIES: readonly PackageCategory[] = [
  'Wedding Photography',
  'Pre-Shoot Photography',
  'Homecoming Photography',
  'Birthday Photography',
  'Graduation Photography',
] as const;

export interface BookingFormInput {
  fullName: string;
  phone: string;
  email: string;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  selectedPackageId: string;
  selectedPackageName: string;
  additionalRequirements: string;
  message: string;
  privacyAccepted: boolean;
}

export type BookingValidationErrors = Partial<Record<keyof BookingFormInput, string>>;

export function validateBookingInput(input: BookingFormInput): BookingValidationErrors {
  const errors: BookingValidationErrors = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const digits = input.phone.replace(/[^\d+]/g, '');
  if (!digits || digits.replace(/\+/g, '').length < 9) {
    errors.phone = 'Please enter a valid contact phone or WhatsApp number.';
  }

  const emailTrimmed = input.email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailTrimmed || !emailRegex.test(emailTrimmed)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!input.eventType.trim()) {
    errors.eventType = 'Please select an event type.';
  }

  if (!input.eventDate.trim()) {
    errors.eventDate = 'Please select your event date.';
  } else {
    const parsed = Date.parse(input.eventDate);
    if (Number.isNaN(parsed)) {
      errors.eventDate = 'Please choose a valid calendar date.';
    }
  }

  if (!input.eventLocation.trim()) {
    errors.eventLocation = 'Please enter your event location or venue.';
  }

  if (!input.privacyAccepted) {
    errors.privacyAccepted = 'Please acknowledge the privacy notice before submitting.';
  }

  return errors;
}

export interface ContactFormInput {
  fullName: string;
  email: string;
  phone: string;
  message: string;
}

export type ContactValidationErrors = Partial<Record<keyof ContactFormInput, string>>;

export function validateContactInput(input: ContactFormInput): ContactValidationErrors {
  const errors: ContactValidationErrors = {};
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your name.';
  }
  const emailTrimmed = input.email.trim();
  if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.message.trim() || input.message.trim().length < 5) {
    errors.message = 'Please include a brief message.';
  }
  return errors;
}

export function formatLkrPrice(priceLkr: number | null, fallbackLabel: string): string {
  if (typeof priceLkr === 'number' && Number.isFinite(priceLkr) && priceLkr > 0) {
    return `LKR ${new Intl.NumberFormat('en-LK').format(Math.round(priceLkr))}`;
  }
  return fallbackLabel.trim() || 'Editable placeholder — set price in Admin';
}

export function formatWhatsAppBookingMessage(
  input: Pick<
    BookingFormInput,
    | 'fullName'
    | 'phone'
    | 'email'
    | 'eventType'
    | 'eventDate'
    | 'eventLocation'
    | 'selectedPackageName'
    | 'additionalRequirements'
    | 'message'
  >,
  referenceCode?: string,
  brandName = 'Indrajith Nayomal Photography'
): string {
  const lines = [
    `Hello ${brandName},`,
    '',
    'I would like to inquire about booking a photography session:',
    ...(referenceCode ? [`Reference: ${referenceCode}`] : []),
    `Name: ${input.fullName.trim()}`,
    `Phone: ${input.phone.trim()}`,
    `Email: ${input.email.trim()}`,
    `Event Type: ${input.eventType.trim()}`,
    `Event Date: ${input.eventDate.trim()}`,
    `Location: ${input.eventLocation.trim()}`,
    `Selected Package: ${input.selectedPackageName.trim() || 'Not specified yet'}`,
  ];

  if (input.additionalRequirements.trim()) {
    lines.push(`Additional Requirements: ${input.additionalRequirements.trim()}`);
  }
  if (input.message.trim()) {
    lines.push(`Message: ${input.message.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string | null {
  const digits = whatsappNumber.replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) {
    return null;
  }
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function filterProjectsByCategory(
  projects: PortfolioProject[],
  category: PortfolioCategory | 'All'
): PortfolioProject[] {
  if (category === 'All') {
    return projects;
  }
  return projects.filter((p) => p.category === category);
}

export interface GallerySlide extends ProjectPhoto {
  projectId: string;
  projectTitle: string;
  category: PortfolioCategory;
  eventDate?: string;
}

export function flattenGalleryPhotos(
  projects: PortfolioProject[],
  category: PortfolioCategory | 'All'
): GallerySlide[] {
  const filtered = filterProjectsByCategory(projects, category);
  const slides: GallerySlide[] = [];
  for (const project of filtered) {
    for (const photo of project.photos) {
      if (photo.url) {
        slides.push({
          ...photo,
          projectId: project.id,
          projectTitle: project.title,
          category: project.category,
          eventDate: project.eventDate,
        });
      }
    }
  }
  return slides;
}

export function filterPackagesByCategory(
  packages: PhotographyPackage[],
  category: PackageCategory | 'All'
): PhotographyPackage[] {
  if (category === 'All') {
    return packages;
  }
  return packages.filter((pkg) => pkg.category === category);
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildFacebookPageUrl(settings: Pick<SiteSettings, 'facebookPageId'>): string {
  const cleanId = settings.facebookPageId.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!cleanId) {
    return 'https://www.facebook.com';
  }
  return `https://www.facebook.com/profile.php?id=${cleanId}`;
}
