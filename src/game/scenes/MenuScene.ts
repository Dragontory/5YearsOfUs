import * as Phaser from 'phaser';
import { CHAPTERS, type LocationEntry } from '../content/locations';
import { buildJournal, type JournalChapter } from '../journal/journal';
import { getServices, type GameServices } from '../services';
import { ActionInput } from '../systems/ActionInput';
import { element } from '../ui/dom';
import { MenuStack, type MenuScreen } from '../ui/menu/MenuStack';
import { AreaMapScreen, type AreaMapView } from '../ui/menu/screens/AreaMapScreen';
import { ConfirmScreen } from '../ui/menu/screens/ConfirmScreen';
import { CreditsScreen } from '../ui/menu/screens/CreditsScreen';
import { JournalScreen } from '../ui/menu/screens/JournalScreen';
import { MapScreen } from '../ui/menu/screens/MapScreen';
import { MemoryScreen } from '../ui/menu/screens/MemoryScreen';
import { PauseScreen } from '../ui/menu/screens/PauseScreen';
import { SettingsScreen } from '../ui/menu/screens/SettingsScreen';
import { TitleScreen } from '../ui/menu/screens/TitleScreen';
import { PhotoViewer } from '../ui/photos/PhotoViewer';
import { UI_TEXT } from '../ui/strings';
import { SceneKeys } from './sceneKeys';

/** What the player chose; the scene below carries it out (and stops the menus). */
export type MenuChoice =
  | { readonly type: 'resume' }
  | { readonly type: 'continue' }
  | { readonly type: 'new-adventure' }
  | { readonly type: 'main-menu' }
  /** Progress was erased from the pause menu's settings. */
  | { readonly type: 'reset' }
  | { readonly type: 'travel'; readonly location: LocationEntry };

export interface MenuSceneData {
  readonly mode: 'title' | 'pause';
  readonly onChoice: (choice: MenuChoice) => void;
  /** Pause menu: where she is ("Chapter 2 · Thornton Park Ice Arena"). */
  readonly place?: string;
  /** Pause menu: this chapter's memories ("1/2 memories found", shown with a heart). */
  readonly status?: string;
  /** Pause menu: the current location's id (the journal and map open there). */
  readonly locationId?: string;
  /** Pause menu: the map of the place she's in, with its hint. */
  readonly area?: AreaMapView;
}

/**
 * The menus, run over the title screen or the paused game: the title menu or pause
 * menu, settings, credits, the memory journal and the chapter map. Menu screens are
 * HTML (see ui/menu/); this scene owns them and the photo viewer the journal uses.
 */
export class MenuScene extends Phaser.Scene {
  private services!: GameServices;
  private menuData!: MenuSceneData;
  private root!: HTMLElement;
  private stack!: MenuStack;
  private actions!: ActionInput;
  private photos!: PhotoViewer;
  /** Set while chapter content loads, so a second press doesn't open things twice. */
  private busy = false;
  private chosen = false;

  constructor() {
    super(SceneKeys.Menu);
  }

