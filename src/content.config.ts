import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Texto en los dos idiomas del sitio. */
const localized = z.object({ es: z.string(), en: z.string() });

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: localized,
    platform: localized, // p. ej. "App iOS" / "iOS app"
    status: z.enum(['building', 'shipped']),
    // Primer commit: arranca el contador en vivo. Obligatoria en "building";
    // en "shipped" se puede omitir si no se conoce la fecha.
    startedAt: z.coerce.date().optional(),
    progress: z.number().min(0).max(100).optional(), // % de avance, solo "building"
    url: z.url().optional(),
    logo: z.string().optional(), // ruta bajo public/, p. ej. "/images/logos/nuvela.png"; sin logo se muestra el número
    // Métricas escritas a mano. Publica el número real aunque sea 0.
    metrics: z.array(z.object({ value: z.string(), label: localized })).default([]),
    // Métricas en vivo desde una API propia (ver src/lib/live.ts).
    live: z.enum(['stampy', 'cuadrilly']).optional(),
    order: z.number().default(0),
  }).refine((p) => p.status !== 'building' || p.startedAt !== undefined, {
    message: 'Un proyecto "building" necesita startedAt',
    path: ['startedAt'],
  }),
});

export const collections = { projects };
