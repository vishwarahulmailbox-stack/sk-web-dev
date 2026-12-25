# SK Interior LLP — Website

A ground-up rebuild of the SK Interior LLP marketing site. No Mobirise, no Bootstrap, no third-party builder — plain, hand-written HTML/CSS/JS that you fully own and can edit directly.

## What's in here

```
index.html            Full one-page site: hero, about, mission, goals, services, projects, ongoing, clients, why us, team, testimonials, contact
thank-you.html         Redirect target after the contact form is submitted
google-apps-script.gs  Old Gmail form script (no longer used; form now uses Web3Forms)
assets/css/main.css    Entire design system (colors, type, layout, components)
assets/js/main.js      Sticky nav, mobile menu, scroll reveal, project filter, carousels, contact form
assets/images/         Photos used on the site, resized and compressed for the web
assets/images/clients/ Client logos (SBI, Mahindra Lifespaces, Newa Group, Oberoi Realty) as SVG
```

## Design

- **Type:** Fraunces (headlines), Inter (body text), JetBrains Mono (every number — sq ft, years, phone, stats), loaded from Google Fonts.
- **Color:** warm espresso ink, plaster/stone background, brass and deep teal accents (teal pulled from your existing logo mark).
- **Signature detail:** the corner-bracket "spec frame" around key photos and the dimension-tick marquee strip — a nod to floor plans and space planning, which is literally one of your services.
- Fully responsive (mobile nav collapses to a hamburger menu below ~860px), keyboard-focus visible on all interactive elements, and respects `prefers-reduced-motion`.

## Content

All copy (about, mission & vision, goals, services, why-us, team, testimonials, contact details) is sourced from your company profile deck. Team photos and all 38 project photos across the 7 named projects (804 Newa Bhakti Park, Duplex Flat Airoli, Sheth Montana, Clubhouse, B Wing Lobby, Samata Clinic, SBI Global IT Center) were extracted directly from that PDF.

Project photos are grouped into a filterable gallery (All / by project name) instead of separate pages — easier to browse, and easier for you to maintain going forward.

## Contact form — Web3Forms

The enquiry form posts to [Web3Forms](https://web3forms.com), which emails each enquiry to **sales@skinteriorllp.com** (name, mobile, email, city, message). Replying to that email goes to the customer.

- The access key is set near the top of `assets/js/main.js` (`WEB3FORMS_ACCESS_KEY`). It is public by design.
- Free plan: 250 enquiries a month.
- A hidden `botcheck` field catches simple spam bots.
- On success the visitor is sent to `thank-you.html`; on failure the form shows the phone number and email.

`google-apps-script.gs` is the old Gmail-based setup and is no longer used.

## Deploying

Static site, no build step:

1. Upload the whole folder (keeping `index.html` and `assets/` as siblings) to Cloudflare Pages, or any static host.
2. Build command: none. Output directory: `/` (project root).

## Testing locally

Don't open `index.html` by double-clicking it from inside a zip — extract fully first, or better, run a local server from this folder:

```
python3 -m http.server 8000
```

then open `http://localhost:8000` in your browser.

## Changing content later

- **Text:** edit directly inside `index.html` — it's plain HTML, organized into clearly commented sections (`<!-- ============ Hero ============ -->` etc.).
- **Colors/fonts:** all defined once at the top of `assets/css/main.css` under `:root` — change a value there and it updates everywhere.
- **Adding a project photo:** drop the image into `assets/images/`, then copy an existing `.project-item` block in the Projects section and update the `src`, `alt`, `data-category`, and `.project-tag` text.

## 3D walkthrough (hero)

The hero is a scroll-driven 3D gallery built with [three.js](https://threejs.org).

- Source: `src/walk.js`
- Browser bundle (committed): `assets/js/walk.min.js`
- Captions, project names and photos come from the `.walk-step` blocks in `index.html`
  (`data-photo` sets the photo on each wall), so text edits don't need a rebuild.

Rebuild the bundle after changing `src/walk.js`:

```bash
npm install three esbuild
npx esbuild src/walk.js --bundle --minify --format=iife --target=es2018 --legal-comments=none --outfile=assets/js/walk.min.js
```

Without WebGL the page falls back to a photo with the same scroll captions.
