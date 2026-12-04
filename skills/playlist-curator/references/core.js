(function (root) {
  'use strict';

  function parse(text) {
    const rows = [];
    for (const [index, raw] of String(text).split(/\r\n?|\n/).entries()) {
      const value = raw.trim();
      if (!value) continue;
      const line = index + 1;
      // A quoted pair unambiguously represents credits containing the ordinary separator.
      if (value.startsWith('["')) {
        try {
          const pair = JSON.parse(value);
          if (Array.isArray(pair) && pair.length === 2 &&
              pair.every(part => typeof part === 'string' && part.trim() && !/[\r\n]/.test(part))) {
            rows.push({ artist: pair[0].trim(), track: pair[1].trim(), line });
            continue;
          }
        } catch {
          // It may still be an ordinary artist/title line beginning with punctuation.
        }
      }
      const separator = value.indexOf(' - ');
      if (separator < 1 || !value.slice(separator + 3).trim()) {
        rows.push({ text: value, line, error: 'Use Artist - Track (include the version if known).' });
        continue;
      }
      rows.push({
        artist: value.slice(0, separator).trim(),
        track: value.slice(separator + 3).trim(),
        line
      });
    }
    return rows;
  }

  function inputLine(artist, track) {
    return artist.includes(' - ') ? JSON.stringify([artist, track]) : artist + ' - ' + track;
  }

  function duplicateKey(track) {
    return JSON.stringify([track.artist, track.track].map(value => value.normalize('NFC').toLowerCase()));
  }

  // Preserve the original release's deterministic Fisher–Yates permutation for a given seed.
  function shuffle(items, seed) {
    let state = 2166136261;
    for (const character of String(seed)) {
      state = Math.imul(state ^ character.charCodeAt(0), 16777619) >>> 0;
    }
    const shuffled = items.slice();
    for (let index = shuffled.length - 1; index > 0; index--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const pick = Math.floor((state / 4294967296) * (index + 1));
      [shuffled[index], shuffled[pick]] = [shuffled[pick], shuffled[index]];
    }
    return shuffled;
  }

  function build({ source = '', extras = '', mode = 'exact', order = 'original',
                   seed = '1', dedupe = false, meta = {} }) {
    if (!['exact', 'discovery', 'mix'].includes(mode)) throw Error('Invalid mode');
    if (!['original', 'shuffle'].includes(order)) throw Error('Invalid order');

    const originals = parse(source).map(row => ({ ...row, source: 'original' }));
    const additions = mode === 'mix'
      ? parse(extras).map(row => ({ ...row, source: 'approved addition' }))
      : [];
    const invalid = [];
    const included = [];
    const omittedDuplicates = [];
    const seen = new Set();

    for (const row of [...originals, ...additions]) {
      if (row.error) {
        invalid.push(row);
        continue;
      }
      const track = { ...row, verification: 'unverified' };
      if (dedupe) {
        const key = duplicateKey(track);
        if (seen.has(key)) {
          omittedDuplicates.push(track);
          continue;
        }
        seen.add(key);
      }
      included.push(track);
    }

    const ordered = order === 'shuffle' ? shuffle(included, seed) : included;
    return {
      schema: 'truetrack.playlist/v1',
      meta: { ...meta },
      mode, order, seed: order === 'shuffle' ? String(seed) : null, dedupe,
      removed: omittedDuplicates.length,
      originalCount: originals.length, approvedAdditionCount: additions.length,
      invalid, omittedDuplicates,
      tracks: ordered.map((track, index) => ({ ...track, position: index + 1 }))
    };
  }

  function requireTracks(playlist) {
    if (playlist.invalid.length || !playlist.tracks.length) {
      throw Error('Resolve invalid or empty entries first');
    }
  }

  function txt(playlist) {
    requireTracks(playlist);
    return playlist.tracks.map(row => row.artist + ' - ' + row.track).join('\n') + '\n';
  }

  function csvCell(value) {
    const safeValue = /^\s*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safeValue.replace(/"/g, '""') + '"';
  }

  function csv(playlist) {
    requireTracks(playlist);
    const rows = playlist.tracks.map(row => [row.artist, row.track].map(csvCell).join(','));
    return 'Artist,Track\r\n' + rows.join('\r\n') + '\r\n';
  }

  const api = { parse, inputLine, build, txt, csv, shuffle };
  if (typeof module !== 'undefined') module.exports = api;
  else root.TrueTrack = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
