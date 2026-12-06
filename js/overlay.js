// Overlay für die OBS-Browserquelle.
// Zeigt Projekttitel und Spendenstand und fragt den Stand regelmäßig neu ab.
// Fehler erscheinen nie im Stream, sondern nur in der Konsole.

import { parseOverlayParams } from './params.js';
import { fetchProject } from './api.js';
import { formatCents } from './format.js';
import { nextDelay } from './backoff.js';
import { createAlert } from './alert.js';

const LOG = '[betterplace-overlay]';
const COUNT_DURATION_MS = 1200;
const DEMO_STEP_MS = 4000;

const params = parseOverlayParams(location.search);
const root = document.documentElement;
const overlay = document.querySelector('.overlay');
const titleEl = overlay.querySelector('.title');
const carrierEl = overlay.querySelector('.carrier');
const amountEl = overlay.querySelector('.amount-value');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const alert = createAlert({
  overlay,
  badge: overlay.querySelector('.alert-badge'),
  visual: params.alert,
  duration: params.alertDuration,
  sound: params.sound,
  volume: params.volume,
  muted: params.muted,
});

let shownCents = null;   // aktuell angezeigter Betrag
let animation = null;    // laufende requestAnimationFrame-ID

applyAppearance(params);

if (params.demo) {
  startDemo();
} else if (params.projectId === null) {
  console.warn(`${LOG} Keine gültige Projekt-ID. Beispiel: overlay.html?project=187908`);
} else {
  poll(params.projectId, params.interval);
}

// ---------------------------------------------------------------------------

function applyAppearance({ theme, align, textColor, fontSize, command }) {
  root.dataset.theme = theme;
  root.dataset.align = align;
  if (textColor) {
    // Eigene Textfarbe gilt für Titel, Betrag und (leicht abgeschwächt) Label
    root.style.setProperty('--overlay-text', textColor);
    root.style.setProperty('--overlay-amount', textColor);
    root.style.setProperty('--overlay-label', `color-mix(in srgb, ${textColor} 80%, transparent)`);
  }
  if (fontSize) root.style.setProperty('--overlay-font-size', `${fontSize}px`);
  if (command) {
    // Chat-Befehl über dem Titel, nur wenn angegeben
    overlay.querySelector('.command-value').textContent = command;
    overlay.querySelector('.command').hidden = false;
  }
}

function render({ title, carrier, amountCents }) {
  if (titleEl.textContent !== title) titleEl.textContent = title;
  // Träger kann in der API null sein, dann Zeile ausblenden
  const carrierText = carrier ?? '';
  if (carrierEl.textContent !== carrierText) carrierEl.textContent = carrierText;
  carrierEl.hidden = carrierText === '';

  if (shownCents === null) {
    // Erster Stand: ohne Animation anzeigen
    shownCents = amountCents;
    amountEl.textContent = formatCents(amountCents);
    overlay.hidden = false;
    return;
  }
  if (amountCents !== shownCents) {
    // Alert nur bei steigendem Stand, nicht bei Korrekturen nach unten
    if (amountCents > shownCents) alert.trigger(amountCents - shownCents);
    animateAmount(shownCents, amountCents);
  }
}

function animateAmount(from, to) {
  shownCents = to;
  if (animation) cancelAnimationFrame(animation);

  if (reducedMotion.matches) {
    amountEl.textContent = formatCents(to);
    return;
  }

  overlay.classList.remove('is-updated');
  void overlay.offsetWidth; // Animation neu starten
  overlay.classList.add('is-updated');

  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / COUNT_DURATION_MS);
    const eased = 1 - (1 - t) ** 3; // ease-out
    amountEl.textContent = formatCents(Math.round(from + (to - from) * eased));
    animation = t < 1 ? requestAnimationFrame(step) : null;
  };
  animation = requestAnimationFrame(step);
}

async function poll(id, interval) {
  let failures = 0;

  const tick = async () => {
    let retryAfter = null;
    try {
      const project = await fetchProject(id);
      render(project);
      if (failures > 0) console.info(`${LOG} Verbindung wieder da.`);
      failures = 0;
    } catch (err) {
      failures += 1;
      retryAfter = err.retryAfter ?? null;
      if (err.notFound) {
        console.warn(`${LOG} Projekt ${id} nicht gefunden (404). Ist die ID richtig?`);
      } else {
        console.warn(`${LOG} Abruf fehlgeschlagen (${err.message}). Letzter Stand bleibt sichtbar.`);
      }
    }
    const delay = nextDelay(interval, failures, retryAfter);
    if (failures > 0) console.info(`${LOG} Nächster Versuch in ${Math.round(delay)} s.`);
    setTimeout(tick, delay * 1000);
  };

  tick();
}

function startDemo() {
  console.info(`${LOG} Demo-Modus: Beispieldaten, kein API-Abruf.`);
  const demo = { title: 'Beispielprojekt: Schenke Kindern Schutz!', carrier: 'Beispielverein e. V.', amountCents: 11700 };
  render(demo);
  // Abstand so wählen, dass der Alert zwischen zwei Demo-Spenden verschwindet
  const step = params.alert ? Math.max(DEMO_STEP_MS, (params.alertDuration + 2) * 1000) : DEMO_STEP_MS;
  setInterval(() => {
    demo.amountCents += (1 + Math.floor(Math.random() * 10)) * 500; // 5 € bis 50 €
    render(demo);
  }, step);
}
