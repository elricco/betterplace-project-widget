// Berechnung der Wartezeit bis zur nächsten Abfrage (in Sekunden).

export const BACKOFF_MAX = 600; // höchstens 10 Minuten Pause nach Fehlern

/**
 * @param {number} interval    reguläres Intervall in Sekunden
 * @param {number} failures    Anzahl aufeinanderfolgender Fehler (0 = letzter Abruf ok)
 * @param {number|null} [retryAfter] Wert aus dem Retry-After-Header in Sekunden
 */
export function nextDelay(interval, failures, retryAfter = null) {
  if (failures <= 0) return interval;
  const exponential = Math.min(BACKOFF_MAX, interval * 2 ** Math.min(failures, 10));
  if (retryAfter != null && Number.isFinite(retryAfter)) {
    return Math.min(BACKOFF_MAX, Math.max(exponential, retryAfter));
  }
  return exponential;
}
