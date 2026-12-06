import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseProjectId, parseInterval, parseFontSize, parseColor,
  parseCommand, parseAlertDuration, parseSoundUrl, parseSound, parseVolume,
  parseOverlayParams, buildOverlayQuery,
  INTERVAL_DEFAULT, INTERVAL_MIN, INTERVAL_MAX,
} from '../js/params.js';

test('parseProjectId: reine ID', () => {
  assert.equal(parseProjectId('187908'), 187908);
  assert.equal(parseProjectId('  187908  '), 187908);
  assert.equal(parseProjectId(187908), 187908);
});

test('parseProjectId: ID mit Slug', () => {
  assert.equal(parseProjectId('187908-schenke-bremer-kindern-schutz'), 187908);
  assert.equal(parseProjectId('187908-'), 187908);
  assert.equal(parseProjectId('12345-für-kinder'), 12345);
});

test('parseProjectId: Projekt-URLs', () => {
  assert.equal(parseProjectId('https://www.betterplace.org/de/projects/187908-schenke-bremer-kindern-schutz'), 187908);
  assert.equal(parseProjectId('https://www.betterplace.org/de/projects/187908'), 187908);
  assert.equal(parseProjectId('https://www.betterplace.org/en/projects/187908-foo?utm_source=x#top'), 187908);
  assert.equal(parseProjectId('www.betterplace.org/de/projects/187908/'), 187908);
  assert.equal(parseProjectId('https://api.betterplace.org/de/api_v4/projects/187908.json'), 187908);
  assert.equal(parseProjectId('https://www.betterplace.org/de/donate/platform/projects/187908'), 187908);
});

test('parseProjectId: ungültige Eingaben', () => {
  for (const bad of [null, undefined, '', '   ', 'abc', '0', '-5', '18.79', '1e5',
    'https://www.betterplace.org/de/fundraising-events/12345', 'projects', '187908 abc',
    '99999999999999999999']) {
    assert.equal(parseProjectId(bad), null, `erwartet null für ${JSON.stringify(bad)}`);
  }
});

test('parseInterval: Default, Minimum, Maximum', () => {
  assert.equal(parseInterval(null), INTERVAL_DEFAULT);
  assert.equal(parseInterval(''), INTERVAL_DEFAULT);
  assert.equal(parseInterval('abc'), INTERVAL_DEFAULT);
  assert.equal(parseInterval('30'), 30);
  assert.equal(parseInterval('60'), 60);
  assert.equal(parseInterval('15'), 15);
  assert.equal(parseInterval('14'), INTERVAL_MIN);
  assert.equal(parseInterval('1'), INTERVAL_MIN);
  assert.equal(parseInterval('0'), INTERVAL_MIN);
  assert.equal(parseInterval('-10'), INTERVAL_MIN);
  assert.equal(parseInterval('99999'), INTERVAL_MAX);
  assert.equal(parseInterval('20.6'), 21);
});

test('parseFontSize', () => {
  assert.equal(parseFontSize(null), null);
  assert.equal(parseFontSize('32'), 32);
  assert.equal(parseFontSize('32px'), 32);
  assert.equal(parseFontSize('2'), 8);
  assert.equal(parseFontSize('1000'), 200);
  assert.equal(parseFontSize('big'), null);
});

test('parseColor', () => {
  assert.equal(parseColor('ff0000'), '#ff0000');
  assert.equal(parseColor('#FFF'), '#FFF');
  assert.equal(parseColor('white'), 'white');
  assert.equal(parseColor('rgb(255, 0, 0)'), 'rgb(255, 0, 0)');
  assert.equal(parseColor('red;background:url(x)'), null);
  assert.equal(parseColor('#12345'), null);
  assert.equal(parseColor(null), null);
});

test('parseOverlayParams: Defaults und Grenzwerte', () => {
  assert.deepEqual(parseOverlayParams('?project=187908'), {
    projectId: 187908, interval: 30, demo: false,
    textColor: null, fontSize: null, align: 'center', theme: 'light', command: null,
    alert: true, alertDuration: 6, sound: null, volume: 50, muted: false,
  });
  const p = parseOverlayParams('project=https%3A%2F%2Fwww.betterplace.org%2Fde%2Fprojects%2F187908-x&interval=5&demo=true&align=right&theme=dark&textColor=ffcc00&fontSize=40');
  assert.equal(p.projectId, 187908);
  assert.equal(p.interval, 15);
  assert.equal(p.demo, true);
  assert.equal(p.align, 'right');
  assert.equal(p.theme, 'dark');
  assert.equal(p.textColor, '#ffcc00');
  assert.equal(p.fontSize, 40);
  assert.equal(parseOverlayParams('?demo').demo, true);
  assert.equal(parseOverlayParams('?demo=false').demo, false);
  assert.equal(parseOverlayParams('?align=diagonal&theme=neon').align, 'center');
  assert.equal(parseOverlayParams('').projectId, null);
});

