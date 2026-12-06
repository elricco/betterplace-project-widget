// Parameter-Verarbeitung für Overlay und Einstellungsseite.
// Reine Funktionen ohne DOM-Zugriff, damit sie mit `node --test` testbar sind.

export const INTERVAL_DEFAULT = 30;
export const INTERVAL_MIN = 15;
export const INTERVAL_MAX = 3600;

export const FONT_SIZE_MIN = 8;
export const FONT_SIZE_MAX = 200;

export const COMMAND_MAX_LENGTH = 40;

export const ALERT_DURATION_DEFAULT = 6;
export const ALERT_DURATION_MIN = 2;
export const ALERT_DURATION_MAX = 30;

export const VOLUME_DEFAULT = 50;

export const ALIGNS = ['left', 'center', 'right'];
export const THEMES = ['light', 'dark'];

/**
 * Liest eine betterplace-Projekt-ID aus verschiedenen Eingabeformen:
 *   "187908"
 *   "187908-schenke-bremer-kindern-schutz"
 *   "https://www.betterplace.org/de/projects/187908-schenke-bremer-kindern-schutz"
 *   "https://api.betterplace.org/de/api_v4/projects/187908.json"
 * Gibt die ID als Zahl zurück oder `null`, wenn keine gültige ID erkennbar ist.
 */
export function parseProjectId(input) {
  if (input == null) return null;
  const value = String(input).trim();
  if (value === '') return null;

  let digits = null;

  // Vollständige oder teilweise URL mit /projects/<id>
  const urlMatch = value.match(/\/projects\/(\d+)(?:[-.\/?#]|$)/i);
  if (urlMatch) {
    digits = urlMatch[1];
  } else {
    // Reine ID oder ID mit Slug
    const slugMatch = value.match(/^(\d+)(?:-[\p{L}\p{N}_-]*)?$/u);
    if (slugMatch) digits = slugMatch[1];
  }

  if (digits === null) return null;
  const id = Number(digits);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return id;
}

/** Abfrageintervall in Sekunden: Default 30, Minimum 15, Maximum 3600. */
export function parseInterval(input) {
  if (input == null || String(input).trim() === '') return INTERVAL_DEFAULT;
  const n = Number(input);
  if (!Number.isFinite(n)) return INTERVAL_DEFAULT;
  return Math.min(INTERVAL_MAX, Math.max(INTERVAL_MIN, Math.round(n)));
}

/** Schriftgröße in px (Zahl, optional mit "px"); `null` = automatische Größe. */
export function parseFontSize(input) {
  if (input == null) return null;
  const match = String(input).trim().match(/^(\d+(?:\.\d+)?)(?:px)?$/i);
  if (!match) return null;
  const n = Number(match[1]);
  return Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, n));
}

/**
 * Textfarbe. Erlaubt Hex (mit oder ohne "#", da "#" in URLs als %23 kodiert
 * werden muss), Farbnamen sowie rgb()/rgba()/hsl()/hsla(). Alles andere: `null`.
 */
export function parseColor(input) {
  if (input == null) return null;
  const value = String(input).trim();
  if (/^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) {
    return value.startsWith('#') ? value : `#${value}`;
  }
  if (/^[a-z]{3,30}$/i.test(value)) return value.toLowerCase();
  if (/^(rgb|rgba|hsl|hsla)\([\d\s.,%/+-]+\)$/i.test(value)) return value;
  return null;
}

/**
 * Chat-Befehl, über den der Streamer den Spendenlink postet, z. B. "!spenden".
 * Wird unverändert angezeigt (nur als Text, nie als HTML). Steuerzeichen und
 * mehrfache Leerzeichen werden entfernt, Länge auf 40 Zeichen begrenzt.
 * Leer → `null` (Zeile wird nicht angezeigt).
 */
export function parseCommand(input) {
  if (input == null) return null;
  const value = String(input)
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}]/gu, '')
    .trim()
    .slice(0, COMMAND_MAX_LENGTH)
    .trim();
  return value === '' ? null : value;
}

/** Dauer des Alerts in Sekunden: Default 6, erlaubt 2 bis 30. */
export function parseAlertDuration(input) {
  if (input == null || String(input).trim() === '') return ALERT_DURATION_DEFAULT;
  const n = Number(input);
  if (!Number.isFinite(n)) return ALERT_DURATION_DEFAULT;
  return Math.min(ALERT_DURATION_MAX, Math.max(ALERT_DURATION_MIN, Math.round(n)));
}

