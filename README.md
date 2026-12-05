# TrueTrack

Search for an artist or song, pick individual recordings, or bring a list you already have. Keep the original order, mix in tracks you approve, or export a shuffled copy. TrueTrack is a personal project from **devontyler**. I assembled a browser interface, an offline starter catalog, optional public recording search, and portable playlist exports. The builder works offline without an account or package installation.

## Launch TrueTrack

**[Open the playlist builder](https://devontyler.github.io/truetrack/skills/playlist-curator/references/index.html)** · [Install or open in a browser](https://devontyler.github.io/truetrack/#launch) · [Download version 0.1.3 (ZIP)](https://github.com/devontyler/truetrack/archive/refs/tags/v0.1.3.zip) · [Use with ChatGPT](https://devontyler.github.io/truetrack/chatgpt.html)

Use the HTTPS link from your phone, desktop or an in-app browser. If an embedded browser omits installation or downloads, open the same link in Safari, Chrome, Edge or your default browser. For offline use, choose **Save app for offline use** while connected, or extract the ZIP on a computer and open `index.html` with its folders beside it. The offline web app stores the public interface on your device. Save your own playlist and taste profile with the export buttons.

## Make a playlist

1. Type an artist or song for instant local results. Press **Search** or **Enter** to search MusicBrainz online and add the recording you want. The built-in catalog and imported track names also work offline. To bring your own songs, paste a list or load a UTF-8 TXT file with one `Artist - Track (version)` per line.
2. You can skip the settings. To customize the playlist, describe your intent or choose a different order. Exact mode preserves order and duplicates by default. In mix mode you supply approved additions. You can also choose an export shuffle seed or explicitly remove duplicates.
3. Set the title, description and desired destination settings. Review the preview, resolve input errors and approve the export.
4. Download TXT for matching, CSV for a spreadsheet or JSON for your playlist record. Save an explicit favorites and preferences profile separately. The CSV writer prefixes formula-like values with an apostrophe for spreadsheet safety. TXT preserves their text.
5. If you want a YouTube playlist, open the importer below, select your file there, and review the transfer. Compare the resulting recordings against the manifest. Set visibility and playback controls in the destination. The documented file-import flow creates a new playlist. If you wanted to extend an existing one, check the destination and use its own add-to-playlist controls when necessary.

[TuneMyMusic for YouTube](https://www.tunemymusic.com/transfer/text-file-to-youtube) · [TuneMyMusic for YouTube Music](https://www.tunemymusic.com/transfer/text-file-to-youtube-music)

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

[Support](support.html) · [Privacy](privacy.html) · [Terms of use](terms.html)

## ChatGPT

Use the public [ChatGPT guide](https://devontyler.github.io/truetrack/chatgpt.html) for a starter prompt and directory access. Plugin-enabled accounts can invoke the playlist curator in chat. The [ChatGPT plugin directory](https://chatgpt.com/plugins) controls availability. In a compatible plugin host, the portable package contains `plugin.json` and `skills/playlist-curator/SKILL.md`.

## Release checks

Version 0.1.3 adds on-demand MusicBrainz searches and offline artist and title search across 80 starter recordings and your own list. The search passed 42 browser checks each from disk and over local HTTP, including all 80 recordings, keyboard selection, manual entries, and source-preserving exports. Eight recording-search unit tests and 34 browser checks with simulated provider responses covered recording identity, duplicate titles, unavailable services, rate limiting and stale results. Nine upgrade checks covered an already-installed 0.1.2 copy, keeping a draft open and searching after going offline.

The 0.1.1 candidate passed 19 core assertions and 56 browser checks in WebKitGTK 2.54.3. The browser checks ran twice, once from disk and once under a local HTTP project path. They covered keyboard approval and revocation, form labels and status messages, narrow-screen reflow, file import, actual downloads, support-page navigation and preservation of recording notes when tracks move. The builder made no observed third-party requests during composition. External importer pages were verified without transferring a real playlist.

## Source and licensing

The initial source is `truetrack-0.1.0.zip`, SHA-256 `60efcf9497d2a04037bb1fa0ecb3ad33cc1e8eb6105a9beebbcdd7a47441b348`. Version 0.1.1 adds the GitHub Pages entry and support pages, improves keyboard access and records listener-supplied source notes in the playlist manifest. No additional software license has been selected for this version. The project uses no third-party runtime packages. Optional [MusicBrainz recording lookups](https://musicbrainz.org/doc/MusicBrainz_API) use the public service under its free noncommercial terms. The app runs offline without that service. MusicBrainz publishes its core artist and recording metadata under [CC0](https://musicbrainz.org/doc/About/Data_License).
