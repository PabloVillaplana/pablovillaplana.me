// Dónde estás y dónde has estado, para el globo de la página de inicio.
// Solo lugares reales. Con `now` en null la sección no se muestra.

export interface Place {
  city: string;
  /** Código de país ISO de dos letras, p. ej. "CR". */
  country: string;
  lat: number;
  lng: number;
}

/** Dónde estás ahora. */
export const now: Place | null = { city: 'San José', country: 'CR', lat: 9.9281, lng: -84.0907 };

/** Otros lugares donde has estado (sin repetir el actual). */
export const visited: Place[] = [
  { city: 'New York', country: 'US', lat: 40.7831, lng: -73.9712 }, // Manhattan, nov 2026
  { city: 'Miami', country: 'US', lat: 25.7617, lng: -80.1918 }, // 2026
  { city: 'Orlando', country: 'US', lat: 28.5384, lng: -81.3789 }, // Disney, 2026
];
