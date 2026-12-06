// Parameter-Verarbeitung für Overlay und Einstellungsseite.
// Reine Funktionen ohne DOM-Zugriff, damit sie mit `node --test` testbar sind.

export const INTERVAL_DEFAULT = 30;
export const INTERVAL_MIN = 15;
export const INTERVAL_MAX = 3600;

export const FONT_SIZE_MIN = 8;
export const FONT_SIZE_MAX = 200;

export const COMMAND_MAX_LENGTH = 40;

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

function parseEnum(input, allowed, fallback) {
  const value = input == null ? '' : String(input).trim().toLowerCase();
  return allowed.includes(value) ? value : fallback;
}

function parseBool(input) {
  if (input == null) return false;
  return ['', '1', 'true', 'yes', 'ja'].includes(String(input).trim().toLowerCase());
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
  return p.toString();
}
