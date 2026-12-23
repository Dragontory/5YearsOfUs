import '@fontsource/jersey-10/400.css';
import '@fontsource/caveat/400.css';
import '@fontsource/caveat/600.css';
import './styles/main.css';
import { ChapterContent } from './game/content/ChapterContent';
import { ContentLog } from './game/content/ContentLog';
import { createFetchReader } from './game/content/fetchContent';
import { AUDIO_MANIFEST_FILE, loadAudioManifest } from './game/audio/manifest';
import { IssueList, type ContentIssue } from './game/content/issues';
import { loadCoreContent } from './game/content/loadContent';
import { createGame } from './game/createGame';

function required(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`index.html must contain an element with id "${id}".`);
  }
  return element;
}

async function start(): Promise<void> {
  // The title and characters come from public/content/ and are needed before the game
  // starts. Problems never stop the game: built-in defaults fill any gaps.
  const read = createFetchReader();
  const log = new ContentLog();
  const issues: ContentIssue[] = [];
  const [core, audioManifest] = await Promise.all([
    loadCoreContent(read, issues),
    loadAudioManifest(read, new IssueList(AUDIO_MANIFEST_FILE, issues)),
  ]);
  log.report('startup', issues);

  document.title = core.config.title;
  const handle = createGame(
    {
      gameRoot: required('game-root'),
      gameFrame: required('game-frame'),
      uiLayer: required('ui-layer'),
      overlayRoot: required('app'),
    },
    { ...core, read, log, audioManifest, chapters: new ChapterContent(read, core.characters) },
  );

  if (import.meta.env.DEV) {
    // Exposed for debugging in the browser console and for automated smoke tests.
    (window as unknown as { __game?: typeof handle }).__game = handle;
    void import('./game/ui/DevOverlay').then(({ DevOverlay }) => new DevOverlay(handle).mount());
  }
}

void start();
