/** How serious a content problem is. Errors mean something was skipped or replaced. */
export type IssueLevel = 'error' | 'warning';

/** A problem found in a content or map file, with where to find it. */
export interface ContentIssue {
  readonly level: IssueLevel;
  /** File path relative to `public/`, e.g. "content/characters.json". */
  readonly file: string;
  /** Location inside the file, e.g. "interactions[2].steps[0].pages". Empty for the whole file. */
  readonly path: string;
  readonly message: string;
}

/** Collects problems while reading one file. */
export class IssueList {
  readonly file: string;
  private readonly sink: ContentIssue[];

  constructor(file: string, sink: ContentIssue[] = []) {
    this.file = file;
    this.sink = sink;
  }

  get all(): readonly ContentIssue[] {
    return this.sink;
  }

  error(path: string, message: string): void {
    this.sink.push({ level: 'error', file: this.file, path, message });
  }

  warning(path: string, message: string): void {
    this.sink.push({ level: 'warning', file: this.file, path, message });
  }

  /** The same sink, for another file. */
  forFile(file: string): IssueList {
    return new IssueList(file, this.sink);
  }
}

export function formatIssue(issue: ContentIssue): string {
  const where = issue.path ? `${issue.file} › ${issue.path}` : issue.file;
  return `${where}: ${issue.message}`;
}

export function countIssues(issues: readonly ContentIssue[]): { errors: number; warnings: number } {
  const errors = issues.filter((issue) => issue.level === 'error').length;
  return { errors, warnings: issues.length - errors };
}
