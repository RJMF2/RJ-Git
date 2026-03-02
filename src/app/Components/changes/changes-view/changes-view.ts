import { Component, OnInit, signal } from '@angular/core';
import { FileListComponent } from '../file-list/file-list';
import { CommitMessageComponent } from '../commit-message/commit-message';
import { DiffViewerComponent, DiffLineData } from '../../shared/diff-viewer';
import { FileEntry } from '../file-item/file-item';
import { GitCommitCommandsService } from '../../../Services/git-commit-commands.service';

@Component({
  selector: 'app-changes-view',
  imports: [FileListComponent, CommitMessageComponent, DiffViewerComponent],
  template: `
    <div class="flex h-full">
      <!-- Left panel: file lists + commit message -->
      <div class="flex flex-col w-80 min-w-[280px] border-r border-border bg-bg-secondary overflow-hidden">
        <div class="flex-1 overflow-auto">
          @if (loading()) {
            <div class="flex items-center justify-center h-32">
              <svg class="w-5 h-5 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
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

        @if (error()) {
          <div class="mx-3 mb-2 px-3 py-2 rounded-md bg-red-500/10 border border-red-500/20 text-xs text-red-400">
            {{ error() }}
          </div>
        }

        <app-commit-message (commitDone)="onCommitDone()" />
      </div>

      <!-- Right panel: diff viewer -->
      <div class="flex-1 p-3 overflow-hidden">
        <app-diff-viewer
          [fileName]="currentDiffFile()"
          [filePath]="currentDiffPath()"
          [lines]="diffLines()" />
      </div>
    </div>
  `,
})
export class ChangesViewComponent implements OnInit {
  stagedFiles = signal<FileEntry[]>([]);
  unstagedFiles = signal<FileEntry[]>([]);
  loading = signal(false);
  error = signal('');

  selectedFile = signal('');
  selectedFileStaged = signal(false);
  currentDiffFile = signal('');
  currentDiffPath = signal('');
  diffLines = signal<DiffLineData[]>([]);

  constructor(private gitService: GitCommitCommandsService) {}

  async ngOnInit(): Promise<void> {
    await this.refreshStatus();
  }

  async refreshStatus(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const { staged, unstaged } = await this.gitService.getStatus();
      this.stagedFiles.set(staged);
      this.unstagedFiles.set(unstaged);

      // Clear selection if the selected file is no longer present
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
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.loading.set(false);
    }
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
      this.error.set(e instanceof Error ? e.message : String(e));
    }
  }

  async stageFile(path: string): Promise<void> {
    try {
      await this.gitService.stageFiles([path]);
      await this.refreshStatus();
      // Re-select as staged if it was the active file
      if (this.selectedFile() === path) {
        await this.selectFile(path, true);
      }
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : String(e));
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
      this.error.set(e instanceof Error ? e.message : String(e));
    }
  }

  async stageAll(): Promise<void> {
    const paths = this.unstagedFiles().map(f => f.path);
    if (paths.length === 0) return;
    try {
      await this.gitService.stageFiles(paths);
      await this.refreshStatus();
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : String(e));
    }
  }

  async unstageAll(): Promise<void> {
    const paths = this.stagedFiles().map(f => f.path);
    if (paths.length === 0) return;
    try {
      await this.gitService.unstageFiles(paths);
      await this.refreshStatus();
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : String(e));
    }
  }

  async onCommitDone(): Promise<void> {
    this.clearSelection();
    await this.refreshStatus();
  }

  private clearSelection(): void {
    this.selectedFile.set('');
    this.currentDiffFile.set('');
    this.currentDiffPath.set('');
    this.diffLines.set([]);
  }
}
