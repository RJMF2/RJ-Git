import { Component, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BranchItemComponent } from './branch-item/branch-item';
import { BranchCreateFormComponent } from './branch-create-form/branch-create-form';
import { BranchDetailComponent } from './branch-detail/branch-detail';
import { MergeConfirmComponent } from './merge-confirm/merge-confirm';
import { BranchRenameModalComponent } from './branch-rename-modal/branch-rename-modal';
import { ContextMenuComponent, ContextMenuItem } from '../shared/context-menu/context-menu';
import { ForcePushConfirmComponent } from '../shared/force-push-confirm/force-push-confirm';
import { GitBranchCommandsService, BranchInfo } from '../../Services/git-branch-commands.service';
import { RepoService } from '../../Services/repo.service';
import { SvgIconComponent } from '../shared/svg-icon/svg-icon';
import { ToastService } from '../../Services/toast.service';

type RightPanelMode = 'empty' | 'detail' | 'merge';
type TabMode = 'local' | 'remote';

@Component({
  selector: 'app-branches-view',
  imports: [FormsModule, BranchItemComponent, BranchCreateFormComponent, BranchDetailComponent, MergeConfirmComponent, BranchRenameModalComponent, ContextMenuComponent, ForcePushConfirmComponent, SvgIconComponent],
  template: `
    <div class="flex h-full">
      <!-- Left panel -->
      <div class="flex flex-col w-[360px] min-w-[320px] border-r border-border bg-bg-secondary overflow-hidden">

        <!-- Search -->
        <div class="px-4 pt-4 pb-3">
          <div class="relative">
            <app-svg-icon name="search" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary/50" />
            <input
              type="text"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              placeholder="Search branches..."
              class="w-full pl-8 pr-3 py-2.5 rounded-md bg-bg-tertiary border border-border text-sm text-text-primary placeholder:text-text-secondary/50 outline-none focus:ring-0 neon-focus transition-all" />
          </div>
        </div>

        <!-- Tab toggle -->
        <div class="flex px-4 pb-3 gap-2">
          <button
            (click)="activeTab.set('local')"
            class="flex-1 px-3 py-2 rounded-md text-xs font-medium transition-colors"
            [class]="activeTab() === 'local' ? 'bg-bg-hover text-text-primary shadow-[0_0_8px_rgba(168,85,247,0.15)] border border-accent/20' : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary border border-transparent'">
            Local ({{ localCount() }})
          </button>
          <button
            (click)="activeTab.set('remote')"
            class="flex-1 px-3 py-2 rounded-md text-xs font-medium transition-colors"
            [class]="activeTab() === 'remote' ? 'bg-bg-hover text-text-primary shadow-[0_0_8px_rgba(168,85,247,0.15)] border border-accent/20' : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary border border-transparent'">
            Remote ({{ remoteCount() }})
          </button>
        </div>

        <!-- Fetch remote branches -->
        <div class="flex px-4 pb-2">
          <button
            (click)="onFetchRemotes()"
            [disabled]="fetchingRemotes()"
            class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-text-secondary hover:text-text-primary bg-bg-tertiary border border-border hover:border-neon-purple/60 hover:shadow-[0_0_8px_rgba(168,85,247,0.15)] transition-all disabled:opacity-50 disabled:pointer-events-none"
            title="Fetch from remote and refresh branches">
            @if (fetchingRemotes()) {
              <app-svg-icon name="spinner" class="w-3.5 h-3.5 animate-spin text-accent" />
            } @else {
              <app-svg-icon name="refresh" class="w-3.5 h-3.5" />
            }
            Refresh
          </button>
        </div>

        <!-- Create form (local tab only) -->
        @if (activeTab() === 'local') {
          <app-branch-create-form (branchCreated)="onBranchCreated()" />
        }

        <!-- Branch list -->
        <div class="flex-1 overflow-auto px-3 py-2">
          @if (loading()) {
            <div class="flex items-center justify-center h-32">
              <app-svg-icon name="spinner" class="w-5 h-5 animate-spin text-accent" />
            </div>
          } @else if (filteredBranches().length === 0) {
            <div class="flex items-center justify-center h-32 text-sm text-text-secondary">
              @if (searchQuery()) {
                No branches match "{{ searchQuery() }}"
              } @else {
                No {{ activeTab() }} branches found
              }
            </div>
          } @else {
            @for (branch of filteredBranches(); track branch.name) {
              <app-branch-item
                [branch]="branch"
                [selected]="selectedBranch()?.name === branch.name"
                [isLoading]="operatingBranch() === branch.name"
                [loadingType]="operatingBranch() === branch.name ? operationType() : null"
                (selectClick)="selectBranch(branch)"
                (switchClick)="onSwitchBranch(branch)"
                (deleteClick)="onDeleteBranch(branch)"
                (mergeClick)="onMergeBranch(branch)"
                (contextMenu)="onBranchContextMenu(branch, $event)" />
            }
            @if (hasMore() && !searchQuery()) {
              <div class="px-1 py-2">
                <button
                  (click)="loadMore()"
                  class="w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-xs text-text-secondary hover:text-text-primary bg-bg-tertiary hover:bg-bg-hover border border-border transition-colors"
                >
                  Load more
                </button>
              </div>
            }
          }
        </div>

      </div>

      <!-- Right panel -->
      <div class="flex-1 overflow-auto">
        @switch (rightPanelMode()) {
          @case ('detail') {
            @if (selectedBranch()) {
              <app-branch-detail
                [branch]="selectedBranch()!"
                [currentBranch]="currentBranch()"
                (switchClick)="onSwitchBranch(selectedBranch()!)"
                (deleteClick)="onDeleteBranch(selectedBranch()!)"
                (mergeClick)="onMergeBranch(selectedBranch()!)"
                (actionPerformed)="onActionPerformed()" />
            }
          }
          @case ('merge') {
            @if (mergingBranch()) {
              <app-merge-confirm
                [sourceBranch]="mergingBranch()!"
                [targetBranch]="currentBranch()"
                (confirmed)="onMergeComplete()"
                (cancelled)="onMergeCancelled()"
                (conflictDetected)="onConflictDetected()" />
            }
          }
          @default {
            <div class="flex items-center justify-center h-full">
              <div class="text-center">
                <app-svg-icon name="branch" class="w-16 h-16 mx-auto text-text-secondary/30 mb-4 drop-shadow-[0_0_8px_rgba(168,85,247,0.2)]" />
                <h2 class="text-lg font-semibold text-text-primary mb-1">Branches</h2>
                <p class="text-sm text-text-secondary">Select a branch to view details</p>
              </div>
            </div>
          }
        }
      </div>

      @if (contextMenuVisible()) {
        <app-context-menu
          [items]="contextMenuItems()"
          [x]="contextMenuX()"
          [y]="contextMenuY()"
          (closed)="contextMenuVisible.set(false)" />
      }

      @if (renamingBranch()) {
        <app-branch-rename-modal
          [branchName]="renamingBranch()!"
          (confirmed)="onRenameConfirmed($event)"
          (cancelled)="renamingBranch.set(null)" />
      }

      @if (forcePushConfirmVisible() && forcePushTargetBranch()) {
        <app-force-push-confirm
          [branch]="forcePushTargetBranch()!.name"
          (confirmed)="onForcePushConfirmed()"
          (cancelled)="onForcePushCancelled()" />
      }
    </div>
  `,
})
export class BranchesViewComponent implements OnInit {
  allBranches = signal<BranchInfo[]>([]);
  searchQuery = signal('');
  activeTab = signal<TabMode>('local');
  selectedBranch = signal<BranchInfo | null>(null);
  currentBranch = signal('');
  loading = signal(false);
  rightPanelMode = signal<RightPanelMode>('empty');
  mergingBranch = signal<string | null>(null);

