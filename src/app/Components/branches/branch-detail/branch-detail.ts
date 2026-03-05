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
import { ToastService } from '../../../Services/toast.service';

type ResetMode = 'soft' | 'mixed' | 'hard';

interface ContextMenu {
  x: number;
  y: number;
  commit: CommitInfo;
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
          <app-svg-icon name="cherry-pick" class="w-3.5 h-3.5 shrink-0 text-violet-400" />
          Cherry-pick
        </button>

        <!-- Copy revision -->
        <button
          class="ctx-item text-text-primary"
          (click)="doCopyRevision()"
        >
          <app-svg-icon name="copy" class="w-3.5 h-3.5 shrink-0 text-text-secondary" />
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
              <app-svg-icon name="reset" class="w-3.5 h-3.5 shrink-0 text-yellow-400" />
              Reset to this commit
            </span>
            <app-svg-icon name="chevron-right" class="w-3 h-3 text-text-secondary/50" />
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
          <app-svg-icon name="revert" class="w-3.5 h-3.5 shrink-0 text-orange-400" />
          Revert this commit
        </button>

        <div class="border-t border-border my-1"></div>

        <!-- Checkout to revision -->
        <button
          class="ctx-item text-text-primary"
          [disabled]="isProcessing()"
          (click)="doCheckoutRevision()"
        >
          <app-svg-icon name="checkout" class="w-3.5 h-3.5 shrink-0 text-blue-400" />
          Checkout to revision
        </button>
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

  private branchService = inject(GitBranchCommandsService);
  private toastService = inject(ToastService);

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
      this.toastService.success(`Cherry-picked ${commit.shortHash}`);
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.toastService.error(`Cherry-pick failed: ${err}`);
    } finally {
      this.isProcessing.set(false);
    }
  }

  doCopyRevision(): void {
    const commit = this.contextMenu()?.commit;
    if (!commit) return;
    this.closeContextMenu();
    navigator.clipboard.writeText(commit.hash).then(() => {
      this.toastService.success(`Copied ${commit.shortHash}`);
    }).catch(() => {
      this.toastService.error('Failed to copy to clipboard');
    });
  }

  async doReset(mode: ResetMode): Promise<void> {
    const commit = this.contextMenu()?.commit;
    if (!commit) return;
    this.closeContextMenu();
    this.isProcessing.set(true);
    try {
      await this.branchService.resetToCommit(commit.hash, mode);
      this.toastService.success(`Reset (${mode}) to ${commit.shortHash}`);
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.toastService.error(`Reset failed: ${err}`);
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
      this.toastService.success(`Reverted ${commit.shortHash}`);
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.toastService.error(`Revert failed: ${err}`);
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
      this.toastService.success(`Checked out ${commit.shortHash} (detached HEAD)`);
      await this.loadCommits(this.branch().name);
      this.actionPerformed.emit();
    } catch (err) {
      this.toastService.error(`Checkout failed: ${err}`);
    } finally {
      this.isProcessing.set(false);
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

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
