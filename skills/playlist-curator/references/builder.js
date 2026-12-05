'use strict';

const field = id => document.getElementById(id);
const value = id => field(id).value;
const exportTypes = ['txt', 'csv', 'json'];
const playlistInputs = [
  'source', 'intent', 'mode', 'extras', 'title', 'desc', 'order', 'seed',
  'loop', 'visibility', 'target', 'operation', 'dedupe', 'playShuffle'
];
const evidenceByInputRow = new Map();
const unassignedEvidence = [];
let recordingGroups = new Map();
let preview = null;
let fileReadVersion = 0;
let notesNeedReconciliation = false;
const android = window.TrueTrackAndroid;
const androidOffline = Boolean(android);
const reviewPageSize = 50;
let visibleTracks = reviewPageSize;

function revokeApproval() {
  field('approve').checked = false;
  for (const type of exportTypes) field(type).disabled = true;
}

function invalidatePreview(message) {
  revokeApproval();
  preview = null;
  field('approve').disabled = true;
  field('evidencePanel').hidden = true;
  field('output').hidden = true;
  field('output').replaceChildren();
  field('fixes').hidden = true;
  field('duplicatesPanel').hidden = true;
  field('moreTracks').hidden = true;
  field('status').textContent = message;
}

function updateControls() {
  field('extraWrap').hidden = value('mode') !== 'mix';
  field('discoveryHint').hidden = value('mode') !== 'discovery';
  field('seedWrap').hidden = value('order') !== 'shuffle';
}

for (const id of playlistInputs) {
  field(id).addEventListener('input', () => {
    if (id === 'source') {
      // A slower file read must never overwrite a more recent paste or edit.
      fileReadVersion++;
      field('fileStatus').textContent = '';
      field('file').value = '';
      field('preview').disabled = false;
    }
    updateControls();
    if (['source', 'extras', 'mode'].includes(id)) refreshSearchList();
    field('downloadStatus').textContent = '';
    if (!field('preview').disabled) buildPreview(false);
  });
}

field('file').addEventListener('change', async () => {
  const file = field('file').files[0];
  if (!file) return;
  const version = ++fileReadVersion;
  field('fileStatus').textContent = 'Reading the selected file…';
  field('downloadStatus').textContent = '';
  invalidatePreview('Reading the selected file…');
  field('preview').disabled = true;
  try {
    if (file.size > 5 * 1024 * 1024) throw Error('Choose a file of 5 MiB or less.');
    const bytes = await file.arrayBuffer();
    const contents = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (version !== fileReadVersion) return;
    // Loading a new file starts a new original list. Preserve separately entered extras.
    for (const [key, record] of evidenceByInputRow) {
      if (record.source === 'original') {
        unassignedEvidence.push(record);
        evidenceByInputRow.delete(key);
      }
    }
    showUnassigned();
    field('source').value = contents;
    refreshSearchList();
    buildPreview();
    field('fileStatus').textContent = 'Opened ' + file.name + '. Review the songs below.';
  } catch (error) {
    if (version !== fileReadVersion) return;
    const reason = file.size > 5 * 1024 * 1024 ? error.message : 'Choose a readable UTF-8 text file.';
    field('file').value = '';
    buildPreview();
    field('fileStatus').textContent = 'File was not loaded. ' + reason + ' Your previous list is still here.';
  } finally {
    if (version === fileReadVersion) field('preview').disabled = false;
  }
});

function rowKey(row) {
  return JSON.stringify([row.source, row.line, row.artist, row.track]);
}

function recordingKey(row) {
  return JSON.stringify([row.source, row.artist, row.track]);
}

function storeEvidence(row, evidence) {
  const peerLines = recordingGroups.get(recordingKey(row)).map(peer => peer.line);
  const { source, line, artist, track } = row;
  evidenceByInputRow.set(rowKey(row), { source, line, artist, track, peerLines, evidence });
  row.evidence = evidence;
}

