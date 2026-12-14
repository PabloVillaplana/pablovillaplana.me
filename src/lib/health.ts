// Resumen de WHOOP que genera `npm run health:sync` (scripts/health-sync.mjs).
// Un workflow diario lo actualiza con un commit. Si no existe, la página de
// salud no muestra números.

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface HealthDay {
  /** Día local del despertar, "2026-12-14". */
  date: string;
  strain: number | null;
  recovery: number | null;
  hrv: number | null;
  rhr: number | null;
  sleepPerf: number | null;
  asleepMin: number | null;
  deepMin: number | null;
  remMin: number | null;
  lightMin: number | null;
  awakeMin: number | null;
  /** Minuto del día (hora local) en que se durmió y en que despertó. */
  bed: number | null;
  wake: number | null;
}

export interface HealthWorkout {
  /** Hora local de inicio, "2026-12-14T06:37". */
  start: string;
  sport: string;
  min: number;
  km: number | null;
  hr: number | null;
  strain: number | null;
}

export interface HealthSnapshot {
  updatedAt: string;
  days: HealthDay[];
  workouts: HealthWorkout[];
}

let cached: HealthSnapshot | null | undefined;

export function getHealth(): HealthSnapshot | null {
  if (cached !== undefined) return cached;
  cached = null;
  const file = resolve(process.cwd(), 'src/data/health.json');
  if (!existsSync(file)) {
    console.warn(`[health] No existe ${file}; la página de salud sale sin datos.`);
  } else {
    try {
      const d = JSON.parse(readFileSync(file, 'utf8'));
      if (Array.isArray(d?.days) && d.days.length > 0) {
        cached = { updatedAt: d.updatedAt, days: d.days, workouts: d.workouts ?? [] };
        console.log(`[health] Resumen con ${d.days.length} días.`);
      } else {
        console.warn(`[health] ${file} no tiene días.`);
      }
    } catch (e) {
      console.warn('[health] src/data/health.json no se pudo leer:', e);
    }
  }
  return cached;
}

/** Promedio de los valores presentes; null si no hay ninguno. */
export function avg(values: (number | null | undefined)[]): number | null {
  const v = values.filter((n): n is number => typeof n === 'number');
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Promedio móvil hacia atrás; null donde la ventana no tiene datos. */
export function rolling(values: (number | null)[], window: number): (number | null)[] {
  return values.map((_, i) => avg(values.slice(Math.max(0, i - window + 1), i + 1)));
}

/** Promedio circular de minutos del día, para que 23:50 y 00:10 den 00:00. */
export function avgClock(minutes: (number | null)[]): number | null {
  const v = minutes.filter((n): n is number => typeof n === 'number');
  if (!v.length) return null;
  let x = 0;
  let y = 0;
  for (const m of v) {
    const a = (m / 1440) * 2 * Math.PI;
    x += Math.cos(a);
    y += Math.sin(a);
  }
  const m = Math.round((Math.atan2(y, x) / (2 * Math.PI)) * 1440);
  return (m + 1440) % 1440;
}
