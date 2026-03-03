import { Component, input, output, signal, effect, inject } from '@angular/core';
import {
  BranchInfo,
  CommitInfo,
  CommitFileInfo,
  GitBranchCommandsService,
} from '../../../Services/git-branch-commands.service';
import { DiffViewerComponent } from '../../shared/diff-viewer';
import { DiffLineData } from '../../shared/diff-viewer/diff-line/diff-line';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';

@Component({
  selector: 'app-branch-detail',
  imports: [DiffViewerComponent, SvgIconComponent],
  styles: [
    `
      .commit-item {
        position: relative;
        transition: background 0.15s ease;
      }
      .commit-item::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 2px;
        background: transparent;
        border-radius: 0 2px 2px 0;
        transition: background 0.15s ease;
      }
      .commit-item.selected::before {
        background: var(--color-accent, #6366f1);
      }
      .file-item {
        transition: background 0.12s ease;
      }
      .spinner {
        animation: spin 0.8s linear infinite;
      }
      @keyframes spin {
        from {
          transform: rotate(0deg);
        }
        to {
          transform: rotate(360deg);
        }
      }
      .panel-resize-handle {
        cursor: col-resize;
        transition: background 0.15s ease;
      }
      .panel-resize-handle:hover {
        background: rgba(99, 102, 241, 0.3);
      }
    `,
  ],
  template: `
    <div class="flex flex-col h-full overflow-hidden">

      <!-- Branch Header -->
      <div class="shrink-0 flex items-center gap-3 px-5 py-3 border-b border-border bg-bg-secondary">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <app-svg-icon name="branch" class="w-4 h-4 text-text-secondary shrink-0" />
            <h2 class="text-sm font-semibold text-text-primary font-mono truncate">{{ branch().name }}</h2>
            @if (branch().isCurrent) {
              <span class="inline-flex items-center gap-1 text-xs font-medium px-1.5 py-0.5 rounded bg-green-500/15 text-green-400 border border-green-500/20 shrink-0">
                <span class="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                current
              </span>
            }
            @if (branch().isRemote) {
              <span class="text-xs font-medium px-1.5 py-0.5 rounded bg-bg-tertiary text-text-secondary border border-border shrink-0">remote</span>
            } @else {
              <span class="text-xs font-medium px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/15 shrink-0">local</span>
            }
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-1.5 shrink-0">
        <!-- Actions -->
        <div class="flex items-center gap-1.5 shrink-0">
          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="switchClick.emit()"
              title="Switch to this branch"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white accent-gradient hover:opacity-90 transition-opacity">
              <app-svg-icon name="switch-arrows" class="w-3.5 h-3.5" />
              Switch
            </button>
          }
          @if (!branch().isCurrent) {
            <button
              (click)="mergeClick.emit()"
              title="Merge into current branch"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors">
              <app-svg-icon name="merge" class="w-3.5 h-3.5" />
              Merge
            </button>
          }
          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="deleteClick.emit()"
              title="Delete branch"
              class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-red-400 bg-red-500/8 border border-red-500/15 hover:bg-red-500/15 transition-colors">
              <app-svg-icon name="trash" class="w-3.5 h-3.5" />
              Delete
            </button>
          }
        </div>
      </div>

      <!-- Main 3-panel body -->
      <div class="flex-1 flex overflow-hidden">

        <!-- Panel 1: Commits list -->
        <div class="flex flex-col w-64 min-w-[200px] border-r border-border bg-bg-secondary overflow-hidden shrink-0">
          <div class="px-3 py-2.5 border-b border-border shrink-0">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-text-secondary uppercase tracking-wider">Commits</span>
              @if (commits().length > 0) {
                <span class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded">{{ commits().length }}</span>
              }
            </div>
          </div>

          <div class="flex-1 overflow-auto">
      <!-- Main 3-panel body -->
      <div class="flex-1 flex overflow-hidden">

        <!-- Panel 1: Commits list -->
        <div class="flex flex-col w-64 min-w-[200px] border-r border-border bg-bg-secondary overflow-hidden shrink-0">
          <div class="px-3 py-2.5 border-b border-border shrink-0">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold text-text-secondary uppercase tracking-wider">Commits</span>
              @if (commits().length > 0) {
                <span class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded">{{ commits().length }}</span>
              }
            </div>
          </div>

          <div class="flex-1 overflow-auto">
            @if (loadingCommits()) {
              <div class="flex items-center justify-center py-10">
                <app-svg-icon name="spinner" class="w-4 h-4 spinner text-accent" />
              </div>
            } @else if (commits().length === 0) {
              <div class="flex items-center justify-center py-10">
                <p class="text-xs text-text-secondary">No commits found</p>
              </div>
              <div class="flex items-center justify-center py-10">
                <p class="text-xs text-text-secondary">No commits found</p>
              </div>
            } @else {
              <div class="py-1">
              <div class="py-1">
                @for (commit of commits(); track commit.hash) {
                  <div
                    class="commit-item px-3 py-2.5 cursor-pointer"
                    [class.selected]="selectedCommit()?.hash === commit.hash"
                    class="commit-item px-3 py-2.5 cursor-pointer"
                    [class.selected]="selectedCommit()?.hash === commit.hash"
                    [class.bg-bg-hover]="selectedCommit()?.hash === commit.hash"
                    [class.hover:bg-bg-tertiary]="selectedCommit()?.hash !== commit.hash"
                    [class.hover:bg-bg-tertiary]="selectedCommit()?.hash !== commit.hash"
                    (click)="onCommitClick(commit)">
                    <div class="flex items-center gap-1.5 mb-0.5">
                      <span class="text-xs font-mono text-accent shrink-0">{{ commit.shortHash }}</span>
                      <span class="text-xs text-text-secondary/50 truncate">{{ formatDate(commit.date) }}</span>
                    <div class="flex items-center gap-1.5 mb-0.5">
                      <span class="text-xs font-mono text-accent shrink-0">{{ commit.shortHash }}</span>
                      <span class="text-xs text-text-secondary/50 truncate">{{ formatDate(commit.date) }}</span>
                    </div>
                    <p class="text-xs text-text-primary leading-snug line-clamp-2">{{ commit.subject }}</p>
                    <p class="text-xs text-text-secondary/60 mt-0.5 truncate">{{ commit.author }}</p>
                    <p class="text-xs text-text-primary leading-snug line-clamp-2">{{ commit.subject }}</p>
                    <p class="text-xs text-text-secondary/60 mt-0.5 truncate">{{ commit.author }}</p>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Panel 2 + 3: Files + Diff (when commit selected) -->
        <!-- Panel 2 + 3: Files + Diff (when commit selected) -->
        @if (selectedCommit()) {
          <!-- Panel 2: File list -->
          <div class="flex flex-col w-56 min-w-[160px] border-r border-border bg-bg-secondary overflow-hidden shrink-0">
            <div class="px-3 py-2.5 border-b border-border shrink-0">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-text-secondary uppercase tracking-wider">Files</span>
          <!-- Panel 2: File list -->
          <div class="flex flex-col w-56 min-w-[160px] border-r border-border bg-bg-secondary overflow-hidden shrink-0">
            <div class="px-3 py-2.5 border-b border-border shrink-0">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-text-secondary uppercase tracking-wider">Files</span>
                @if (commitFiles().length > 0) {
                  <span class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded">{{ commitFiles().length }}</span>
                  <span class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded">{{ commitFiles().length }}</span>
                }
              </div>
            </div>
              </div>
            </div>

            <div class="flex-1 overflow-auto">
            <div class="flex-1 overflow-auto">
              @if (loadingFiles()) {
                <div class="flex items-center justify-center py-10">
                  <app-svg-icon name="spinner" class="w-4 h-4 spinner text-accent" />
                </div>
              } @else if (commitFiles().length === 0) {
                <div class="flex items-center justify-center py-8">
                  <p class="text-xs text-text-secondary">No files changed</p>
                </div>
              } @else if (commitFiles().length === 0) {
                <div class="flex items-center justify-center py-8">
                  <p class="text-xs text-text-secondary">No files changed</p>
                </div>
              } @else {
                <div class="py-1">
                <div class="py-1">
                  @for (file of commitFiles(); track file.path) {
                    <button
                      (click)="onFileClick(file)"
                      class="file-item w-full flex items-center gap-2 px-3 py-2 text-left"
                      class="file-item w-full flex items-center gap-2 px-3 py-2 text-left"
                      [class.bg-bg-hover]="selectedFile()?.path === file.path"
                      [class.hover:bg-bg-tertiary]="selectedFile()?.path !== file.path">
                      <!-- File status badge -->
                      <span
                        class="text-xs font-bold font-mono w-4 shrink-0 text-center"
                        [class]="fileStatusColor(file.status)">{{ file.status }}</span>
                      <!-- File icon -->
                      <app-svg-icon name="file-document" class="w-3.5 h-3.5 text-text-secondary/50 shrink-0" />
                      <!-- File name -->
                      <div class="flex-1 min-w-0">
                        <p class="text-xs text-text-primary truncate leading-snug">{{ file.name }}</p>
                        @if (fileDir(file.path)) {
                          <p class="text-xs text-text-secondary/50 truncate leading-snug">{{ fileDir(file.path) }}</p>
                        }
                      </div>
                    </button>
                  }
                </div>
              }
            </div>
          </div>
            </div>
          </div>

          <!-- Panel 3: Diff viewer -->
          <div class="flex-1 overflow-hidden">
            @if (loadingDiff()) {
              <div class="flex items-center justify-center h-full">
                <app-svg-icon name="spinner" class="w-5 h-5 spinner text-accent" />
              </div>
            } @else {
              <app-diff-viewer
                [fileName]="selectedFile()?.name ?? ''"
                [filePath]="selectedFile()?.path ?? ''"
                [lines]="diffLines()"
                [emptyMessage]="'Select a file to view its diff'" />
            }
          </div>

        } @else {
          <!-- Empty state: no commit selected -->
          <div class="flex-1 flex items-center justify-center">
            <div class="text-center">
              <app-svg-icon name="code-brackets" class="w-10 h-10 mx-auto text-text-secondary/20 mb-3" />
              <p class="text-xs text-text-secondary">Select a commit to inspect changes</p>
            </div>
          </div>
        }


      </div>
    </div>
  `,
})
export class BranchDetailComponent {
  branch = input.required<BranchInfo>();
  currentBranch = input.required<string>();
  switchClick = output<void>();
  deleteClick = output<void>();
  mergeClick = output<void>();