/**
 * URL einer Sound-Datei (z. B. MP3). Nur http(s), alles andere → `null`.
 * Hinweis: Eine Seite, die per https läuft (GitHub Pages), darf keine
 * http-Dateien laden. Das prüft der Browser, nicht diese Funktion.
 */
export function parseSoundUrl(input) {
  if (input == null) return null;
  const value = String(input).trim();
  if (value === '') return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
}

/** Wert für den eingebauten Standardsound. */
export const DEFAULT_SOUND = 'default';

/**
 * Sound-Parameter: `default` (auch `true`, `1`, `ja`, `on`) für den
 * eingebauten Standardsound, sonst ein http(s)-Link. Alles andere → `null`.
 */
export function parseSound(input) {
  if (input == null) return null;
  const value = String(input).trim();
  if (['default', 'standard', 'true', '1', 'ja', 'yes', 'on'].includes(value.toLowerCase())) {
    return DEFAULT_SOUND;
  }
  return parseSoundUrl(value);
}

/** Lautstärke in Prozent: Default 50, erlaubt 0 bis 100. */
export function parseVolume(input) {
  if (input == null || String(input).trim() === '') return VOLUME_DEFAULT;
  const n = Number(input);
  if (!Number.isFinite(n)) return VOLUME_DEFAULT;
  return Math.min(100, Math.max(0, Math.round(n)));
}

function parseEnum(input, allowed, fallback) {
  const value = input == null ? '' : String(input).trim().toLowerCase();
  return allowed.includes(value) ? value : fallback;
}

function parseBool(input) {
  if (input == null) return false;
  return ['', '1', 'true', 'yes', 'ja'].includes(String(input).trim().toLowerCase());
}

/** Schalter mit Default „an“: nur ausdrückliche Nein-Werte schalten ab. */
function parseToggle(input, fallback) {
  if (input == null) return fallback;
  const value = String(input).trim().toLowerCase();
  if (['0', 'false', 'no', 'nein', 'off', 'aus'].includes(value)) return false;
  if (['', '1', 'true', 'yes', 'ja', 'on', 'an'].includes(value)) return true;
  return fallback;
}

/**
 * Liest alle Overlay-Parameter aus einem Query-String oder URLSearchParams.
 */
export function parseOverlayParams(search) {
  const p = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  return {
    projectId: parseProjectId(p.get('project')),
    interval: parseInterval(p.get('interval')),
    demo: parseBool(p.get('demo')),
    textColor: parseColor(p.get('textColor')),
    fontSize: parseFontSize(p.get('fontSize')),
    align: parseEnum(p.get('align'), ALIGNS, 'center'),
    theme: parseEnum(p.get('theme'), THEMES, 'light'),
    command: parseCommand(p.get('command')),
    alert: parseToggle(p.get('alert'), true),
    alertDuration: parseAlertDuration(p.get('alertDuration')),
    sound: parseSound(p.get('sound')),
    volume: parseVolume(p.get('volume')),
    muted: parseBool(p.get('muted')),
  };
}

/**
 * Baut den Query-String für das Overlay. Default-Werte werden weggelassen,
 * damit die URL kurz bleibt.
 */
export function buildOverlayQuery(options) {
  const p = new URLSearchParams();
  if (options.projectId) p.set('project', String(options.projectId));
  if (options.demo) p.set('demo', 'true');
  if (options.interval && parseInterval(options.interval) !== INTERVAL_DEFAULT) {
    p.set('interval', String(parseInterval(options.interval)));
  }
  if (options.theme && options.theme !== 'light') p.set('theme', options.theme);
  if (options.align && options.align !== 'center') p.set('align', options.align);
  const color = parseColor(options.textColor);
  if (color) p.set('textColor', color.replace(/^#/, ''));
  const size = parseFontSize(options.fontSize);
  if (size) p.set('fontSize', String(size));
  const command = parseCommand(options.command);
  if (command) p.set('command', command);
  if (options.alert === false) p.set('alert', 'false');
  if (options.alert !== false && options.alertDuration != null
      && parseAlertDuration(options.alertDuration) !== ALERT_DURATION_DEFAULT) {
    p.set('alertDuration', String(parseAlertDuration(options.alertDuration)));
  }
  const sound = parseSound(options.sound);
  if (sound) {
    p.set('sound', sound);
    if (options.volume != null && parseVolume(options.volume) !== VOLUME_DEFAULT) {
      p.set('volume', String(parseVolume(options.volume)));
    }
  }
  if (options.muted) p.set('muted', 'true');
  return p.toString();
}
