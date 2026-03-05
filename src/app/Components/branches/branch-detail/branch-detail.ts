import { Component, input, output, signal, computed, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  BranchInfo,
  CommitInfo,
  CommitFileInfo,
  GitBranchCommandsService,
} from '../../../Services/git-branch-commands.service';
import { DiffViewerComponent } from '../../shared/diff-viewer';
import { DiffLineData } from '../../shared/diff-viewer/diff-line/diff-line';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';

type ResetMode = 'soft' | 'mixed' | 'hard';

interface ContextMenu {
  x: number;
  y: number;
  commit: CommitInfo;
}

interface Toast {
  message: string;
  type: 'success' | 'error';
}

@Component({
  selector: 'app-branch-detail',
  imports: [FormsModule, DiffViewerComponent, SvgIconComponent],
  styles: [
    `
      .commit-item {
        position: relative;
        transition: background 0.15s ease, box-shadow 0.15s ease;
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
        transition: background 0.15s ease, box-shadow 0.15s ease;
      }
      .commit-item.selected::before {
        background: var(--color-neon-purple, #a855f7);
        box-shadow: 0 0 8px rgba(168, 85, 247, 0.4);
      }
      .commit-item.selected {
        background: rgba(168, 85, 247, 0.06);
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
      .ctx-item {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 6px 12px;
        font-size: 0.75rem;
        text-align: left;
        transition: background 0.1s ease;
        white-space: nowrap;
      }
      .ctx-item:hover {
        background: var(--color-bg-hover, rgba(255,255,255,0.05));
        box-shadow: inset 0 0 12px rgba(168, 85, 247, 0.05);
      }
      .ctx-item:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
    `,
  ],
  template: `
    <div class="flex flex-col h-full overflow-hidden">
      <!-- Branch Header -->
      <div
        class="shrink-0 flex items-center gap-4 px-6 py-4 border-b border-border bg-bg-secondary"
      >
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <app-svg-icon name="branch" class="w-4 h-4 text-text-secondary shrink-0" />
            <h2 class="text-sm font-semibold text-text-primary font-mono truncate">
              {{ branch().name }}
            </h2>
            @if (branch().isCurrent) {
              <span
                class="inline-flex items-center gap-1 text-xs font-medium px-1.5 py-0.5 rounded bg-green-500/15 text-green-400 border border-green-500/20 shrink-0"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                current
              </span>
            }
            @if (branch().isRemote) {
              <span
                class="text-xs font-medium px-1.5 py-0.5 rounded bg-bg-tertiary text-text-secondary border border-border shrink-0"
                >remote</span
              >
            } @else {
              <span
                class="text-xs font-medium px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/15 shrink-0"
                >local</span
              >
            }
          </div>
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-2 shrink-0">
          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="switchClick.emit()"
              title="Switch to this branch"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-white accent-gradient hover:opacity-90 transition-opacity"
            >
              <app-svg-icon name="switch-arrows" class="w-3.5 h-3.5" />
              Switch
            </button>
          }
          @if (!branch().isCurrent) {
            <button
              (click)="mergeClick.emit()"
              title="Merge into current branch"
              class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-text-primary bg-bg-tertiary border border-border hover:bg-bg-hover transition-colors"
            >
              <app-svg-icon name="merge" class="w-3.5 h-3.5" />
              Merge
            </button>
          }
          @if (!branch().isCurrent && !branch().isRemote) {
            <button
              (click)="deleteClick.emit()"
              title="Delete branch"
              class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-red-400 bg-red-500/8 border border-red-500/15 hover:bg-red-500/15 transition-colors"
            >
              <app-svg-icon name="trash" class="w-3.5 h-3.5" />
              Delete
            </button>
          }
        </div>
      </div>

      <!-- Main 3-panel body -->
      <div class="flex-1 flex overflow-hidden">
        <!-- Panel 1: Commits list -->
        <div
          class="flex flex-col w-64 min-w-[200px] border-r border-border bg-bg-secondary overflow-hidden shrink-0"
        >
          <div class="px-4 py-3 border-b border-border shrink-0">
            <div class="flex items-center justify-between mb-2.5">
              <span class="text-xs font-semibold text-text-secondary uppercase tracking-wider"
                >Commits</span
              >
              @if (commits().length > 0) {
                <span class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded">
                  {{ commitSearchQuery() ? filteredCommits().length + '/' + commits().length : commits().length }}
                </span>
              }
            </div>
            <!-- Commit search -->
            <div class="relative">
              <app-svg-icon name="search" class="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-secondary/50" />
              <input
                type="text"
                [ngModel]="commitSearchQuery()"
                (ngModelChange)="commitSearchQuery.set($event)"
                placeholder="Search commits..."
                class="w-full pl-7 pr-3 py-1.5 rounded bg-bg-tertiary border border-border text-xs text-text-primary placeholder:text-text-secondary/50 neon-focus transition-all" />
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
            } @else if (filteredCommits().length === 0) {
              <div class="flex flex-col items-center justify-center py-10 gap-1">
                <app-svg-icon name="search" class="w-4 h-4 text-text-secondary/40" />
                <p class="text-xs text-text-secondary">No commits match "{{ commitSearchQuery() }}"</p>
              </div>
            } @else {
              <div class="py-1">
                @for (commit of filteredCommits(); track commit.hash) {
                  <div
                    class="commit-item px-3 py-3.5 cursor-pointer"
                    [class.selected]="selectedCommit()?.hash === commit.hash"
                    [class.bg-bg-hover]="selectedCommit()?.hash === commit.hash"
                    [class.hover:bg-bg-tertiary]="selectedCommit()?.hash !== commit.hash"
                    (click)="onCommitClick(commit)"
                    (contextmenu)="onCommitContextMenu($event, commit)"
                  >
                    <div class="flex items-center gap-1.5 mb-0.5">
                      <span class="text-xs font-mono text-accent shrink-0">{{
                        commit.shortHash
                      }}</span>
                      <span class="text-xs text-text-secondary/50 truncate">{{
                        formatDate(commit.date)
                      }}</span>
                    </div>
                    <p class="text-xs text-text-primary leading-snug line-clamp-2">
                      {{ commit.subject }}
                    </p>
                    <p class="text-xs text-text-secondary/60 mt-0.5 truncate">
                      {{ commit.author }}
                    </p>
                  </div>
                }
                @if (hasMore() && !commitSearchQuery()) {
                  <div class="px-3 py-2">
                    <button
                      (click)="loadMoreCommits()"
                      [disabled]="loadingMore()"
                      class="w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-xs text-text-secondary hover:text-text-primary bg-bg-tertiary hover:bg-bg-hover border border-border transition-colors disabled:opacity-50"
                    >
                      @if (loadingMore()) {
                        <app-svg-icon name="spinner" class="w-3.5 h-3.5 spinner text-accent" />
                        Loading...
                      } @else {
                        Load more
                      }
                    </button>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Panel 2 + 3: Files + Diff (when commit selected) -->
        @if (selectedCommit()) {
          <!-- Panel 2: File list -->
          <div
            class="flex flex-col w-56 min-w-[160px] border-r border-border bg-bg-secondary overflow-hidden shrink-0"
          >
            <div class="px-4 py-3 border-b border-border shrink-0">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-text-secondary uppercase tracking-wider"
                  >Files</span
                >
                @if (commitFiles().length > 0) {
                  <span
                    class="text-xs text-text-secondary/60 bg-bg-tertiary px-1.5 py-0.5 rounded"
                    >{{ commitFiles().length }}</span
                  >
                }
              </div>
            </div>

            <div class="flex-1 overflow-auto">
              @if (loadingFiles()) {
                <div class="flex items-center justify-center py-10">
                  <app-svg-icon name="spinner" class="w-4 h-4 spinner text-accent" />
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
                      class="file-item w-full flex items-center gap-2 px-3 py-2.5 text-left"
                      [class.bg-bg-hover]="selectedFile()?.path === file.path"
                      [class.hover:bg-bg-tertiary]="selectedFile()?.path !== file.path"
                    >
                      <!-- File status badge -->
                      <span
                        class="text-xs font-bold font-mono w-4 shrink-0 text-center"
                        [class]="fileStatusColor(file.status)"
                        >{{ file.status }}</span
                      >
                      <!-- File icon -->
                      <app-svg-icon
                        name="file-document"
                        class="w-3.5 h-3.5 text-text-secondary/50 shrink-0"
                      />
                      <!-- File name -->
                      <div class="flex-1 min-w-0">
                        <p class="text-xs text-text-primary truncate leading-snug">
                          {{ file.name }}
                        </p>
                        @if (fileDir(file.path)) {
                          <p class="text-xs text-text-secondary/50 truncate leading-snug">
                            {{ fileDir(file.path) }}
                          </p>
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
                <app-svg-icon name="spinner" class="w-5 h-5 spinner text-accent" />
              </div>
            } @else {
              <app-diff-viewer
                [fileName]="selectedFile()?.name ?? ''"
                [filePath]="selectedFile()?.path ?? ''"
                [lines]="diffLines()"
                [emptyMessage]="'Select a file to view its diff'"
              />
            }
          </div>
        } @else {
          <!-- Empty state: no commit selected -->
          <div class="flex-1 flex items-center justify-center">
            <div class="text-center">
              <app-svg-icon
                name="code-brackets"
                class="w-10 h-10 mx-auto text-text-secondary/20 mb-3"
              />
              <p class="text-xs text-text-secondary">Select a commit to inspect changes</p>
            </div>
          </div>
        }
      </div>
    </div>

    <!-- Context Menu backdrop -->
    @if (contextMenu()) {
      <div class="fixed inset-0 z-40" (click)="closeContextMenu()"></div>

      <!-- Context Menu -->
      <div
        class="fixed z-50 min-w-[192px] glass-effect rounded-lg shadow-xl py-1"
        [style.left.px]="contextMenu()!.x"
        [style.top.px]="contextMenu()!.y"
      >
        <!-- Commit info header -->
        <div class="px-3 py-2 border-b border-border mb-1">
          <p class="text-xs font-mono text-accent">{{ contextMenu()!.commit.shortHash }}</p>
          <p class="text-xs text-text-secondary truncate max-w-[160px]">{{ contextMenu()!.commit.subject }}</p>
        </div>

        <!-- Cherry-pick -->
        <button
          class="ctx-item text-text-primary"
          [disabled]="isProcessing()"
          (click)="doCherryPick()"
        >
          <svg class="w-3.5 h-3.5 shrink-0 text-violet-400" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 2a1 1 0 0 1 1 1v4h4a1 1 0 1 1 0 2H9v4a1 1 0 1 1-2 0V9H3a1 1 0 0 1 0-2h4V3a1 1 0 0 1 1-1z"/>
          </svg>
          Cherry-pick
        </button>

        <!-- Copy revision -->
        <button
          class="ctx-item text-text-primary"
          (click)="doCopyRevision()"
        >
          <svg class="w-3.5 h-3.5 shrink-0 text-text-secondary" viewBox="0 0 16 16" fill="currentColor">
            <path d="M4 2a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H4zm0 1h5a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/>
            <path d="M10 1h1a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-.5v-1H11a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1h-1V1z"/>
          </svg>
          Copy revision
        </button>

        <div class="border-t border-border my-1"></div>

        <!-- Reset to this commit (with sub-menu) -->
        <div
          class="relative"
          (mouseenter)="showResetSubmenu.set(true)"
          (mouseleave)="showResetSubmenu.set(false)"
        >
          <button
            class="ctx-item text-text-primary justify-between"
            [disabled]="isProcessing()"
          >
            <span class="flex items-center gap-2">
              <svg class="w-3.5 h-3.5 shrink-0 text-yellow-400" viewBox="0 0 16 16" fill="currentColor">
                <path d="M2 8a6 6 0 1 1 2.4 4.8l-.9.9A7 7 0 1 0 1 8h1z"/>
                <path d="M3 8V5H2v3.5a.5.5 0 0 0 .5.5H6V8H3z"/>
              </svg>
              Reset to this commit
            </span>
            <svg class="w-3 h-3 text-text-secondary/50" viewBox="0 0 16 16" fill="currentColor">
              <path d="M6 4l4 4-4 4V4z"/>
            </svg>
          </button>

          @if (showResetSubmenu()) {
            <div
              class="absolute left-full top-0 min-w-[140px] glass-effect rounded-lg shadow-xl py-1"
              style="margin-left: -1px;"
            >
              <button class="ctx-item text-text-primary" (click)="doReset('soft')">
                <span class="w-2 h-2 rounded-full bg-green-400 shrink-0"></span>
                Soft
                <span class="ml-auto text-text-secondary/40 text-[10px]">keep staged</span>
              </button>
              <button class="ctx-item text-text-primary" (click)="doReset('mixed')">
                <span class="w-2 h-2 rounded-full bg-yellow-400 shrink-0"></span>
                Mixed
                <span class="ml-auto text-text-secondary/40 text-[10px]">unstage</span>
              </button>
              <button class="ctx-item text-red-400" (click)="doReset('hard')">
                <span class="w-2 h-2 rounded-full bg-red-400 shrink-0"></span>
                Hard
                <span class="ml-auto text-text-secondary/40 text-[10px]">discard</span>
              </button>
            </div>
          }
        </div>

        <!-- Revert this commit -->
        <button
          class="ctx-item text-text-primary"
          [disabled]="isProcessing()"
          (click)="doRevert()"
        >
          <svg class="w-3.5 h-3.5 shrink-0 text-orange-400" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zM2 8a6 6 0 1 1 12 0A6 6 0 0 1 2 8z"/>
            <path d="M9.5 5.5l-3 2.5 3 2.5V5.5z"/>
          </svg>
          Revert this commit
        </button>

        <div class="border-t border-border my-1"></div>

        <!-- Checkout to revision -->
        <button
          class="ctx-item text-text-primary"
          [disabled]="isProcessing()"
          (click)="doCheckoutRevision()"
        >
          <svg class="w-3.5 h-3.5 shrink-0 text-blue-400" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zM2 8a6 6 0 1 1 12 0A6 6 0 0 1 2 8z"/>
            <path d="M8 5v3l2.5 1.5-.5.87L7 8.5V5H8z"/>
          </svg>
          Checkout to revision
        </button>
      </div>
    }

    <!-- Toast notification -->
    @if (toast()) {
      <div
        class="fixed bottom-5 right-5 z-[200] flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-medium shadow-xl border transition-all backdrop-blur-sm"
        [class.bg-green-500/15]="toast()!.type === 'success'"
        [class.border-green-500/25]="toast()!.type === 'success'"
        [class.text-green-300]="toast()!.type === 'success'"
        [class.shadow-[0_0_12px_rgba(34,197,94,0.2)]]="toast()!.type === 'success'"
        [class.bg-red-500/15]="toast()!.type === 'error'"
        [class.border-red-500/25]="toast()!.type === 'error'"
        [class.text-red-300]="toast()!.type === 'error'"
        [class.shadow-[0_0_12px_rgba(239,68,68,0.2)]]="toast()!.type === 'error'"
      >
        @if (toast()!.type === 'success') {
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
            <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.75.75 0 0 1 1.06-1.06L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0z"/>
          </svg>
        } @else {
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zM2 8a6 6 0 1 1 12 0A6 6 0 0 1 2 8zM7.25 4.75h1.5v4.5h-1.5v-4.5zm0 6h1.5v1.5h-1.5v-1.5z"/>
          </svg>
        }
        {{ toast()!.message }}
      </div>
    }
  `,
})
export class BranchDetailComponent {
  branch = input.required<BranchInfo>();
  currentBranch = input.required<string>();
  switchClick = output<void>();
  deleteClick = output<void>();
  mergeClick = output<void>();
  actionPerformed = output<void>();

