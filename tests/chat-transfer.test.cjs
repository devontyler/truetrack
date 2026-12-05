const { test } = require('node:test');
const assert = require('node:assert/strict');
const playlist = require('../skills/playlist-curator/references/core.js');

test('a list copied from chat exports as plain UTF-8 tracks in listener order', () => {
  const input = [
    '1. Sade — By Your Side',
    '2) Björk – Jóga (Live)',
    '',
    '• Sade - By Your Side',
    '- André 3000 - That Night'
  ].join('\r\n');
  const built = playlist.build({ source: input });
  assert.deepEqual(built.invalid, []);
  assert.deepEqual(built.tracks.map(row => row.line), [1, 2, 4, 5]);
  assert.equal(playlist.txt(built), [
    'Sade - By Your Side',
    'Björk - Jóga (Live)',
    'Sade - By Your Side',
    'André 3000 - That Night',
    ''
  ].join('\n'));
});

test('incomplete chat rows block a partial TXT export and preserve the input positions', () => {
  const input = '1. Sade — By Your Side\n\n2. https://youtu.be/dQw4w9WgXcQ\n3. Title only';
  const built = playlist.build({ source: input });
  assert.deepEqual(built.invalid.map(row => row.line), [3, 4]);
  assert.throws(() => playlist.txt(built));
});

test('artist punctuation and literal hyphens in song names survive chat parsing', () => {
  const input = '1. blink-182 — All the Small Things\n2. 10,000 Maniacs - Because the Night (Live - Acoustic)';
  const built = playlist.build({ source: input });
  assert.deepEqual(built.tracks.map(({ artist, track }) => [artist, track]), [
    ['blink-182', 'All the Small Things'],
    ['10,000 Maniacs', 'Because the Night (Live - Acoustic)']
  ]);
});

test('chat emphasis and source links preserve both credits and listener provenance', () => {
  const reference = 'https://www.youtube.com/watch?v=abcdefghijk';
  const source = [
    '1. **Artist A** — **Track A (Live)**',
    '2. [Artist B – Track B](' + reference + ')'
  ].join('\n');
  const built = playlist.build({ source });
  assert.equal(playlist.txt(built), 'Artist A - Track A (Live)\nArtist B - Track B\n');
  assert.equal(built.tracks[1].evidence.reference, reference);
  assert.equal(built.tracks[1].verification, 'unverified');
});

test('returned link resolves only to a YouTube playlist and sheds sharing parameters', () => {
  const id = 'PLq7piAU5zrM4iL2bYa1R9XQCJE6OtgOUa';
  const canonical = 'https://www.youtube.com/playlist?list=' + id;
  for (const url of [canonical + '&si=referral', 'https://m.youtube.com/watch?v=abcdefghijk&list=' + id,
    'https://youtu.be/abcdefghijk?list=' + id]) {
    assert.equal(playlist.playlistUrl(url), canonical);
  }
  for (const url of [
    'https://www.youtube.com/watch?v=abcdefghijk',
    'https://youtube.com.evil.example/playlist?list=' + id,
    'https://youtube.com@evil.example/playlist?list=' + id,
    'https://www.youtube.com/playlist?list=' + id + '&list=other',
    'https://www.tunemymusic.com/transfer/text-file-to-youtube'
  ]) assert.equal(playlist.playlistUrl(url), '');
});
