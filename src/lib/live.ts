// Datos en vivo, consultados al compilar el sitio. El workflow de deploy
// recompila una vez al día para que no se queden viejos.
// Si una fuente falla, devuelve null y la página simplemente no muestra ese dato.

async function getJson(url: string, attempts = 3): Promise<any | null> {
  for (let i = 1; i <= attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'site-build' },
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) return await res.json();
      console.warn(`[live] ${url} respondió ${res.status} (intento ${i}/${attempts})`);
    } catch (e) {
      console.warn(`[live] No se pudo leer ${url} (intento ${i}/${attempts}):`, e);
    }
    if (i < attempts) await new Promise((r) => setTimeout(r, 1500 * i));
  }
  return null;
}

export interface StampyStats {
  clients: number;
  cardsIssued: number;
  subscriptions: number;
  mrr: number;
}

export async function getStampyStats(): Promise<StampyStats | null> {
  const d = await getJson('https://stampycards.com/api/v1/public/info');
  if (!d) return null;
  return {
    clients: d.clients ?? 0,
    cardsIssued: d.cards_issued ?? 0,
    subscriptions: d.subscriptions?.total_active ?? 0,
    mrr: d.revenue?.mrr ?? 0,
  };
}

export interface CuadrillyStats {
  businesses: number;
  paying: number;
  appointments: number;
  mrr: number;
}

export async function getCuadrillyStats(): Promise<CuadrillyStats | null> {
  const d = await getJson('https://cuadrilly.com/api/v1/stats');
  if (typeof d?.businesses?.total !== 'number') return null;
  return {
    businesses: d.businesses.total,
    paying: d.businesses.paying ?? 0,
    appointments: d.usage?.appointments ?? 0,
    mrr: d.revenue?.mrr ?? 0,
  };
}

export interface XStats {
  followers: number;
  posts: number;
}

/** X no tiene API pública gratuita; se usa el espejo abierto de FxTwitter. */
export async function getXStats(handle: string): Promise<XStats | null> {
  const d = await getJson(`https://api.fxtwitter.com/${handle}`);
  const u = d?.user;
  if (typeof u?.followers !== 'number') return null;
  return { followers: u.followers, posts: u.tweets ?? 0 };
}