  contextMenuVisible = signal(false);
  contextMenuX = signal(0);
  contextMenuY = signal(0);
  contextMenuBranch = signal<BranchInfo | null>(null);
  renamingBranch = signal<string | null>(null);
  forcePushConfirmVisible = signal(false);
  forcePushTargetBranch = signal<BranchInfo | null>(null);
  operatingBranch = signal<string | null>(null);
  operationType = signal<'pull' | 'push' | null>(null);
  fetchingRemotes = signal(false);

  contextMenuItems = computed<ContextMenuItem[]>(() => {
    const branch = this.contextMenuBranch();
    if (!branch) return [];
    const items: ContextMenuItem[] = [];

    // Checkout (local non-current, or remote)
    if (!branch.isCurrent && !branch.isRemote) {
      items.push({
        label: 'Checkout',
        action: () => this.onSwitchBranch(branch),
      });
    }
    if (branch.isRemote) {
      items.push({
        label: 'Checkout',
        action: () => this.onCheckoutRemoteBranch(branch),
      });
    }

    // Rename (local only)
    if (!branch.isRemote) {
      items.push({
        label: 'Rename',
        action: () => this.onRenameBranch(branch),
      });
    }

    // Rebase (rebase current onto selected, non-current)
    if (!branch.isCurrent) {
      items.push({
        label: `Rebase onto ${branch.name}`,
        action: () => this.onRebaseBranch(branch),
      });
    }

    // Merge
    if (!branch.isCurrent) {
      items.push({
        label: `Merge into ${this.currentBranch()}`,
        action: () => this.onMergeBranch(branch),
      });
    }

    // Pull / Push (local branches)
    if (!branch.isRemote) {
      items.push({
        label: 'Pull',
        action: () => this.onPullBranch(branch),
        separator: items.length > 0,
      });
      items.push({
        label: 'Push',
        action: () => this.onPushBranch(branch),
      });
      items.push({
        label: 'Force Push',
        action: () => this.onForcePushConfirm(branch),
        cssClass: 'text-red-400',
      });
    }

    // Delete (local, non-current)
    if (!branch.isCurrent && !branch.isRemote) {
      items.push({
        label: 'Delete',
        action: () => this.onDeleteBranch(branch),
        cssClass: 'text-red-400',
        separator: true,
      });
    }

    return items;
  });