  create(data: MenuSceneData): void {
    this.menuData = data;
    this.busy = false;
    this.chosen = false;
    this.services = getServices(this);
    const { uiLayer, touchControls, overlayRoot } = this.services;
    touchControls.setSuppressed(true);

    this.root = element('div', `menus menus--${data.mode}`);
    uiLayer.element.append(this.root);
    this.stack = new MenuStack(this.root, () => {
      if (data.mode === 'pause') this.choose({ type: 'resume' });
    });
    this.actions = new ActionInput(this, touchControls);
    // Created after the menus, so it opens over them.
    this.photos = new PhotoViewer(uiLayer.element, overlayRoot);

    this.stack.push(data.mode === 'title' ? this.titleScreen() : this.pauseScreen());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.stack.destroy();
      this.photos.destroy();
      this.actions.destroy();
      this.root.remove();
    });
  }

  override update(): void {
    this.actions.update();
    this.photos.update(this.actions);
  }

  /** Hands the choice to the scene below; the menus fade while it acts. */
  private choose(choice: MenuChoice): void {
    if (this.chosen) return;
    this.chosen = true;
    this.stack.destroy();
    this.root.classList.add('is-leaving');
    this.menuData.onChoice(choice);
  }

  private titleScreen(): MenuScreen {
    const { progress, content } = this.services;
    const start = progress.start();
    return new TitleScreen({
      title: content.config.title,
      continueDetail:
        progress.hasProgress && start.location.chapter !== undefined
          ? UI_TEXT.chapterLabel(start.location.chapter)
          : null,
      persistent: progress.persistent,
      onContinue: () => this.choose({ type: 'continue' }),
      onStart: () => {
        if (!progress.hasProgress) {
          this.choose({ type: 'new-adventure' });
          return;
        }
        this.confirmErase({
          title: 'Start over?',
          confirmLabel: 'Erase and start',
          onErased: () => this.choose({ type: 'new-adventure' }),
        });
      },
      onSettings: () => this.stack.push(this.settingsScreen()),
      onCredits: () =>
        this.stack.push(
          new CreditsScreen({
            sections: content.config.credits,
            onClose: () => this.stack.pop(),
          }),
        ),
    });
  }

  private pauseScreen(): MenuScreen {
    const data = this.menuData;
    const area = data.area;
    return new PauseScreen({
      place: data.place ?? '',
      ...(data.status !== undefined ? { status: data.status } : {}),
      onResume: () => this.choose({ type: 'resume' }),
      ...(area
        ? {
            onAreaMap: () => this.openAreaMap(area, false),
            onHint: () => this.openAreaMap(area, true),
          }
        : {}),
      onJournal: () => void this.openJournal(),
      onMap: () => void this.openMap(),
      onSettings: () => this.stack.push(this.settingsScreen()),
      onMainMenu: () => this.choose({ type: 'main-menu' }),
    });
  }

  private settingsScreen(): MenuScreen {
    const { progress } = this.services;
    return new SettingsScreen({
      progress,
      onClose: () => this.stack.pop(),
      onReset: () =>
        this.confirmErase({
          title: 'Reset progress?',
          confirmLabel: 'Erase progress',
          onErased: () => {
            if (this.menuData.mode === 'pause') {
              this.choose({ type: 'reset' });
            } else {
              // Back to a fresh title menu (without "Continue").
              this.scene.restart(this.menuData);
            }
          },
        }),
    });
  }

  /** Asks before erasing progress; erases it only after the armed button is chosen. */
  private confirmErase(options: {
    readonly title: string;
    readonly confirmLabel: string;
    readonly onErased: () => void;
  }): void {
    const { progress } = this.services;
    const { memories, completedChapters } = progress.save;
    this.stack.push(
      new ConfirmScreen({
        title: options.title,
        message: [
          `This erases your progress: ${count(memories.length, 'memory', 'memories')} and ${count(completedChapters.length, 'finished chapter', 'finished chapters')}.`,
          'Your settings are kept.',
        ],
        cancelLabel: 'Keep my progress',
        confirmLabel: options.confirmLabel,
        onCancel: () => this.stack.pop(),
        onConfirm: () => {
          progress.reset();
          options.onErased();
        },
      }),
    );
  }

  private async journalChapters(): Promise<readonly JournalChapter[] | null> {
    if (this.busy) return null;
    this.busy = true;
    try {
      const contents = await this.services.content.chapters.all();
      // The menus may have closed while the content loaded.
      if (this.chosen || !this.sys.isActive()) return null;
      return buildJournal(this.services.progress.save, CHAPTERS, contents);
    } finally {
      this.busy = false;
    }
  }

  private async openJournal(): Promise<void> {
    const chapters = await this.journalChapters();
    if (!chapters) return;
    this.stack.push(
      new JournalScreen({
        chapters,
        ...(this.menuData.locationId ? { startAt: this.menuData.locationId } : {}),
        onClose: () => this.stack.pop(),
        onOpenMemory: (chapter, memory) =>
          this.stack.push(
            new MemoryScreen({
              chapter,
              memory,
              onClose: () => this.stack.pop(),
              onViewPhotos: (start) => void this.viewPhotos(memory.entry, start),
            }),
          ),
      }),
    );
  }

  private async viewPhotos(
    entry: JournalChapter['memories'][number]['entry'],
    start: number,
  ): Promise<void> {
    this.stack.setSuspended(true);
    try {
      await this.photos.show({
        title: entry.title,
        ...(entry.date !== undefined ? { date: entry.date } : {}),
        photos: entry.photos,
        start,
      });
    } finally {
      this.stack.setSuspended(false);
      this.stack.top?.activate();
    }
  }

  private openAreaMap(view: AreaMapView, showHint: boolean): void {
    this.stack.push(new AreaMapScreen({ view, showHint, onClose: () => this.stack.pop() }));
  }

  private async openMap(): Promise<void> {
    const chapters = await this.journalChapters();
    if (!chapters) return;
    this.stack.push(
      new MapScreen({
        chapters,
        currentId: this.menuData.locationId ?? null,
        onClose: () => this.stack.pop(),
        onTravel: (chapter) => this.choose({ type: 'travel', location: chapter.location }),
      }),
    );
  }
}

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