test('buildOverlayQuery: lässt Defaults weg und ist umkehrbar', () => {
  assert.equal(buildOverlayQuery({ projectId: 187908, interval: 30, theme: 'light', align: 'center' }), 'project=187908');
  const q = buildOverlayQuery({ projectId: 187908, interval: 60, theme: 'dark', align: 'left', textColor: '#ffffff', fontSize: '28' });
  assert.equal(q, 'project=187908&interval=60&theme=dark&align=left&textColor=ffffff&fontSize=28');
  const back = parseOverlayParams(q);
  assert.equal(back.projectId, 187908);
  assert.equal(back.interval, 60);
  assert.equal(back.textColor, '#ffffff');
});

test('parseCommand: Chat-Befehl', () => {
  assert.equal(parseCommand(null), null);
  assert.equal(parseCommand(''), null);
  assert.equal(parseCommand('   '), null);
  assert.equal(parseCommand('!spenden'), '!spenden');
  assert.equal(parseCommand('  !spenden  '), '!spenden');
  assert.equal(parseCommand('!spenden\n!link'), '!spenden !link');
  assert.equal(parseCommand('!spen\u200Bden'), '!spenden');
  assert.equal(parseCommand('<b>!x</b>'), '<b>!x</b>'); // bleibt Text, wird per textContent gesetzt
  assert.equal(parseCommand('!' + 'a'.repeat(100)).length, 40);
});

test('Chat-Befehl in URL hin und zurück', () => {
  const q = buildOverlayQuery({ projectId: 187908, command: '!spenden' });
  assert.equal(q, 'project=187908&command=%21spenden');
  assert.equal(parseOverlayParams(q).command, '!spenden');
  assert.equal(buildOverlayQuery({ projectId: 187908, command: '  ' }), 'project=187908');
});

test('Alert: an per Default, nur ausdrücklich abschaltbar', () => {
  assert.equal(parseOverlayParams('project=1').alert, true);
  for (const off of ['false', '0', 'no', 'nein', 'off', 'aus']) {
    assert.equal(parseOverlayParams(`alert=${off}`).alert, false, off);
  }
  assert.equal(parseOverlayParams('alert=true').alert, true);
  assert.equal(parseOverlayParams('alert=quatsch').alert, true);
});

test('parseAlertDuration: Default 6, Grenzen 2 bis 30', () => {
  assert.equal(parseAlertDuration(null), 6);
  assert.equal(parseAlertDuration('abc'), 6);
  assert.equal(parseAlertDuration('10'), 10);
  assert.equal(parseAlertDuration('1'), 2);
  assert.equal(parseAlertDuration('100'), 30);
});

test('parseSoundUrl: nur http(s)', () => {
  assert.equal(parseSoundUrl('https://example.org/ding.mp3'), 'https://example.org/ding.mp3');
  assert.equal(parseSoundUrl('  http://localhost:8000/ding.ogg '), 'http://localhost:8000/ding.ogg');
  assert.equal(parseSoundUrl('javascript:alert(1)'), null);
  assert.equal(parseSoundUrl('data:audio/mp3;base64,AAAA'), null);
  assert.equal(parseSoundUrl('ding.mp3'), null);
  assert.equal(parseSoundUrl(''), null);
  assert.equal(parseSoundUrl(null), null);
});

test('parseVolume: Default 50, Grenzen 0 bis 100', () => {
  assert.equal(parseVolume(null), 50);
  assert.equal(parseVolume('80'), 80);
  assert.equal(parseVolume('0'), 0);
  assert.equal(parseVolume('-5'), 0);
  assert.equal(parseVolume('500'), 100);
  assert.equal(parseVolume('laut'), 50);
});

test('buildOverlayQuery: Alert- und Sound-Parameter', () => {
  const base = { projectId: 187908 };
  assert.equal(buildOverlayQuery({ ...base, alert: true, alertDuration: 6 }), 'project=187908');
  assert.equal(buildOverlayQuery({ ...base, alert: false, alertDuration: 10 }), 'project=187908&alert=false');
  assert.equal(buildOverlayQuery({ ...base, alert: true, alertDuration: 10 }), 'project=187908&alertDuration=10');
  // Lautstärke nur mit Sound
  assert.equal(buildOverlayQuery({ ...base, volume: 80 }), 'project=187908');
  const q = buildOverlayQuery({ ...base, sound: 'https://example.org/a b.mp3', volume: 80 });
  assert.equal(q, 'project=187908&sound=https%3A%2F%2Fexample.org%2Fa%2520b.mp3&volume=80');
  const back = parseOverlayParams(q);
  assert.equal(back.sound, 'https://example.org/a%20b.mp3');
  assert.equal(back.volume, 80);
  assert.equal(buildOverlayQuery({ ...base, sound: 'javascript:x' }), 'project=187908');
  assert.equal(buildOverlayQuery({ ...base, muted: true }), 'project=187908&muted=true');
});

test('parseSound: Standardsound oder Link', () => {
  for (const v of ['default', 'DEFAULT', 'standard', 'true', '1', 'ja', 'on']) {
    assert.equal(parseSound(v), 'default', v);
  }
  assert.equal(parseSound('https://example.org/ding.mp3'), 'https://example.org/ding.mp3');
  assert.equal(parseSound('quatsch'), null);
  assert.equal(parseSound(''), null);
  assert.equal(parseSound(null), null);
  assert.equal(parseOverlayParams('sound=default').sound, 'default');
  assert.equal(buildOverlayQuery({ projectId: 1, sound: 'default', volume: 70 }), 'project=1&sound=default&volume=70');
});
