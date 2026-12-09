<!-- README-STUDIO:BEGIN -->

<picture>
  <img src="assets/readme/turntable.png" alt="TrueTrack’s checked record label on the striped sleeve from its playlist builder." width="1120">
</picture>

<p align="center"><a href="#development-preview">Development preview</a> &nbsp;·&nbsp; <a href="#make-a-playlist">Make a playlist</a> &nbsp;·&nbsp; <a href="#android">Use on Android</a></p>

<!-- README-STUDIO:END -->

# TrueTrack

> **Development / pre-launch.** Release model undecided. Current source and previews are for development and review; no production readiness or commercial availability is promised. See [development policy](DEVELOPMENT.md) and [rights notice](LICENSE). Existing permissions remain unaffected.

Turn a list from chat into a YouTube playlist. Paste it or open a TXT, review the recordings, download the approved list and upload it to TuneMyMusic. Keep the original order, mix in tracks you approve, or export a shuffled copy. TrueTrack is a personal project from **devontyler**. I assembled a browser interface, an offline starter catalog, optional public recording search, and portable playlist exports. The builder works offline without an account or package installation.

## Development preview

**[Open development preview](https://devontyler.github.io/truetrack/skills/playlist-curator/references/index.html)** &nbsp;·&nbsp; [Browser evaluation](https://devontyler.github.io/truetrack/#launch) &nbsp;·&nbsp; [ChatGPT workflow guide](https://devontyler.github.io/truetrack/chatgpt.html)

Use the HTTPS link from your phone, desktop or an in-app browser. If an embedded browser omits installation or downloads, open the same link in Safari, Chrome, Edge or your default browser. For offline use, choose **Save app for offline use** while connected,. The offline web app stores the public interface on your device. Save your own playlist and taste profile with the export buttons.

## Make a playlist

1. Paste your chat playlist or select a UTF-8 text file. Use one recording per line. Numbered or bulleted lines such as `1. Example Artist — Song (Live)` work. Check highlighted lines and confirm the artist, title, order and versions.
2. Name your playlist, review the preview, approve it and download the TXT. The matching file has one `Artist - Title` line per track. Keep a JSON copy if you want your source notes and settings.
3. Open the YouTube file importer, choose the saved TXT and review what it found. Connect the intended YouTube account and confirm the transfer there. Check the missing-track report and the resulting playlist’s recordings and visibility.
4. In YouTube, open the playlist and choose **Share → Copy link**. Paste that link back into TrueTrack to open or copy it. You can also send the YouTube link directly to a friend.

Artist search, explicit mixes, duplicate handling, shuffle and recording notes are available for listeners who want them. The playlist and export remain usable offline. The transfer needs an internet connection.

[TuneMyMusic for YouTube](https://www.tunemymusic.com/transfer/text-file-to-youtube) &nbsp;·&nbsp; [TuneMyMusic for YouTube Music](https://www.tunemymusic.com/transfer/text-file-to-youtube-music)

## Android

The browser-based development preview can be evaluated on Android in Chrome. Browser installation and offline behavior depend on the device and browser. Native Android source is not included in this revision; native packaging, purchase options and store distribution remain subject to release review.

## Research recordings and charts

MusicBrainz receives the search words only when a listener requests an online lookup. Search results link to recording credits and keep the selected recording identifier in the JSON export. The browser preserves listener input and version labels. Use the conversational skill with a research-capable host to compare release credits and recording sources, keep ambiguous matches visible and propose additions separately. A dated chart entry includes the publisher, territory, period and rank. Personal favorites come from your explicit choices. Example requests:

- “Keep these live versions and both repeats. Give me a source for each recording you can identify.”
- “Suggest three songs that fit the guitar sound in my favorites. Let me choose what goes in.”
- “Show me five entries from the UK singles chart for this week in 1998. Include the chart week and its source.”

The builder supplies no audio, sponsored placements, tracking or automatic playlist publication. Opening an importer leaves TrueTrack. Upload and account authorization happen there.

## Run and host

- **Regression tests:** run `node skills/playlist-curator/references/core.test.js` and `node --test skills/playlist-curator/references/musicbrainz.test.js`. Only Node’s built-in testing facilities are used.
- **Local web preview:** optionally run `python3 -m http.server --bind 127.0.0.1 8000` in the extracted folder, then open `http://127.0.0.1:8000/`.
- **GitHub Pages:** in repository Settings → Pages, choose **Deploy from a branch**, **main**, **/(root)**. The launch page links to the same builder used offline. The included `.nojekyll` serves the static files as supplied. No build action, token, API key or dependency install is required.

[Support](support.html) &nbsp;·&nbsp; [Privacy](privacy.html) &nbsp;·&nbsp; [Terms of use](terms.html)

## ChatGPT

Use the public [ChatGPT guide](https://devontyler.github.io/truetrack/chatgpt.html) for a starter prompt and directory access. Plugin distribution and account availability have not been confirmed for a final release. In a compatible plugin host, the portable package contains `plugin.json` and `skills/playlist-curator/SKILL.md`.

## Release checks

Version 0.1.3 adds on-demand MusicBrainz searches and offline artist and title search across 80 starter recordings and your own list. The search passed 42 browser checks each from disk and over local HTTP, including all 80 recordings, keyboard selection, manual entries, and source-preserving exports. Eight recording-search unit tests and 34 browser checks with simulated provider responses covered recording identity, duplicate titles, unavailable services, rate limiting and stale results. Nine upgrade checks covered an already-installed 0.1.2 copy, keeping a draft open and searching after going offline.

The 0.1.1 candidate passed 19 core assertions and 56 browser checks in WebKitGTK 2.54.3. The browser checks ran twice, once from disk and once under a local HTTP project path. They covered keyboard approval and revocation, form labels and status messages, narrow-screen reflow, file import, actual downloads, support-page navigation and preservation of recording notes when tracks move. The builder made no observed third-party requests during composition. External importer pages were verified without transferring a real playlist.

## Source and licensing

The initial source is `truetrack-0.1.0.zip`, SHA-256 `60efcf9497d2a04037bb1fa0ecb3ad33cc1e8eb6105a9beebbcdd7a47441b348`. Version 0.1.1 adds the GitHub Pages entry and support pages, improves keyboard access and records listener-supplied source notes in the playlist manifest. The [development-stage rights notice](LICENSE) records that no new software license has been selected. Existing permissions and third-party terms are unaffected. The web builder uses no third-party runtime packages. Native Android dependencies and any future billing integration require separate review before distribution. Optional [MusicBrainz recording lookups](https://musicbrainz.org/doc/MusicBrainz_API) use the public service under its free noncommercial terms. The app runs offline without that service. MusicBrainz publishes its core artist and recording metadata under [CC0](https://musicbrainz.org/doc/About/Data_License).
