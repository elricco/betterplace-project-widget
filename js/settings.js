// Einstellungsseite: Projekt prüfen, Vorschau zeigen, Overlay-URL erzeugen.

import { parseProjectId, buildOverlayQuery, INTERVAL_DEFAULT } from './params.js';
import { fetchProject } from './api.js';
import { formatCents } from './format.js';

const DEFAULT_PROJECT = 187908;

const $ = (sel) => document.querySelector(sel);

const form = $('#project-form');
const input = $('#project-input');
const status = $('#project-status');
const info = $('#project-info');
const frame = $('#preview-frame');
const urlField = $('#overlay-url');
const copyButton = $('#copy-button');
const copyStatus = $('#copy-status');

const opt = {
  theme: $('#opt-theme'),
  align: $('#opt-align'),
  interval: $('#opt-interval'),
  fontSize: $('#opt-font-size'),
  colorEnabled: $('#opt-color-enabled'),
  color: $('#opt-color'),
  demo: $('#opt-demo'),
  command: $('#opt-command'),
};

let projectId = null;
let loadController = null;
let lastPreviewUrl = null;

const isLocal = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
$('#local-hint').hidden = !isLocal;

// Startwert: ?project=… aus der eigenen URL übernehmen, sonst Beispielprojekt
const initial = new URLSearchParams(location.search).get('project') ?? String(DEFAULT_PROJECT);
input.value = initial;
loadProject(initial);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  loadProject(input.value);
});

let debounce = null;
input.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => loadProject(input.value), 600);
});

opt.colorEnabled.addEventListener('change', () => {
  opt.color.disabled = !opt.colorEnabled.checked;
  update();
});
for (const key of ['theme', 'align', 'interval', 'color', 'demo']) {
  opt[key].addEventListener('change', update);
}
opt.fontSize.addEventListener('input', update);
opt.command.addEventListener('input', update);

copyButton.addEventListener('click', copyUrl);

// ---------------------------------------------------------------------------

async function loadProject(raw) {
  const id = parseProjectId(raw);
  if (loadController) loadController.abort();

  if (raw.trim() === '') {
    setStatus('', '');
    projectId = null;
    info.hidden = true;
    update();
    return;
  }
  if (id === null) {
    setStatus('error', 'Das sieht nicht nach einer Projekt-ID aus. Erwartet wird eine Zahl wie 187908 oder ein Link zu einer betterplace.org-Projektseite.');
    projectId = null;
    info.hidden = true;
    update();
    return;
  }
  if (id === projectId && !info.hidden) return;

  loadController = new AbortController();
  setStatus('loading', `Lade Projekt ${id} …`);
  try {
    const project = await fetchProject(id, { signal: loadController.signal });
    projectId = id;
    showProject(project);
    setStatus('ok', 'Projekt gefunden.');
  } catch (err) {
    if (err.name === 'AbortError') return;
    projectId = null;
    info.hidden = true;
    if (err.notFound) {
      setStatus('error', `Zu der ID ${id} gibt es kein Projekt. Bitte prüfe die Eingabe.`);
    } else if (err.status === 429) {
      setStatus('error', 'Die betterplace-API hat zu viele Anfragen erhalten. Bitte versuche es in einer Minute noch einmal.');
    } else {
      setStatus('error', 'Das Projekt konnte gerade nicht geladen werden. Bitte prüfe deine Internetverbindung und versuche es erneut.');
      console.warn('[betterplace-overlay]', err);
    }
  }
  update();
}

function showProject({ title, carrier, amountCents, link }) {
  info.querySelector('[data-field="title"]').textContent = title;
  info.querySelector('[data-field="carrier"]').textContent = carrier ?? '–';
  info.querySelector('[data-field="amount"]').textContent = formatCents(amountCents);
  const a = info.querySelector('[data-field="link"]');
  if (link) {
    a.href = link;
    a.textContent = link.replace(/^https?:\/\//, '');
  } else {
    a.removeAttribute('href');
    a.textContent = '–';
  }
  info.hidden = false;
}

function setStatus(kind, text) {
  status.dataset.kind = kind;
  status.textContent = text;
}

function currentOptions() {
  return {
    projectId,
    demo: opt.demo.checked,
    interval: Number(opt.interval.value) || INTERVAL_DEFAULT,
    theme: opt.theme.value,
    align: opt.align.value,
    textColor: opt.colorEnabled.checked ? opt.color.value : null,
    fontSize: opt.fontSize.value || null,
    command: opt.command.value,
  };
}

/** Overlay-URL relativ zum aktuellen Ort (GitHub Pages, localhost, …). */
function overlayUrl(options) {
  const url = new URL('overlay.html', location.href);
  url.search = buildOverlayQuery(options);
  url.hash = '';
  return url.href;
}

function update() {
  const options = currentOptions();
  const hasProject = options.projectId !== null;

  // Die kopierbare URL enthält nie den Demo-Modus, es sei denn, kein Projekt ist gewählt
  urlField.value = hasProject ? overlayUrl({ ...options, demo: false }) : '';
  copyButton.disabled = !hasProject;

  const previewUrl = hasProject || options.demo ? overlayUrl(options) : 'about:blank';
  if (previewUrl !== lastPreviewUrl) {
    frame.src = previewUrl;
    lastPreviewUrl = previewUrl;
  }
}

async function copyUrl() {
  const text = urlField.value;
  if (!text) return;
  let ok = false;
  try {
    await navigator.clipboard.writeText(text);
    ok = true;
  } catch {
    // Fallback, z. B. ohne sicheren Kontext
    urlField.select();
    ok = document.execCommand && document.execCommand('copy');
  }
  copyStatus.dataset.kind = ok ? 'ok' : 'error';
  copyStatus.textContent = ok ? 'URL kopiert.' : 'Kopieren hat nicht geklappt. Bitte die URL markieren und mit Strg/Cmd + C kopieren.';
  setTimeout(() => { copyStatus.textContent = ''; }, 4000);
}
