import type { SiteSettings } from '../types/studio';

interface LegalPageProps {
  settings: SiteSettings;
}

export function PrivacyPolicyPage({ settings }: LegalPageProps) {
  return (
    <div className="bg-[#F7F8F5] min-h-screen py-16 lg:py-24">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 bg-[#FFFFFF] border border-[#171C19]/10 p-8 sm:p-12 space-y-6">
        <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">Legal</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171C19]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#171C19]/70 leading-relaxed">
          {settings.brandName} ({settings.location}) respects your privacy and handles all personal
          details shared through our website with care.
        </p>

        <section className="space-y-2">
          <h2 className="font-editorial text-xl font-medium text-[#171C19]">
            Information We Collect
          </h2>
          <p className="text-sm text-[#171C19]/75 leading-relaxed">
            When you submit a booking or contact inquiry, we collect your name, phone number, email
            address, event date, event location, and any notes you choose to provide.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-editorial text-xl font-medium text-[#171C19]">
            How We Use Your Information
          </h2>
          <p className="text-sm text-[#171C19]/75 leading-relaxed">
            Your inquiry details are used solely to verify date availability, prepare photography
            quotations, and communicate with you regarding your event. We never sell or rent your
            contact details to third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-editorial text-xl font-medium text-[#171C19]">
            Data Retention &amp; Contact
          </h2>
          <p className="text-sm text-[#171C19]/75 leading-relaxed">
            To request removal or correction of an inquiry you submitted, please email{' '}
            <a href={`mailto:${settings.email}`} className="text-[#235347] underline">
              {settings.email}
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}

export function TermsPage({ settings }: LegalPageProps) {
  return (
    <div className="bg-[#F7F8F5] min-h-screen py-16 lg:py-24">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 bg-[#FFFFFF] border border-[#171C19]/10 p-8 sm:p-12 space-y-6">
        <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">Legal</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171C19]">
          Terms &amp; Conditions
        </h1>

        <section className="space-y-2">
          <h2 className="font-editorial text-xl font-medium text-[#171C19]">
            1. Booking &amp; Date Reservation
          </h2>
          <p className="text-sm text-[#171C19]/75 leading-relaxed">
            Submitting an online booking inquiry records your interest and checks availability. A
            wedding or event date is confirmed only after mutual agreement and receipt of the agreed
            booking retainer.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-editorial text-xl font-medium text-[#171C19]">
            2. Packages &amp; Custom Quotes
          </h2>
          <p className="text-sm text-[#171C19]/75 leading-relaxed">
            All package inclusions, coverage hours, albums, frames, and LKR pricing are confirmed in
            writing prior to your event. Travel beyond Horana or extended event hours may be quoted
            separately.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-editorial text-xl font-medium text-[#171C19]">
            3. Copyright &amp; Portfolio Usage
          </h2>
          <p className="text-sm text-[#171C19]/75 leading-relaxed">
            All photographs displayed on this website remain the copyright of {settings.brandName}.
            Clients receive personal printing and sharing rights for delivered photographs as outlined
            in their event agreement.
          </p>
        </section>
      </article>
    </div>
  );
}

export function DeploymentGuidePage({ settings }: LegalPageProps) {
  return (
    <div className="bg-[#F7F8F5] min-h-screen py-16 lg:py-24">
      <article className="max-w-4xl mx-auto px-4 sm:px-6 bg-[#FFFFFF] border border-[#171C19]/10 p-8 sm:p-12 space-y-8">
        <div className="space-y-2 border-b border-[#171C19]/10 pb-6">
          <p className="text-xs tracking-[0.2em] uppercase text-[#235347] font-medium">
            Owner Operations Manual
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#171C19]">
            Netlify Deployment, Custom Domain &amp; Content Guide
          </h1>
        </div>

        <section className="space-y-3">
          <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
            1. Deploying to Netlify
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-[#171C19]/80 leading-relaxed">
            <li>Push the project repository to GitHub, GitLab, or Bitbucket.</li>
            <li>
              In Netlify, choose <strong>Add new site -&gt; Import an existing project</strong> and
              connect your repository.
            </li>
            <li>
              Set <strong>Build command</strong> to <code className="bg-[#F7F8F5] px-1.5 py-0.5">npm run build</code>{' '}
              and <strong>Publish directory</strong> to <code className="bg-[#F7F8F5] px-1.5 py-0.5">dist</code>.
            </li>
            <li>
              The included <code className="bg-[#F7F8F5] px-1.5 py-0.5">public/_redirects</code>{' '}
              file routes all SPA URLs cleanly to <code className="bg-[#F7F8F5] px-1.5 py-0.5">index.html</code>.
            </li>
            <li>
              <strong>Full-Stack Backend Note:</strong> Static Netlify hosting serves the frontend
              build. To run the live Express Admin CMS, booking inbox, and image file uploads in
              production, deploy this Node server on Render, Railway, Fly.io, or Cloud Run using{' '}
              <code className="bg-[#F7F8F5] px-1.5 py-0.5">npm run build</code> and{' '}
              <code className="bg-[#F7F8F5] px-1.5 py-0.5">npm start</code>.
            </li>
          </ol>
        </section>

        <section className="space-y-3 pt-6 border-t border-[#171C19]/10">
          <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
            2. Connecting Custom Domain ({settings.websiteUrl.replace(/^https?:\/\//, '')})
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-[#171C19]/80 leading-relaxed">
            <li>
              In Netlify, open <strong>Site configuration -&gt; Domain management -&gt; Add a domain</strong>{' '}
              and enter <code className="bg-[#F7F8F5] px-1.5 py-0.5">indrajithnayomalphotography.online</code>.
            </li>
            <li>
              In your domain registrar DNS settings, add an <strong>A record</strong> for{' '}
              <code className="bg-[#F7F8F5] px-1.5 py-0.5">@</code> pointing to Netlify&apos;s load
              balancer IP (<code className="bg-[#F7F8F5] px-1.5 py-0.5">75.2.60.5</code>) and a{' '}
              <strong>CNAME record</strong> for <code className="bg-[#F7F8F5] px-1.5 py-0.5">www</code>{' '}
              pointing to your <code className="bg-[#F7F8F5] px-1.5 py-0.5">.netlify.app</code> host.
            </li>
            <li>
              Once DNS propagates, enable <strong>Verify DNS &amp; Provision Let&apos;s Encrypt SSL</strong>{' '}
              under HTTPS settings.
            </li>
          </ol>
        </section>

        <section className="space-y-3 pt-6 border-t border-[#171C19]/10">
          <h2 className="font-editorial text-2xl font-medium text-[#171C19]">
            3. Updating Photographs, Packages &amp; Contact Settings
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-[#171C19]/80 leading-relaxed">
            <li>
              Sign in at <strong>/admin</strong>. On first launch, claim your administrator password
              (or set <code className="bg-[#F7F8F5] px-1.5 py-0.5">ADMIN_PASSWORD</code> in server secrets).
            </li>
            <li>
              Use <strong>Portfolio</strong> to upload original JPG, PNG, WebP, or AVIF photos, create
              new wedding/pre-wedding/birthday projects, and set cover frames.
            </li>
            <li>
              Use <strong>Packages</strong> to set real LKR rates, photographer counts, prints,
              frames, and album specifications.
            </li>
            <li>
              Use <strong>Settings</strong> to enter your WhatsApp booking number (e.g.{' '}
              <code className="bg-[#F7F8F5] px-1.5 py-0.5">9477XXXXXXX</code>), Instagram URL, and
              Google Maps embed URL.
            </li>
          </ul>
        </section>
      </article>
    </div>
  );
}