function reconcileEvidence() {
  recordingGroups = new Map();
  for (const row of [...preview.tracks, ...preview.omittedDuplicates]) {
    const key = recordingKey(row);
    if (!recordingGroups.has(key)) recordingGroups.set(key, []);
    recordingGroups.get(key).push(row);
  }
  for (const group of recordingGroups.values()) group.sort((left, right) => left.line - right.line);
  for (const [oldKey, saved] of Array.from(evidenceByInputRow)) {
    if (saved.source === 'approved addition' && preview.mode !== 'mix') continue;
    const group = recordingGroups.get(recordingKey(saved)) || [];
    // An edited list can move a unique recording. Repeated names only retain their
    // separate notes when their source positions are still identifiable.
    let destination;
    if (group.length === 1 && saved.peerLines.length === 1) {
      destination = group[0];
    } else if (group.length === saved.peerLines.length &&
               group.every((row, index) => row.line === saved.peerLines[index])) {
      destination = group.find(row => row.line === saved.line);
    }
    evidenceByInputRow.delete(oldKey);
    if (destination) storeEvidence(destination, saved.evidence);
    else unassignedEvidence.push(saved);
  }
  showUnassigned();
}

function recoveryHint() {
  return unassignedEvidence.length ? ' Review the unassigned recording notes below.' : '';
}

function showUnassigned() {
  field('unassignedPanel').hidden = !unassignedEvidence.length;
  field('unassignedSummary').textContent = 'Unassigned recording notes (' + unassignedEvidence.length + ')';
  field('unassignedNotes').value = unassignedEvidence.map(row =>
    row.artist + ' - ' + row.track + ' (' + row.source + ', previous line ' + row.line + ')\n' +
    [...new Set([row.evidence.reference, row.evidence.note, row.evidence.catalogSource?.url])].filter(Boolean).join('\n')
  ).join('\n\n');
}

field('dismissNotes').addEventListener('click', () => {
  unassignedEvidence.length = 0;
  showUnassigned();
  field('preview').focus();
});

function metadata() {
  return {
    title: value('title'), description: value('desc'), intent: value('intent'),
    visibility: value('visibility'), target: value('target'), operation: value('operation'),
    loop: value('loop'), playbackShuffle: field('playShuffle').checked
  };
}

function evidenceTrack() {
  const position = field('evidenceTrack').valueAsNumber;
  return Number.isInteger(position) ? preview?.tracks[position - 1] : undefined;
}

function showEvidence() {
  const row = evidenceTrack();
  field('evidenceRef').disabled = field('evidenceNote').disabled = !row;
  field('evidenceRef').value = row?.evidence?.reference || '';
  field('evidenceNote').value = row?.evidence?.note || '';
  field('evidenceIdentity').textContent = row
    ? row.artist + ' - ' + row.track + ' (' + row.source + ', line ' + row.line + ')'
    : 'Enter a track number from the preview.';
}

field('evidenceTrack').addEventListener('input', showEvidence);
for (const id of ['evidenceRef', 'evidenceNote']) {
  field(id).addEventListener('input', () => {
    const row = evidenceTrack();
    if (!row) return;
    const reference = value('evidenceRef').trim();
    const note = value('evidenceNote').trim();
    const catalogSource = row.evidence?.catalogSource;
    if (reference || note || catalogSource) {
      const evidence = { providedBy: 'listener', reference, note };
      if (catalogSource) evidence.catalogSource = catalogSource;
      storeEvidence(row, evidence);
    } else {
      delete row.evidence;
      evidenceByInputRow.delete(rowKey(row));
    }
    if (field('approve').checked) {
      revokeApproval();
      field('status').textContent = 'Recording notes changed. Review and approve the updated manifest.';
    }
  });
}

function finishNotes() {
  if (!preview || !notesNeedReconciliation) return;
  reconcileEvidence();
  notesNeedReconciliation = false;
  showEvidence();
}

