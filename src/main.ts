import { ItemView, Plugin, WorkspaceLeaf } from 'obsidian';

// Import the rhyme search component and the `mount` and `unmount` methods.
import RhymeSearch from './RhymeSearch.svelte';
import { mount, unmount } from 'svelte';
import {
  DEFAULT_SETTINGS,
  isRhymeCacheEntry,
  ComicalRhymesSettingTab,
} from './settings';
import type { ComicalRhymesSettings, RhymeCacheEntry } from './settings';

export const VIEW_TYPE_RHYME_SEARCH = 'comical-rhymes-view';

export class RhymeSearchView extends ItemView {
  rhymeSearch: ReturnType<typeof RhymeSearch> | undefined;

  constructor(leaf: WorkspaceLeaf, private plugin: ComicalRhymesPlugin) {
    super(leaf);
  }

  getViewType() {
    return VIEW_TYPE_RHYME_SEARCH;
  }

  getDisplayText() {
    return 'Comical rhymes';
  }

  getIcon() {
    return 'music';
  }

  async onOpen() {
    this.rhymeSearch = mount(RhymeSearch, {
      target: this.contentEl,
      props: {
        getWordsPerGroup: () => this.plugin.settings.wordsPerSyllableGroup,
        getPreviousSearchWords: () => this.plugin.settings.previousSearchWords,
        savePreviousSearchWords: async (words: string[]) => {
          this.plugin.settings.previousSearchWords = words;
          await this.plugin.saveSettings();
        },
        getRhymeCache: () => this.plugin.settings.rhymeCache,
        saveRhymeCache: async (entries: RhymeCacheEntry[]) => {
          this.plugin.settings.rhymeCache = entries;
          await this.plugin.saveSettings();
        },
      },
    });
  }

  async onClose() {
    if (this.rhymeSearch) {
      await unmount(this.rhymeSearch);
    }
  }
}

export default class ComicalRhymesPlugin extends Plugin {
  settings!: ComicalRhymesSettings;

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new ComicalRhymesSettingTab(this.app, this));
    this.registerView(
      VIEW_TYPE_RHYME_SEARCH,
      (leaf) => new RhymeSearchView(leaf, this),
    );
    this.addRibbonIcon('music', 'Open comical rhymes', () => {
      void this.activateView();
    });
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_RHYME_SEARCH)[0];

    if (!leaf) {
      leaf = workspace.getRightLeaf(false) ?? workspace.getLeaf(true);
      await leaf.setViewState({
        type: VIEW_TYPE_RHYME_SEARCH,
        active: true,
      });
    }

	 await workspace.revealLeaf(leaf);
  }

  async loadSettings() {
    this.settings = Object.assign(
      {},
      DEFAULT_SETTINGS,
      (await this.loadData()) as Partial<ComicalRhymesSettings>,
    );

    const wordsPerGroup = this.settings.wordsPerSyllableGroup;
    if (!Number.isInteger(wordsPerGroup) || wordsPerGroup < 1 || wordsPerGroup > 250) {
      this.settings.wordsPerSyllableGroup = DEFAULT_SETTINGS.wordsPerSyllableGroup;
    }

    const storedSearchWords: unknown = this.settings.previousSearchWords;
    if (!Array.isArray(storedSearchWords)) {
      this.settings.previousSearchWords = [];
    } else {
      this.settings.previousSearchWords = Array.from(
        new Set(
          storedSearchWords
            .filter(
              (value): value is string =>
                typeof value === 'string' && value.trim().length > 0,
            )
            .map((value) => value.trim()),
        ),
      ).slice(0, 5);
    }

    const storedRhymeCache: unknown = this.settings.rhymeCache;
    this.settings.rhymeCache = Array.isArray(storedRhymeCache)
      ? storedRhymeCache.filter(isRhymeCacheEntry).slice(0, 10)
      : [];
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}
