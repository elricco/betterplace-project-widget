// Betragsformatierung (de-DE, Euro).

const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

/** Formatiert einen Betrag in Cent, z. B. 11700 → "117,00 €". */
export function formatCents(cents) {
  const n = Number(cents);
  return euro.format(Number.isFinite(n) ? n / 100 : 0);
}
