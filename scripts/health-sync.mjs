// Descarga los últimos 12 meses de WHOOP y guarda un resumen en
// src/data/health.json, que es lo que dibuja la página de salud.
//
// Uso: npm run health:sync   (el workflow de deploy lo corre antes del build)
//
// WHOOP rota el refresh token en cada uso: el anterior deja de servir. Por eso
// lo primero que hace el script, antes de pedir datos, es guardar el token
// nuevo como secret del repo. Si algo falla, se reutiliza el último resumen
// publicado en el sitio para que la página no quede vacía.

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'src/data/health.json');
const LIVE_SNAPSHOT = 'https://pablovillaplana.me/health.json';

const API = process.env.WHOOP_API_URL ?? 'https://api.prod.whoop.com/developer';
const TOKEN_URL = process.env.WHOOP_TOKEN_URL ?? 'https://api.prod.whoop.com/oauth/oauth2/token';
const { WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET, WHOOP_REFRESH_TOKEN } = process.env;
/** Solo para pruebas: no toca el secret del repo. */
const DRY = process.env.HEALTH_SYNC_DRY === '1';
const IN_CI = process.env.GITHUB_ACTIONS === 'true';

const DAY = 86_400_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const warn = (msg) => console.warn(IN_CI ? `::warning::${msg}` : `[health] ${msg}`);

async function refreshTokens() {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: WHOOP_REFRESH_TOKEN,
      client_id: WHOOP_CLIENT_ID,
      client_secret: WHOOP_CLIENT_SECRET,
      scope: 'offline',
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`WHOOP rechazó el refresh token (${res.status})`);
  const d = await res.json();
  if (!d.access_token || !d.refresh_token) throw new Error('WHOOP no devolvió tokens');
  return { access: d.access_token, refresh: d.refresh_token };
}

/** Guarda el refresh token nuevo como secret. El valor va por stdin, nunca al log. */
function persistRefreshToken(token) {
  if (DRY) return;
  const args = ['secret', 'set', 'WHOOP_REFRESH_TOKEN'];
  if (process.env.GITHUB_REPOSITORY) args.push('--repo', process.env.GITHUB_REPOSITORY);
  try {
    execFileSync('gh', args, { input: token, stdio: ['pipe', 'ignore', 'pipe'], cwd: ROOT });
  } catch (e) {
    const msg =
      'No se pudo guardar el nuevo refresh token de WHOOP. El anterior ya no sirve: ' +
      'corre `npm run whoop:auth` para volver a conectar. ' +
      (e.stderr?.toString().trim() ?? e.message);
    console.error(IN_CI ? `::error::${msg}` : `[health] ${msg}`);
  }
}

async function getPage(url, access) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, {
      headers: { authorization: `Bearer ${access}` },
      signal: AbortSignal.timeout(20_000),
    });
    if (res.ok) return res.json();
    if (i >= 5 || (res.status !== 429 && res.status < 500)) {
      throw new Error(`${new URL(url).pathname} respondió ${res.status}`);
    }
    // 429: WHOOP permite ~100 peticiones por minuto.
    await sleep(res.status === 429 ? 20_000 : 2_000 * i);
  }
}

async function getAll(path, access, start) {
  const records = [];
  let next;
  do {
    const q = new URLSearchParams({ limit: '25', start });
    if (next) q.set('nextToken', next);
    const d = await getPage(`${API}${path}?${q}`, access);
    records.push(...(d.records ?? []));
    next = d.next_token;
  } while (next);
  return records;
}

const offsetMs = (tz) => {
  const m = /^([+-])(\d\d):?(\d\d)$/.exec(tz ?? '');
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 60_000 : 0;
};
/** Hora local de la persona en ese momento, como "2026-12-14T06:37". */
const local = (iso, tz, shift = 0) =>
  new Date(Date.parse(iso) + offsetMs(tz) + shift).toISOString().slice(0, 16);
const minuteOfDay = (localIso) => Number(localIso.slice(11, 13)) * 60 + Number(localIso.slice(14, 16));
const mins = (ms) => (typeof ms === 'number' ? Math.round(ms / 60_000) : null);
const round = (n, d = 0) => (typeof n === 'number' ? Math.round(n * 10 ** d) / 10 ** d : null);
const scored = (r) => r.score_state === 'SCORED' && r.score;

