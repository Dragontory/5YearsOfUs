import { countIssues, formatIssue, type ContentIssue } from './issues';

/**
 * Collects content problems found while the game runs and prints them to the browser
 * console. `npm run validate` finds the same problems without starting the game.
 */
export class ContentLog {
  private readonly issues: ContentIssue[] = [];

  report(label: string, issues: readonly ContentIssue[]): void {
    if (issues.length === 0) return;
    this.issues.push(...issues);
    const { errors, warnings } = countIssues(issues);
    console.groupCollapsed(
      `[content] ${label}: ${errors} error(s), ${warnings} warning(s). Run "npm run validate" for details.`,
    );
    for (const issue of issues) {
      (issue.level === 'error' ? console.error : console.warn)(formatIssue(issue));
    }
    console.groupEnd();
  }

  get counts(): { errors: number; warnings: number } {
    return countIssues(this.issues);
  }
}
