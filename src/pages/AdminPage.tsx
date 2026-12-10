import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  ExternalLink,
  KeyRound,
  LogOut,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AdditionalService,
  AppRoute,
  BookingInquiry,
  InquiryStatus,
  PhotographyPackage,
  PortfolioCategory,
  PortfolioProject,
  ProjectPhoto,
  SiteSettings,
  StudioState,
  UploadedMediaItem,
} from '../types/studio';
import {
  PACKAGE_CATEGORIES,
  PORTFOLIO_CATEGORIES,
  buildWhatsAppUrl,
  formatLkrPrice,
} from '../utils/studioLogic';

interface AdminPageProps {
  studio: StudioState;
  onRefreshStudio: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

type AdminTab = 'inquiries' | 'portfolio' | 'packages' | 'content' | 'settings';

export function AdminPage({ studio, onRefreshStudio, onNavigate }: AdminPageProps) {
  // Token kept strictly in React state memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    requiresSetup: boolean;
    envManaged: boolean;
  }>({ loading: true, requiresSetup: false, envManaged: false });

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('inquiries');
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Admin data states
  const [inquiries, setInquiries] = useState<BookingInquiry[]>([]);
  const [mediaLibrary, setMediaLibrary] = useState<{
    uploaded: UploadedMediaItem[];
    builtIn: UploadedMediaItem[];
  }>({ uploaded: [], builtIn: [] });

  // Editable Settings & Content state
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(studio.settings);
  const [additionalDraft, setAdditionalDraft] = useState<AdditionalService[]>(
    studio.additionalServices
  );

