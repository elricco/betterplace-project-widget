import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pickProjectFields, projectApiUrl, ApiError } from '../js/api.js';
import { nextDelay, BACKOFF_MAX } from '../js/backoff.js';

const fixture = JSON.parse(await readFile(new URL('./fixtures/project-187908.json', import.meta.url), 'utf8'));

test('pickProjectFields: übernimmt nur die benötigten Felder', () => {
  const p = pickProjectFields(fixture);
  assert.deepEqual(p, {
    id: 187908,
    title: 'Schenke Bremer Kindern Schutz!',
    amountCents: 11700,
    carrier: 'Der Kinderschutzbund LV Bremen e. V.',
    link: 'https://www.betterplace.org/de/projects/187908-schenke-bremer-kindern-schutz',
  });
});

test('pickProjectFields: keine Personendaten (Ansprechperson, Adresse)', () => {
  const serialized = JSON.stringify(pickProjectFields(fixture));
  for (const forbidden of [fixture.contact.name, fixture.street, String(fixture.latitude), 'profile_picture']) {
    assert.ok(!serialized.includes(forbidden), `enthält ${forbidden}`);
  }
});

test('pickProjectFields: Träger darf null sein', () => {
  assert.equal(pickProjectFields({ ...fixture, carrier: null }).carrier, null);
});

test('pickProjectFields: unvollständige Antwort wirft ApiError', () => {
  assert.throws(() => pickProjectFields({ title: 'x' }), ApiError);
  assert.throws(() => pickProjectFields(null), ApiError);
});

test('projectApiUrl', () => {
  assert.equal(projectApiUrl(187908), 'https://api.betterplace.org/de/api_v4/projects/187908.json');
});

test('nextDelay: Intervall, exponentieller Backoff, Retry-After, Obergrenze', () => {
  assert.equal(nextDelay(30, 0), 30);
  assert.equal(nextDelay(30, 1), 60);
  assert.equal(nextDelay(30, 2), 120);
  assert.equal(nextDelay(30, 20), BACKOFF_MAX);
  assert.equal(nextDelay(30, 1, 300), 300);
  assert.equal(nextDelay(30, 1, 5), 60);
  assert.equal(nextDelay(30, 1, 99999), BACKOFF_MAX);
});
