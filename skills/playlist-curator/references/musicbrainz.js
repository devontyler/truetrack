(function (root) {
  'use strict';
  const pageSize = 12;
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  let nextRequestAt = 0;

  // Quoted literals keep a listener's punctuation and words like OR out of Lucene's syntax.
  function quoted(text) {
    return '"' + text.replace(/[\\"]/g, '\\$&') + '"';
  }

  function queryFor(text) {
    const parts = text.split(/\s+[-–—]\s+/u);
    if (parts.length === 2 && parts.every(Boolean)) {
      return 'artist:' + quoted(parts[0]) + ' AND recording:' + quoted(parts[1]);
    }
    const either = term => '(artist:' + quoted(term) + ' OR recording:' + quoted(term) + ')';
    const tokens = text.split(/\s+/u);
    // A mixed artist/title query without a separator can match across both fields.
    if (tokens.length > 1 && tokens.length <= 10) {
      return either(text) + '^3 OR (' + tokens.map(either).join(' AND ') + ')';
    }
    return either(text);
  }

  function singleLine(value) {
    return typeof value === 'string' ? value.replace(/[\r\n\t]+/g, ' ').trim() : '';
  }

  function recording(row) {
    if (!row || typeof row.id !== 'string' || !uuid.test(row.id) || !Array.isArray(row['artist-credit'])) return null;
    const credits = row['artist-credit'];
    if (!credits.length || credits.some(credit => !singleLine(credit?.name) && !singleLine(credit?.artist?.name))) return null;
    const artist = credits.map(credit => {
      const name = singleLine(credit?.name) || singleLine(credit?.artist?.name);
      const join = typeof credit?.joinphrase === 'string' ? credit.joinphrase.replace(/[\r\n\t]/g, ' ') : '';
      return name + join;
    }).join('').trim();
    const title = singleLine(row.title);
    if (!artist || !title) return null;
    const release = Array.isArray(row.releases) ? row.releases.find(item => singleLine(item?.title)) : null;
    const firstDate = singleLine(row['first-release-date']);
    const artistNotes = credits.map(credit => {
      const note = singleLine(credit?.artist?.disambiguation);
      const name = singleLine(credit?.name) || singleLine(credit?.artist?.name);
      return note && name ? name + ' (' + note + ')' : '';
    }).filter(Boolean);
    const version = singleLine(row.disambiguation);
    const releaseTitle = singleLine(release?.title);
    const milliseconds = row.length;
    const seconds = Number.isFinite(milliseconds) && milliseconds > 0 ? Math.round(milliseconds / 1000) : 0;
    const duration = seconds ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : '';
    const sourceUrl = 'https://musicbrainz.org/recording/' + row.id;
    return {
      artist, title, mbid: row.id, version, releaseTitle, artistNotes, firstDate, duration,
      releaseId: typeof release?.id === 'string' && uuid.test(release.id) ? release.id : '',
      sourceUrl, sourceLabel: 'MusicBrainz recording · ' + row.id.slice(0, 8)
    };
  }

  async function search(text, offset, signal) {
    const remaining = nextRequestAt - performance.now();
    if (remaining > 0) await new Promise(resolve => setTimeout(resolve, Math.ceil(remaining)));
    if (signal.aborted) throw new DOMException('Canceled', 'AbortError');
    const url = new URL('https://musicbrainz.org/ws/2/recording/');
    const params = { query: queryFor(text), limit: String(pageSize), offset: String(offset), fmt: 'json' };
    url.search = new URLSearchParams(params).toString();
    nextRequestAt = performance.now() + 1100;
    const response = await fetch(url.href, {
      mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      // Browsers that manage User-Agent themselves may replace this app identifier.
      headers: { 'User-Agent': 'TrueTrack/0.1.3 ( https://github.com/devontyler/truetrack )' },
      redirect: 'error', signal
    });
    if (!response.ok) {
      const message = response.status === 503 || response.status === 429
        ? 'MusicBrainz is busy. Try Search again in a moment.'
        : 'MusicBrainz could not complete this search (HTTP ' + response.status + ').';
      throw new Error(message);
    }
    const data = await response.json();
    if (!Array.isArray(data.recordings)) throw new Error('MusicBrainz returned an unreadable recording list.');
    return {
      songs: data.recordings.map(recording).filter(Boolean),
      nextOffset: offset + data.recordings.length,
      total: Number.isSafeInteger(data.count) ? data.count : offset + data.recordings.length
    };
  }

  const api = { search, queryFor, recording };
  if (typeof module !== 'undefined') module.exports = api;
  else root.TrueTrackMusicBrainz = api;
})(typeof globalThis === 'undefined' ? this : globalThis);
