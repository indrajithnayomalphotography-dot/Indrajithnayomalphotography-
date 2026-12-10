# Indrajith Nayomal Photography — Deployment & Content Guide

## 1. Deploying to Netlify (Static Portfolio & Client App)

Because Netlify hosts static builds (`dist/`) and optional Serverless Functions:

1. **Connect Repository to Netlify**
   - Sign in to [Netlify](https://app.netlify.com/) and choose **Add new site -> Import an existing project**.
   - Select your Git repository.
2. **Configure Build Settings**
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. **Add SPA Redirect Rule (`public/_redirects`)**
   - Included at `/public/_redirects` (`/* /index.html 200`) so direct links like `/portfolio`, `/packages`, `/book`, and `/contact` resolve cleanly on Netlify.
4. **Full-Stack Backend & Admin CMS Note**
   - The included Express backend (`server.ts`) handles persistent database files (`data/*.json`), secure admin login, booking inquiry inbox, and image file uploads (`/uploads/*`).
   - Static Netlify hosting alone does not run a long-lived `node server.ts` process. To run the live Admin CMS, booking inbox, and image uploads in production, deploy the full-stack Node app to a Node host (such as **Render**, **Railway**, **Fly.io**, or **Google Cloud Run**) using `npm run build` and `npm start`, or migrate the `/api/*` routes to Netlify Functions + external database/object storage.

## 2. Connecting Your Custom Domain (`indrajithnayomalphotography.online`)

1. In Netlify: go to **Site configuration -> Domain management -> Add a domain** and enter `indrajithnayomalphotography.online`.
2. In your Domain Registrar DNS panel:
   - Add an **A record** for `@` (root domain) pointing to Netlify's load balancer IP shown in Netlify DNS settings (`75.2.60.5`).
   - Add a **CNAME record** for `www` pointing to `<your-site-name>.netlify.app`.
3. Wait for DNS propagation (usually 15 minutes to a few hours), then enable **Force HTTPS (Let's Encrypt SSL)** under **Domain management -> HTTPS**.

## 3. Updating Images, Packages & Website Content

1. **Via the Built-In Admin Dashboard (`/admin`)**
   - Visit `/admin`. On first launch (when `ADMIN_PASSWORD` is not set in `.env`), create your administrator password securely on the server.
   - Use **Portfolio** to upload original high-resolution JPG, PNG, WebP, or AVIF images (up to 12 MB each), organize projects into Weddings, Pre-Weddings, Homecoming, Birthdays, Graduations, or Portraits, and set cover photos.
   - Use **Packages** to replace editable placeholder packages with real LKR pricing, coverage hours, photographer counts, prints, frames, and albums.
   - Use **Homepage & About** to swap hero photographs, update your photographer portrait, and edit welcome copy.
   - Use **Settings** to configure your WhatsApp booking number (e.g. `9477XXXXXXX`), Instagram URL, Facebook Page ID, and Google Maps embed URL.
2. **Environment Variables (Production Security)**
   - Set `ADMIN_PASSWORD` and `SESSION_SECRET` in your hosting provider's Secrets / Environment Variables panel before publishing publicly.