  localDisplayCount = signal(100);
  remoteDisplayCount = signal(100);

  localCount = computed(() => this.allBranches().filter(b => !b.isRemote).length);
  remoteCount = computed(() => this.allBranches().filter(b => b.isRemote).length);

  filteredBranches = computed(() => {
    const isRemote = this.activeTab() === 'remote';
    const tabFiltered = this.allBranches().filter(b => b.isRemote === isRemote);
    const searched = this.branchService.filterBranches(tabFiltered, this.searchQuery());
    if (this.searchQuery()) return searched;
    const displayCount = isRemote ? this.remoteDisplayCount() : this.localDisplayCount();
    return tabFiltered.slice(0, displayCount);
  });

  hasMore = computed(() => {
    const isRemote = this.activeTab() === 'remote';
    const total = this.allBranches().filter(b => b.isRemote === isRemote).length;
    const displayCount = isRemote ? this.remoteDisplayCount() : this.localDisplayCount();
    return total > displayCount;
  });

  constructor(
    private branchService: GitBranchCommandsService,
    private repoService: RepoService,
    private router: Router,
    private toastService: ToastService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.refreshBranches();
  }

  async refreshBranches(): Promise<void> {
    this.loading.set(true);
    try {
      const [branches, current] = await Promise.all([
        this.branchService.getBranches(),
        this.branchService.getCurrentBranch(),
      ]);
      this.allBranches.set(branches);
      this.currentBranch.set(current);
      this.localDisplayCount.set(100);
      this.remoteDisplayCount.set(100);

      // Keep selection in sync — skip during merge confirmation
      if (this.rightPanelMode() !== 'merge') {
        const prevSelected = this.selectedBranch();
        if (prevSelected) {
          const updated = branches.find(b => b.name === prevSelected.name && b.isRemote === prevSelected.isRemote);
          if (updated) {
            this.selectedBranch.set(updated);
            this.rightPanelMode.set('detail');
          } else {
            this.selectCurrentBranch(branches);
          }
        } else {
          this.selectCurrentBranch(branches);
        }
      }
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.loading.set(false);
    }
  }

  private selectCurrentBranch(branches: BranchInfo[]): void {
    const current = branches.find(b => b.isCurrent && !b.isRemote) ?? branches.find(b => b.isCurrent) ?? null;
    this.selectedBranch.set(current);
    if (current) {
      this.rightPanelMode.set('detail');
      this.activeTab.set(current.isRemote ? 'remote' : 'local');
    } else {
      this.rightPanelMode.set('empty');
    }
  }

  loadMore(): void {
    if (this.activeTab() === 'remote') {
      this.remoteDisplayCount.update(c => c + 100);
    } else {
      this.localDisplayCount.update(c => c + 100);
    }
  }

  selectBranch(branch: BranchInfo): void {
    this.selectedBranch.set(branch);
    this.rightPanelMode.set('detail');
  }

