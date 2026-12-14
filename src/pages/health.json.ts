import type { APIRoute } from 'astro';
import { getHealth } from '../lib/health';

// Mismo resumen que dibuja la página. El sync lo descarga como respaldo
// cuando WHOOP falla, para no publicar la página vacía.
export const GET: APIRoute = () =>
  new Response(JSON.stringify(getHealth()), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
