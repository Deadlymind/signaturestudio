# Deploying SignatureStudio

SignatureStudio has no backend, database or secrets. Every route is prerendered as static content, so it can be hosted anywhere that runs Next.js — or as plain static files.

## 1. Prerequisites

- Node.js 20.9+ (developed with Node 22)
- npm 10+

```bash
npm ci
npm run check      # lint + typecheck + production build
```

## 2. Environment variables

| Variable               | Required    | Example                         | Used for                                                     |
| ---------------------- | ----------- | ------------------------------- | ------------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL` | Recommended | `https://signaturestudio.app`   | Canonical URLs, Open Graph `metadataBase`, sitemap, robots   |

If it is not set, URLs fall back to `http://localhost:3000`, which is fine locally but wrong for SEO in production. It is read at **build time**, so set it before `npm run build`.

## 3. Vercel (recommended)

1. Push the project to a Git repository (GitHub, GitLab or Bitbucket).
2. In Vercel: **Add New → Project**, import the repository. The Next.js preset is detected automatically.
3. Under **Environment Variables**, add `NEXT_PUBLIC_SITE_URL` with your production domain.
4. Click **Deploy**. Add a custom domain under **Settings → Domains** and redeploy so the variable matches it.

Or from the CLI:

```bash
npm i -g vercel
vercel                                   # preview deployment
vercel env add NEXT_PUBLIC_SITE_URL      # production value
vercel --prod
```

## 4. Netlify

Netlify detects Next.js and installs its runtime automatically.

- Build command: `npm run build`
- Publish directory: `.next`
- Environment: `NEXT_PUBLIC_SITE_URL=https://your-domain`

## 5. Any Node.js host (Docker, VPS, Railway, Render, Fly.io)

```bash
npm ci
NEXT_PUBLIC_SITE_URL=https://your-domain npm run build
npm start -- -p 3000
```

Minimal Dockerfile:

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
docker build --build-arg NEXT_PUBLIC_SITE_URL=https://your-domain -t signaturestudio .
docker run -p 3000:3000 signaturestudio
```

Put the container behind a reverse proxy (Caddy, Nginx, a platform load balancer) that terminates **HTTPS** — the async Clipboard API used for "Copy signature" only works in secure contexts (HTTPS or `localhost`). Over plain HTTP the app falls back to the selection-based copy, which works in most browsers but is less reliable.

## 6. Post-deployment checklist

- [ ] `https://your-domain/` loads, and the theme toggle works
- [ ] `/editor` loads, edits autosave (reload the page — your changes are still there)
- [ ] **Copy signature** pastes a formatted signature into Gmail's signature box
- [ ] **Download HTML** and **Export/Import configuration** work
- [ ] `/sitemap.xml` and `/robots.txt` contain your domain (not `localhost`)
- [ ] `/opengraph-image` renders; test a link preview with a social-card validator
- [ ] Submit the sitemap in Google Search Console

## 7. Privacy and third parties

- User data never leaves the browser; it is stored in `localStorage` under `signaturestudio:*` keys.
- The app itself loads no analytics or trackers. If you add any, update the privacy claims on the landing page and FAQ.
- Third-party requests made **by the preview and by recipients' email clients**: social/contact icons from `img.icons8.com`, plus whatever image URLs the user enters. Sample images in the default configuration come from `randomuser.me` and `placehold.co`; replace them in `src/lib/signature/defaults.ts` with your own hosted assets if you prefer.
- Fonts (Geist) are self-hosted by `next/font` at build time; the build machine needs internet access to fetch them once.
