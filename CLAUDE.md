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
npm run health:sync  # Write src/data/health.json (WHOOP, or the last published snapshot)
npm run whoop:auth   # One-time WHOOP login; stores the credentials as repo secrets
```

## Project Structure

```
src/
├── components/
│   ├── HomePage.astro     # The home page (hero, tables, about, coming soon); takes `lang`
│   ├── HealthPage.astro   # The health page (today, recovery, sleep, training); takes `lang`
│   ├── LineChart.astro    # Single-series line chart used by the health page
│   ├── SiteHeader.astro   # Shared header and nav
│   ├── HeroPhysics.astro  # Falling, draggable logo tiles in the hero (tech + own brands)
│   └── SocialLinks.astro  # GitHub / LinkedIn / X / Instagram icons
├── layouts/
│   └── BaseLayout.astro   # <head>, fonts, SEO and hreflang tags
├── pages/
│   ├── index.astro        # English (default)
│   ├── es/index.astro     # Spanish
│   ├── health.astro       # Health, English
│   ├── es/salud.astro     # Health, Spanish
│   └── health.json.ts     # The published health snapshot (the sync's fallback)
├── content/
│   └── projects/          # One markdown file per project
├── content.config.ts      # Collection schema (glob loader)
├── data/site.ts           # Name, X handle, MRR goal
├── i18n/ui.ts             # All UI copy, in both languages
├── lib/live.ts            # Build-time fetches: StampyCards and Cuadrilly APIs, X followers
├── lib/health.ts          # Reads src/data/health.json (gitignored) for the health page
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
startedAt: 2026-11-06         # First commit; drives the live counter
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
- The deploy workflow rebuilds daily (cron) so these numbers stay fresh.

## Health data (WHOOP)

- `scripts/health-sync.mjs` runs in the deploy workflow before the build. It reads the last 12 months from the WHOOP API and writes `src/data/health.json`, which is gitignored and also published at `/health.json`.
- WHOOP rotates the refresh token on every use. The sync saves the new one back to the `WHOOP_REFRESH_TOKEN` repo secret with `gh`, using the `SECRETS_WRITE_TOKEN` secret (a fine-grained token with secrets write access). Never run the sync with the real refresh token in a way that skips that step, or the deploy loses access.
- If WHOOP fails, or there are no credentials (local dev), the sync reuses the snapshot published on the live site. With no snapshot at all the page shows an empty state and the nav link is hidden.
- If the token is lost, run `npm run whoop:auth` again.

## Design

- Single page, bilingual. Any copy change goes in `src/i18n/ui.ts` for both languages.
- Paper background, ink text, one orange accent, green only for "live" status.
- Fonts: Bricolage Grotesque (headings), JetBrains Mono (body).
- Projects are shown as bordered tables that collapse to stacked cells on mobile.