  commits = signal<CommitInfo[]>([]);
  commitSearchQuery = signal('');
  filteredCommits = computed(() => {
    const q = this.commitSearchQuery().toLowerCase().trim();
    if (!q) return this.commits();
    return this.commits().filter(c =>
      c.subject.toLowerCase().includes(q) ||
      c.author.toLowerCase().includes(q) ||
      c.shortHash.toLowerCase().includes(q)
    );
  });
  loadingCommits = signal(false);
  loadingMore = signal(false);
  hasMore = signal(false);
  private commitSkip = 0;
  selectedCommit = signal<CommitInfo | null>(null);
  commitFiles = signal<CommitFileInfo[]>([]);
  loadingFiles = signal(false);
  selectedFile = signal<CommitFileInfo | null>(null);
  diffLines = signal<DiffLineData[]>([]);
  loadingDiff = signal(false);

  // Context menu
  contextMenu = signal<ContextMenu | null>(null);
  showResetSubmenu = signal(false);
  isProcessing = signal(false);
  toast = signal<Toast | null>(null);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  private branchService = inject(GitBranchCommandsService);

  constructor() {
    effect(() => {
      const branch = this.branch();
      this.selectedCommit.set(null);
      this.commitFiles.set([]);
      this.selectedFile.set(null);
      this.diffLines.set([]);
      this.commitSearchQuery.set('');
      this.loadCommits(branch.name);
    });
  }

