// Standardsound: kurzer, dezenter Zweiklang, per Web Audio API erzeugt.
// Keine Audiodatei, also keine Fremdlizenz und kein zusätzlicher Request.

let context = null;

function getContext() {
  if (!context) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) throw new Error('Web Audio wird nicht unterstützt');
    context = new Ctx();
  }
  return context;
}

/** Ein glockenartiger Ton: Grundton plus leise Oktave, weich ausklingend. */
function bell(ctx, destination, frequency, start, length) {
  const partials = [
    { ratio: 1, gain: 1 },
    { ratio: 2, gain: 0.18 },
  ];
  for (const { ratio, gain } of partials) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency * ratio;
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(env).connect(destination);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }
}

/**
 * Spielt den Standardsound.
 * @param {number} volume 0 bis 100
 * @returns {Promise<void>} schlägt fehl, wenn der Browser Ton (noch) nicht erlaubt
 */
export async function playChime(volume) {
  const ctx = getContext();
  if (ctx.state === 'suspended') {
    // Ohne Freigabe bleibt resume() in manchen Browsern hängen, daher mit Zeitlimit
    await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 300))]);
  }
  if (ctx.state !== 'running') {
    const err = new Error('AudioContext nicht freigegeben');
    err.name = 'NotAllowedError';
    throw err;
  }
  const master = ctx.createGain();
  master.gain.value = 0.35 * Math.min(1, Math.max(0, volume / 100));
  master.connect(ctx.destination);
  const t = ctx.currentTime + 0.02;
  bell(ctx, master, 784, t, 0.7);          // G5
  bell(ctx, master, 1175, t + 0.14, 0.9);  // D6
}
