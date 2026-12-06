// Alert bei steigendem Spendenstand: dezentes Badge mit der Differenz
// (z. B. „+25,00 €“) und optional ein eigener Sound.
//
// Da das Overlay die Spendenliste bewusst nicht abfragt, ist nur die
// Differenz zwischen zwei Abrufen bekannt. Mehrere Spenden innerhalb eines
// Abfrageintervalls erscheinen deshalb als ein gemeinsamer Betrag.

import { formatCents } from './format.js';
import { playChime } from './chime.js';
import { DEFAULT_SOUND } from './params.js';

const LOG = '[betterplace-overlay]';

/**
 * @param {object} options
 * @param {HTMLElement} options.overlay  Element, das die Klasse `is-alerting` bekommt
 * @param {HTMLElement} options.badge    Element für den Differenzbetrag
 * @param {boolean} options.visual       Badge anzeigen
 * @param {number} options.duration      Anzeigedauer in Sekunden
 * @param {string|null} options.sound    URL einer Sound-Datei oder 'default' für den Standardsound
 * @param {number} options.volume        Lautstärke 0 bis 100
 * @param {boolean} options.muted        Sound unterdrücken (Vorschau der Einstellungsseite)
 */
export function createAlert({ overlay, badge, visual, duration, sound, volume, muted }) {
  let hideTimer = null;
  let pendingCents = 0; // Summe, solange ein Alert sichtbar ist
  const useChime = sound === DEFAULT_SOUND && !muted;
  const audio = sound && sound !== DEFAULT_SOUND && !muted ? createAudio(sound, volume) : null;

  function showBadge(diffCents) {
    pendingCents += diffCents;
    badge.textContent = `+${formatCents(pendingCents)}`;
    overlay.classList.add('is-alerting');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      overlay.classList.remove('is-alerting');
      pendingCents = 0;
    }, duration * 1000);
  }

  return {
    /** Aufrufen, wenn der Stand um `diffCents` (> 0) gestiegen ist. */
    trigger(diffCents) {
      if (!(diffCents > 0)) return;
      if (visual) showBadge(diffCents);
      if (audio) play(audio);
      if (useChime) playChime(volume).catch(warnNotPlayed);
    },
  };
}

function createAudio(url, volume) {
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = Math.min(1, Math.max(0, volume / 100));
  audio.addEventListener('error', () => {
    console.warn(`${LOG} Sound konnte nicht geladen werden: ${url}`);
  });
  audio.src = url;
  return audio;
}

function play(audio) {
  try {
    audio.currentTime = 0;
  } catch {
    // Noch nicht geladen, dann ab Anfang abspielen
  }
  const result = audio.play();
  if (result && typeof result.catch === 'function') {
    result.catch(warnNotPlayed);
  }
}

function warnNotPlayed(err) {
  const hint = err.name === 'NotAllowedError'
    ? ' Normale Browser erlauben Ton erst nach einem Klick, OBS spielt ihn direkt ab.'
    : '';
  console.warn(`${LOG} Sound wurde nicht abgespielt (${err.name}).${hint}`);
}
