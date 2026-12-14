# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal "build in public" site built with Astro. One page, in English (`/`, the default) and Spanish (`/es/`), listing the projects in progress (with a live building-time counter) and the shipped products with their real metrics.

## Commands

Requires Node >= 22.23.4 (see `.nvmrc`; Astro 7).

```bash
npm run dev      # Start dev server at localhost:4321
npm run build    # Production build
npm run preview  # Preview production build
```

## Project Structure

```
src/
├── components/
│   ├── HomePage.astro     # The whole page (hero, tables, about, coming soon); takes `lang`
│   ├── HeroPhysics.astro  # Falling, draggable logo tiles in the hero (tech + own brands)
│   └── SocialLinks.astro  # GitHub / LinkedIn / X / Instagram icons
├── layouts/
│   └── BaseLayout.astro   # <head>, fonts, SEO and hreflang tags
├── pages/
│   ├── index.astro        # English (default)
│   └── es/index.astro     # Spanish
├── content/
│   └── projects/          # One markdown file per project
├── content.config.ts      # Collection schema (glob loader)
├── data/site.ts           # Name, X handle, MRR goal
├── i18n/ui.ts             # All UI copy, in both languages
├── lib/live.ts            # Build-time fetches: StampyCards and Cuadrilly APIs, X followers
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

## Design

- Single page, bilingual. Any copy change goes in `src/i18n/ui.ts` for both languages.
- Paper background, ink text, one orange accent, green only for "live" status.
- Fonts: Bricolage Grotesque (headings), JetBrains Mono (body).
- Projects are shown as bordered tables that collapse to stacked cells on mobile.
