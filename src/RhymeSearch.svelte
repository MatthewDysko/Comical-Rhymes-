<script lang="ts">
  import { Notice, requestUrl } from 'obsidian';
  import { onMount } from 'svelte';
  import type { RhymeCacheEntry, RhymeGroup } from './settings';

  interface Props {
    getWordsPerGroup: () => number;
    getPreviousSearchWords: () => string[];
    savePreviousSearchWords: (words: string[]) => Promise<void>;
    getRhymeCache: () => RhymeCacheEntry[];
    saveRhymeCache: (entries: RhymeCacheEntry[]) => Promise<void>;
  }

  interface DatamuseWord {
    word: string;
    numSyllables: number;
    tags?: unknown;
  }

  let {
    getWordsPerGroup,
    getPreviousSearchWords,
    savePreviousSearchWords,
    getRhymeCache,
    saveRhymeCache,
  }: Props = $props();

  let word = $state('');
  let previousWords = $state<string[]>([]);
  let searchedWord = $state('');
  let rhymeGroups = $state<RhymeGroup[]>([]);
  let visibleWordCounts = $state<Record<number, number>>({});
  let loading = $state(false);
  let cacheWasUsed = $state(false);
  let error = $state('');
  let historyError = $state('');
  let cacheError = $state('');
  let clipboardMessage = $state('');
  let clipboardFailed = $state(false);

  onMount(() => {
    previousWords = [...getPreviousSearchWords()];
  });

  function isDatamuseWord(value: unknown): value is DatamuseWord {
    return (
      typeof value === 'object' &&
      value !== null &&
      'word' in value &&
      typeof value.word === 'string' &&
      'numSyllables' in value &&
      typeof value.numSyllables === 'number' &&
      Number.isInteger(value.numSyllables) &&
      value.numSyllables > 0
    );
  }

  function getWordFrequency(tags: unknown): number {
    if (!Array.isArray(tags)) return 0;

    const frequencyTag = tags.find(
      (tag): tag is string => typeof tag === 'string' && tag.startsWith('f:'),
    );
    const frequency = frequencyTag ? Number(frequencyTag.slice(2)) : 0;

    return Number.isFinite(frequency) ? frequency : 0;
  }

  function showMore(syllables: number) {
    visibleWordCounts = {
      ...visibleWordCounts,
      [syllables]: (visibleWordCounts[syllables] ?? getWordsPerGroup()) + 30,
    };
  }

  function displayGroups(groups: RhymeGroup[], initialCount: number) {
    const visibleCounts: Record<number, number> = {};
    for (const group of groups) {
      visibleCounts[group.syllables] = initialCount;
    }

    rhymeGroups = groups;
    visibleWordCounts = visibleCounts;
  }

  async function copyWord(value: string) {
    clipboardMessage = '';
    clipboardFailed = false;

    try {
      await navigator.clipboard.writeText(value);
      new Notice('Copied to the clipboard!');
    } catch (cause) {
      console.error('Could not copy rhyme to clipboard', cause);
      clipboardFailed = true;
      clipboardMessage = 'Could not copy to the clipboard.';
    }
  }

  async function runSearch(searchWord: string, rememberSearch: boolean) {
    if (loading) return;

    const query = searchWord.trim().normalize('NFC');
    rhymeGroups = [];
    visibleWordCounts = {};
    cacheWasUsed = false;
    error = '';
    historyError = '';
    cacheError = '';
    clipboardMessage = '';
    clipboardFailed = false;

    if (!query) {
      searchedWord = '';
      error = 'Enter a word to search for rhymes.';
      return;
    }

    if (!/^[\p{L}]+(?:['’-][\p{L}]+)*$/u.test(query)) {
      searchedWord = '';
      error = 'Enter a single word using letters, apostrophes, or hyphens.';
      return;
    }

    word = query;

    if (rememberSearch) {
      const savedWord = query.toLowerCase();
      const nextPreviousWords = [
        savedWord,
        ...getPreviousSearchWords().filter(
          (previousWord) => previousWord.toLowerCase() !== savedWord,
        ),
      ].slice(0, 5);
      previousWords = nextPreviousWords;

      try {
        await savePreviousSearchWords(nextPreviousWords);
      } catch (cause) {
        console.error('Could not save search history', cause);
        historyError = 'Could not save search history.';
      }
    }

    searchedWord = query;
    const initialVisibleWords = getWordsPerGroup();
    const cacheKey = query.toLowerCase();
    const cachedEntry = getRhymeCache().find((entry) => entry.query === cacheKey);
    if (cachedEntry) {
      cacheWasUsed = true;
      displayGroups(cachedEntry.groups, initialVisibleWords);
      return;
    }

    loading = true;

    try {
      const response = await requestUrl({
        url: `https://api.datamuse.com/words?rel_rhy=${encodeURIComponent(query)}&max=250&md=sf`,
      });
      const results: unknown = response.json;

      if (!Array.isArray(results) || !results.every(isDatamuseWord)) {
        throw new Error('Datamuse returned an unexpected response.');
      }

      const groups = new Map<number, RhymeWord[]>();
      for (const result of results.slice(0, 250)) {
        const words = groups.get(result.numSyllables) ?? [];
        words.push({
          word: result.word,
          frequency: getWordFrequency(result.tags),
        });
        groups.set(result.numSyllables, words);
      }

      const sortedGroups = Array.from(groups, ([syllables, words]) => ({
        syllables,
        words: words.sort(
          (a, b) => b.frequency - a.frequency || a.word.localeCompare(b.word),
        ),
      })).sort((a, b) => a.syllables - b.syllables);

      displayGroups(sortedGroups, initialVisibleWords);

      const nextCache: RhymeCacheEntry[] = [
        { query: cacheKey, groups: sortedGroups },
        ...getRhymeCache().filter((entry) => entry.query !== cacheKey),
      ].slice(0, 10);
      try {
        await saveRhymeCache(nextCache);
      } catch (cause) {
        console.error('Could not save rhyme cache', cause);
        cacheError = 'Could not save rhyme cache.';
      }
    } catch (cause) {
      console.error('Datamuse rhyme search failed', cause);
      error = 'Could not load rhymes. Check your connection and try again.';
    } finally {
      loading = false;
    }
  }

  async function searchRhymes(event: SubmitEvent) {
    event.preventDefault();
    await runSearch(word, true);
  }

  function searchPreviousWord(previousWord: string) {
    if (loading) return;
    word = previousWord;
    void runSearch(previousWord, false);
  }
</script>

<p class="disclosure">Your search word is sent to Datamuse.</p>

<form class="input-row" onsubmit={searchRhymes}>
  <input
    id="word-input"
    type="text"
    aria-label="Word to find rhymes for"
    placeholder="Enter a word"
    bind:value={word}
    disabled={loading}
  />
  <button type="submit" aria-label="Search for rhymes" disabled={loading}>
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  </button>
</form>

<div class="previous-searches">
  <span class="previous-label">Prev:</span>
  {#each previousWords as previousWord, index (previousWord)}
    {#if index > 0}<span aria-hidden="true">·</span>{/if}
    <a
      href="#word-input"
      class="previous-search"
      onclick={(event) => {
        event.preventDefault();
        searchPreviousWord(previousWord);
      }}
    >{previousWord}</a>
  {/each}
</div>
{#if historyError}
  <p class="message" role="alert">{historyError}</p>
{/if}
{#if cacheError}
  <p class="message" role="alert">{cacheError}</p>
{/if}

{#if loading}
  <p class="message" role="status">Searching for rhymes...</p>
{:else if error}
  <p class="message" role="alert">{error}</p>
{:else if searchedWord}
  <section class="results" aria-live="polite">
    <div class="results-heading">
      <h3>Rhymes for “{searchedWord.charAt(0).toUpperCase()}{searchedWord.slice(1)}”</h3>
      {#if cacheWasUsed}
        <span class="cache-tag">Cached</span>
      {/if}
    </div>
    {#if rhymeGroups.length > 0}
      {#each rhymeGroups as group (group.syllables)}
        <div class="syllable-group">
          <h4>{group.syllables} syllable{group.syllables === 1 ? '' : 's'}</h4>
          <p>
            {#each group.words.slice(0, visibleWordCounts[group.syllables] ?? getWordsPerGroup()) as rhyme, index (`${group.syllables}-${index}`)}
              <button
                class="word-button"
                type="button"
                aria-label={`Copy ${rhyme.word}`}
                title="Copy to clipboard"
                onclick={() => copyWord(rhyme.word)}
              >{rhyme.word}</button>
            {/each}
          </p>
          {#if group.words.length > (visibleWordCounts[group.syllables] ?? getWordsPerGroup())}
            <button
              class="show-more"
              type="button"
              onclick={() => showMore(group.syllables)}
            >...</button>
          {/if}
        </div>
      {/each}
    {:else}
      <p>No rhymes found.</p>
    {/if}
  </section>
{/if}

{#if clipboardMessage}
  <p class="message" role={clipboardFailed ? 'alert' : 'status'}>{clipboardMessage}</p>
{/if}

<style>
  .input-row {
    display: grid;
    grid-template-columns: 4fr 1fr;
    gap: 8px;
    width: 100%;
  }

  input {
    box-sizing: border-box;
    height: 40px;
    min-width: 0;
    width: 100%;
    padding: 8px 12px;
    border: 1px solid var(--background-modifier-border);
    border-radius: 6px;
    background: var(--background-modifier-form-field);
    color: var(--text-normal);
    font: inherit;
  }

  .input-row button {
    box-sizing: border-box;
    display: grid;
    min-width: 0;
    height: 40px;
    place-items: center;
    border: 0;
    border-radius: 6px;
    background: #267d38;
    color: white;
    cursor: pointer;
  }

  .input-row button:hover {
    background: #206b30;
  }

  .input-row button:disabled {
    cursor: wait;
    opacity: 0.7;
  }

  .results {
    margin-top: 16px;
  }

  .previous-searches {
    display: flex;
    flex-wrap: nowrap;
    align-items: baseline;
    gap: 8px;
    margin-top: 8px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .previous-label {
    color: var(--text-muted);
    font-style: italic;
  }

  .previous-search {
    color: var(--text-muted);
    font-style: italic;
    text-decoration: underline;
    cursor: pointer;
  }

  .results h3 {
    margin-bottom: 8px;
  }

  .results-heading {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .cache-tag {
    padding: 2px 6px;
    border: 1px solid var(--interactive-accent);
    border-radius: 4px;
    background: var(--interactive-accent);
    color: var(--text-on-accent, #fff);
    font-size: var(--font-smaller);
    line-height: 1;
  }

  .syllable-group h4 {
    margin: 12px 0 4px;
    padding-bottom: 4px;
    border-bottom: 1px solid var(--background-modifier-border);
    font-family: sans-serif;
    font-size: calc(var(--font-smaller) + 1px);
    font-weight: 400;
    font-style: italic;
  }

  .syllable-group p {
    margin: 0;
  }

  .word-button {
    display: inline-block;
    min-width: 0;
    margin: 0 6px 6px 0;
    padding: 3px 8px;
    border: 1px solid #495057;
    border-radius: 6px;
    background: #343a40;
    color: #f8f9fa;
    font: inherit;
    cursor: pointer;
  }

  .word-button:hover {
    background: #495057;
  }

  .word-button:focus-visible {
    outline: 2px solid var(--interactive-accent);
    outline-offset: 2px;
  }

  .show-more {
    display: block;
    margin-top: 8px;
    padding: 2px 0;
    border: 0;
    background: transparent;
    color: var(--text-accent);
    font: inherit;
    cursor: pointer;
  }

  .show-more:hover {
    text-decoration: underline;
  }

  .message {
    margin: 12px 0 0;
  }

  .disclosure {
    margin: 0 0 12px;
    color: var(--text-muted);
    font-size: var(--font-smaller);
  }
</style>
