'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { queryFor, recording, search } = require('./musicbrainz.js');

const recordingId = '12f9be70-7981-446b-a22b-4a46ab668f7d';
const releaseId = '7ee986e4-4bfa-42ca-91da-9f4fa275deda';

function sample() {
  return {
    id: recordingId,
    title: 'Late River',
    'artist-credit': [
      { name: 'First Credit', joinphrase: ' feat. ', artist: { name: 'First Artist', disambiguation: 'bass player' } },
      { artist: { name: 'Second Artist' } }
    ],
    disambiguation: 'live session',
    'first-release-date': '2005-06-01',
    length: 128000,
    releases: [{ id: releaseId, title: 'Session Album' }]
  };
}

test('artist names and track titles can each match an unqualified search', () => {
  const query = queryFor('Sample Singer');
  assert.ok(query.includes('artist:"Sample Singer"'));
  assert.ok(query.includes('recording:"Sample Singer"'));
  for (const token of ['Sample', 'Singer']) {
    assert.ok(query.includes('artist:"' + token + '"'));
    assert.ok(query.includes('recording:"' + token + '"'));
  }
});

test('artist – title constrains the credited artist and exact title separately', () => {
  assert.equal(queryFor('First Credit – Late River'), 'artist:"First Credit" AND recording:"Late River"');
});

test('search treats quotes, backslashes and operator words as listener text', () => {
  const query = queryFor('Q"A - BACK\\SLASH OR QUIET');
  assert.equal(query, 'artist:"Q\\"A" AND recording:"BACK\\\\SLASH OR QUIET"');
});

test('artist billing, recording identity and version remain distinct and portable', () => {
  const selected = recording(sample());
  assert.equal(selected.artist, 'First Credit feat. Second Artist');
  assert.equal(selected.title, 'Late River');
  assert.equal(selected.version, 'live session');
  assert.deepEqual(selected.artistNotes, ['First Credit (bass player)']);
  assert.equal(selected.mbid, recordingId);
  assert.equal(selected.sourceUrl, 'https://musicbrainz.org/recording/' + recordingId);
  assert.equal(selected.releaseId, releaseId);
  assert.equal(selected.releaseTitle, 'Session Album');
  assert.equal(selected.firstDate, '2005-06-01');
  assert.equal(selected.duration, '2:08');
});

test('unusable recording identities and missing artist credits cannot become choices', () => {
  for (const changes of [
    { id: 'invalid-identifier' }, { id: [recordingId] }, { title: '   ' },
    { 'artist-credit': [] }, { 'artist-credit': [{ joinphrase: ' & ' }] }
  ]) {
    assert.equal(recording({ ...sample(), ...changes }), null);
  }
});

test('a valid credited recording survives absent or malformed optional release metadata', () => {
  for (const releases of [null, {}, [{ title: '   ' }]]) {
    const selected = recording({ ...sample(), releases });
    assert.equal(selected.mbid, recordingId);
    assert.equal(selected.releaseTitle, '');
  }
});

test('search sends an anonymous request and advances past malformed entries in the source page', async context => {
  const controller = new AbortController();
  const resultBody = { count: 24, recordings: [sample(), { title: 'Unidentified track' }] };
  const mock = context.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify(resultBody), { status: 200 })
  );
  const results = await search('A&B #2', 12, controller.signal);
  assert.equal(mock.mock.callCount(), 1);
  const [address, options] = mock.mock.calls[0].arguments;
  const url = new URL(address);
  assert.equal(url.origin, 'https://musicbrainz.org');
  assert.equal(url.pathname, '/ws/2/recording/');
  assert.equal(url.searchParams.get('query'), queryFor('A&B #2'));
  assert.equal(url.searchParams.get('offset'), '12');
  assert.equal(url.searchParams.get('limit'), '12');
  assert.equal(url.hash, '');
  assert.equal(options.credentials, 'omit');
  assert.equal(options.referrerPolicy, 'no-referrer');
  assert.equal(options.cache, 'no-store');
  assert.equal(options.signal, controller.signal);
  assert.equal(results.songs.length, 1);
  assert.equal(results.songs[0].mbid, recordingId);
  assert.equal(results.nextOffset, 14);
  assert.equal(results.total, 24);
});

test('catalog artist credits containing the track-list separator survive selection and CSV export', () => {
  const playlist = require('./core.js');
  const selected = recording({
    ...sample(),
    'artist-credit': [{ name: 'Group - Collective' }],
    title: 'Intro - Part 2'
  });
  const line = playlist.inputLine(selected.artist, selected.title);
  const parsed = playlist.parse(line);
  assert.deepEqual(parsed, [{ artist: 'Group - Collective', track: 'Intro - Part 2', line: 1 }]);
  const result = playlist.build({ source: line });
  assert.equal(result.invalid.length, 0);
  assert.ok(playlist.csv(result).includes('"Group - Collective"'));
  assert.ok(playlist.csv(result).includes('"Intro - Part 2"'));
});
