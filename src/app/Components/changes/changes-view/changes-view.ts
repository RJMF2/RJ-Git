import { Component, OnInit, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { FileListComponent } from '../file-list/file-list';
import { CommitMessageComponent } from '../commit-message/commit-message';
import { DiffViewerComponent, DiffLineData } from '../../shared/diff-viewer';
import { FileEntry } from '../file-item/file-item';
import { GitCommitCommandsService } from '../../../Services/git-commit-commands.service';
import { GitConflictService } from '../../../Services/git-conflict.service';
import { RepoService } from '../../../Services/repo.service';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';
import { StashViewComponent } from '../stash-view/stash-view';
import { CommitConfirmComponent } from '../commit-confirm/commit-confirm';
import { ToastService } from '../../../Services/toast.service';

type ActiveTab = 'changes' | 'stash';

@Component({
  selector: 'app-changes-view',
  imports: [FileListComponent, CommitMessageComponent, DiffViewerComponent, SvgIconComponent, StashViewComponent, CommitConfirmComponent],
  template: `
    <div class="flex flex-col h-full overflow-hidden">

      <!-- Tab bar -->
      <div class="flex border-b border-border shrink-0 bg-bg-secondary">
        <button
          class="px-6 py-3.5 text-xs font-medium transition-all border-b-2"
          [class.text-text-primary]="activeTab() === 'changes'"
          [class.border-accent]="activeTab() === 'changes'"
          [class.neon-tab-active]="activeTab() === 'changes'"
          [class.text-text-secondary]="activeTab() !== 'changes'"
          [class.border-transparent]="activeTab() !== 'changes'"
          (click)="setTab('changes')">
          Changes
        </button>
        <button
          class="px-6 py-3.5 text-xs font-medium transition-all border-b-2"
          [class.text-text-primary]="activeTab() === 'stash'"
          [class.border-accent]="activeTab() === 'stash'"
          [class.neon-tab-active]="activeTab() === 'stash'"
          [class.text-text-secondary]="activeTab() !== 'stash'"
          [class.border-transparent]="activeTab() !== 'stash'"
          (click)="setTab('stash')">
          Stash
        </button>
      </div>

      <!-- Conflict banner -->
      @if (hasConflicts()) {
        <div class="flex items-center gap-3 px-4 py-2.5 bg-amber-500/10 border-b border-amber-500/20 shrink-0">
          <div class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></div>
          <span class="text-xs font-medium text-amber-400">Merge conflicts detected</span>
          <div class="flex-1"></div>
          <button
            (click)="openConflictResolver()"
            class="px-3 py-1 rounded text-xs font-medium text-white accent-gradient hover:opacity-90 transition-opacity"
          >
            Open Conflict Resolver
          </button>
        </div>
      }

      <!-- Changes: 2-panel layout -->
      @if (activeTab() === 'changes') {
        <div class="flex flex-1 overflow-hidden">

          <!-- Left panel: file lists + commit message -->
          <div class="flex flex-col w-80 min-w-[280px] border-r border-border bg-bg-secondary overflow-hidden">
            <div class="flex-1 overflow-auto">
              @if (loading()) {
                <div class="flex items-center justify-center h-32">
                  <app-svg-icon name="spinner" class="w-5 h-5 animate-spin text-accent" />
                </div>
              } @else {
                <app-file-list
                  title="Staged Changes"
                  [files]="stagedFiles()"
                  [selectedFile]="selectedFile()"
                  actionLabel="Unstage All"
                  (fileSelect)="selectFile($event, true)"
                  (checkToggle)="unstageFile($event)"
                  (stageAll)="unstageAll()" />

                <app-file-list
                  title="Unstaged Changes"
                  [files]="unstagedFiles()"
                  [selectedFile]="selectedFile()"
                  actionLabel="Stage All"
                  (fileSelect)="selectFile($event, false)"
                  (checkToggle)="stageFile($event)"
                  (stageAll)="stageAll()" />
              }
            </div>

            <app-commit-message
              [hasStagedFiles]="stagedFiles().length > 0"
              [hasUnstagedFiles]="unstagedFiles().length > 0"
              (commitRequested)="onCommitRequested($event)"
              (commitDone)="onCommitDone()" />
          </div>

          <!-- Right panel: diff viewer -->
          <div class="flex-1 p-4 overflow-hidden">
            <app-diff-viewer
              [fileName]="currentDiffFile()"
              [filePath]="currentDiffPath()"
              [lines]="diffLines()" />
          </div>
        </div>
      }

      <!-- Stash: 3-panel layout (handled entirely inside stash-view) -->
      @if (activeTab() === 'stash') {
        <app-stash-view
          class="flex-1 overflow-hidden"
          (stashApplied)="onStashApplied()" />
      }

      @if (showCommitConfirm()) {
        <app-commit-confirm
          [unstagedCount]="unstagedFiles().length"
          [stagedCount]="stagedFiles().length"
          (stageAllAndCommit)="onStageAllAndCommit()"
          (commitStagedOnly)="onCommitStagedOnly()"
          (cancelled)="onCommitConfirmCancelled()" />
      }

    </div>
  `,
})
export class ChangesViewComponent implements OnInit {
  activeTab = signal<ActiveTab>('changes');

  stagedFiles = signal<FileEntry[]>([]);
  unstagedFiles = signal<FileEntry[]>([]);
  loading = signal(false);
  hasConflicts = signal(false);

  showCommitConfirm = signal(false);
  pendingCommitMessage = signal('');
  private commitMessageRef = viewChild(CommitMessageComponent);

  selectedFile = signal('');
  selectedFileStaged = signal(false);
  currentDiffFile = signal('');
  currentDiffPath = signal('');
  diffLines = signal<DiffLineData[]>([]);

  constructor(
    private gitService: GitCommitCommandsService,
    private conflictService: GitConflictService,
    private router: Router,
    private repoService: RepoService,
    private toastService: ToastService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.refreshStatus();
  }

  async refreshStatus(): Promise<void> {
    this.loading.set(true);
    try {
      const { staged, unstaged } = await this.gitService.getStatus();
      this.stagedFiles.set(staged);
      this.unstagedFiles.set(unstaged);

      // Check for unmerged files (conflict state)
      const hasUnmerged = unstaged.some(f => f.status === 'U') || staged.some(f => f.status === 'U');
      if (hasUnmerged) {
        try {
          const state = await this.conflictService.getMergeState();
          this.hasConflicts.set(state.inProgress);
        } catch {
          this.hasConflicts.set(false);
        }
      } else {
        this.hasConflicts.set(false);
      }

      const sel = this.selectedFile();
      if (sel) {
        const stillExists = this.selectedFileStaged()
          ? staged.some(f => f.path === sel)
          : unstaged.some(f => f.path === sel);
        if (!stillExists) {
          this.clearSelection();
        }
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.loading.set(false);
    }
  }

  openConflictResolver(): void {
    this.router.navigate(['/conflicts']);
  }

  async selectFile(path: string, staged: boolean): Promise<void> {
    this.selectedFile.set(path);
    this.selectedFileStaged.set(staged);

    const parts = path.split('/');
    this.currentDiffFile.set(parts.pop() ?? path);
    this.currentDiffPath.set(parts.length > 0 ? parts.join('/') + '/' : '');

    this.diffLines.set([]);
    try {
      const lines = await this.gitService.getDiff(path, staged);
      this.diffLines.set(lines);
    } catch (e: unknown) {
      this.diffLines.set([]);
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async stageFile(path: string): Promise<void> {
    try {
      await this.gitService.stageFiles([path]);
      await this.refreshStatus();
      if (this.selectedFile() === path) {
        await this.selectFile(path, true);
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async unstageFile(path: string): Promise<void> {
    try {
      await this.gitService.unstageFiles([path]);
      await this.refreshStatus();
      if (this.selectedFile() === path) {
        await this.selectFile(path, false);
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async stageAll(): Promise<void> {
    const paths = this.unstagedFiles().map(f => f.path);
    if (paths.length === 0) return;
    try {
      await this.gitService.stageFiles(paths);
      await this.refreshStatus();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async unstageAll(): Promise<void> {
    const paths = this.stagedFiles().map(f => f.path);
    if (paths.length === 0) return;
    try {
      await this.gitService.unstageFiles(paths);
      await this.refreshStatus();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  setTab(tab: ActiveTab): void {
    this.activeTab.set(tab);
    this.clearSelection();
  }

  onCommitRequested(message: string): void {
    this.pendingCommitMessage.set(message);
    this.showCommitConfirm.set(true);
  }

  async onStageAllAndCommit(): Promise<void> {
    this.showCommitConfirm.set(false);
    try {
      const paths = this.unstagedFiles().map(f => f.path);
      if (paths.length > 0) {
        await this.gitService.stageFiles(paths);
      }
      await this.gitService.commit(this.pendingCommitMessage());
      this.commitMessageRef()?.clearMessage();
      this.toastService.success('Committed successfully');
      this.clearSelection();
      await this.refreshStatus();
      this.repoService.notifySyncChanged();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
    this.pendingCommitMessage.set('');
  }

  async onCommitStagedOnly(): Promise<void> {
    this.showCommitConfirm.set(false);
    try {
      await this.gitService.commit(this.pendingCommitMessage());
      this.commitMessageRef()?.clearMessage();
      this.toastService.success('Committed successfully');
      this.clearSelection();
      await this.refreshStatus();
      this.repoService.notifySyncChanged();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
    this.pendingCommitMessage.set('');
  }

  onCommitConfirmCancelled(): void {
    this.showCommitConfirm.set(false);
    this.pendingCommitMessage.set('');
  }

  async onCommitDone(): Promise<void> {
    this.clearSelection();
    await this.refreshStatus();
    this.repoService.notifySyncChanged();
  }

  async onStashApplied(): Promise<void> {
    await this.refreshStatus();
    this.repoService.notifySyncChanged();
  }

  private clearSelection(): void {
    this.selectedFile.set('');
    this.currentDiffFile.set('');
    this.currentDiffPath.set('');
    this.diffLines.set([]);
  }
}
