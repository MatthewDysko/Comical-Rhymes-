<div align="center">

# Comical Rhymes

### Search rhymes. Keep your results close.

Find rhyming words, sort through them by syllable count, and copy what you need.
Your ten most recent result sets are saved locally, so repeat searches load
without another request to Datamuse.

[![Built for Obsidian](https://img.shields.io/badge/Built%20for-Obsidian-7C3AED?logo=obsidian&logoColor=white)](https://obsidian.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-35A67A.svg)](LICENSE)
[![Platform: Desktop and mobile](https://img.shields.io/badge/Platform-desktop%20%7C%20mobile-4C6EF5)](https://obsidian.md)

<a href="#install"><strong>Install locally</strong></a>
&nbsp; · &nbsp;
<a href="https://github.com/MatthewDysko/Comical-Rhymes-">View source</a>
&nbsp; · &nbsp;
<a href="https://github.com/MatthewDysko/Comical-Rhymes-/issues">Report an issue</a>

</div>

> [!WARNING]
> **Project status:** This was a quick personal project for my own use. I don't
> currently plan to maintain it or submit it to Obsidian's Community plugins
> gallery.

![Comical Rhymes in the default theme](img/Default.png)

## Search once, reuse results

Comical Rhymes keeps a local cache of your **10 most recent searches**. Search
for a word once and its results are saved in your plugin data. Search for it
again—even after restarting Obsidian—and the saved results appear without a
new Datamuse request. New searches replace the oldest cached result.

Each search returns up to 250 rhymes, grouped by syllable count and sorted by
word frequency. Select **Show more** to reveal more words in a group, or select
a word to copy it.

- Search from the Comical Rhymes view or the music-note ribbon icon.
- Reopen any of your five most recent search terms.
- Set how many words appear in each syllable group before expanding.

## Install

This plugin isn't available in Obsidian's Community plugins gallery. To install
it, clone this repository into your vault's
`.obsidian/plugins/comical-rhymes/` folder, then run:

```bash
npm install
npm run build
```

Reload Obsidian and enable **Comical Rhymes** under **Settings → Community
plugins → Installed plugins**.

## Use it

1. Select the music-note icon in the ribbon to open Comical Rhymes.
2. Enter a single word and select the arrow button to search.
3. Browse the syllable groups, select **Show more** for additional results, or
   select a word to copy it.

Adjust the initial number of words shown per syllable group in
**Settings → Comical Rhymes**. Search results are limited to 250 words.

### Theme variations

![Comical Rhymes with different themes](img/Themes.png)

*works with all themes*

## Privacy

Only searches you start send data: the entered word is sent to the
[Datamuse API](https://api.datamuse.com/) to find rhymes. Vault contents are not
sent. Search history and cached results stay in your local Obsidian plugin data.

## Development

Requires Node.js 18 or later.

```bash
npm install
npm run dev       # Build and watch for changes
npm run build     # Type-check and create a production build
npm run lint      # Run ESLint
```

The plugin source is in `src/`. To test a local build, copy `main.js`,
`manifest.json`, and `styles.css` into
`<vault>/.obsidian/plugins/comical-rhymes/`, then reload Obsidian.

## License

Comical Rhymes is released under the [MIT license](LICENSE).
