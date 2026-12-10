import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_STUDIO_STATE } from './src/data/defaultStudioData.ts';
import type {
  AdditionalService,
  BookingInquiry,
  InquiryStatus,
  PhotographyPackage,
  PortfolioProject,
  SiteSettings,
  StudioState,
  UploadedMediaItem,
} from './src/types/studio.ts';
import {
  buildWhatsAppUrl,
  formatWhatsAppBookingMessage,
  isSafeHttpUrl,
  validateBookingInput,
  validateContactInput,
} from './src/utils/studioLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STUDIO_FILE = path.resolve(DATA_DIR, 'studio-data.json');
const INQUIRIES_FILE = path.resolve(DATA_DIR, 'inquiries.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'auth.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Keep session signing secret strictly on server; random fallback if unset
const SESSION_SECRET =
  (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) ||
  crypto.randomBytes(32).toString('hex');

// Simple serialized write queue to prevent concurrent JSON file corruption
let writeQueue: Promise<void> = Promise.resolve();
function enqueueWrite(task: () => void): Promise<void> {
  const next = writeQueue.then(() => {
    task();
  });
  writeQueue = next.catch(() => {});
  return next;
}

function atomicWriteJson(filePath: string, payload: unknown): void {
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function readJsonOrDefault<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      atomicWriteJson(filePath, fallback);
      return structuredClone(fallback);
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function getStudioState(): StudioState {
  const loaded = readJsonOrDefault<StudioState>(STUDIO_FILE, DEFAULT_STUDIO_STATE);
  return {
    ...loaded,
    settings: {
      ...DEFAULT_STUDIO_STATE.settings,
      ...loaded.settings,
    },
  };
}

function getInquiries(): BookingInquiry[] {
  return readJsonOrDefault<BookingInquiry[]>(INQUIRIES_FILE, []);
}

interface StoredAuth {
  passwordHash: string;
  updatedAt: string;
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function readStoredAuth(): StoredAuth | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAuth;
    return parsed && typeof parsed.passwordHash === 'string' && parsed.passwordHash.includes(':')
      ? parsed
      : null;
  } catch {
    return null;
  }
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvPassword(password: string, envPass: string): boolean {
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPass).digest();
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000; // 12 hours
  const payloadObj = { sub: 'admin', exp: expiresAt, nonce: crypto.randomBytes(8).toString('hex') };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return { token: `${payloadB64}.${sig}`, expiresAt };
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    return payload.sub === 'admin' && typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

// Lightweight sliding-window rate limiter
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= maxRequests) {
    rateBuckets.set(key, hits);
    return false;
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }
  next();
}

function detectImageExtension(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  // AVIF: ....ftypavif or ....ftypavis
  if (buf.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') {
      return 'avif';
    }
  }
  return null;
}