function reviewFix(row) {
  const item = document.createElement('li');
  const name = row.source === 'original' ? 'Original line ' : 'Mix line ';
  const label = document.createElement('strong');
  label.textContent = name + row.line;
  const raw = document.createElement('span');
  raw.textContent = row.text;
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'secondary';
  edit.textContent = 'Edit line ' + row.line;
  const source = field(row.source === 'original' ? 'source' : 'extras');
  edit.addEventListener('click', () => {
    if (row.source !== 'original') field('settings').open = true;
    const lines = source.value.split('\n');
    const start = lines.slice(0, row.line - 1).reduce((sum, line) => sum + line.length + 1, 0);
    source.focus();
    source.setSelectionRange(start, start + lines[row.line - 1].length);
  });
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'secondary';
  remove.textContent = 'Remove line ' + row.line;
  remove.addEventListener('click', () => {
    const lines = source.value.split('\n');
    lines[row.line - 1] = '';
    source.value = lines.join('\n');
    source.dispatchEvent(new Event('input', { bubbles: true }));
    const next = field('fixList').querySelector('button') || (field('approve').disabled ? field('source') : field('approve'));
    next.focus();
  });
  const buttons = document.createElement('div');
  buttons.className = 'buttons';
  buttons.append(edit, remove);
  item.append(label, raw, buttons);
  return item;
}

function renderReview() {
  const output = field('output');
  const items = preview.tracks.slice(0, visibleTracks).map(row => {
    const item = document.createElement('li');
    const title = document.createElement('strong');
    title.textContent = row.track;
    const artist = document.createElement('span');
    artist.textContent = row.artist;
    item.append(title, artist);
    return item;
  });
  output.replaceChildren(...items);
  output.hidden = !items.length;
  field('moreTracks').hidden = visibleTracks >= preview.tracks.length;
}

field('moreTracks').addEventListener('click', () => {
  const start = visibleTracks;
  visibleTracks += reviewPageSize;
  renderReview();
  const firstNew = field('output').children[start];
  if (firstNew) { firstNew.tabIndex = -1; firstNew.focus(); }
});

function buildPreview(resolveNotes = true) {
  revokeApproval();
  preview = TrueTrack.build({
    source: value('source'), extras: value('extras'), mode: value('mode'),
    order: value('order'), seed: value('seed'), dedupe: field('dedupe').checked,
    meta: metadata()
  });
  notesNeedReconciliation = true;
  visibleTracks = reviewPageSize;
  renderReview();
  field('duplicatesPanel').hidden = !preview.removed;
  field('duplicates').textContent = preview.omittedDuplicates.map(row =>
    row.artist + ' - ' + row.track + ' (' + row.source + ', line ' + row.line + ')'
  ).join('\n');
  field('fixes').hidden = !preview.invalid.length;
  field('fixList').replaceChildren(...preview.invalid.slice(0, 20).map(reviewFix));
  const count = preview.tracks.length;
  const pending = preview.invalid.length;
  const status = [];
  if (count) status.push(count + (count === 1 ? ' song' : ' songs') + ' in playlist order.');
  if (pending) status.push(pending + (pending === 1 ? ' line needs' : ' lines need') + ' your review.');
  if (pending > 20) status.push('Showing the first 20 lines to fix.');
  if (preview.removed) status.push(preview.removed + ' duplicate entries omitted.');
  field('status').textContent = (status.join(' ') || 'Your songs will appear here in order.') + recoveryHint();
  field('approve').disabled = Boolean(preview.invalid.length) || !preview.tracks.length;
  field('evidencePanel').hidden = !preview.tracks.length;
  field('evidenceTrack').max = String(preview.tracks.length);
  field('evidenceTrack').value = preview.tracks.length ? '1' : '';
  if (resolveNotes) finishNotes();
}