  commits = signal<CommitInfo[]>([]);
  loadingCommits = signal(false);
  selectedCommit = signal<CommitInfo | null>(null);
  commitFiles = signal<CommitFileInfo[]>([]);
  loadingFiles = signal(false);
  selectedFile = signal<CommitFileInfo | null>(null);
  diffLines = signal<DiffLineData[]>([]);
  loadingDiff = signal(false);

  private branchService = inject(GitBranchCommandsService);

  constructor() {
    effect(() => {
      const branch = this.branch();
      this.selectedCommit.set(null);
      this.commitFiles.set([]);
      this.selectedFile.set(null);
      this.diffLines.set([]);
      this.loadCommits(branch.name);
    });
  }

  async loadCommits(branchName: string): Promise<void> {
    this.loadingCommits.set(true);
    try {
      const commits = await this.branchService.getLog(branchName);
      this.commits.set(commits);
    } catch {
      this.commits.set([]);
    } finally {
      this.loadingCommits.set(false);
    }
  }

  async onCommitClick(commit: CommitInfo): Promise<void> {
    this.selectedCommit.set(commit);
    this.selectedFile.set(null);
    this.diffLines.set([]);
    this.loadingFiles.set(true);
    try {
      const files = await this.branchService.getCommitFiles(commit.hash);
      this.commitFiles.set(files);
    } catch {
      this.commitFiles.set([]);
    } finally {
      this.loadingFiles.set(false);
    }
  }

  async onFileClick(file: CommitFileInfo): Promise<void> {
    this.selectedFile.set(file);
    this.loadingDiff.set(true);
    try {
      const lines = await this.branchService.getCommitFileDiff(
        this.selectedCommit()!.hash,
        file.path,
      );
      this.diffLines.set(lines);
    } catch {
      this.diffLines.set([]);
    } finally {
      this.loadingDiff.set(false);
    }
  }

  fileStatusColor(status: string): string {
    switch (status) {
      case 'A':
        return 'text-green-400';
      case 'D':
        return 'text-red-400';
      case 'M':
        return 'text-yellow-400';
      case 'R':
        return 'text-blue-400';
      default:
        return 'text-text-secondary';
    }
  }

  fileDir(filePath: string): string {
    const parts = filePath.split('/');
    if (parts.length <= 1) return '';
    return parts.slice(0, -1).join('/');
  }

  fileDir(filePath: string): string {
    const parts = filePath.split('/');
    if (parts.length <= 1) return '';
    return parts.slice(0, -1).join('/');
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