async function createApp(): Promise<express.Express> {
  const app = express();
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.json({ limit: '16mb' }));

  // Serve user-uploaded photographs safely
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  // Public Studio Data
  app.get('/api/studio', (_req, res) => {
    const state = getStudioState();
    res.json(state);
  });

  // Public Booking & Contact Inquiry Submission
  app.post('/api/bookings', async (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`booking:${ip}`, 15, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many requests. Please try again in a few minutes.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const inquiryType = body.inquiryType === 'contact' ? 'contact' : 'booking';

    if (inquiryType === 'contact') {
      const contactInput = {
        fullName: String(body.fullName || ''),
        email: String(body.email || ''),
        phone: String(body.phone || ''),
        message: String(body.message || ''),
      };
      const errors = validateContactInput(contactInput);
      if (Object.keys(errors).length > 0) {
        res.status(400).json({ error: 'Please correct the highlighted fields.', errors });
        return;
      }

      const studio = getStudioState();
      const referenceCode = `INP-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
      const inquiry: BookingInquiry = {
        id: crypto.randomUUID(),
        referenceCode,
        inquiryType: 'contact',
        fullName: contactInput.fullName.trim().slice(0, 120),
        phone: contactInput.phone.trim().slice(0, 40),
        email: contactInput.email.trim().slice(0, 160),
        eventType: 'General Inquiry',
        eventDate: '',
        eventLocation: '',
        selectedPackageId: '',
        selectedPackageName: '',
        additionalRequirements: '',
        message: contactInput.message.trim().slice(0, 2000),
        status: 'new',
        createdAt: new Date().toISOString(),
      };

      await enqueueWrite(() => {
        const list = getInquiries();
        list.unshift(inquiry);
        atomicWriteJson(INQUIRIES_FILE, list);
      });

      const whatsappMessage = `Hello ${studio.settings.brandName},\n\nContact Inquiry (${referenceCode}):\nName: ${inquiry.fullName}\nEmail: ${inquiry.email}\nPhone: ${inquiry.phone || 'Not provided'}\nMessage: ${inquiry.message}`;
      const whatsappUrl = buildWhatsAppUrl(studio.settings.whatsappNumber, whatsappMessage);

      res.status(201).json({
        ok: true,
        inquiry,
        whatsappMessage,
        whatsappUrl,
      });
      return;
    }

    const bookingInput = {
      fullName: String(body.fullName || ''),
      phone: String(body.phone || ''),
      email: String(body.email || ''),
      eventType: String(body.eventType || ''),
      eventDate: String(body.eventDate || ''),
      eventLocation: String(body.eventLocation || ''),
      selectedPackageId: String(body.selectedPackageId || ''),
      selectedPackageName: String(body.selectedPackageName || ''),
      additionalRequirements: String(body.additionalRequirements || ''),
      message: String(body.message || ''),
      privacyAccepted: Boolean(body.privacyAccepted),
    };

    const errors = validateBookingInput(bookingInput);
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: 'Please complete all required booking fields.', errors });
      return;
    }

    const studio = getStudioState();
    const referenceCode = `INP-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    const inquiry: BookingInquiry = {
      id: crypto.randomUUID(),
      referenceCode,
      inquiryType: 'booking',
      fullName: bookingInput.fullName.trim().slice(0, 120),
      phone: bookingInput.phone.trim().slice(0, 40),
      email: bookingInput.email.trim().slice(0, 160),
      eventType: bookingInput.eventType.trim().slice(0, 80),
      eventDate: bookingInput.eventDate.trim().slice(0, 30),
      eventLocation: bookingInput.eventLocation.trim().slice(0, 160),
      selectedPackageId: bookingInput.selectedPackageId.trim().slice(0, 80),
      selectedPackageName: bookingInput.selectedPackageName.trim().slice(0, 160),
      additionalRequirements: bookingInput.additionalRequirements.trim().slice(0, 500),
      message: bookingInput.message.trim().slice(0, 2000),
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    await enqueueWrite(() => {
      const list = getInquiries();
      list.unshift(inquiry);
      atomicWriteJson(INQUIRIES_FILE, list);
    });

    const whatsappMessage = formatWhatsAppBookingMessage(
      bookingInput,
      referenceCode,
      studio.settings.brandName
    );
    const whatsappUrl = buildWhatsAppUrl(studio.settings.whatsappNumber, whatsappMessage);

    res.status(201).json({
      ok: true,
      inquiry,
      whatsappMessage,
      whatsappUrl,
    });
  });

  // Admin Auth Status
  app.get('/api/admin/auth-status', (_req, res) => {
    const envPass = getEnvAdminPassword();
    if (envPass) {
      res.json({ requiresSetup: false, envManaged: true });
      return;
    }
    const stored = readStoredAuth();
    res.json({ requiresSetup: !stored, envManaged: false });
  });

  // First-Run Admin Claim / Setup (locks permanently once set or if env ADMIN_PASSWORD is present)
  app.post('/api/admin/setup', async (req, res) => {
    const envPass = getEnvAdminPassword();
    if (envPass || readStoredAuth()) {
      res.status(409).json({ error: 'Administrator credentials are already configured.' });
      return;
    }
    const password = String((req.body as { password?: unknown })?.password || '');
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const passwordHash = hashPasswordScrypt(password);
    await enqueueWrite(() => {
      atomicWriteJson(AUTH_FILE, {
        passwordHash,
        updatedAt: new Date().toISOString(),
      } satisfies StoredAuth);
    });

    const session = signSessionToken();
    res.status(201).json(session);
  });

  // Admin Login
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
      return;
    }

    const password = String((req.body as { password?: unknown })?.password || '');
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPass = getEnvAdminPassword();
    if (envPass) {
      if (!verifyEnvPassword(password, envPass)) {
        res.status(401).json({ error: 'Invalid administrator password.' });
        return;
      }
      res.json(signSessionToken());
      return;
    }

    const stored = readStoredAuth();
    if (!stored) {
      res.status(409).json({ error: 'Admin password has not been claimed yet.' });
      return;
    }

    if (!verifyScryptHash(password, stored.passwordHash)) {
      res.status(401).json({ error: 'Invalid administrator password.' });
      return;
    }

    res.json(signSessionToken());
  });

  // Verify Current Token
  app.get('/api/admin/session', requireAdmin, (_req, res) => {
    res.json({ authenticated: true });
  });

  // Change Admin Password (when not managed by ADMIN_PASSWORD env var)
  app.post('/api/admin/change-password', requireAdmin, async (req, res) => {
    if (getEnvAdminPassword()) {
      res.status(400).json({
        error: 'Password is managed via the ADMIN_PASSWORD environment variable.',
      });
      return;
    }
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: unknown;
      newPassword?: unknown;
    };
    const stored = readStoredAuth();
    if (!stored || !verifyScryptHash(String(currentPassword || ''), stored.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    const nextPass = String(newPassword || '');
    if (nextPass.length < 8 || nextPass.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }
    await enqueueWrite(() => {
      atomicWriteJson(AUTH_FILE, {
        passwordHash: hashPasswordScrypt(nextPass),
        updatedAt: new Date().toISOString(),
      } satisfies StoredAuth);
    });
    res.json({ ok: true });
  });

  // Protected: Update Site Settings & Homepage / About Content
  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    const incoming = req.body as Partial<SiteSettings>;
    const current = getStudioState();

    const urlFields: (keyof SiteSettings)[] = [
      'logoUrl',
      'websiteUrl',
      'instagramUrl',
      'googleMapsEmbedUrl',
      'heroPrimaryImage',
      'heroSecondaryImage',
      'photographerPortraitUrl',
    ];
    for (const field of urlFields) {
      const val = incoming[field];
      if (typeof val === 'string' && val.trim() !== '' && !isSafeHttpUrl(val)) {
        res.status(400).json({ error: `Invalid URL provided for ${field}.` });
        return;
      }
    }

    const updatedSettings: SiteSettings = {
      ...current.settings,
      ...Object.fromEntries(
        Object.entries(incoming).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])
      ),
    };

    await enqueueWrite(() => {
      const state = getStudioState();
      state.settings = updatedSettings;
      atomicWriteJson(STUDIO_FILE, state);
    });

    res.json({ settings: updatedSettings });
  });

  // Protected: Portfolio Projects CRUD
  app.post('/api/admin/projects', requireAdmin, async (req, res) => {
    const body = req.body as Partial<PortfolioProject>;
    if (!body.title?.trim() || !body.category) {
      res.status(400).json({ error: 'Project title and category are required.' });
      return;
    }
    if (body.coverImage && !isSafeHttpUrl(body.coverImage)) {
      res.status(400).json({ error: 'Invalid cover image URL.' });
      return;
    }
    const cleanPhotos = Array.isArray(body.photos)
      ? body.photos
          .filter((p) => p && typeof p.url === 'string' && isSafeHttpUrl(p.url))
          .map((p) => ({
            id: p.id || crypto.randomUUID(),
            url: p.url.trim(),
            alt: String(p.alt || body.title || 'Photography').trim(),
            caption: String(p.caption || '').trim(),
          }))
      : [];

    const newProject: PortfolioProject = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      title: body.title.trim().slice(0, 160),
      category: body.category,
      coverImage: (body.coverImage || cleanPhotos[0]?.url || '').trim(),
      photos: cleanPhotos,
      description: String(body.description || '').trim().slice(0, 1000),
      eventDate: String(body.eventDate || '').trim().slice(0, 40),
      featured: Boolean(body.featured),
      isPlaceholder: cleanPhotos.length === 0 && !body.coverImage,
      createdAt: new Date().toISOString(),
    };

    await enqueueWrite(() => {
      const state = getStudioState();
      state.projects.unshift(newProject);
      atomicWriteJson(STUDIO_FILE, state);
    });

    res.status(201).json({ project: newProject });
  });

  app.put('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const body = req.body as Partial<PortfolioProject>;
    const state = getStudioState();
    const index = state.projects.findIndex((p) => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    if (body.coverImage && !isSafeHttpUrl(body.coverImage)) {
      res.status(400).json({ error: 'Invalid cover image URL.' });
      return;
    }

    const existing = state.projects[index];
    const cleanPhotos = Array.isArray(body.photos)
      ? body.photos
          .filter((p) => p && typeof p.url === 'string' && isSafeHttpUrl(p.url))
          .map((p) => ({
            id: p.id || crypto.randomUUID(),
            url: p.url.trim(),
            alt: String(p.alt || body.title || existing.title).trim(),
            caption: String(p.caption || '').trim(),
          }))
      : existing.photos;

    const updated: PortfolioProject = {
      ...existing,
      title: body.title !== undefined ? body.title.trim().slice(0, 160) : existing.title,
      category: body.category || existing.category,
      coverImage:
        body.coverImage !== undefined
          ? body.coverImage.trim()
          : existing.coverImage || cleanPhotos[0]?.url || '',
      photos: cleanPhotos,
      description:
        body.description !== undefined ? body.description.trim().slice(0, 1000) : existing.description,
      eventDate:
        body.eventDate !== undefined ? body.eventDate.trim().slice(0, 40) : existing.eventDate,
      featured: body.featured !== undefined ? Boolean(body.featured) : existing.featured,
      isPlaceholder: cleanPhotos.length === 0 && !(body.coverImage ?? existing.coverImage),
    };

    await enqueueWrite(() => {
      const latest = getStudioState();
      const idx = latest.projects.findIndex((p) => p.id === id);
      if (idx !== -1) {
        latest.projects[idx] = updated;
        atomicWriteJson(STUDIO_FILE, latest);
      }
    });

    res.json({ project: updated });
  });

  app.delete('/api/admin/projects/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    let removed = false;
    await enqueueWrite(() => {
      const state = getStudioState();
      const next = state.projects.filter((p) => p.id !== id);
      removed = next.length !== state.projects.length;
      if (removed) {
        state.projects = next;
        atomicWriteJson(STUDIO_FILE, state);
      }
    });
    if (!removed) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Protected: Packages CRUD
  app.post('/api/admin/packages', requireAdmin, async (req, res) => {
    const body = req.body as Partial<PhotographyPackage>;
    if (!body.name?.trim() || !body.category) {
      res.status(400).json({ error: 'Package name and category are required.' });
      return;
    }
    const priceLkr =
      typeof body.priceLkr === 'number' && Number.isFinite(body.priceLkr) && body.priceLkr > 0
        ? Math.round(body.priceLkr)
        : null;

    const created: PhotographyPackage = {
      id: `pkg-${crypto.randomUUID().slice(0, 8)}`,
      category: body.category,
      name: body.name.trim().slice(0, 120),
      priceLkr,
      priceLabel: String(body.priceLabel || 'Custom LKR Quote — Edit in Admin').trim().slice(0, 100),
      photographersCount: String(body.photographersCount || 'Configurable').trim().slice(0, 120),
      coverageDetails: String(body.coverageDetails || 'Configurable').trim().slice(0, 200),
      printedPhotos: String(body.printedPhotos || 'Configurable').trim().slice(0, 160),
      frames: String(body.frames || 'Configurable').trim().slice(0, 160),
      albums: String(body.albums || 'Configurable').trim().slice(0, 160),
      includedServices: Array.isArray(body.includedServices)
        ? body.includedServices.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
        : [],
      additionalNotes: String(body.additionalNotes || '').trim().slice(0, 500),
      featuredOnHome: Boolean(body.featuredOnHome),
      isPlaceholder: priceLkr === null && Boolean(body.isPlaceholder ?? true),
    };

    await enqueueWrite(() => {
      const state = getStudioState();
      state.packages.push(created);
      atomicWriteJson(STUDIO_FILE, state);
    });

    res.status(201).json({ pkg: created });
  });

  app.put('/api/admin/packages/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const body = req.body as Partial<PhotographyPackage>;
    const state = getStudioState();
    const index = state.packages.findIndex((p) => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Package not found.' });
      return;
    }

    const existing = state.packages[index];
    const parsedPrice =
      body.priceLkr === null
        ? null
        : typeof body.priceLkr === 'number' && Number.isFinite(body.priceLkr) && body.priceLkr > 0
          ? Math.round(body.priceLkr)
          : existing.priceLkr;

    const updated: PhotographyPackage = {
      ...existing,
      category: body.category || existing.category,
      name: body.name !== undefined ? body.name.trim().slice(0, 120) : existing.name,
      priceLkr: parsedPrice,
      priceLabel:
        body.priceLabel !== undefined ? body.priceLabel.trim().slice(0, 100) : existing.priceLabel,
      photographersCount:
        body.photographersCount !== undefined
          ? body.photographersCount.trim().slice(0, 120)
          : existing.photographersCount,
      coverageDetails:
        body.coverageDetails !== undefined
          ? body.coverageDetails.trim().slice(0, 200)
          : existing.coverageDetails,
      printedPhotos:
        body.printedPhotos !== undefined
          ? body.printedPhotos.trim().slice(0, 160)
          : existing.printedPhotos,
      frames: body.frames !== undefined ? body.frames.trim().slice(0, 160) : existing.frames,
      albums: body.albums !== undefined ? body.albums.trim().slice(0, 160) : existing.albums,
      includedServices: Array.isArray(body.includedServices)
        ? body.includedServices.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
        : existing.includedServices,
      additionalNotes:
        body.additionalNotes !== undefined
          ? body.additionalNotes.trim().slice(0, 500)
          : existing.additionalNotes,
      featuredOnHome:
        body.featuredOnHome !== undefined ? Boolean(body.featuredOnHome) : existing.featuredOnHome,
      isPlaceholder:
        parsedPrice !== null
          ? false
          : body.isPlaceholder !== undefined
            ? Boolean(body.isPlaceholder)
            : existing.isPlaceholder,
    };

    await enqueueWrite(() => {
      const latest = getStudioState();
      const idx = latest.packages.findIndex((p) => p.id === id);
      if (idx !== -1) {
        latest.packages[idx] = updated;
        atomicWriteJson(STUDIO_FILE, latest);
      }
    });

    res.json({ pkg: updated });
  });

  app.delete('/api/admin/packages/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    let removed = false;
    await enqueueWrite(() => {
      const state = getStudioState();
      const next = state.packages.filter((p) => p.id !== id);
      removed = next.length !== state.packages.length;
      if (removed) {
        state.packages = next;
        atomicWriteJson(STUDIO_FILE, state);
      }
    });
    if (!removed) {
      res.status(404).json({ error: 'Package not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Protected: Additional Services
  app.put('/api/admin/additional-services', requireAdmin, async (req, res) => {
    const items = Array.isArray(req.body) ? (req.body as Partial<AdditionalService>[]) : [];
    const cleaned: AdditionalService[] = items
      .filter((s) => s && typeof s.name === 'string' && s.name.trim())
      .map((s) => ({
        id: s.id || `add-${crypto.randomUUID().slice(0, 8)}`,
        name: s.name!.trim().slice(0, 120),
        description: String(s.description || '').trim().slice(0, 300),
        priceLabel: String(s.priceLabel || 'Set LKR rate in Admin').trim().slice(0, 80),
      }));

    await enqueueWrite(() => {
      const state = getStudioState();
      state.additionalServices = cleaned;
      atomicWriteJson(STUDIO_FILE, state);
    });

    res.json({ additionalServices: cleaned });
  });

  // Protected: Inquiries Management
  app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
    res.json({ inquiries: getInquiries() });
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    const status = String((req.body as { status?: unknown })?.status || '') as InquiryStatus;
    if (!['new', 'contacted', 'confirmed', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid status value.' });
      return;
    }

    let updated: BookingInquiry | null = null;
    await enqueueWrite(() => {
      const list = getInquiries();
      const idx = list.findIndex((item) => item.id === id);
      if (idx !== -1) {
        list[idx] = { ...list[idx], status };
        updated = list[idx];
        atomicWriteJson(INQUIRIES_FILE, list);
      }
    });

    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ inquiry: updated });
  });

  app.delete('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    let removed = false;
    await enqueueWrite(() => {
      const list = getInquiries();
      const next = list.filter((item) => item.id !== id);
      removed = next.length !== list.length;
      if (removed) {
        atomicWriteJson(INQUIRIES_FILE, next);
      }
    });
    if (!removed) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Protected: Media Library & Secure Image Upload
  app.get('/api/admin/uploads', requireAdmin, (_req, res) => {
    const uploaded: UploadedMediaItem[] = fs
      .readdirSync(UPLOADS_DIR)
      .filter((f) => /\.(jpg|jpeg|png|webp|avif)$/i.test(f))
      .map((filename) => {
        const stat = fs.statSync(path.resolve(UPLOADS_DIR, filename));
        return {
          filename,
          url: `/uploads/${filename}`,
          uploadedAt: stat.mtime.toISOString(),
        };
      })
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

    const studioAssetsDir = path.resolve(__dirname, 'public', 'assets', 'aistudio');
    const studioBuiltIn: UploadedMediaItem[] = fs.existsSync(studioAssetsDir)
      ? fs
          .readdirSync(studioAssetsDir)
          .filter((f) => /\.(jpg|jpeg|png|webp|avif)$/i.test(f))
          .map((filename) => ({
            filename,
            url: `/assets/aistudio/${filename}`,
            uploadedAt: '2026-01-01T00:00:00.000Z',
          }))
      : [];

    res.json({ uploaded, builtIn: studioBuiltIn });
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const { dataUrl } = req.body as { dataUrl?: unknown };
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      res.status(400).json({ error: 'Please select a valid JPG, PNG, WebP, or AVIF image file.' });
      return;
    }
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
      res.status(400).json({ error: 'Malformed image upload payload.' });
      return;
    }
    const base64Data = dataUrl.slice(commaIdx + 1);
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0 || buffer.length > 12 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be between 1 byte and 12 MB.' });
      return;
    }

    const ext = detectImageExtension(buffer);
    if (!ext) {
      res.status(400).json({
        error: 'Unsupported image format. Only valid JPEG, PNG, WebP, and AVIF images are allowed.',
      });
      return;
    }

    const safeName = `photo-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const destPath = path.resolve(UPLOADS_DIR, safeName);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(destPath, buffer);
    res.status(201).json({
      filename: safeName,
      url: `/uploads/${safeName}`,
      uploadedAt: new Date().toISOString(),
    });
  });

  app.delete('/api/admin/uploads/:filename', requireAdmin, (req, res) => {
    const cleanBase = path.basename(String(req.params.filename || ''));
    const targetPath = path.resolve(UPLOADS_DIR, cleanBase);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Uploaded image not found.' });
      return;
    }
    fs.unlinkSync(targetPath);
    res.json({ ok: true });
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Indrajith Nayomal Photography server listening on http://localhost:${PORT}`);
  });

  return app;
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
