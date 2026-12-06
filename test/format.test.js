import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatCents } from '../js/format.js';

// Intl setzt ein geschütztes Leerzeichen vor das €-Zeichen
const norm = (s) => s.replace(/\s/gu, ' ');

test('formatCents: Euro im deutschen Format', () => {
  assert.equal(norm(formatCents(11700)), '117,00 €');
  assert.equal(norm(formatCents(0)), '0,00 €');
  assert.equal(norm(formatCents(5)), '0,05 €');
  assert.equal(norm(formatCents(123456789)), '1.234.567,89 €');
  assert.equal(norm(formatCents('11700')), '117,00 €');
});

test('formatCents: ungültige Werte ergeben 0,00 €', () => {
  assert.equal(norm(formatCents(undefined)), '0,00 €');
  assert.equal(norm(formatCents('abc')), '0,00 €');
});