  async loadCommits(branchName: string): Promise<void> {
    this.commitSkip = 0;
    this.loadingCommits.set(true);
    try {
      const commits = await this.branchService.getLog(branchName, 0);
      this.commits.set(commits);
      this.hasMore.set(commits.length === 100);
    } catch {
      this.commits.set([]);
      this.hasMore.set(false);
    } finally {
      this.loadingCommits.set(false);
    }
  }

  async loadMoreCommits(): Promise<void> {
    this.commitSkip += 100;
    this.loadingMore.set(true);
    try {
      const more = await this.branchService.getLog(this.branch().name, this.commitSkip);
      this.commits.update(existing => [...existing, ...more]);
      this.hasMore.set(more.length === 100);
    } catch {
      this.hasMore.set(false);
    } finally {
      this.loadingMore.set(false);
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

  onCommitContextMenu(event: MouseEvent, commit: CommitInfo): void {
    event.preventDefault();
    event.stopPropagation();
    // Adjust position so menu doesn't go off-screen
    const menuWidth = 200;
    const menuHeight = 250;
    const x = Math.min(event.clientX, window.innerWidth - menuWidth - 8);
    const y = Math.min(event.clientY, window.innerHeight - menuHeight - 8);
    this.contextMenu.set({ x, y, commit });
    this.showResetSubmenu.set(false);
  }

  closeContextMenu(): void {
    this.contextMenu.set(null);
    this.showResetSubmenu.set(false);
  }

  async doCherryPick(): Promise<void> {
    const commit = this.contextMenu()?.commit;
    if (!commit) return;
    this.closeContextMenu();
    this.isProcessing.set(true);
    try {
      await this.branchService.cherryPick(commit.hash);
      this.showToast(`Cherry-picked ${commit.shortHash}`, 'success');
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.showToast(`Cherry-pick failed: ${err}`, 'error');
    } finally {
      this.isProcessing.set(false);
    }
  }

  doCopyRevision(): void {
    const commit = this.contextMenu()?.commit;
    if (!commit) return;
    this.closeContextMenu();
    navigator.clipboard.writeText(commit.hash).then(() => {
      this.showToast(`Copied ${commit.shortHash}`, 'success');
    }).catch(() => {
      this.showToast('Failed to copy to clipboard', 'error');
    });
  }

  async doReset(mode: ResetMode): Promise<void> {
    const commit = this.contextMenu()?.commit;
    if (!commit) return;
    this.closeContextMenu();
    this.isProcessing.set(true);
    try {
      await this.branchService.resetToCommit(commit.hash, mode);
      this.showToast(`Reset (${mode}) to ${commit.shortHash}`, 'success');
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.showToast(`Reset failed: ${err}`, 'error');
    } finally {
      this.isProcessing.set(false);
    }
  }

  async doRevert(): Promise<void> {
    const commit = this.contextMenu()?.commit;
    if (!commit) return;
    this.closeContextMenu();
    this.isProcessing.set(true);
    try {
      await this.branchService.revertCommit(commit.hash);
      this.showToast(`Reverted ${commit.shortHash}`, 'success');
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.showToast(`Revert failed: ${err}`, 'error');
    } finally {
      this.isProcessing.set(false);
    }
  }

  async doCheckoutRevision(): Promise<void> {
    const commit = this.contextMenu()?.commit;
    if (!commit) return;
    this.closeContextMenu();
    this.isProcessing.set(true);
    try {
      await this.branchService.checkoutRevision(commit.hash);
      this.showToast(`Checked out ${commit.shortHash} (detached HEAD)`, 'success');
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.showToast(`Checkout failed: ${err}`, 'error');
    } finally {
      this.isProcessing.set(false);
    }
  }

  private showToast(message: string, type: 'success' | 'error'): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toast.set({ message, type });
    this.toastTimer = setTimeout(() => this.toast.set(null), 3500);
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

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