function buildSnapshot({ cycles, recoveries, sleeps, workouts }) {
  const recoveryByCycle = new Map(recoveries.filter(scored).map((r) => [r.cycle_id, r.score]));
  const sleepByCycle = new Map();
  const asleep = (s) => {
    const st = s.score.stage_summary ?? {};
    return (
      (st.total_light_sleep_time_milli ?? 0) +
      (st.total_slow_wave_sleep_time_milli ?? 0) +
      (st.total_rem_sleep_time_milli ?? 0)
    );
  };
  for (const s of sleeps) {
    if (s.nap || !scored(s)) continue;
    const prev = sleepByCycle.get(s.cycle_id);
    if (!prev || asleep(s) > asleep(prev)) sleepByCycle.set(s.cycle_id, s);
  }

  const byDate = new Map();
  for (const c of [...cycles].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))) {
    const s = sleepByCycle.get(c.id);
    const rec = recoveryByCycle.get(c.id);
    // Un ciclo de WHOOP empieza al dormirse la noche anterior; el día que le
    // corresponde es el del despertar.
    const date = s
      ? local(s.end, s.timezone_offset).slice(0, 10)
      : local(c.start, c.timezone_offset, 8 * 3_600_000).slice(0, 10);
    const st = s?.score.stage_summary;
    byDate.set(date, {
      date,
      strain: scored(c) ? round(c.score.strain, 1) : null,
      recovery: round(rec?.recovery_score),
      hrv: round(rec?.hrv_rmssd_milli),
      rhr: round(rec?.resting_heart_rate),
      sleepPerf: round(s?.score.sleep_performance_percentage),
      asleepMin: s ? mins(asleep(s)) : null,
      deepMin: mins(st?.total_slow_wave_sleep_time_milli),
      remMin: mins(st?.total_rem_sleep_time_milli),
      lightMin: mins(st?.total_light_sleep_time_milli),
      awakeMin: mins(st?.total_awake_time_milli),
      bed: s ? minuteOfDay(local(s.start, s.timezone_offset)) : null,
      wake: s ? minuteOfDay(local(s.end, s.timezone_offset)) : null,
    });
  }

  return {
    updatedAt: new Date().toISOString(),
    days: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
    workouts: workouts
      .filter((w) => scored(w) && w.end)
      .map((w) => ({
        start: local(w.start, w.timezone_offset),
        sport: w.sport_name ?? 'activity',
        min: mins(Date.parse(w.end) - Date.parse(w.start)),
        km: w.score.distance_meter ? round(w.score.distance_meter / 1000, 2) : null,
        hr: round(w.score.average_heart_rate),
        strain: round(w.score.strain, 1),
      }))
      .sort((a, b) => a.start.localeCompare(b.start)),
  };
}

function save(snapshot) {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify(snapshot));
}

/** Reutiliza el último resumen publicado; así un fallo no vacía la página. */
async function reuseLiveSnapshot() {
  try {
    const res = await fetch(LIVE_SNAPSHOT, { signal: AbortSignal.timeout(15_000) });
    const d = res.ok ? await res.json() : null;
    if (!Array.isArray(d?.days) || d.days.length === 0) throw new Error('no hay resumen publicado');
    save(d);
    console.log(`[health] Se reutiliza el resumen publicado el ${d.updatedAt}.`);
  } catch (e) {
    warn(`Sin datos de salud: ${e.message}. La página se publica sin números.`);
  }
}

if (!WHOOP_CLIENT_ID || !WHOOP_CLIENT_SECRET || !WHOOP_REFRESH_TOKEN) {
  console.log('[health] Sin credenciales de WHOOP; se usa el último resumen publicado.');
  await reuseLiveSnapshot();
} else {
  try {
    const { access, refresh } = await refreshTokens();
    persistRefreshToken(refresh);

    const start = new Date(Date.now() - 366 * DAY).toISOString();
    // En serie, para no pasar el límite de peticiones por minuto.
    const cycles = await getAll('/v2/cycle', access, start);
    const recoveries = await getAll('/v2/recovery', access, start);
    const sleeps = await getAll('/v2/activity/sleep', access, start);
    const workouts = await getAll('/v2/activity/workout', access, start);

    const snapshot = buildSnapshot({ cycles, recoveries, sleeps, workouts });
    if (snapshot.days.length === 0) throw new Error('WHOOP no devolvió ningún día');
    save(snapshot);
    console.log(`[health] ${snapshot.days.length} días y ${snapshot.workouts.length} entrenamientos guardados.`);
  } catch (e) {
    warn(`Falló la lectura de WHOOP: ${e.message}`);
    await reuseLiveSnapshot();
  }
}