  async onCheckoutRemoteBranch(branch: BranchInfo): Promise<void> {
    try {
      await this.branchService.checkoutRemoteBranch(branch.name);
      this.repoService.notifyBranchChanged();
      this.selectedBranch.set(null);
      await this.refreshBranches();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async onSwitchBranch(branch: BranchInfo): Promise<void> {
    try {
      await this.branchService.switchBranch(branch.name);
      this.toastService.success(`Switched to ${branch.name}`);
      this.repoService.notifyBranchChanged();
      this.selectedBranch.set(null);
      await this.refreshBranches();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async onDeleteBranch(branch: BranchInfo): Promise<void> {
    try {
      await this.branchService.deleteBranch(branch.name);
      this.toastService.success(`Deleted branch ${branch.name}`);
      this.repoService.notifyBranchChanged();
      if (this.selectedBranch()?.name === branch.name) {
        this.selectedBranch.set(null);
      }
      await this.refreshBranches();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  onMergeBranch(branch: BranchInfo): void {
    this.mergingBranch.set(branch.name);
    this.rightPanelMode.set('merge');
  }

  async onMergeComplete(): Promise<void> {
    this.repoService.notifyBranchChanged();
    this.mergingBranch.set(null);
    // rightPanelMode is still 'merge' here; clear it so refreshBranches restores detail
    this.rightPanelMode.set('empty');
    await this.refreshBranches();
  }

  onMergeCancelled(): void {
    this.mergingBranch.set(null);
    if (this.selectedBranch()) {
      this.rightPanelMode.set('detail');
    } else {
      this.rightPanelMode.set('empty');
    }
  }

  onConflictDetected(): void {
    this.mergingBranch.set(null);
    this.rightPanelMode.set('empty');
    this.router.navigate(['/conflicts']);
  }

  onRenameBranch(branch: BranchInfo): void {
    this.renamingBranch.set(branch.name);
  }

  async onRenameConfirmed(newName: string): Promise<void> {
    const oldName = this.renamingBranch();
    if (!oldName) return;
    this.renamingBranch.set(null);
    try {
      await this.branchService.renameBranch(oldName, newName);
      this.toastService.success(`Renamed branch to ${newName}`);
      this.repoService.notifyBranchChanged();
      if (this.selectedBranch()?.name === oldName) {
        const prev = this.selectedBranch()!;
        this.selectedBranch.set({ name: newName, isRemote: prev.isRemote, isCurrent: prev.isCurrent });
      }
      await this.refreshBranches();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async onRebaseBranch(branch: BranchInfo): Promise<void> {
    try {
      const result = await this.branchService.rebaseBranch(branch.name);
      if (result.hasConflicts) {
        this.router.navigate(['/conflicts']);
        return;
      }
      if (!result.success) {
        this.toastService.error(result.message);
        return;
      }
      this.toastService.success(`Rebased onto ${branch.name}`);
      this.repoService.notifyBranchChanged();
      await this.refreshBranches();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    }
  }

  async onPullBranch(branch: BranchInfo): Promise<void> {
    this.operatingBranch.set(branch.name);
    this.operationType.set('pull');
    try {
      await this.branchService.pullBranch(branch.name);
      this.toastService.success(`Pulled ${branch.name}`);
      await this.branchService.fetchPrune();
      this.repoService.notifySyncChanged();
      await this.refreshBranches();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.operatingBranch.set(null);
      this.operationType.set(null);
    }
  }

  async onPushBranch(branch: BranchInfo): Promise<void> {
    this.operatingBranch.set(branch.name);
    this.operationType.set('push');
    try {
      await this.branchService.pushBranch(branch.name);
      this.toastService.success(`Pushed ${branch.name}`);
      await this.branchService.fetchPrune();
      this.repoService.notifySyncChanged();
      await this.refreshBranches();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.operatingBranch.set(null);
      this.operationType.set(null);
    }
  }

  onForcePushConfirm(branch: BranchInfo): void {
    this.forcePushTargetBranch.set(branch);
    this.forcePushConfirmVisible.set(true);
  }

  async onForcePushConfirmed(): Promise<void> {
    this.forcePushConfirmVisible.set(false);
    this.forcePushTargetBranch.set(null);
    await this.branchService.fetchPrune();
    this.repoService.notifySyncChanged();
    await this.refreshBranches();
  }

  onForcePushCancelled(): void {
    this.forcePushConfirmVisible.set(false);
    this.forcePushTargetBranch.set(null);
  }

  async onActionPerformed(): Promise<void> {
    this.repoService.notifySyncChanged();
    await this.refreshBranches();
  }

  onBranchContextMenu(branch: BranchInfo, event: { x: number; y: number }): void {
    this.contextMenuBranch.set(branch);
    this.contextMenuX.set(event.x);
    this.contextMenuY.set(event.y);
    const items = this.contextMenuItems();
    if (items.length > 0) {
      this.contextMenuVisible.set(true);
    }
  }

  async onBranchCreated(): Promise<void> {
    this.repoService.notifyBranchChanged();
    await this.refreshBranches();
  }

  async onFetchRemotes(): Promise<void> {
    this.fetchingRemotes.set(true);
    try {
      const result = await this.branchService.fetchPrune();
      if (result.success) {
        this.toastService.success('Remote branches refreshed');
      } else {
        this.toastService.error(result.message || 'Fetch failed');
      }
      await this.refreshBranches();
      this.repoService.notifySyncChanged();
    } catch (e: unknown) {
      this.toastService.error(e instanceof Error ? e.message : String(e));
    } finally {
      this.fetchingRemotes.set(false);
    }
  }
}
