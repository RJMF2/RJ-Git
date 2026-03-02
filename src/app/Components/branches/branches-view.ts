import { Component, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BranchItemComponent } from './branch-item/branch-item';
import { BranchCreateFormComponent } from './branch-create-form/branch-create-form';
import { BranchDetailComponent } from './branch-detail/branch-detail';
import { MergeConfirmComponent } from './merge-confirm/merge-confirm';
import { ContextMenuComponent, ContextMenuItem } from '../shared/context-menu/context-menu';
import { GitBranchCommandsService, BranchInfo } from '../../Services/git-branch-commands.service';
import { RepoService } from '../../Services/repo.service';

type RightPanelMode = 'empty' | 'detail' | 'merge';
type TabMode = 'local' | 'remote';

@Component({
  selector: 'app-branches-view',
  imports: [FormsModule, BranchItemComponent, BranchCreateFormComponent, BranchDetailComponent, MergeConfirmComponent, ContextMenuComponent],
  template: `
    <div class="flex h-full">
      <!-- Left panel -->
      <div class="flex flex-col w-80 min-w-[280px] border-r border-border bg-bg-secondary overflow-hidden">

        <!-- Search -->
        <div class="px-3 pt-3 pb-2">
          <div class="relative">
            <svg class="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search branches..."
              class="w-full pl-8 pr-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm text-text-primary placeholder:text-text-secondary/50 focus:outline-none focus:border-accent" />
          </div>
        </div>

        <!-- Tab toggle -->
        <div class="flex px-3 pb-2 gap-1">
          <button
            (click)="activeTab.set('local')"
            class="flex-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
            [class]="activeTab() === 'local' ? 'bg-bg-hover text-text-primary' : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary'">
            Local ({{ localCount() }})
          </button>
          <button
            (click)="activeTab.set('remote')"
            class="flex-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
            [class]="activeTab() === 'remote' ? 'bg-bg-hover text-text-primary' : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary'">
            Remote ({{ remoteCount() }})
          </button>
        </div>

        <!-- Create form (local tab only) -->
        @if (activeTab() === 'local') {
          <app-branch-create-form (branchCreated)="onBranchCreated()" />
        }

        <!-- Branch list -->
        <div class="flex-1 overflow-auto px-2 py-1">
          @if (loading()) {
            <div class="flex items-center justify-center h-32">
              <svg class="w-5 h-5 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
            </div>
          } @else if (filteredBranches().length === 0) {
            <div class="flex items-center justify-center h-32 text-sm text-text-secondary">
              @if (searchQuery) {
                No branches match "{{ searchQuery }}"
              } @else {
                No {{ activeTab() }} branches found
              }
            </div>
          } @else {
            @for (branch of filteredBranches(); track branch.name) {
              <app-branch-item
                [branch]="branch"
                [selected]="selectedBranch()?.name === branch.name"
                (selectClick)="selectBranch(branch)"
                (switchClick)="onSwitchBranch(branch)"
                (deleteClick)="onDeleteBranch(branch)"
                (mergeClick)="onMergeBranch(branch)"
                (contextMenu)="onBranchContextMenu(branch, $event)" />
            }
          }
        </div>

        <!-- Error -->
        @if (error()) {
          <div class="mx-3 mb-2 px-3 py-2 rounded-md bg-red-500/10 border border-red-500/20 text-xs text-red-400">
            {{ error() }}
          </div>
        }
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
                (mergeClick)="onMergeBranch(selectedBranch()!)" />
            }
          }
          @case ('merge') {
            @if (mergingBranch()) {
              <app-merge-confirm
                [sourceBranch]="mergingBranch()!"
                [targetBranch]="currentBranch()"
                (confirmed)="onMergeComplete()"
                (cancelled)="onMergeCancelled()" />
            }
          }
          @default {
            <div class="flex items-center justify-center h-full">
              <div class="text-center">
                <svg class="w-16 h-16 mx-auto text-text-secondary/30 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                </svg>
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
    </div>
  `,
})
export class BranchesViewComponent implements OnInit {
  allBranches = signal<BranchInfo[]>([]);
  searchQuery = '';
  activeTab = signal<TabMode>('local');
  selectedBranch = signal<BranchInfo | null>(null);
  currentBranch = signal('');
  loading = signal(false);
  error = signal('');
  rightPanelMode = signal<RightPanelMode>('empty');
  mergingBranch = signal<string | null>(null);

  contextMenuVisible = signal(false);
  contextMenuX = signal(0);
  contextMenuY = signal(0);
  contextMenuBranch = signal<BranchInfo | null>(null);

  contextMenuItems = computed<ContextMenuItem[]>(() => {
    const branch = this.contextMenuBranch();
    if (!branch) return [];
    const items: ContextMenuItem[] = [];

    if (!branch.isCurrent && !branch.isRemote) {
      items.push({
        label: 'Switch',
        action: () => this.onSwitchBranch(branch),
      });
    }

    if (!branch.isCurrent) {
      items.push({
        label: `Merge into ${this.currentBranch()}`,
        action: () => this.onMergeBranch(branch),
      });
    }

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

  localCount = computed(() => this.allBranches().filter(b => !b.isRemote).length);
  remoteCount = computed(() => this.allBranches().filter(b => b.isRemote).length);

  filteredBranches = computed(() => {
    const isRemote = this.activeTab() === 'remote';
    const tabFiltered = this.allBranches().filter(b => b.isRemote === isRemote);
    return this.branchService.filterBranches(tabFiltered, this.searchQuery);
  });

  constructor(
    private branchService: GitBranchCommandsService,
    private repoService: RepoService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.refreshBranches();
  }

  async refreshBranches(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [branches, current] = await Promise.all([
        this.branchService.getBranches(),
        this.branchService.getCurrentBranch(),
      ]);
      this.allBranches.set(branches);
      this.currentBranch.set(current);
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : String(e));
    } finally {
      this.loading.set(false);
    }
  }

  selectBranch(branch: BranchInfo): void {
    this.selectedBranch.set(branch);
    this.rightPanelMode.set('detail');
  }

  async onSwitchBranch(branch: BranchInfo): Promise<void> {
    this.error.set('');
    try {
      await this.branchService.switchBranch(branch.name);
      this.repoService.notifyBranchChanged();
      await this.refreshBranches();
      this.selectedBranch.set(null);
      this.rightPanelMode.set('empty');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : String(e));
    }
  }

  async onDeleteBranch(branch: BranchInfo): Promise<void> {
    this.error.set('');
    try {
      await this.branchService.deleteBranch(branch.name);
      this.repoService.notifyBranchChanged();
      await this.refreshBranches();
      if (this.selectedBranch()?.name === branch.name) {
        this.selectedBranch.set(null);
        this.rightPanelMode.set('empty');
      }
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : String(e));
    }
  }

  onMergeBranch(branch: BranchInfo): void {
    this.mergingBranch.set(branch.name);
    this.rightPanelMode.set('merge');
  }

  async onMergeComplete(): Promise<void> {
    this.repoService.notifyBranchChanged();
    await this.refreshBranches();
    this.mergingBranch.set(null);
    this.rightPanelMode.set('empty');
  }

  onMergeCancelled(): void {
    this.mergingBranch.set(null);
    if (this.selectedBranch()) {
      this.rightPanelMode.set('detail');
    } else {
      this.rightPanelMode.set('empty');
    }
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
}
