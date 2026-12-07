import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    icon: z.string(), // emoji or image path
    metric: z.string().optional(), // e.g., "$2.4M"
    metricLabel: z.string().optional(), // e.g., "ingresos"
    url: z.url().optional(),
    order: z.number().default(0),
  }),
});

export const collections = { projects };
