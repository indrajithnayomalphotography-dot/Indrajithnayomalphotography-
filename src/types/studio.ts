export type PortfolioCategory =
  | 'Weddings'
  | 'Pre-Weddings'
  | 'Homecoming'
  | 'Birthdays'
  | 'Graduations'
  | 'Portraits';

export type PackageCategory =
  | 'Wedding Photography'
  | 'Pre-Shoot Photography'
  | 'Homecoming Photography'
  | 'Birthday Photography'
  | 'Graduation Photography';

export type InquiryStatus = 'new' | 'contacted' | 'confirmed' | 'archived';

export interface ProjectPhoto {
  id: string;
  url: string;
  alt: string;
  caption?: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  category: PortfolioCategory;
  coverImage: string;
  photos: ProjectPhoto[];
  description: string;
  eventDate?: string;
  featured: boolean;
  isPlaceholder?: boolean;
  createdAt: string;
}

export interface PhotographyPackage {
  id: string;
  category: PackageCategory;
  name: string;
  priceLkr: number | null;
  priceLabel: string;
  photographersCount: string;
  coverageDetails: string;
  printedPhotos: string;
  frames: string;
  albums: string;
  includedServices: string[];
  additionalNotes: string;
  featuredOnHome: boolean;
  isPlaceholder: boolean;
}

export interface AdditionalService {
  id: string;
  name: string;
  description: string;
  priceLabel: string;
}

export interface BookingInquiry {
  id: string;
  referenceCode: string;
  inquiryType: 'booking' | 'contact';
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
  status: InquiryStatus;
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  logoUrl?: string;
  photographerName: string;
  slogan: string;
  location: string;
  sinceYear: string;
  websiteUrl: string;
  email: string;
  whatsappNumber: string;
  facebookPageId: string;
  instagramUrl: string;
  googleMapsEmbedUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryImage: string;
  heroSecondaryImage: string;
  introHeading: string;
  introBody: string;
  photographerPortraitUrl: string;
  aboutQuote: string;
  aboutBio: string;
  aboutPhilosophy: string;
  aboutApproach: string;
  ctaHeading: string;
  ctaSubheading: string;
}

export interface StudioState {
  settings: SiteSettings;
  projects: PortfolioProject[];
  packages: PhotographyPackage[];
  additionalServices: AdditionalService[];
}

export interface UploadedMediaItem {
  filename: string;
  url: string;
  uploadedAt: string;
}

export type AppRoute =
  | '/'
  | '/about'
  | '/portfolio'
  | '/packages'
  | '/gallery'
  | '/book'
  | '/contact'
  | '/admin'
  | '/privacy'
  | '/terms'
  | '/deployment-guide';
