import type { ContentIssue } from './issues';
import { IssueList } from './issues';
import { readJson, type TextReader } from './loadContent';
import { CHAPTERS, locationContentFile, type LocationEntry } from './locations';
import { parseLocation } from './parseLocation';
import type { CharacterRegistry, LocationContent } from './types';

/**
 * Every chapter's content.json, for the memory journal and the chapter map. Read once
 * per session (when first needed); problems are reported when the chapter is played,
 * and by `npm run validate`, so they are not repeated here.
 */
export class ChapterContent {
  private readonly read: TextReader;
  private readonly characters: CharacterRegistry;
  private loading: Promise<readonly LocationContent[]> | null = null;

  constructor(read: TextReader, characters: CharacterRegistry) {
    this.read = read;
    this.characters = characters;
  }

  all(): Promise<readonly LocationContent[]> {
    this.loading ??= Promise.all(CHAPTERS.map((chapter) => this.load(chapter)));
    return this.loading;
  }

  private async load(location: LocationEntry): Promise<LocationContent> {
    const ignored: ContentIssue[] = [];
    const issues = new IssueList(locationContentFile(location), ignored);
    const json = await readJson(this.read, issues);
    return parseLocation(
      json,
      issues,
      { folder: location.folder, characterIds: Object.keys(this.characters) },
      { id: location.id, ...(location.chapter !== undefined ? { chapter: location.chapter } : {}) },
    );
  }
}
