import {
  Component,
  OnInit,
  signal,
  effect,
  computed,
  HostListener,
  ElementRef,
} from '@angular/core';
import { Router } from '@angular/router';
import { RepoService } from '../../../Services/repo.service';
import {
  GitBranchCommandsService,
  BranchInfo,
} from '../../../Services/git-branch-commands.service';
import { GitConflictService } from '../../../Services/git-conflict.service';
import { SvgIconComponent } from '../../shared/svg-icon/svg-icon';
import { ToastService } from '../../../Services/toast.service';
import { ForcePushConfirmComponent } from '../../shared/force-push-confirm/force-push-confirm';

@Component({
  selector: 'app-toolbar',
  imports: [SvgIconComponent, ForcePushConfirmComponent],
  styles: [
    `
      .toolbar-btn {
        position: relative;
        overflow: hidden;
      }
      .toolbar-btn::after {
        content: '';
        position: absolute;
        inset: 0;
        background: rgba(255, 255, 255, 0.06);
        opacity: 0;
        transition: opacity 0.15s ease;
      }
      .toolbar-btn:hover::after {
        opacity: 1;
      }
      .branch-dropdown {
        animation: dropIn 0.14s cubic-bezier(0.16, 1, 0.3, 1) both;
        transform-origin: top center;
      }
      @keyframes dropIn {
        from {
          opacity: 0;
          transform: translateY(-6px) scaleY(0.95);
        }
        to {
          opacity: 1;
          transform: translateY(0) scaleY(1);
        }
      }
      .branch-item {
        position: relative;
        transition: background 0.1s ease;
      }
      .branch-item::before {
        content: '';
        position: absolute;
        left: 0;
        top: 4px;
        bottom: 4px;
        width: 2px;
        border-radius: 1px;
        background: var(--color-accent, #6366f1);
        opacity: 0;
        transition: opacity 0.1s ease;
      }
      .branch-item.is-current::before {
        opacity: 1;
      }
      .spin {
        animation: spin 0.7s linear infinite;
      }
      @keyframes spin {
        from {
          transform: rotate(0deg);
        }
        to {
          transform: rotate(360deg);
        }
      }
      .action-loading {
        opacity: 0.5;
        pointer-events: none;
      }
      .chevron-icon {
        transition: transform 0.18s ease;
      }
      .chevron-icon.open {
        transform: rotate(180deg);
      }
      .separator {
        width: 1px;
        height: 24px;
        background: linear-gradient(180deg, transparent, var(--color-accent, #7c3aed), transparent);
        box-shadow: 0 0 6px rgba(168, 85, 247, 0.3);
      }
    `,
  ],
  template: `
    <header
      class="flex items-center h-14 px-5 bg-bg-secondary border-b border-border gap-3 relative z-50"
    >
      <!-- App wordmark -->
      <div class="flex items-center gap-1.5 mr-1 select-none">
        <app-svg-icon name="git-logo" class="w-4 h-4 text-accent shrink-0" />
        <span class="text-xs font-bold tracking-widest text-text-primary uppercase font-mono neon-text"
          >RJGit</span
        >
      </div>

      <div class="separator"></div>

      @if (currentRepo()) {
        <!-- Repo name chip -->
        <button
          (click)="goToRepositories()"
          class="toolbar-btn flex items-center gap-1.5 px-2.5 py-1 rounded text-xs text-text-secondary hover:text-text-primary transition-colors"
          title="Switch repository"
        >
          <app-svg-icon name="folder" class="w-3.5 h-3.5 shrink-0" />
          <span class="max-w-32 truncate font-medium">{{ currentRepo()!.name }}</span>
        </button>

        <!-- Branch dropdown trigger -->
        <div class="relative" #branchDropdownRef>
          <button
            (click)="toggleBranchDropdown()"
            class="toolbar-btn flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-bg-tertiary border border-border text-xs font-medium text-text-primary hover:border-neon-purple hover:shadow-[0_0_8px_rgba(168,85,247,0.2)] transition-all min-w-0"
            [class.border-accent]="branchDropdownOpen()"
            [class.shadow-[0_0_12px_rgba(168,85,247,0.25)]]="branchDropdownOpen()"
            title="Switch branch"
          >
            <!-- branch icon -->
            <app-svg-icon name="branch" class="w-3.5 h-3.5 text-accent shrink-0" />
            <span class="font-mono max-w-36 truncate">{{ currentBranch() || '…' }}</span>
            @if (switchingBranch()) {
              <app-svg-icon name="spinner" class="w-3 h-3 spin text-accent shrink-0" />
            } @else {
              <app-svg-icon
                name="chevron-down"
                class="chevron-icon w-3 h-3 text-text-secondary shrink-0"
                [class.open]="branchDropdownOpen()"
              />
            }
          </button>

          <!-- Branch dropdown panel -->
          @if (branchDropdownOpen()) {
            <div
              class="branch-dropdown absolute top-full left-0 mt-1.5 w-64 rounded-lg glass-effect shadow-2xl overflow-hidden"
            >
              <!-- Search -->
              <div class="p-2 border-b border-border">
                <div
                  class="flex items-center gap-2 px-2.5 py-1.5 rounded bg-bg-tertiary border border-border"
                >
                  <app-svg-icon name="search" class="w-3.5 h-3.5 text-text-secondary shrink-0" />
                  <input
                    type="text"
                    [value]="branchSearch()"
                    (input)="onBranchSearch($event)"
                    placeholder="Filter branches…"
                    class="flex-1 bg-transparent text-xs text-text-primary placeholder:text-text-secondary/50 outline-none"
                    (click)="$event.stopPropagation()"
                    autofocus
                  />
                </div>
              </div>

              <!-- Branch list -->
              <div class="max-h-56 overflow-y-auto py-1">
                @if (loadingBranches()) {
                  <div class="flex items-center justify-center py-6">
                    <app-svg-icon name="spinner" class="w-4 h-4 spin text-accent" />
                  </div>
                } @else if (filteredBranches().length === 0) {
                  <p class="text-xs text-text-secondary text-center py-5">No branches found</p>
                } @else {
                  <!-- Local branches -->
                  @if (localBranches().length > 0) {
                    <div class="px-3 pt-1.5 pb-1">
                      <span
                        class="text-[10px] font-semibold uppercase tracking-widest text-text-secondary/50"
                        >Local</span
                      >
                    </div>
                    @for (branch of localBranches(); track branch.name) {
                      <button
                        (click)="selectBranch(branch)"
                        class="branch-item w-full flex items-center gap-2.5 pl-4 pr-3 py-2 text-left hover:bg-bg-hover hover:shadow-[inset_0_0_12px_rgba(168,85,247,0.05)] transition-all"
                        [class.is-current]="branch.isCurrent"
                      >
                        <app-svg-icon
                          name="branch"
                          class="w-3.5 h-3.5 shrink-0"
                          [class]="branch.isCurrent ? 'text-accent' : 'text-text-secondary/50'"
                        />
                        <span
                          class="text-xs font-mono truncate flex-1"
                          [class]="
                            branch.isCurrent ? 'text-accent font-semibold' : 'text-text-primary'
                          "
                        >
                          {{ branch.name }}
                        </span>
                        @if (branch.isCurrent) {
                          <span class="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0"></span>
                        }
                      </button>
                    }
                  }

                  <!-- Remote branches -->
                  @if (remoteBranches().length > 0) {
                    <div class="px-3 pt-2.5 pb-1 mt-0.5 border-t border-border/50">
                      <span
                        class="text-[10px] font-semibold uppercase tracking-widest text-text-secondary/50"
                        >Remote</span
                      >
                    </div>
                    @for (branch of remoteBranches(); track branch.name) {
                      <button
                        (click)="selectBranch(branch)"
                        class="branch-item w-full flex items-center gap-2.5 pl-4 pr-3 py-2 text-left hover:bg-bg-hover hover:shadow-[inset_0_0_12px_rgba(168,85,247,0.05)] transition-all"
                      >
                        <app-svg-icon
                          name="globe"
                          class="w-3.5 h-3.5 text-text-secondary/40 shrink-0"
                        />
                        <span class="text-xs font-mono truncate flex-1 text-text-secondary">{{
                          branch.name
                        }}</span>
                      </button>
                    }
                  }
                }
              </div>
            </div>
          }
        </div>

        <!-- Conflict badge -->
        @if (hasConflicts()) {
          <button
            (click)="goToConflicts()"
            class="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-400 neon-pulse cursor-pointer hover:bg-amber-500/25 transition-colors"
            title="Resolve merge conflicts"
          >
            <div class="w-1.5 h-1.5 rounded-full bg-amber-400"></div>
            Conflicts
          </button>
        }

        <!-- Spacer -->
        <div class="flex-1"></div>
        <!-- Spacer -->
        <div class="flex-1"></div>

        <!-- Pull action -->
        <div class="relative">
          <button
            class="toolbar-btn flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-xs font-medium text-text-primary hover:border-neon-purple/60 hover:text-text-primary hover:shadow-[0_0_8px_rgba(168,85,247,0.15)] transition-all"
            [class.action-loading]="pullingBranch()"
            (click)="onPull()"
            title="Pull from remote"
          >
            @if (pullingBranch()) {
              <app-svg-icon name="spinner" class="w-3.5 h-3.5 spin text-accent" />
            } @else {
              <app-svg-icon name="push" class="w-3.5 h-3.5 text-text-secondary" />
            }
            Pull
          </button>
          @if (behindCount() > 0) {
            <span class="absolute -top-1.5 -right-1.5 text-[10px] font-bold bg-accent text-white rounded-full px-1.5 py-0.5 min-w-[18px] text-center leading-none pointer-events-none">{{ behindCount() }}</span>
          }
        </div>

        <!-- Push action -->
        <div class="relative">
          <button
            class="toolbar-btn flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-xs font-medium text-text-primary hover:border-neon-purple/60 hover:text-text-primary hover:shadow-[0_0_8px_rgba(168,85,247,0.15)] transition-all"
            [class.action-loading]="pushingBranch()"
            (click)="onPush()"
            title="Push to remote"
          >
            @if (pushingBranch()) {
              <app-svg-icon name="spinner" class="w-3.5 h-3.5 spin text-accent" />
            } @else {
              <app-svg-icon name="pull" class="w-3.5 h-3.5 text-text-secondary" />
            }
            Push
          </button>
          @if (aheadCount() > 0) {
            <span class="absolute -top-1.5 -right-1.5 text-[10px] font-bold bg-accent text-white rounded-full px-1.5 py-0.5 min-w-[18px] text-center leading-none pointer-events-none">{{ aheadCount() }}</span>
          }
        </div>

        <!-- Force Push action -->
        <button
          class="toolbar-btn flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-bg-tertiary border border-red-500/30 text-xs font-medium text-red-400 hover:border-red-400/60 hover:bg-red-500/10 hover:shadow-[0_0_8px_rgba(239,68,68,0.15)] transition-all"
          [class.action-loading]="forcePushingBranch()"
          (click)="onForcePushClick()"
          title="Force push to remote (--force-with-lease)"
        >
          @if (forcePushingBranch()) {
            <app-svg-icon name="spinner" class="w-3.5 h-3.5 spin text-red-400" />
          } @else {
            <app-svg-icon name="pull" class="w-3.5 h-3.5 text-red-400" />
          }
          Force Push
        </button>
      } @else {
        <!-- No repo: just spacer + hint -->
        <div class="flex-1"></div>
        <span class="text-xs text-text-secondary/40 select-none">No repository open</span>
      }
    </header>

    @if (forcePushConfirmOpen()) {
      <app-force-push-confirm
        [branch]="currentBranch()"
        (confirmed)="onForcePushConfirmed()"
        (cancelled)="onForcePushCancelled()" />
    }
  `,
})
export class ToolbarComponent implements OnInit {
  currentRepo;
  currentBranch = signal<string>('');