  // Project editor state
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectCategory, setNewProjectCategory] = useState<PortfolioCategory>('Weddings');
  const [newProjectDate, setNewProjectDate] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectCover, setNewProjectCover] = useState('');

  // Package editor state
  const [editingPkg, setEditingPkg] = useState<PhotographyPackage | null>(null);
  const [pkgServicesText, setPkgServicesText] = useState('');

  // Password change state
  const [currentPw, setCurrentPw] = useState('');
  const [nextPw, setNextPw] = useState('');

  useEffect(() => {
    setSettingsDraft(studio.settings);
    setAdditionalDraft(studio.additionalServices);
  }, [studio]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data: { requiresSetup: boolean; envManaged: boolean }) => {
        if (active) {
          setAuthStatus({
            loading: false,
            requiresSetup: Boolean(data.requiresSetup),
            envManaged: Boolean(data.envManaged),
          });
        }
      })
      .catch(() => {
        if (active) {
          setAuthStatus({ loading: false, requiresSetup: false, envManaged: false });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const authHeaders = (t: string | null) => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${t || ''}`,
  });

  const loadAdminResources = async (sessionToken: string) => {
    try {
      const [inqRes, upRes] = await Promise.all([
        fetch('/api/admin/inquiries', { headers: { Authorization: `Bearer ${sessionToken}` } }),
        fetch('/api/admin/uploads', { headers: { Authorization: `Bearer ${sessionToken}` } }),
      ]);
      if (inqRes.status === 401 || upRes.status === 401) {
        setToken(null);
        return;
      }
      if (inqRes.ok) {
        const d = (await inqRes.json()) as { inquiries: BookingInquiry[] };
        setInquiries(d.inquiries);
      }
      if (upRes.ok) {
        const m = (await upRes.json()) as {
          uploaded: UploadedMediaItem[];
          builtIn: UploadedMediaItem[];
        };
        setMediaLibrary(m);
      }
    } catch {
      setStatusBanner({ type: 'err', text: 'Failed to load admin resources.' });
    }
  };

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not save administrator password.');
        return;
      }
      setToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setAuthStatus((prev) => ({ ...prev, requiresSetup: false }));
      await loadAdminResources(data.token);
    } catch {
      setAuthError('Network error during administrator setup.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passwordInput) {
      setAuthError('Please enter your administrator password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setToken(data.token);
      setPasswordInput('');
      await loadAdminResources(data.token);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const uploadImageFile = async (
    file: File,
    onSuccessUrl: (url: string) => void
  ) => {
    if (!token) return;
    if (file.size > 12 * 1024 * 1024) {
      setStatusBanner({ type: 'err', text: 'Image must be 12 MB or smaller.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({
            filename: file.name,
            dataUrl: String(reader.result || ''),
          }),
        });
        const data = (await res.json()) as UploadedMediaItem & { error?: string };
        if (!res.ok) {
          setStatusBanner({ type: 'err', text: data.error || 'Image upload failed.' });
          return;
        }
        setMediaLibrary((prev) => ({ ...prev, uploaded: [data, ...prev.uploaded] }));
        onSuccessUrl(data.url);
        setStatusBanner({ type: 'ok', text: `Uploaded ${data.filename}.` });
      } catch {
        setStatusBanner({ type: 'err', text: 'Network error uploading photograph.' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInquiryStatus = async (id: string, status: InquiryStatus) => {
    if (!token) return;
    const res = await fetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setInquiries((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
      setStatusBanner({ type: 'ok', text: `Updated inquiry status to ${status}.` });
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/inquiries/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (res.ok) {
      setInquiries((prev) => prev.filter((item) => item.id !== id));
      setStatusBanner({ type: 'ok', text: 'Inquiry removed.' });
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(settingsDraft),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusBanner({ type: 'err', text: data.error || 'Failed to save settings.' });
      return;
    }
    await onRefreshStudio();
    setStatusBanner({ type: 'ok', text: 'Studio content and settings saved.' });
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !newProjectTitle.trim()) return;
    const photos: ProjectPhoto[] = newProjectCover
      ? [{ id: `ph-${Date.now()}`, url: newProjectCover, alt: newProjectTitle.trim(), caption: '' }]
      : [];

    const res = await fetch('/api/admin/projects', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        title: newProjectTitle,
        category: newProjectCategory,
        eventDate: newProjectDate,
        description: newProjectDesc,
        coverImage: newProjectCover,
        photos,
        featured: true,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusBanner({ type: 'err', text: data.error || 'Could not create project.' });
      return;
    }
    setNewProjectTitle('');
    setNewProjectDate('');
    setNewProjectDesc('');
    setNewProjectCover('');
    await onRefreshStudio();
    setStatusBanner({ type: 'ok', text: 'Portfolio project added.' });
  };

  const handleUpdateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingProject) return;
    const res = await fetch(`/api/admin/projects/${editingProject.id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(editingProject),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusBanner({ type: 'err', text: data.error || 'Could not update project.' });
      return;
    }
    setEditingProject(null);
    await onRefreshStudio();
    setStatusBanner({ type: 'ok', text: 'Portfolio project updated.' });
  };

  const handleDeleteProject = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/projects/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (res.ok) {
      if (editingProject?.id === id) setEditingProject(null);
      await onRefreshStudio();
      setStatusBanner({ type: 'ok', text: 'Portfolio project removed.' });
    }
  };

  const openPackageEditor = (pkg: PhotographyPackage) => {
    setEditingPkg({ ...pkg });
    setPkgServicesText(pkg.includedServices.join('\n'));
  };

  const handleCreatePackage = async () => {
    if (!token) return;
    const res = await fetch('/api/admin/packages', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({
        category: 'Wedding Photography',
        name: 'New Custom Collection',
        priceLkr: null,
        priceLabel: 'Custom LKR Quote — Edit in Admin',
        photographersCount: 'Configurable',
        coverageDetails: 'Configurable hours',
        printedPhotos: 'Configurable',
        frames: 'Configurable',
        albums: 'Configurable',
        includedServices: ['Pre-event consultation', 'Edited digital gallery'],
        additionalNotes: '',
        featuredOnHome: false,
        isPlaceholder: true,
      }),
    });
    const data = (await res.json()) as { pkg?: PhotographyPackage; error?: string };
    if (res.ok && data.pkg) {
      await onRefreshStudio();
      openPackageEditor(data.pkg);
      setStatusBanner({ type: 'ok', text: 'New package created. Edit details below.' });
    }
  };

  const handleSavePackage = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingPkg) return;
    const payload = {
      ...editingPkg,
      includedServices: pkgServicesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    };
    const res = await fetch(`/api/admin/packages/${editingPkg.id}`, {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusBanner({ type: 'err', text: data.error || 'Could not update package.' });
      return;
    }
    setEditingPkg(null);
    await onRefreshStudio();
    setStatusBanner({ type: 'ok', text: 'Package saved.' });
  };

  const handleDeletePackage = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/packages/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (res.ok) {
      if (editingPkg?.id === id) setEditingPkg(null);
      await onRefreshStudio();
      setStatusBanner({ type: 'ok', text: 'Package deleted.' });
    }
  };

  const handleSaveAdditionalServices = async () => {
    if (!token) return;
    const res = await fetch('/api/admin/additional-services', {
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(additionalDraft),
    });
    if (res.ok) {
      await onRefreshStudio();
      setStatusBanner({ type: 'ok', text: 'Additional services saved.' });
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ currentPassword: currentPw, newPassword: nextPw }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatusBanner({ type: 'err', text: data.error || 'Password update failed.' });
      return;
    }
    setCurrentPw('');
    setNextPw('');
    setStatusBanner({ type: 'ok', text: 'Administrator password updated.' });
  };

  const allMediaOptions = [...mediaLibrary.uploaded, ...mediaLibrary.builtIn];

  // Unauthenticated View: Setup or Login
  if (!token) {
    return (
      <div className="bg-[#F7F8F5] min-h-[80vh] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#171C19]/15 p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 bg-[#DAF1DE] text-[#235347] flex items-center justify-center">
              <KeyRound className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#235347] font-medium">
              {studio.settings.brandName}
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
              {authStatus.requiresSetup ? 'Claim Admin Access' : 'Studio Admin Sign In'}
            </h1>
            <p className="text-sm text-[#171C19]/65 leading-relaxed">
              {authStatus.loading
                ? 'Checking server security configuration...'
                : authStatus.requiresSetup
                  ? 'First-time setup: create a secure administrator password (minimum 8 characters) to lock and protect this studio dashboard.'
                  : 'Sign in with your administrator password to manage portfolio galleries, LKR packages, bookings, and site settings.'}
            </p>
          </div>

          {authError && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800">
              {authError}
            </div>
          )}

          {!authStatus.loading && (
            <form
              onSubmit={authStatus.requiresSetup ? handleSetupSubmit : handleLoginSubmit}
              className="space-y-4"
            >
              <div>
                <label htmlFor="admin-password" className="block text-sm font-medium text-[#171C19] mb-1.5">
                  {authStatus.requiresSetup ? 'Create Password' : 'Administrator Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={authStatus.requiresSetup ? 8 : 1}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 focus:border-[#235347]"
                />
              </div>

              {authStatus.requiresSetup && (
                <div>
                  <label htmlFor="admin-confirm-password" className="block text-sm font-medium text-[#171C19] mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="admin-confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full px-4 py-2.5 text-sm bg-[#F7F8F5] border border-[#171C19]/20 focus:border-[#235347]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authSubmitting
                  ? 'Verifying...'
                  : authStatus.requiresSetup
                    ? 'Claim & Open Dashboard'
                    : 'Sign In to Studio'}
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-[#171C19]/10 flex items-center justify-between text-xs text-[#171C19]/55">
            <span>Server-verified authentication</span>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-[#235347] hover:underline cursor-pointer"
            >
              Return to Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  const newCount = inquiries.filter((i) => i.status === 'new').length;
  const confirmedCount = inquiries.filter((i) => i.status === 'confirmed').length;

  return (
    <div className="bg-[#F7F8F5] min-h-screen">
      {/* Top Admin Header */}
      <div className="bg-[#FFFFFF] border-b border-[#171C19]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#235347] font-medium">
              Studio Content Management
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-medium text-[#171C19]">
              Admin Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/deployment-guide')}
              className="px-4 py-2 text-xs font-medium border border-[#171C19]/20 text-[#171C19] hover:border-[#235347] cursor-pointer"
            >
              Netlify &amp; Domain Guide
            </button>
            <button
              type="button"
              onClick={() => setToken(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171C19] text-white hover:bg-[#235347] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 flex flex-wrap gap-2 pb-4">
          {(
            [
              ['inquiries', `Inquiries (${inquiries.length})`],
              ['portfolio', `Portfolio (${studio.projects.length})`],
              ['packages', `Packages (${studio.packages.length})`],
              ['content', 'Homepage & About'],
              ['settings', 'Settings & Security'],
            ] as [AdminTab, string][]
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`px-4 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tabId
                  ? 'bg-[#235347] text-white'
                  : 'bg-[#F7F8F5] text-[#171C19]/75 border border-[#171C19]/10 hover:text-[#171C19]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-8 space-y-8">
        {statusBanner && (
          <div
            role="status"
            className={`p-4 border text-sm flex items-center justify-between gap-4 ${
              statusBanner.type === 'ok'
                ? 'bg-[#DAF1DE]/55 border-[#235347]/30 text-[#171C19]'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <span>{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: INQUIRIES */}
        {activeTab === 'inquiries' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-5">
                <p className="text-xs text-[#171C19]/55">Total Inquiries</p>
                <p className="font-editorial text-3xl text-[#171C19] tabular-nums mt-1">
                  {inquiries.length}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-5">
                <p className="text-xs text-[#171C19]/55">New</p>
                <p className="font-editorial text-3xl text-[#235347] tabular-nums mt-1">
                  {newCount}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-5">
                <p className="text-xs text-[#171C19]/55">Confirmed</p>
                <p className="font-editorial text-3xl text-[#171C19] tabular-nums mt-1">
                  {confirmedCount}
                </p>
              </div>
              <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-5">
                <p className="text-xs text-[#171C19]/55">WhatsApp Status</p>
                <p className="text-sm font-medium text-[#171C19] mt-2">
                  {studio.settings.whatsappNumber ? 'Configured' : 'Not set yet'}
                </p>
              </div>
            </div>

            {inquiries.length === 0 ? (
              <div className="bg-[#FFFFFF] border border-[#171C19]/10 p-10 text-center text-sm text-[#171C19]/65">
                No booking or contact inquiries have been submitted yet.
              </div>
            ) : (
              <div className="space-y-4">
                {inquiries.map((inq) => {
                  const replyWaUrl = buildWhatsAppUrl(
                    inq.phone,
                    `Hello ${inq.fullName}, thank you for contacting ${studio.settings.brandName} regarding ${inq.eventType} (${inq.referenceCode}).`
                  );
                  return (
                    <div
                      key={inq.id}
                      className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#171C19]/10 pb-3">
                        <div>
                          <p className="text-xs text-[#235347] font-medium tabular-nums">
                            {inq.referenceCode} · {inq.inquiryType.toUpperCase()} ·{' '}
                            {new Date(inq.createdAt).toLocaleDateString()}
                          </p>
                          <h2 className="font-editorial text-xl font-medium text-[#171C19]">
                            {inq.fullName}
                          </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <label className="sr-only" htmlFor={`status-${inq.id}`}>
                            Inquiry status for {inq.fullName}
                          </label>
                          <select
                            id={`status-${inq.id}`}
                            value={inq.status}
                            onChange={(e) =>
                              handleInquiryStatus(inq.id, e.target.value as InquiryStatus)
                            }
                            className="px-3 py-1.5 text-xs bg-[#F7F8F5] border border-[#171C19]/20"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="archived">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq.id)}
                            aria-label={`Delete inquiry from ${inq.fullName}`}
                            className="p-2 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm text-[#171C19]/80">
                        <div>
                          <span className="text-[#171C19]/50">Email:</span> {inq.email}
                        </div>
                        <div>
                          <span className="text-[#171C19]/50">Phone:</span> {inq.phone || '—'}
                        </div>
                        <div>
                          <span className="text-[#171C19]/50">Event:</span> {inq.eventType}{' '}
                          {inq.eventDate ? `on ${inq.eventDate}` : ''}
                        </div>
                        {inq.eventLocation && (
                          <div>
                            <span className="text-[#171C19]/50">Location:</span> {inq.eventLocation}
                          </div>
                        )}
                        {inq.selectedPackageName && (
                          <div className="sm:col-span-2">
                            <span className="text-[#171C19]/50">Package:</span>{' '}
                            {inq.selectedPackageName}
                          </div>
                        )}
                      </div>

                      {(inq.additionalRequirements || inq.message) && (
                        <div className="bg-[#F7F8F5] p-3.5 text-xs sm:text-sm text-[#171C19]/80 space-y-1">
                          {inq.additionalRequirements && (
                            <p>
                              <strong>Requirements:</strong> {inq.additionalRequirements}
                            </p>
                          )}
                          {inq.message && (
                            <p>
                              <strong>Message:</strong> {inq.message}
                            </p>
                          )}
                        </div>
                      )}

                      {replyWaUrl && (
                        <div>
                          <a
                            href={replyWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#235347] hover:underline"
                          >
                            <span>Reply to client on WhatsApp</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PORTFOLIO & PHOTO UPLOAD */}
        {activeTab === 'portfolio' && (
          <div className="space-y-8">
            {/* Upload Photo Panel */}
            <div className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-editorial text-xl font-medium text-[#171C19]">
                    Upload Original Photographs
                  </h2>
                  <p className="text-xs text-[#171C19]/65">
                    Supports JPG, PNG, WebP, and AVIF up to 12 MB. Uploaded photos appear in the
                    media picker below.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Upload Photograph</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="sr-only"
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        void uploadImageFile(file, (url) => {
                          setNewProjectCover((prev) => prev || url);
                        });
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {mediaLibrary.uploaded.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-3 pt-2">
                  {mediaLibrary.uploaded.map((item) => (
                    <div key={item.filename} className="border border-[#171C19]/10 p-1 bg-[#F7F8F5]">
                      <img
                        src={item.url}
                        alt={item.filename}
                        className="w-full h-20 object-cover"
                      />
                      <p className="text-[10px] truncate mt-1 text-[#171C19]/70">{item.filename}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add New Project */}
            <form
              onSubmit={handleCreateProject}
              className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 space-y-4"
            >
              <h2 className="font-editorial text-xl font-medium text-[#171C19]">
                Add New Portfolio Project
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="new-proj-title" className="block text-xs font-medium mb-1">
                    Project Title *
                  </label>
                  <input
                    id="new-proj-title"
                    type="text"
                    required
                    value={newProjectTitle}
                    onChange={(e) => setNewProjectTitle(e.target.value)}
                    placeholder="e.g. Nimal & Kavindi Wedding"
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
                <div>
                  <label htmlFor="new-proj-cat" className="block text-xs font-medium mb-1">
                    Category
                  </label>
                  <select
                    id="new-proj-cat"
                    value={newProjectCategory}
                    onChange={(e) => setNewProjectCategory(e.target.value as PortfolioCategory)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  >
                    {PORTFOLIO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-proj-date" className="block text-xs font-medium mb-1">
                    Event Date (Optional)
                  </label>
                  <input
                    id="new-proj-date"
                    type="text"
                    value={newProjectDate}
                    onChange={(e) => setNewProjectDate(e.target.value)}
                    placeholder="e.g. August 2026"
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="new-proj-cover" className="block text-xs font-medium mb-1">
                    Cover Photograph
                  </label>
                  <select
                    id="new-proj-cover"
                    value={newProjectCover}
                    onChange={(e) => setNewProjectCover(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  >
                    <option value="">None (placeholder until uploaded)</option>
                    {allMediaOptions.map((m) => (
                      <option key={m.url} value={m.url}>
                        {m.filename} ({m.url.startsWith('/uploads/') ? 'Uploaded' : 'Studio'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-proj-desc" className="block text-xs font-medium mb-1">
                    Description
                  </label>
                  <input
                    id="new-proj-desc"
                    type="text"
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    placeholder="Short editorial story summary"
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create Project</span>
              </button>
            </form>

            {/* Edit Project Modal / Inline Drawer */}
            {editingProject && (
              <form
                onSubmit={handleUpdateProject}
                className="bg-[#FFFFFF] border-2 border-[#235347] p-6 space-y-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-xl font-medium text-[#171C19]">
                    Editing: {editingProject.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className="text-xs underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Title</label>
                    <input
                      type="text"
                      required
                      value={editingProject.title}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, title: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Category</label>
                    <select
                      value={editingProject.category}
                      onChange={(e) =>
                        setEditingProject({
                          ...editingProject,
                          category: e.target.value as PortfolioCategory,
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    >
                      {PORTFOLIO_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Cover Photo</label>
                    <select
                      value={editingProject.coverImage}
                      onChange={(e) =>
                        setEditingProject({ ...editingProject, coverImage: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    >
                      <option value="">Placeholder</option>
                      {allMediaOptions.map((m) => (
                        <option key={m.url} value={m.url}>
                          {m.filename}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={editingProject.description}
                    onChange={(e) =>
                      setEditingProject({ ...editingProject, description: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium">
                      Project Photographs ({editingProject.photos.length})
                    </span>
                    <select
                      value=""
                      onChange={(e) => {
                        const url = e.target.value;
                        if (!url) return;
                        setEditingProject({
                          ...editingProject,
                          coverImage: editingProject.coverImage || url,
                          photos: [
                            ...editingProject.photos,
                            {
                              id: `ph-${Date.now()}`,
                              url,
                              alt: editingProject.title,
                              caption: '',
                            },
                          ],
                        });
                      }}
                      className="px-3 py-1.5 text-xs bg-[#F7F8F5] border border-[#171C19]/20"
                    >
                      <option value="">+ Add photo from library...</option>
                      {allMediaOptions.map((m) => (
                        <option key={m.url} value={m.url}>
                          {m.filename}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {editingProject.photos.map((photo, idx) => (
                      <div key={photo.id} className="border border-[#171C19]/15 p-2 space-y-1">
                        <img src={photo.url} alt={photo.alt} className="w-full h-24 object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProject({
                              ...editingProject,
                              photos: editingProject.photos.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-xs text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Save Project Changes</span>
                </button>
              </form>
            )}

            {/* Existing Projects List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studio.projects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-[#FFFFFF] border border-[#171C19]/12 p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs text-[#235347] font-medium">
                      {proj.category} · {proj.photos.length} photos
                    </p>
                    <h3 className="font-editorial text-lg font-medium text-[#171C19] truncate">
                      {proj.title}
                    </h3>
                    <p className="text-xs text-[#171C19]/65 line-clamp-2">{proj.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingProject({ ...proj })}
                      className="px-3 py-1.5 text-xs border border-[#171C19]/20 hover:border-[#235347] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(proj.id)}
                      aria-label={`Delete project ${proj.title}`}
                      className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PACKAGES & LKR PRICING */}
        {activeTab === 'packages' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
                  Photography Packages
                </h2>
                <p className="text-xs text-[#171C19]/65">
                  Set real LKR prices, photographer counts, prints, frames, and albums.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreatePackage}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Package</span>
              </button>
            </div>

            {editingPkg && (
              <form
                onSubmit={handleSavePackage}
                className="bg-[#FFFFFF] border-2 border-[#235347] p-6 space-y-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-xl font-medium text-[#171C19]">
                    Editing Package: {editingPkg.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingPkg(null)}
                    className="text-xs underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="pkg-name" className="block text-xs font-medium mb-1">
                      Package Name
                    </label>
                    <input
                      id="pkg-name"
                      type="text"
                      required
                      value={editingPkg.name}
                      onChange={(e) => setEditingPkg({ ...editingPkg, name: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="pkg-category" className="block text-xs font-medium mb-1">
                      Category
                    </label>
                    <select
                      id="pkg-category"
                      value={editingPkg.category}
                      onChange={(e) =>
                        setEditingPkg({
                          ...editingPkg,
                          category: e.target.value as PhotographyPackage['category'],
                        })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    >
                      {PACKAGE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pkg-price-lkr" className="block text-xs font-medium mb-1">
                      Price in LKR (leave blank for custom quote)
                    </label>
                    <input
                      id="pkg-price-lkr"
                      type="number"
                      min={0}
                      value={editingPkg.priceLkr ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        setEditingPkg({
                          ...editingPkg,
                          priceLkr: raw === '' ? null : Number(raw),
                        });
                      }}
                      placeholder="e.g. 145000"
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20 tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="pkg-photographers" className="block text-xs font-medium mb-1">
                      Photographers Count
                    </label>
                    <input
                      id="pkg-photographers"
                      type="text"
                      value={editingPkg.photographersCount}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, photographersCount: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="pkg-coverage" className="block text-xs font-medium mb-1">
                      Event Coverage Details
                    </label>
                    <input
                      id="pkg-coverage"
                      type="text"
                      value={editingPkg.coverageDetails}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, coverageDetails: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="pkg-prints" className="block text-xs font-medium mb-1">
                      Printed Photographs
                    </label>
                    <input
                      id="pkg-prints"
                      type="text"
                      value={editingPkg.printedPhotos}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, printedPhotos: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="pkg-albums" className="block text-xs font-medium mb-1">
                      Albums &amp; Frames
                    </label>
                    <input
                      id="pkg-albums"
                      type="text"
                      value={editingPkg.albums}
                      onChange={(e) => setEditingPkg({ ...editingPkg, albums: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="pkg-services" className="block text-xs font-medium mb-1">
                    Included Services (one per line)
                  </label>
                  <textarea
                    id="pkg-services"
                    rows={4}
                    value={pkgServicesText}
                    onChange={(e) => setPkgServicesText(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPkg.featuredOnHome}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, featuredOnHome: e.target.checked })
                      }
                      className="accent-[#235347]"
                    />
                    <span>Feature on Homepage</span>
                  </label>

                  <button
                    type="submit"
                    className="px-6 py-2.5 text-xs font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer"
                  >
                    Save Package
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {studio.packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="bg-[#FFFFFF] border border-[#171C19]/12 p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#235347] font-medium">{pkg.category}</p>
                    <h3 className="font-editorial text-lg font-medium text-[#171C19]">{pkg.name}</h3>
                    <p className="text-sm font-medium text-[#171C19]/85 tabular-nums">
                      {formatLkrPrice(pkg.priceLkr, pkg.priceLabel)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openPackageEditor(pkg)}
                      className="px-3 py-1.5 text-xs border border-[#171C19]/20 hover:border-[#235347] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePackage(pkg.id)}
                      aria-label={`Delete package ${pkg.name}`}
                      className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Additional Services Editor */}
            <div className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-xl font-medium text-[#171C19]">
                  Additional Services
                </h3>
                <button
                  type="button"
                  onClick={handleSaveAdditionalServices}
                  className="px-4 py-2 text-xs font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer"
                >
                  Save Additional Services
                </button>
              </div>
              <div className="space-y-3">
                {additionalDraft.map((srv, idx) => (
                  <div key={srv.id} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      aria-label={`Additional service ${idx + 1} name`}
                      value={srv.name}
                      onChange={(e) => {
                        const next = [...additionalDraft];
                        next[idx] = { ...srv, name: e.target.value };
                        setAdditionalDraft(next);
                      }}
                      className="px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                    <input
                      type="text"
                      aria-label={`Additional service ${idx + 1} description`}
                      value={srv.description}
                      onChange={(e) => {
                        const next = [...additionalDraft];
                        next[idx] = { ...srv, description: e.target.value };
                        setAdditionalDraft(next);
                      }}
                      className="px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                    <input
                      type="text"
                      aria-label={`Additional service ${idx + 1} price label`}
                      value={srv.priceLabel}
                      onChange={(e) => {
                        const next = [...additionalDraft];
                        next[idx] = { ...srv, priceLabel: e.target.value };
                        setAdditionalDraft(next);
                      }}
                      className="px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: HOMEPAGE & ABOUT CONTENT */}
        {activeTab === 'content' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 sm:p-8 space-y-6"
          >
            <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
              Homepage &amp; About Content
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium mb-1">Hero Headline</label>
                <input
                  type="text"
                  value={settingsDraft.heroTitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Hero Supporting Text</label>
                <input
                  type="text"
                  value={settingsDraft.heroSubtitle}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Hero Primary Photograph</label>
                <select
                  value={settingsDraft.heroPrimaryImage}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroPrimaryImage: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                >
                  {allMediaOptions.map((m) => (
                    <option key={m.url} value={m.url}>
                      {m.filename}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Hero Secondary Photograph</label>
                <select
                  value={settingsDraft.heroSecondaryImage}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroSecondaryImage: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                >
                  {allMediaOptions.map((m) => (
                    <option key={m.url} value={m.url}>
                      {m.filename}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Introduction Heading</label>
                <input
                  type="text"
                  value={settingsDraft.introHeading}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, introHeading: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Photographer Portrait</label>
                <select
                  value={settingsDraft.photographerPortraitUrl}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, photographerPortraitUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                >
                  <option value="">Studio Portrait Placeholder</option>
                  {allMediaOptions.map((m) => (
                    <option key={m.url} value={m.url}>
                      {m.filename}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="content-studio-logo" className="block text-xs font-medium mb-1">
                  Studio Signature Logo
                </label>
                <select
                  id="content-studio-logo"
                  value={settingsDraft.logoUrl || ''}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                >
                  <option value="">Wordmark Only</option>
                  {allMediaOptions.map((m) => (
                    <option key={m.url} value={m.url}>
                      {m.filename}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Introduction Body</label>
              <textarea
                rows={3}
                value={settingsDraft.introBody}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, introBody: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">About Page Quote</label>
              <textarea
                rows={2}
                value={settingsDraft.aboutQuote}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, aboutQuote: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium mb-1">About Biography</label>
                <textarea
                  rows={3}
                  value={settingsDraft.aboutBio}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, aboutBio: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Photography Philosophy</label>
                <textarea
                  rows={3}
                  value={settingsDraft.aboutPhilosophy}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, aboutPhilosophy: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer"
            >
              Save Homepage &amp; About Content
            </button>
          </form>
        )}

        {/* TAB 5: CONTACT SETTINGS & SECURITY */}
        {activeTab === 'settings' && (
          <div className="space-y-8">
            <form
              onSubmit={handleSaveSettings}
              className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 sm:p-8 space-y-5"
            >
              <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
                Studio Contact, Social &amp; WhatsApp Settings
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="set-email" className="block text-xs font-medium mb-1">
                    Studio Email
                  </label>
                  <input
                    id="set-email"
                    type="email"
                    value={settingsDraft.email}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
                <div>
                  <label htmlFor="set-whatsapp" className="block text-xs font-medium mb-1">
                    WhatsApp Number (Country code + digits, e.g. 94771234567)
                  </label>
                  <input
                    id="set-whatsapp"
                    type="text"
                    value={settingsDraft.whatsappNumber}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                    }
                    placeholder="9477XXXXXXX"
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
                <div>
                  <label htmlFor="set-fb" className="block text-xs font-medium mb-1">
                    Facebook Page ID
                  </label>
                  <input
                    id="set-fb"
                    type="text"
                    value={settingsDraft.facebookPageId}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, facebookPageId: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
                <div>
                  <label htmlFor="set-ig" className="block text-xs font-medium mb-1">
                    Instagram Profile URL (Optional)
                  </label>
                  <input
                    id="set-ig"
                    type="url"
                    value={settingsDraft.instagramUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, instagramUrl: e.target.value })
                    }
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="set-maps" className="block text-xs font-medium mb-1">
                    Google Maps Embed URL
                  </label>
                  <input
                    id="set-maps"
                    type="url"
                    value={settingsDraft.googleMapsEmbedUrl}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, googleMapsEmbedUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-3 text-sm font-medium bg-[#235347] text-white hover:bg-[#1a3e35] cursor-pointer"
              >
                Save Studio Settings
              </button>
            </form>

            {!authStatus.envManaged && (
              <form
                onSubmit={handleChangePassword}
                className="bg-[#FFFFFF] border border-[#171C19]/12 p-6 sm:p-8 space-y-4 max-w-xl"
              >
                <h3 className="font-editorial text-xl font-medium text-[#171C19]">
                  Update Administrator Password
                </h3>
                <div>
                  <label className="block text-xs font-medium mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    New Password (min 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={nextPw}
                    onChange={(e) => setNextPw(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F8F5] border border-[#171C19]/20"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-medium bg-[#171C19] text-white hover:bg-[#235347] cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
