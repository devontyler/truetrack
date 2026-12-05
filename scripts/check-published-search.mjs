// Run with Node 20+, Google Chrome and ChromeDriver on PATH. No account or credentials.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const page = 'https://devontyler.github.io/truetrack/skills/playlist-curator/references/index.html';
const endpoint = 'http://127.0.0.1:9515';
const downloads = await mkdtemp(join(tmpdir(), 'truetrack-smoke-'));
const driver = spawn('chromedriver', ['--port=9515'], { stdio: ['ignore', 'ignore', 'inherit'] });
let driverError;
driver.on('error', error => { driverError = error; });
let session;
const elementKey = 'element-6066-11e4-a52e-4f735466cecf';

async function command(method, path, body) {
  const response = await fetch(endpoint + path, {
    method, signal: AbortSignal.timeout(35000),
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const { value } = await response.json();
  if (!response.ok || value?.error) throw new Error(value?.message || 'WebDriver returned ' + response.status);
  return value;
}

async function waitFor(observe, description, timeout = 14000) {
  const end = Date.now() + timeout;
  do {
    if (driverError) throw driverError;
    if (driver.exitCode !== null) throw new Error('ChromeDriver exited with code ' + driver.exitCode);
    const result = await observe();
    if (result) return result;
    await delay(200);
  } while (Date.now() < end);
  throw new Error('Timed out waiting for ' + description);
}

const post = (path, body) => command('POST', '/session/' + session + path, body);
const inspect = (script, ...args) => post('/execute/sync', { script, args });
async function element(selector) {
  const result = await post('/element', { using: 'css selector', value: selector });
  return '/element/' + result[elementKey];
}

try {
  await waitFor(async () => {
    try { return (await command('GET', '/status')).ready; }
    catch { return false; }
  }, 'ChromeDriver to start');
  const created = await command('POST', '/session', { capabilities: { alwaysMatch: {
    browserName: 'chrome',
    timeouts: { pageLoad: 30000 },
    'goog:chromeOptions': {
      args: ['--headless=new', '--window-size=1280,900', '--no-first-run'],
      prefs: { 'download.default_directory': downloads, 'download.prompt_for_download': false }
    }
  }} });
  session = created.sessionId;
  await post('/url', { url: page });
  await waitFor(() => inspect("return !!document.querySelector('#songSearch')"), 'artist search on the public Pages URL');
  console.log('Opened ' + page);

  const searchBox = await element('#songSearch');
  await post(searchBox + '/value', { text: 'Beyonce' });
  await waitFor(() => inspect("return [...document.querySelectorAll('#searchResults .artist')].some(a => a.textContent === 'Beyoncé')"), 'an accent-insensitive local Beyoncé match');
  console.log('Found Beyoncé in local search.');

  await post(searchBox + '/clear', {});
  await post(searchBox + '/value', { text: 'Esperanza Spalding' });
  assert.equal(await inspect("return document.querySelectorAll('#searchResults button').length"), 0, 'Choose an online test artist outside the starter catalog');
  await post(searchBox + '/value', { text: '\uE007' }); // Enter in W3C WebDriver.
  const selected = await waitFor(async () => {
    const snapshot = await inspect(`
      const rows = [...document.querySelectorAll('#onlineResults li')];
      return {
        status: document.querySelector('#onlineStatus').textContent.trim(),
        rows: rows.map((r, i) => ({
          index: i + 1,
          artist: r.querySelector('.artist').textContent,
          title: r.querySelector('strong').textContent,
          url: r.querySelector('.source-link')?.href
        }))
      };
    `);
    const result = snapshot.rows.find(row => /\besperanza spalding\b/i.test(row.artist));
    if (result) return result;
    if (snapshot.rows.length || (snapshot.status && !snapshot.status.startsWith('Searching'))) {
      throw new Error('Published MusicBrainz lookup produced no matching artist. Builder reported: ' + snapshot.status);
    }
    return null;
  }, 'real MusicBrainz recording results for Esperanza Spalding', 22000);
  const id = new URL(selected.url).pathname.split('/').pop();
  assert.match(id, /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i);
  assert.equal(selected.url, 'https://musicbrainz.org/recording/' + id);
  console.log('Found ' + selected.artist + ' — ' + selected.title + ' • ' + selected.url);

  const add = await element('#onlineResults li:nth-child(' + selected.index + ') button');
  await post(add + '/click', {});
  assert.equal(await inspect("return document.querySelector('#json').disabled && !document.querySelector('#approve').checked"), true, 'Public export must require approval');
  await post((await element('#approve')) + '/click', {});
  const disclosure = await inspect("return document.querySelector('#json').closest('details:not([open])')?.querySelector('summary')");
  if (disclosure) await post('/element/' + disclosure[elementKey] + '/click', {});
  await post((await element('#json')) + '/click', {});
  const playlist = await waitFor(async () => {
    try { return JSON.parse(await readFile(join(downloads, 'truetrack-playlist.json'), 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  }, 'the actual approved playlist JSON download');
  assert.equal(playlist.tracks.length, 1);
  const track = playlist.tracks[0];
  assert.equal(track.artist, selected.artist);
  assert.equal(track.verification, 'unverified');
  assert.equal(track.evidence.providedBy, 'MusicBrainz');
  assert.equal(track.evidence.reference, selected.url);
  assert.equal(track.evidence.catalogSource.title, selected.title);
  assert.equal(track.evidence.catalogSource.mbid, id);
  console.log('The selected artist, title and MusicBrainz ID survived the approved JSON export.');
} catch (error) {
  console.error('Published artist search check failed. ' + error.message);
  process.exitCode = 1;
} finally {
  if (session) await command('DELETE', '/session/' + session).catch(() => {});
  driver.kill();
  await rm(downloads, { recursive: true, force: true });
}