  branchDropdownOpen = signal(false);
  branchSearch = signal('');
  branches = signal<BranchInfo[]>([]);
  loadingBranches = signal(false);
  switchingBranch = signal(false);
  pullingBranch = signal(false);
  pushingBranch = signal(false);
  forcePushConfirmOpen = signal(false);
  forcePushingBranch = signal(false);
  hasConflicts = signal(false);
  aheadCount = signal(0);
  behindCount = signal(0);

  filteredBranches = computed(() => {
    const q = this.branchSearch().toLowerCase();
    return q ? this.branches().filter((b) => b.name.toLowerCase().includes(q)) : this.branches();
  });

  localBranches = computed(() => this.filteredBranches().filter((b) => !b.isRemote));
  remoteBranches = computed(() => this.filteredBranches().filter((b) => b.isRemote));

  constructor(
    private repoService: RepoService,
    private branchService: GitBranchCommandsService,
    private conflictService: GitConflictService,
    private router: Router,
    private elRef: ElementRef,
    private toastService: ToastService,
  ) {
    this.currentRepo = this.repoService.currentRepo;

    effect(() => {
      const repo = this.currentRepo();
      this.repoService.branchVersion();
      this.repoService.syncVersion();
      if (repo) {
        this.loadCurrentBranch();
        this.checkConflictState();
        this.loadSyncStatus();
      } else {
        this.currentBranch.set('');
        this.branchDropdownOpen.set(false);
        this.hasConflicts.set(false);
        this.aheadCount.set(0);
        this.behindCount.set(0);
      }
    });
  }

