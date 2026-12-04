# TrueTrack

Build a playlist from a list you chose. Keep the original order, mix in tracks you approve, or export a shuffled copy. TrueTrack is a personal project from **devontyler**. The standalone builder works in a browser, including offline, without an account or package installation.

## Launch TrueTrack

**[Open the playlist builder](https://devontyler.github.io/truetrack/skills/playlist-curator/references/index.html)** · [Install or open in a browser](https://devontyler.github.io/truetrack/#launch) · [Download version 0.1.2 (ZIP)](https://github.com/devontyler/truetrack/archive/refs/tags/v0.1.2.zip) · [Use with ChatGPT](https://devontyler.github.io/truetrack/chatgpt.html)

Use the HTTPS link from your phone, desktop or an in-app browser. If an embedded browser omits installation or downloads, open the same link in Safari, Chrome, Edge or your default browser. For offline use, choose **Save app for offline use** while connected, or extract the ZIP on a computer and open `index.html` with its folders beside it. The offline web app stores the public interface on your device. Save your own playlist and taste profile with the export buttons.

## Make a playlist

1. Paste your list or load a UTF-8 TXT file. Use one `Artist - Track (version)` per line.
2. Describe your intent. Exact mode preserves order and duplicates by default. In mix mode you supply approved additions. You can also choose an export shuffle seed or explicitly remove duplicates.
3. Set the title, description and desired destination settings. Review the preview, resolve input errors and approve the export.
4. Download TXT for matching, CSV for a spreadsheet or JSON for your playlist record. Save an explicit favorites and preferences profile separately. The CSV writer prefixes formula-like values with an apostrophe for spreadsheet safety. TXT preserves their text.
5. If you want a YouTube playlist, open the importer below, select your file there, and review the transfer. Compare the resulting recordings against the manifest. Set visibility and playback controls in the destination. The documented file-import flow creates a new playlist. If you wanted to extend an existing one, check the destination and use its own add-to-playlist controls when necessary.

[TuneMyMusic for YouTube](https://www.tunemymusic.com/transfer/text-file-to-youtube) · [TuneMyMusic for YouTube Music](https://www.tunemymusic.com/transfer/text-file-to-youtube-music)

## Research recordings and charts

The browser preserves listener input and version labels. Use the conversational skill with a research-capable host to compare release credits and recording sources, keep ambiguous matches visible and propose additions separately. A dated chart entry includes the publisher, territory, period and rank. Personal favorites come from your explicit choices. Example requests:

- “Keep these live versions and both repeats. Give me a source for each recording you can identify.”
- “Suggest three songs that fit the guitar sound in my favorites. Let me choose what goes in.”
- “Show me five entries from the UK singles chart for this week in 1998. Include the chart week and its source.”

The builder supplies no audio, sponsored placements, tracking or automatic playlist publication. Opening an importer leaves TrueTrack. Upload and account authorization happen there.

## Run and host

- **Regression tests:** run `node skills/playlist-curator/references/core.test.js`. Only Node’s built-in testing facilities are used.
- **Local web preview:** optionally run `python3 -m http.server --bind 127.0.0.1 8000` in the extracted folder, then open `http://127.0.0.1:8000/`.
- **GitHub Pages:** in repository Settings → Pages, choose **Deploy from a branch**, **main**, **/(root)**. The launch page links to the same builder used offline. The included `.nojekyll` serves the static files as supplied. No build action, token, API key or dependency install is required.

[Support](support.html) · [Privacy](privacy.html) · [Terms of use](terms.html)

## ChatGPT

Use the public [ChatGPT guide](https://devontyler.github.io/truetrack/chatgpt.html) for a starter prompt and directory access. Plugin-enabled accounts can invoke the playlist curator in chat. The [ChatGPT plugin directory](https://chatgpt.com/plugins) controls availability. In a compatible plugin host, the portable package contains `plugin.json` and `skills/playlist-curator/SKILL.md`.

## Release checks

The 0.1.1 candidate passed 19 core assertions and 56 browser checks in WebKitGTK 2.54.3. The browser checks ran twice, once from disk and once under a local HTTP project path. They covered keyboard approval and revocation, form labels and status messages, narrow-screen reflow, file import, actual downloads, support-page navigation and preservation of recording notes when tracks move. The builder made no observed third-party requests during composition. External importer pages were verified without transferring a real playlist.

## Source and licensing

The initial source is `truetrack-0.1.0.zip`, SHA-256 `60efcf9497d2a04037bb1fa0ecb3ad33cc1e8eb6105a9beebbcdd7a47441b348`. Version 0.1.1 adds the GitHub Pages entry and support pages, improves keyboard access and records listener-supplied source notes in the playlist manifest. No additional software license has been selected for this version. The project has no third-party runtime packages.
