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
  field('output').textContent = '';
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
      field('file').value = '';
      field('preview').disabled = false;
    }
    updateControls();
    invalidatePreview('Your list or settings changed. Build a fresh preview.');
  });
}

field('file').addEventListener('change', async () => {
  const file = field('file').files[0];
  if (!file) return;
  const version = ++fileReadVersion;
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
    field('status').textContent = 'File loaded. Build a preview to review the tracks.' + recoveryHint();
  } catch (error) {
    if (version !== fileReadVersion) return;
    const reason = file.size > 5 * 1024 * 1024 ? error.message : 'Choose a readable UTF-8 text file.';
    field('file').value = '';
    field('status').textContent = 'File was not loaded. ' + reason + ' Your previous input is still in the track list.';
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
    [row.evidence.reference, row.evidence.note].filter(Boolean).join('\n')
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
    if (reference || note) {
      storeEvidence(row, { providedBy: 'listener', reference, note });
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

field('preview').addEventListener('click', () => {
  revokeApproval();
  preview = TrueTrack.build({
    source: value('source'), extras: value('extras'), mode: value('mode'),
    order: value('order'), seed: value('seed'), dedupe: field('dedupe').checked,
    meta: metadata()
  });
  reconcileEvidence();
  const lines = preview.tracks.map(row =>
    row.position + '. ' + row.artist + ' - ' + row.track + ' [' + row.source + ', line ' + row.line + ']'
  );
  for (const row of preview.omittedDuplicates) {
    lines.push('Omitted duplicate (' + row.source + ', line ' + row.line + '): ' + row.artist + ' - ' + row.track);
  }
  for (const row of preview.invalid) {
    lines.push('Invalid ' + row.source + ' line ' + row.line + ': ' + row.text + '. ' + row.error);
  }
  field('status').textContent = !lines.length ? 'Add at least one track to build a preview.' :
    preview.originalCount + ' original entries / ' + preview.approvedAdditionCount + ' mix entries / ' +
    preview.removed + ' duplicates removed / ' + preview.tracks.length + ' tracks to export / ' +
    preview.invalid.length + ' invalid entries. ' +
    (preview.invalid.length ? 'Correct the listed lines and rebuild before export.' : 'Recording matches are unverified.');
  field('status').textContent += recoveryHint();
  field('output').textContent = lines.join('\n');
  field('output').hidden = !lines.length;
  field('approve').disabled = Boolean(preview.invalid.length) || !preview.tracks.length;
  field('evidencePanel').hidden = !preview.tracks.length;
  field('evidenceTrack').max = String(preview.tracks.length);
  field('evidenceTrack').value = preview.tracks.length ? '1' : '';
  showEvidence();
});

field('approve').addEventListener('change', () => {
  const enabled = preview && !preview.invalid.length && preview.tracks.length && field('approve').checked;
  for (const type of exportTypes) field(type).disabled = !enabled;
});

function download(name, content, mime) {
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
      download('truetrack-playlist.' + extension, format(preview), mime);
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