  ngOnInit(): void {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.branchDropdownOpen() && !this.elRef.nativeElement.contains(event.target)) {
      this.branchDropdownOpen.set(false);
      this.branchSearch.set('');
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.branchDropdownOpen()) {
      this.branchDropdownOpen.set(false);
      this.branchSearch.set('');
    }
  }

  private async loadCurrentBranch(): Promise<void> {
    try {
      const branch = await window.api.gitGetCurrentBranch();
      this.currentBranch.set(branch);
    } catch {
      this.currentBranch.set('unknown');
    }
  }

  private async loadSyncStatus(): Promise<void> {
    try {
      const { ahead, behind } = await this.branchService.getSyncStatus();
      this.aheadCount.set(ahead);
      this.behindCount.set(behind);
    } catch {
      this.aheadCount.set(0);
      this.behindCount.set(0);
    }
  }

  async toggleBranchDropdown(): Promise<void> {
    const isOpen = this.branchDropdownOpen();
    if (isOpen) {
      this.branchDropdownOpen.set(false);
      this.branchSearch.set('');
    } else {
      this.branchDropdownOpen.set(true);
      this.branchSearch.set('');
      await this.loadBranches();
    }
  }

  private async loadBranches(): Promise<void> {
    this.loadingBranches.set(true);
    try {
      const bs = await this.branchService.getBranches();
      this.branches.set(bs);
    } catch {
      this.branches.set([]);
    } finally {
      this.loadingBranches.set(false);
    }
  }

  async selectBranch(branch: BranchInfo): Promise<void> {
    if (branch.isCurrent || branch.isRemote) {
      this.branchDropdownOpen.set(false);
      this.branchSearch.set('');
      return;
    }
    this.switchingBranch.set(true);
    this.branchDropdownOpen.set(false);
    this.branchSearch.set('');
    try {
      await this.branchService.switchBranch(branch.name);
      this.currentBranch.set(branch.name);
      this.repoService.branchVersion.update((v) => v + 1);
    } catch {
      // silently ignore – branch already handled in branches view
    } finally {
      this.switchingBranch.set(false);
    }
  }

  onBranchSearch(event: Event): void {
    this.branchSearch.set((event.target as HTMLInputElement).value);
  }

  async onPull(): Promise<void> {
    const branch = this.currentBranch();
    if (!branch || this.pullingBranch()) return;
    this.pullingBranch.set(true);
    try {
      const result = await this.branchService.pullBranch(branch);
      if (result.hasConflicts) {
        this.checkConflictState();
        this.goToConflicts();
      } else if (result.success) {
        this.toastService.success('Pulled successfully');
        await this.branchService.fetchPrune();
        this.repoService.branchVersion.update(v => v + 1);
        this.repoService.notifySyncChanged();
      } else {
        this.toastService.error(result.message);
      }
    } catch (e) {
      this.toastService.error(String(e));
    } finally {
      this.pullingBranch.set(false);
    }
  }

  async onPush(): Promise<void> {
    const branch = this.currentBranch();
    if (!branch || this.pushingBranch()) return;
    this.pushingBranch.set(true);
    try {
      const result = await this.branchService.pushBranch(branch);
      if (result.success) {
        this.toastService.success('Pushed successfully');
        await this.branchService.fetchPrune();
        this.repoService.notifySyncChanged();
      } else {
        this.toastService.error(result.message);
      }
    } catch (e) {
      this.toastService.error(String(e));
    } finally {
      this.pushingBranch.set(false);
    }
  }

  onForcePushClick(): void {
    const branch = this.currentBranch();
    if (!branch || this.forcePushingBranch()) return;
    this.forcePushConfirmOpen.set(true);
  }

  async onForcePushConfirmed(): Promise<void> {
    this.forcePushConfirmOpen.set(false);
    await this.branchService.fetchPrune();
    this.repoService.notifySyncChanged();
  }

  onForcePushCancelled(): void {
    this.forcePushConfirmOpen.set(false);
  }

  goToRepositories(): void {
    this.router.navigate(['/repositories']);
  }

  goToConflicts(): void {
    this.router.navigate(['/conflicts']);
  }

  private async checkConflictState(): Promise<void> {
    try {
      const state = await this.conflictService.getMergeState();
      this.hasConflicts.set(state.inProgress && state.conflictedFiles.length > 0);
    } catch {
      this.hasConflicts.set(false);
    }
  }
}
