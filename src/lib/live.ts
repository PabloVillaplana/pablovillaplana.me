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
export function getXStats(handle: string): Promise<XStats | null> {
  // El perfil aparece en todas las páginas: una sola consulta por build.
  xCache[handle] ??= getJson(`https://api.fxtwitter.com/${handle}`).then((d) => {
    const u = d?.user;
    if (typeof u?.followers !== 'number') return null;
    return { followers: u.followers, posts: u.tweets ?? 0 };
  });
  return xCache[handle];
}

const xCache: Record<string, Promise<XStats | null>> = {};

export interface GithubStats {
  /** Contribuciones del último año, un día por elemento, del más antiguo al más reciente. */
  days: { date: string; count: number; level: number }[];
  total: number;
  /** null si la API de GitHub no respondió (tiene un límite por hora sin token). */
  publicRepos: number | null;
}

/**
 * El calendario de contribuciones solo está en la API con token de GitHub; se
 * usa el espejo abierto github-contributions-api, que lee el perfil público.
 */
export async function getGithubStats(user: string): Promise<GithubStats | null> {
  const [c, profile] = await Promise.all([
    getJson(`https://github-contributions-api.jogruber.de/v4/${user}?y=last`),
    getJson(`https://api.github.com/users/${user}`, 1),
  ]);
  if (!Array.isArray(c?.contributions) || c.contributions.length === 0) return null;
  const days = c.contributions
    .filter((d: any) => typeof d?.date === 'string' && typeof d?.count === 'number')
    .map((d: any) => ({ date: d.date, count: d.count, level: Math.min(4, Math.max(0, d.level ?? 0)) }))
    .sort((a: any, b: any) => a.date.localeCompare(b.date));
  return {
    days,
    total: typeof c.total?.lastYear === 'number' ? c.total.lastYear : days.reduce((n: number, d: any) => n + d.count, 0),
    publicRepos: typeof profile?.public_repos === 'number' ? profile.public_repos : null,
  };
}
