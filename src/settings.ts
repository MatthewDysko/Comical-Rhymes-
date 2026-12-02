import { App, PluginSettingTab, Setting } from 'obsidian';
import ComicalRhymesPlugin from './main';

export interface RhymeWord {
	word: string;
	frequency: number;
}

export interface RhymeGroup {
	syllables: number;
	words: RhymeWord[];
}

export interface RhymeCacheEntry {
	query: string;
	groups: RhymeGroup[];
}

/** The settings this plugin saves. */
export interface ComicalRhymesSettings {
	wordsPerSyllableGroup: number;
	previousSearchWords: string[];
	rhymeCache: RhymeCacheEntry[];
}

/** The value of each setting until the user changes it. */
export const DEFAULT_SETTINGS: ComicalRhymesSettings = {
	wordsPerSyllableGroup: 30,
	previousSearchWords: [],
	rhymeCache: [],
};

function isRhymeWord(value: unknown): value is RhymeWord {
	return (
		typeof value === 'object' &&
		value !== null &&
		'word' in value &&
		typeof value.word === 'string' &&
		'frequency' in value &&
		typeof value.frequency === 'number' &&
		Number.isFinite(value.frequency)
	);
}

function isRhymeGroup(value: unknown): value is RhymeGroup {
	return (
		typeof value === 'object' &&
		value !== null &&
		'syllables' in value &&
		typeof value.syllables === 'number' &&
		Number.isInteger(value.syllables) &&
		value.syllables > 0 &&
		'words' in value &&
		Array.isArray(value.words) &&
		value.words.every(isRhymeWord)
	);
}

export function isRhymeCacheEntry(value: unknown): value is RhymeCacheEntry {
	return (
		typeof value === 'object' &&
		value !== null &&
		'query' in value &&
		typeof value.query === 'string' &&
		value.query.length > 0 &&
		'groups' in value &&
		Array.isArray(value.groups) &&
		value.groups.every(isRhymeGroup)
	);
}

/** The plugin's tab in the Obsidian settings window. */
export class ComicalRhymesSettingTab extends PluginSettingTab {
	plugin: ComicalRhymesPlugin;

	constructor(app: App, plugin: ComicalRhymesPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	/** Builds the tab's content each time the user opens it. */
	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Words shown per syllable group')
			.setDesc('Number of rhymes to show in each group before expanding.')
			.addSlider((slider) =>
				slider
					.setLimits(1, 250, 1)
					.setValue(this.plugin.settings.wordsPerSyllableGroup)
					.setDynamicTooltip()
					.onChange(async (value) => {
						this.plugin.settings.wordsPerSyllableGroup = value;
						await this.plugin.saveSettings();
					}),
			);
	}
}