for (const id of ['source', 'extras', 'mode', 'order', 'dedupe', 'seed']) {
  field(id).addEventListener('change', finishNotes);
}
field('evidencePanel').addEventListener('focusin', finishNotes);
field('preview').addEventListener('click', () => {
  buildPreview();
  if (value('source').trim() || value('extras').trim()) field('reviewHeading').focus();
  else {
    field('status').textContent = 'Paste at least one song or open a text file first.';
    field('source').focus();
  }
});

field('approve').addEventListener('change', () => {
  finishNotes();
  const enabled = preview && !preview.invalid.length && preview.tracks.length && field('approve').checked;
  for (const type of exportTypes) field(type).disabled = !enabled;
});

function download(name, content, mime) {
  if (android && typeof android.saveFile === 'function') {
    android.saveFile(name, content, mime);
    return;
  }
  const objectURL = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement('a');
  link.href = objectURL;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectURL), 1000);
}

function registerExport(extension, format, mime) {
  field(extension).addEventListener('click', () => {
    if (preview && field('approve').checked && !field(extension).disabled) {
      const title = String(preview.meta.title || '').trim();
      // A custom playlist name travels to the file chooser even though TXT contains only credits.
      const stem = title === 'My TrueTrack playlist' ? '' :
        title.normalize('NFC').replace(/[^\p{L}\p{N}\p{M} _-]+/gu, '').trim().slice(0, 80);
      const filename = (extension === 'txt' && stem ? stem : 'truetrack-playlist') + '.' + extension;
      download(filename, format(preview), mime);
      if (extension === 'txt') {
        field('downloadStatus').textContent = 'Choose ' + filename + ' when TuneMyMusic asks for a file.';
      }
    }
  });
}
registerExport('txt', TrueTrack.txt, 'text/plain;charset=utf-8');
registerExport('csv', TrueTrack.csv, 'text/csv;charset=utf-8');
registerExport('json', list => JSON.stringify(list, null, 2), 'application/json');

field('profile').addEventListener('click', () => {
  const entries = id => value(id).split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean);
  const profile = {
    schema: 'truetrack.taste/v1', exportedAt: new Date().toISOString(),
    favorites: entries('favorites'), exclusions: entries('avoid')
  };
  download('truetrack-taste.json', JSON.stringify(profile, null, 2), 'application/json');
});

updateControls();
revokeApproval();

// Search only the bundled credits and the listener's current entries on this device.
const starterCatalog = window.TrueTrackCatalog || [];
const catalogKeys = new Set(starterCatalog.map(song => songKey(song.artist, song.title)));
let browsingCatalog = false;
let currentSearchList = null;
let visibleMatches = 12;

function songKey(artist, title) {
  return JSON.stringify([artist, title].map(text => text.trim().normalize('NFC').toLowerCase()));
}

