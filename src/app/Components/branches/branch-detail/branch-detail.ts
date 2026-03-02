import { Component, input, output, signal, effect, inject } from '@angular/core';
import { BranchInfo, CommitInfo, CommitFileInfo, GitBranchCommandsService } from '../../../Services/git-branch-commands.service';
import { DiffViewerComponent } from '../../shared/diff-viewer';
import { DiffLineData } from '../../shared/diff-viewer/diff-line/diff-line';

@Component({
  selector: 'app-branch-detail',
  imports: [DiffViewerComponent],
  template: `
    <div class="flex flex-col h-full">
      <!-- Top: Branch info + actions -->
      <div class="p-6 shrink-0">
        <h2 class="text-lg font-semibold text-text-primary mb-3">{{ branch().name }}</h2>

        <div class="flex items-center gap-2 mb-6">
          @if (branch().isCurrent) {
            <span class="text-xs font-medium px-2 py-1 rounded bg-green-500/20 text-green-400">Current Branch</span>
          }
          @if (branch().isRemote) {
            <span class="text-xs font-medium px-2 py-1 rounded bg-gray-500/20 text-text-secondary">Remote</span>
          } @else {
            <span class="text-xs font-medium px-2 py-1 rounded bg-blue-500/20 text-blue-400">Local</span>
          }
        </div>

        <div class="flex flex-col gap-2">
          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="switchClick.emit()"
              class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-opacity">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
              </svg>
              Switch to this branch
            </button>
          }

          @if (!branch().isCurrent) {
            <button
              (click)="mergeClick.emit()"
              class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 7.5 7.5 3m0 0L12 7.5M7.5 3v13.5m13.5 0L16.5 21m0 0L12 16.5m4.5 4.5V7.5" />
              </svg>
              Merge into {{ currentBranch() }}
            </button>
          }

          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="deleteClick.emit()"
              class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium text-red-400 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
              </svg>
              Delete branch
            </button>
          }
        </div>
      </div>

      <!-- Bottom: Commits + File list + Diff -->
      <div class="flex-1 overflow-hidden border-t border-border flex flex-col">
        <!-- Commit list -->
        <div class="shrink-0 overflow-auto border-b border-border" [style.maxHeight.px]="selectedCommit() ? 200 : 9999">
          <div class="px-6 py-3">
            <h3 class="text-sm font-medium text-text-secondary mb-3">Commits</h3>

            @if (loadingCommits()) {
              <div class="flex items-center justify-center py-8">
                <svg class="w-5 h-5 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                </svg>
              </div>
            } @else if (commits().length === 0) {
              <p class="text-sm text-text-secondary py-4">No commits found</p>
            } @else {
              <div class="flex flex-col gap-1">
                @for (commit of commits(); track commit.hash) {
                  <div
                    class="px-3 py-2 rounded-md cursor-pointer transition-colors"
                    [class.bg-bg-hover]="selectedCommit()?.hash === commit.hash"
                    [class.hover:bg-bg-hover]="selectedCommit()?.hash !== commit.hash"
                    (click)="onCommitClick(commit)">
                    <div class="flex items-center gap-2 mb-0.5">
                      <span class="text-xs font-mono text-accent">{{ commit.shortHash }}</span>
                      <span class="text-xs text-text-secondary">{{ formatDate(commit.date) }}</span>
                    </div>
                    <p class="text-sm text-text-primary truncate">{{ commit.subject }}</p>
                    <p class="text-xs text-text-secondary mt-0.5">{{ commit.author }}</p>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Commit detail: files + diff -->
        @if (selectedCommit()) {
          <div class="flex-1 overflow-hidden flex flex-col">
            <!-- Changed files -->
            <div class="shrink-0 border-b border-border px-6 py-3">
              <h3 class="text-sm font-medium text-text-secondary mb-2">
                Changed files
                @if (commitFiles().length > 0) {
                  <span class="text-xs text-text-secondary/60 ml-1">({{ commitFiles().length }})</span>
                }
              </h3>

              @if (loadingFiles()) {
                <div class="flex items-center justify-center py-4">
                  <svg class="w-4 h-4 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                </div>
              } @else {
                <div class="flex flex-wrap gap-1.5 max-h-24 overflow-auto">
                  @for (file of commitFiles(); track file.path) {
                    <button
                      (click)="onFileClick(file)"
                      class="flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors"
                      [class.bg-bg-hover]="selectedFile()?.path === file.path"
                      [class.bg-bg-tertiary]="selectedFile()?.path !== file.path"
                      [class.hover:bg-bg-hover]="selectedFile()?.path !== file.path">
                      <span class="font-medium" [class]="fileStatusColor(file.status)">{{ file.status }}</span>
                      <span class="text-text-primary truncate max-w-[200px]">{{ file.name }}</span>
                    </button>
                  }
                </div>
              }
            </div>

            <!-- Diff viewer -->
            <div class="flex-1 overflow-auto">
              @if (loadingDiff()) {
                <div class="flex items-center justify-center py-8">
                  <svg class="w-5 h-5 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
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

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
