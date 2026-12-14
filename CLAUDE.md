# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal "build in public" site built with Astro, in English (`/`, the default) and Spanish (`/es/`). The home page lists the projects in progress (with a live building-time counter) and the shipped products with their real metrics. The health page (`/health/`, `/es/salud/`) shows sleep, recovery and training from WHOOP.

## Commands

Requires Node >= 22.23.4 (see `.nvmrc`; Astro 7).

```bash
npm run dev      # Start dev server at localhost:4321
npm run build    # Production build
npm run preview  # Preview production build
npm run health:sync  # Refresh src/data/health.json from WHOOP (needs the credentials)
npm run whoop:auth   # One-time WHOOP login; stores the credentials as repo secrets
```

## Project Structure

```
src/
├── components/
│   ├── HomePage.astro     # The home page (hero, project cards, about, coming soon); takes `lang`
│   ├── HealthPage.astro   # The health page (today, recovery, sleep, training); takes `lang`
│   ├── GithubStats.astro  # GitHub contributions of the last year on the home page
│   ├── HealthTeaser.astro # Health card in the hero (three rings), links to the health page
│   ├── Rings.astro        # Sleep / recovery / strain rings for one day
│   ├── LineChart.astro    # Single-series line chart used by the health page
│   ├── HeroPhysics.astro  # Falling, draggable logo tiles in the hero (tech + own brands)
│   ├── SocialLinks.astro  # GitHub / LinkedIn / X / Instagram icons
│   └── WhereNow.astro     # "Now in" section: current city, visited countries and a globe (cobe)
├── layouts/
│   └── BaseLayout.astro   # <head>, fonts, SEO and hreflang tags
├── pages/
│   ├── index.astro        # English (default)
│   ├── es/index.astro     # Spanish
│   ├── health.astro       # Health, English
│   └── es/salud.astro     # Health, Spanish
├── content/
│   └── projects/          # One markdown file per project
├── content.config.ts      # Collection schema (glob loader)
├── data/places.ts         # Current city and visited places for the globe; edit by hand
├── data/site.ts           # Name, X handle, GitHub user, MRR goal
├── i18n/ui.ts             # All UI copy, in both languages
├── lib/live.ts            # Build-time fetches: StampyCards and Cuadrilly APIs, X followers, GitHub activity
├── data/health.json       # WHOOP snapshot, committed every 4 hours by the health-sync workflow
├── lib/health.ts          # Reads src/data/health.json for the health page
└── styles/
    └── global.css         # Tailwind CSS theme tokens and shared classes
```

## Adding a New Project

Create a `.md` file in `src/content/projects/`. Every text field needs both languages:

```markdown
---
title: "Project Name"
description:
  es: "Descripción corta"
  en: "Short description"
platform:
  es: "App iOS"
  en: "iOS app"
status: building              # building | shipped
startedAt: 2026-11-06         # First commit; drives the live counter (optional for "shipped")
progress: 40                  # Optional, 0-100, shown for "building"
url: "https://project.com"    # Optional
logo: "/images/logos/x.svg"   # Optional, square, under public/; replaces the row number
metrics:                      # Optional, shown for "shipped"
  - value: "120"
    label: { es: "usuarios", en: "users" }
order: 1                      # Display order within its table (lower = first)
---
```

## Metrics

- Publish only real numbers. Never invent or estimate a metric; leave it out and the row shows "Métricas por publicar".
- StampyCards and Cuadrilly metrics and the X follower count are fetched at build time in `src/lib/live.ts`. If a fetch fails the page hides that number.
- The health-sync commit (every 4 hours) redeploys the site, so these numbers stay fresh.

## Hosting and health data (WHOOP)

- The live site is served by Vercel, which rebuilds on every push to `main`. It has no WHOOP credentials, so everything the health page needs must be in the repo.
- `.github/workflows/health-sync.yml` runs every 4 hours: `scripts/health-sync.mjs` reads the last 12 months from the WHOOP API into `src/data/health.json`, and the workflow commits it. That push is what redeploys the site (and refreshes the other live metrics).
- WHOOP rotates the refresh token on every use. The sync saves the new one back to the `WHOOP_REFRESH_TOKEN` repo secret with `gh`, using the `SECRETS_WRITE_TOKEN` secret (a fine-grained token with secrets write access). Only that workflow may use the refresh token; never add a second consumer.
- If WHOOP fails the committed snapshot stays as it was. If the token is lost, run `npm run whoop:auth` again.
- `.github/workflows/deploy.yml` still deploys to GitHub Pages, but the domain does not point there.

## Design

- Two pages, bilingual. Any copy change goes in `src/i18n/ui.ts` for both languages.
- No header. On the home page the language switch and the health card live in the hero; the health page has a pill back to the home page.
- Paper background, ink text, one orange accent, green only for "live" status.
- Exception: the GitHub calendar uses GitHub's greens.
- Exception: health data (the hero card and the health page) uses WHOOP's own colors, defined in `src/lib/health.ts`: blue-gray sleep, blue strain, green/yellow/red recovery by zone.
- Fonts: Bricolage Grotesque (headings), JetBrains Mono (body).
- Projects are shown as cards in a two-column grid (one column on mobile); a shipped product shows its MRR next to its name.