function searchWords(text) {
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function searchList() {
  if (currentSearchList) return currentSearchList;
  const entries = new Map();
  const input = value('mode') === 'mix' ? [value('source'), value('extras')] : [value('source')];
  for (const list of input) {
    for (const row of TrueTrack.parse(list)) {
      if (!row.error) entries.set(songKey(row.artist, row.track), { artist: row.artist, title: row.track, included: true });
    }
  }
  for (const song of starterCatalog) {
    const key = songKey(song.artist, song.title);
    if (!entries.has(key)) entries.set(key, song);
  }
  currentSearchList = [...entries.values()].map(song => {
    const raw = song.artist + ' ' + song.title;
    const words = searchWords(raw);
    return { song, raw: raw.toLowerCase(), words, compact: words.replace(/ /g, '') };
  });
  return currentSearchList;
}

function refreshSearchList() {
  currentSearchList = null;
  renderSearch();
  renderOnlineSongs();
}

function makeSearchResult(song) {
  const item = document.createElement('li');
  const credit = document.createElement('div');
  credit.className = 'credit';
  const title = document.createElement('strong');
  title.textContent = song.title;
  const artist = document.createElement('span');
  artist.className = 'artist';
  artist.textContent = song.artist;
  credit.append(title, artist);
  if (song.mbid) {
    const details = document.createElement('small');
    details.className = 'hint';
    details.textContent = [song.version, song.releaseTitle, song.firstDate, song.duration, ...song.artistNotes]
      .filter(Boolean).join(' · ');
    if (details.textContent) credit.append(details);
  }
  if (song.sourceUrl) {
    const link = document.createElement('a');
    link.className = 'source-link';
    link.textContent = song.sourceLabel;
    link.href = song.sourceUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    credit.append(link);
  }
  item.append(credit);
  if (song.included) {
    const label = document.createElement('span');
    label.className = 'included';
    label.textContent = 'In your list';
    item.append(label);
  } else {
    const add = document.createElement('button');
    add.type = 'button';
    add.textContent = 'Add';
    const identity = song.mbid ? ' · ' + [song.version, song.releaseTitle, song.mbid.slice(0, 8)].filter(Boolean).join(' · ') : '';
    add.setAttribute('aria-label', 'Add ' + song.title + ' by ' + song.artist + identity);
    add.addEventListener('click', () => {
      const catalogSource = { url: song.sourceUrl, label: song.sourceLabel };
      let note = song.sourceLabel;
      if (song.mbid) {
        Object.assign(catalogSource, {
          mbid: song.mbid, artist: song.artist, title: song.title, version: song.version,
          release: song.releaseTitle, releaseMbid: song.releaseId, artistNotes: song.artistNotes,
          firstReleaseDate: song.firstDate, duration: song.duration
        });
        note = [song.version, song.releaseTitle, song.firstDate, song.duration, ...song.artistNotes].filter(Boolean).join(' · ');
      }
      const playlistTitle = song.version && !song.title.toLowerCase().includes(song.version.toLowerCase())
        ? song.title + ' (' + song.version + ')' : song.title;
      addPickedSong(song.artist, playlistTitle, {
        providedBy: song.mbid ? 'MusicBrainz' : 'TrueTrack starter catalog',
        reference: song.sourceUrl, note, catalogSource
      });
      field('songSearch').focus();
    });
    item.append(add);
  }
  return item;
}

function renderSearch() {
  const query = value('songSearch').trim();
  const results = field('searchResults');
  results.replaceChildren();
  const external = field('youtubeSearch');
  external.hidden = !query;
  field('moreResults').hidden = true;
  field('browseCatalog').hidden = Boolean(query) || browsingCatalog;
  let matches;
  if (query) {
    const youtube = new URL('https://www.youtube.com/results');
    youtube.searchParams.set('search_query', query);
    external.href = youtube.href;
    const words = searchWords(query);
    const tokens = words.split(' ');
    matches = searchList().filter(entry => words
      ? tokens.every(token => entry.words.includes(token) || entry.compact.includes(token))
      : entry.raw.includes(query.toLowerCase()));
    field('searchStatus').textContent = matches.length
      ? matches.length + (matches.length === 1 ? ' local match.' : ' local matches.')
      : androidOffline ? 'No local matches. Add a song by name or paste its artist and title above.'
        : field('onlinePanel').hidden ? 'No local matches. Press Search to find recordings on MusicBrainz, or add a song by name.'
        : 'No local matches.';
  } else {
    external.removeAttribute('href');
    if (!browsingCatalog) {
      field('searchStatus').textContent = '';
      return;
    }
    matches = searchList().filter(({ song }) => catalogKeys.has(songKey(song.artist, song.title)));
    field('searchStatus').textContent = 'Showing ' + Math.min(visibleMatches, matches.length) +
      ' of ' + matches.length + ' starter recordings.';
  }
  for (const entry of matches.slice(0, visibleMatches)) results.append(makeSearchResult(entry.song));
  field('moreResults').hidden = visibleMatches >= matches.length;
}

function addPickedSong(artist, title, evidence) {
  // Before appending, resolve the listener's edits against their previous source notes.
  finishNotes();
  if (!preview && evidenceByInputRow.size) buildPreview();
  const source = field('source');
  const separator = source.value && !/[\r\n]$/.test(source.value) ? '\n' : '';
  source.value += separator + TrueTrack.inputLine(artist, title);
  const line = source.value.split(/\r\n?|\n/).length;

  // This known append preserves the identities of earlier, explicitly repeated rows.
  for (const saved of evidenceByInputRow.values()) {
    if (saved.source === 'original' && saved.artist === artist && saved.track === title) {
      saved.peerLines = [...saved.peerLines, line];
    }
  }
  field('file').value = '';
  fileReadVersion++;
  field('preview').disabled = false;
  buildPreview();
  if (evidence) {
    const selected = recordingGroups.get(recordingKey({ source: 'original', artist, track: title }));
    const row = selected?.find(candidate => candidate.line === line);
    if (row) storeEvidence(row, evidence);
    showEvidence();
  }
  refreshSearchList();
  field('searchStatus').textContent = 'Added ' + title + ' by ' + artist + ' to your track list.';
}

field('songSearch').addEventListener('input', () => {
  resetOnlineSearch();
  browsingCatalog = false;
  visibleMatches = 12;
  renderSearch();
});
field('songSearchForm').addEventListener('submit', event => {
  event.preventDefault();
  const text = value('songSearch').trim();
  browsingCatalog = !text;
  renderSearch();
  if (text && !androidOffline) loadOnline(text, 0);
  else resetOnlineSearch();
});
field('browseCatalog').addEventListener('click', () => {
  browsingCatalog = true;
  renderSearch();
  field('searchResults').querySelector('button, a')?.focus();
});
field('moreResults').addEventListener('click', () => {
  visibleMatches += 12;
  renderSearch();
  const firstNewCredit = field('searchResults').children[visibleMatches - 12];
  const focusTarget = firstNewCredit?.querySelector('button, a') || field('songSearch');
  focusTarget.focus();
});
field('addManualSong').addEventListener('submit', event => {
  event.preventDefault();
  const artist = value('manualArtist').trim();
  const title = value('manualTitle').trim();
  const reference = value('manualReference').trim();
  if (!artist || !title) {
    field('searchStatus').textContent = 'Enter an artist and song title.';
    field(!artist ? 'manualArtist' : 'manualTitle').focus();
    return;
  }
  addPickedSong(artist, title, reference ? { providedBy: 'listener', reference, note: '' } : null);
  event.currentTarget.reset();
  field('manualArtist').focus();
});

let onlineRequest = null;
let onlineSongs = [];
let onlineOffset = 0;
let onlineTotal = 0;

function resetOnlineSearch() {
  onlineRequest?.abort();
  onlineRequest = null;
  onlineSongs = [];
  onlineOffset = 0;
  onlineTotal = 0;
  field('onlinePanel').hidden = true;
  field('onlineResults').replaceChildren();
  field('moreOnline').hidden = true;
  field('onlineStatus').textContent = '';
  field('musicbrainzLink').hidden = true;
  field('musicbrainzLink').removeAttribute('href');
}

function renderOnlineSongs() {
  const list = field('onlineResults');
  if (!onlineSongs.length) {
    list.replaceChildren();
    return;
  }
  const currentRows = new Set(TrueTrack.parse(value('source')).filter(row => !row.error)
    .map(row => rowKey({ ...row, source: 'original' })));
  const selected = new Set();
  for (const [key, saved] of evidenceByInputRow) {
    if (currentRows.has(key) && saved.evidence.catalogSource?.mbid) {
      selected.add(saved.evidence.catalogSource.mbid);
    }
  }
  list.replaceChildren(...onlineSongs.map(song => makeSearchResult({ ...song, included: selected.has(song.mbid) })));
}

async function loadOnline(text, offset) {
  if (!offset) resetOnlineSearch();
  const panel = field('onlinePanel');
  const status = field('onlineStatus');
  const more = field('moreOnline');
  panel.hidden = false;
  renderSearch();
  const link = field('musicbrainzLink');
  const website = new URL('https://musicbrainz.org/search');
  website.search = new URLSearchParams({ query: TrueTrackMusicBrainz.queryFor(text), type: 'recording', method: 'advanced' }).toString();
  link.href = website.href;
  link.hidden = true;
  if (navigator.onLine === false || text.length > 180) {
    status.textContent = navigator.onLine === false ? 'You are offline. Use the starter catalog or add a song by name.'
      : 'Shorten this search to 180 characters or fewer to search MusicBrainz.';
    return;
  }
  const request = new AbortController();
  onlineRequest = request;
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    request.abort();
  }, 12000);
  more.disabled = true;
  status.textContent = 'Searching MusicBrainz…';
  try {
    const page = await TrueTrackMusicBrainz.search(text, offset, request.signal);
    if (onlineRequest !== request) return;
    if (request.signal.aborted) throw new Error('Canceled');
    const known = new Set(onlineSongs.map(song => song.mbid));
    for (const song of page.songs) {
      if (!known.has(song.mbid)) onlineSongs.push(song);
      known.add(song.mbid);
    }
    const advanced = page.nextOffset > offset;
    onlineOffset = page.nextOffset;
    onlineTotal = page.total;
    renderOnlineSongs();
    status.textContent = onlineSongs.length
      ? 'Showing ' + onlineSongs.length + ' MusicBrainz recordings' + (onlineTotal > onlineSongs.length ? ' of ' + onlineTotal : '') + '.'
      : 'No matching MusicBrainz recordings. Try another spelling, or add the song by name.';
    more.hidden = !advanced || onlineOffset >= onlineTotal;
    link.hidden = Boolean(onlineSongs.length);
  } catch (error) {
    if (onlineRequest !== request) return;
    status.textContent = timedOut ? 'MusicBrainz took too long to respond.'
      : error.message?.startsWith('MusicBrainz') ? error.message : 'Could not reach MusicBrainz from this browser.';
    status.textContent += ' Use the local catalog, open the MusicBrainz search page, or add a song by name.';
    link.hidden = false;
  } finally {
    clearTimeout(timeout);
    if (onlineRequest === request) {
      onlineRequest = null;
      more.disabled = false;
    }
  }
}

