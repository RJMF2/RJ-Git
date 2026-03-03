import { Component, input, output, signal, effect, inject } from '@angular/core';
import { BranchInfo, CommitInfo, CommitFileInfo, GitBranchCommandsService } from '../../../Services/git-branch-commands.service';
import { DiffViewerComponent } from '../../shared/diff-viewer';
import { DiffLineData } from '../../shared/diff-viewer/diff-line/diff-line';

@Component({
  selector: 'app-branch-detail',
  imports: [DiffViewerComponent],
  styles: [`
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
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .panel-resize-handle {
      cursor: col-resize;
      transition: background 0.15s ease;
    }
    .panel-resize-handle:hover {
      background: rgba(99, 102, 241, 0.3);
    }
  `],
  template: `
    <div class="flex flex-col h-full overflow-hidden">

      <!-- Branch Header -->
      <div class="shrink-0 flex items-center gap-3 px-5 py-3 border-b border-border bg-bg-secondary">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <svg class="w-4 h-4 text-text-secondary shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
            </svg>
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
          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="switchClick.emit()"
              title="Switch to this branch"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white accent-gradient hover:opacity-90 transition-opacity">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
              </svg>
              Switch
            </button>
          }
          @if (!branch().isCurrent) {
            <button
              (click)="mergeClick.emit()"
              title="Merge into current branch"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 7.5 7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5" />
              </svg>
              Merge
            </button>
          }
          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="deleteClick.emit()"
              title="Delete branch"
              class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-red-400 bg-red-500/8 border border-red-500/15 hover:bg-red-500/15 transition-colors">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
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
            @if (loadingCommits()) {
              <div class="flex items-center justify-center py-10">
                <svg class="w-4 h-4 spinner text-accent" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
              </div>
            } @else if (commits().length === 0) {
              <div class="flex items-center justify-center py-10">
                <p class="text-xs text-text-secondary">No commits found</p>
              </div>
            } @else {
              <div class="py-1">
                @for (commit of commits(); track commit.hash) {
                  <div
                    class="commit-item px-3 py-2.5 cursor-pointer"
                    [class.selected]="selectedCommit()?.hash === commit.hash"
                    [class.bg-bg-hover]="selectedCommit()?.hash === commit.hash"
                    [class.hover:bg-bg-tertiary]="selectedCommit()?.hash !== commit.hash"
                    (click)="onCommitClick(commit)">
                    <div class="flex items-center gap-1.5 mb-0.5">
                      <span class="text-xs font-mono text-accent shrink-0">{{ commit.shortHash }}</span>
                      <span class="text-xs text-text-secondary/50 truncate">{{ formatDate(commit.date) }}</span>
                    </div>
                    <p class="text-xs text-text-primary leading-snug line-clamp-2">{{ commit.subject }}</p>
                    <p class="text-xs text-text-secondary/60 mt-0.5 truncate">{{ commit.author }}</p>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Panel 2 + 3: Files + Diff (when commit selected) -->
        @if (selectedCommit()) {
          <!-- Panel 2: File list -->
          <div class="flex flex-col w-56 min-w-[160px] border-r border-border bg-bg-secondary overflow-hidden shrink-0">
            <div class="px-3 py-2.5 border-b border-border shrink-0">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-text-secondary uppercase tracking-wider">Files</span>
                @if (commitFiles().length > 0) {
                  <span class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded">{{ commitFiles().length }}</span>
                }
              </div>
            </div>

            <div class="flex-1 overflow-auto">
              @if (loadingFiles()) {
                <div class="flex items-center justify-center py-10">
                  <svg class="w-4 h-4 spinner text-accent" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                </div>
              } @else if (commitFiles().length === 0) {
                <div class="flex items-center justify-center py-8">
                  <p class="text-xs text-text-secondary">No files changed</p>
                </div>
              } @else {
                <div class="py-1">
                  @for (file of commitFiles(); track file.path) {
                    <button
                      (click)="onFileClick(file)"
                      class="file-item w-full flex items-center gap-2 px-3 py-2 text-left"
                      [class.bg-bg-hover]="selectedFile()?.path === file.path"
                      [class.hover:bg-bg-tertiary]="selectedFile()?.path !== file.path">
                      <!-- File status badge -->
                      <span
                        class="text-xs font-bold font-mono w-4 shrink-0 text-center"
                        [class]="fileStatusColor(file.status)">{{ file.status }}</span>
                      <!-- File icon -->
                      <svg class="w-3.5 h-3.5 text-text-secondary/50 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                      </svg>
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

          <!-- Panel 3: Diff viewer -->
          <div class="flex-1 overflow-hidden">
            @if (loadingDiff()) {
              <div class="flex items-center justify-center h-full">
                <svg class="w-5 h-5 spinner text-accent" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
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
              <svg class="w-10 h-10 mx-auto text-text-secondary/20 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5" />
              </svg>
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
      const lines = await this.branchService.getCommitFileDiff(this.selectedCommit()!.hash, file.path);
      this.diffLines.set(lines);
    } catch {
      this.diffLines.set([]);
    } finally {
      this.loadingDiff.set(false);
    }
  }

  fileStatusColor(status: string): string {
    switch (status) {
      case 'A': return 'text-green-400';
      case 'D': return 'text-red-400';
      case 'M': return 'text-yellow-400';
      case 'R': return 'text-blue-400';
      default: return 'text-text-secondary';
    }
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
