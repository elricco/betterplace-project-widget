// Einzige Stelle mit Zugriff auf die betterplace-API.
//
// Die öffentliche API v4 ist deprecated: Sie bleibt verfügbar, kann sich aber
// ohne Ankündigung ändern. Falls das passiert, muss nur diese Datei angepasst
// werden.
//
// Doku: https://github.com/betterplace/betterplace_apidocs (sections/project_details.md)
//
// Datenschutz: Aus der Antwort werden nur Titel, Spendenstand, Trägername und
// Projektlink übernommen. Ansprechperson (`contact`), Adresse und Koordinaten
// werden verworfen. Die Spendenliste (Opinions) wird nicht abgefragt.

const API_BASE = 'https://api.betterplace.org/de/api_v4';

export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {{ status?: number, retryAfter?: number|null, notFound?: boolean }} [info]
   */
  constructor(message, info = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = info.status ?? null;
    this.retryAfter = info.retryAfter ?? null; // Sekunden
    this.notFound = Boolean(info.notFound);
  }
}

export function projectApiUrl(id) {
  return `${API_BASE}/projects/${encodeURIComponent(id)}.json`;
}

/**
 * Wählt aus der vollständigen API-Antwort nur die benötigten Felder aus.
 * @returns {{ id: number, title: string, amountCents: number, carrier: string|null, link: string|null }}
 */
export function pickProjectFields(json) {
  if (!json || typeof json !== 'object') throw new ApiError('Unerwartete API-Antwort');
  const amount = Number(json.donated_amount_in_cents);
  if (typeof json.title !== 'string' || !Number.isFinite(amount)) {
    throw new ApiError('API-Antwort ohne Titel oder Spendenstand');
  }
  const platform = Array.isArray(json.links)
    ? json.links.find((l) => l && l.rel === 'platform')
    : null;
  return {
    id: Number(json.id),
    title: json.title,
    amountCents: amount,
    carrier: (json.carrier && typeof json.carrier.name === 'string') ? json.carrier.name : null,
    link: platform && typeof platform.href === 'string' ? platform.href : null,
  };
}

function parseRetryAfter(value) {
  if (!value) return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, (date - Date.now()) / 1000);
}

/**
 * Lädt ein Projekt. Wirft `ApiError` bei HTTP-Fehlern und Netzproblemen.
 * `cache: 'no-cache'` lässt den Browser per ETag nachfragen, sodass eine
 * unveränderte Antwort nur als 304 übertragen wird.
 */
export async function fetchProject(id, { signal } = {}) {
  let response;
  try {
    response = await fetch(projectApiUrl(id), {
      signal,
      cache: 'no-cache',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw err;
    throw new ApiError(`Netzwerkfehler: ${err && err.message ? err.message : err}`);
  }

  if (!response.ok) {
    throw new ApiError(`HTTP ${response.status}`, {
      status: response.status,
      retryAfter: parseRetryAfter(response.headers.get('Retry-After')),
      notFound: response.status === 404,
    });
  }

  let json;
  try {
    json = await response.json();
  } catch {
    throw new ApiError('Antwort ist kein gültiges JSON', { status: response.status });
  }
  return pickProjectFields(json);
}