field('moreOnline').addEventListener('click', () => {
  if (!onlineRequest && onlineOffset < onlineTotal) loadOnline(value('songSearch').trim(), onlineOffset);
});

if (androidOffline) {
  field('searchHint').textContent = 'Search the starter catalog and your list on this device. Add other recordings by name.';
}

field('playlistLink').addEventListener('input', () => {
  const entered = value('playlistLink').trim();
  const link = TrueTrack.playlistUrl(entered);
  field('resultActions').hidden = !link;
  if (link) field('openPlaylist').href = link;
  else field('openPlaylist').removeAttribute('href');
  field('playlistLink').setAttribute('aria-invalid', String(Boolean(entered) && !link));
  field('resultStatus').textContent = !entered ? '' : link ? 'Ready to open your playlist on YouTube.'
    : 'Paste a YouTube playlist link that includes list= in the address.';
});

field('copyPlaylist').addEventListener('click', async () => {
  const link = TrueTrack.playlistUrl(value('playlistLink').trim());
  if (!link) return;
  try {
    await navigator.clipboard.writeText(link);
    field('resultStatus').textContent = 'Playlist link copied.';
  } catch {
    const input = field('playlistLink');
    input.value = link;
    input.focus();
    input.select();
    field('resultStatus').textContent = 'Link selected. Use your device’s Copy command.';
  }
});
