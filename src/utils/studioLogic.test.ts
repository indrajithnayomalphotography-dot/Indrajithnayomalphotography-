import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFacebookPageUrl,
  buildWhatsAppUrl,
  filterPackagesByCategory,
  filterProjectsByCategory,
  flattenGalleryPhotos,
  formatLkrPrice,
  formatWhatsAppBookingMessage,
  isSafeHttpUrl,
  validateBookingInput,
  validateContactInput,
} from './studioLogic';
import type { PhotographyPackage, PortfolioProject } from '../types/studio';

test('validateBookingInput rejects missing required fields without substituting defaults', () => {
  const errors = validateBookingInput({
    fullName: '',
    phone: '123',
    email: 'invalid-email',
    eventType: '',
    eventDate: '',
    eventLocation: '',
    selectedPackageId: '',
    selectedPackageName: '',
    additionalRequirements: '',
    message: '',
    privacyAccepted: false,
  });

  assert.ok(errors.fullName);
  assert.ok(errors.phone);
  assert.ok(errors.email);
  assert.ok(errors.eventType);
  assert.ok(errors.eventDate);
  assert.ok(errors.eventLocation);
  assert.ok(errors.privacyAccepted);
});

test('validateBookingInput accepts complete valid booking details', () => {
  const errors = validateBookingInput({
    fullName: 'Kasun Perera',
    phone: '+94 77 123 4567',
    email: 'kasun@example.com',
    eventType: 'Wedding Photography',
    eventDate: '2027-05-14',
    eventLocation: 'Horana, Sri Lanka',
    selectedPackageId: 'pkg-wedding-classic',
    selectedPackageName: 'Wedding Collection — Editable Outline',
    additionalRequirements: 'Morning Poruwa ceremony',
    message: 'Looking forward to discussing availability.',
    privacyAccepted: true,
  });

  assert.deepEqual(errors, {});
});

test('validateContactInput enforces name, email, and message', () => {
  const bad = validateContactInput({
    fullName: 'A',
    email: 'bad',
    phone: '',
    message: 'Hi',
  });
  assert.ok(bad.fullName);
  assert.ok(bad.email);
  assert.ok(bad.message);

  const ok = validateContactInput({
    fullName: 'Nimali Silva',
    email: 'nimali@example.com',
    phone: '0712345678',
    message: 'Would like to ask about graduation dates.',
  });
  assert.deepEqual(ok, {});
});

test('formatLkrPrice renders real LKR value or placeholder label', () => {
  assert.equal(formatLkrPrice(145000, 'Editable placeholder'), 'LKR 145,000');
  assert.equal(formatLkrPrice(null, 'Custom Quote — Set in Admin'), 'Custom Quote — Set in Admin');
  assert.equal(formatLkrPrice(0, 'Set price in Admin'), 'Set price in Admin');
});

test('formatWhatsAppBookingMessage & buildWhatsAppUrl format properly and reject unconfigured numbers', () => {
  const msg = formatWhatsAppBookingMessage(
    {
      fullName: 'Dilshan Fernando',
      phone: '0779876543',
      email: 'dilshan@example.com',
      eventType: 'Homecoming Photography',
      eventDate: '2027-08-21',
      eventLocation: 'Panadura',
      selectedPackageName: 'Homecoming Collection',
      additionalRequirements: 'Evening reception',
      message: 'Please share availability.',
    },
    'INP-2027-104'
  );

  assert.match(msg, /Reference: INP-2027-104/);
  assert.match(msg, /Name: Dilshan Fernando/);
  assert.match(msg, /Event Date: 2027-08-21/);

  assert.equal(buildWhatsAppUrl('', msg), null);
  assert.equal(buildWhatsAppUrl('1234', msg), null);
  const url = buildWhatsAppUrl('+94 77 555 1234', msg);
  assert.ok(url?.startsWith('https://wa.me/94775551234?text='));
});

test('filterProjectsByCategory & flattenGalleryPhotos filter correctly', () => {
  const sampleProjects: PortfolioProject[] = [
    {
      id: 'p1',
      title: 'Kandyan Wedding',
      category: 'Weddings',
      coverImage: '/assets/aistudio/w.jpg',
      photos: [{ id: 'ph1', url: '/assets/aistudio/w.jpg', alt: 'Wedding photo' }],
      description: 'Wedding day',
      featured: true,
      createdAt: '2026-01-01',
    },
    {
      id: 'p2',
      title: 'University Convocation',
      category: 'Graduations',
      coverImage: '/assets/aistudio/g.jpg',
      photos: [
        { id: 'ph2', url: '/assets/aistudio/g.jpg', alt: 'Grad 1' },
        { id: 'ph3', url: '/assets/aistudio/g2.jpg', alt: 'Grad 2' },
      ],
      description: 'Graduation',
      featured: true,
      createdAt: '2026-01-02',
    },
  ];

  assert.equal(filterProjectsByCategory(sampleProjects, 'All').length, 2);
  assert.equal(filterProjectsByCategory(sampleProjects, 'Weddings').length, 1);
  assert.equal(flattenGalleryPhotos(sampleProjects, 'Graduations').length, 2);
});

test('filterPackagesByCategory filters by package category', () => {
  const samplePackages: PhotographyPackage[] = [
    {
      id: '1',
      category: 'Wedding Photography',
      name: 'Signature Wedding',
      priceLkr: null,
      priceLabel: 'Set in Admin',
      photographersCount: 'Editable',
      coverageDetails: 'Editable',
      printedPhotos: 'Editable',
      frames: 'Editable',
      albums: 'Editable',
      includedServices: [],
      additionalNotes: '',
      featuredOnHome: true,
      isPlaceholder: true,
    },
    {
      id: '2',
      category: 'Graduation Photography',
      name: 'Graduation Session',
      priceLkr: null,
      priceLabel: 'Set in Admin',
      photographersCount: 'Editable',
      coverageDetails: 'Editable',
      printedPhotos: 'Editable',
      frames: 'Editable',
      albums: 'Editable',
      includedServices: [],
      additionalNotes: '',
      featuredOnHome: false,
      isPlaceholder: true,
    },
  ];

  assert.equal(filterPackagesByCategory(samplePackages, 'All').length, 2);
  assert.equal(filterPackagesByCategory(samplePackages, 'Wedding Photography').length, 1);
});

test('isSafeHttpUrl blocks javascript: and data: URIs while allowing http/https and relative paths', () => {
  assert.equal(isSafeHttpUrl('https://instagram.com/indrajith'), true);
  assert.equal(isSafeHttpUrl('/assets/aistudio/test.jpg'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
  assert.equal(isSafeHttpUrl('//evil.example.com'), false);
  assert.equal(buildFacebookPageUrl({ facebookPageId: '100082824010157' }), 'https://www.facebook.com/profile.php?id=100082824010157');
});
