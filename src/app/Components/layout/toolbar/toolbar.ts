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
import { GitBranchCommandsService, BranchInfo } from '../../../Services/git-branch-commands.service';

@Component({
  selector: 'app-toolbar',
  styles: [`
    .toolbar-btn {
      position: relative;
      overflow: hidden;
    }
    .toolbar-btn::after {
      content: '';
      position: absolute;
      inset: 0;
      background: rgba(255,255,255,0.06);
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
      from { opacity: 0; transform: translateY(-6px) scaleY(0.95); }
      to   { opacity: 1; transform: translateY(0) scaleY(1); }
    }
    .branch-item {
      position: relative;
      transition: background 0.1s ease;
    }
    .branch-item::before {
      content: '';
      position: absolute;
      left: 0; top: 4px; bottom: 4px;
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
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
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
      height: 20px;
      background: var(--color-border, rgba(255,255,255,0.08));
    }
  `],
  template: `
    <header class="flex items-center h-11 px-3 bg-bg-secondary border-b border-border gap-2 relative z-50">

      <!-- App wordmark -->
      <div class="flex items-center gap-1.5 mr-1 select-none">
        <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 16 16" fill="none">
          <circle cx="4" cy="4" r="2" fill="currentColor" opacity="0.9"/>
          <circle cx="4" cy="12" r="2" fill="currentColor" opacity="0.9"/>
          <circle cx="12" cy="8" r="2" fill="currentColor" opacity="0.9"/>
          <line x1="4" y1="6" x2="4" y2="10" stroke="currentColor" stroke-width="1.5" opacity="0.6"/>
          <line x1="5.7" y1="5.1" x2="10.3" y2="7" stroke="currentColor" stroke-width="1.5" opacity="0.6"/>
          <line x1="5.7" y1="10.9" x2="10.3" y2="9" stroke="currentColor" stroke-width="1.5" opacity="0.6"/>
        </svg>
        <span class="text-xs font-bold tracking-widest text-text-primary uppercase font-mono">RJGit</span>
      </div>

      <div class="separator"></div>

      @if (currentRepo()) {
        <!-- Repo name chip -->
        <button
          (click)="goToRepositories()"
          class="toolbar-btn flex items-center gap-1.5 px-2.5 py-1 rounded text-xs text-text-secondary hover:text-text-primary transition-colors"
          title="Switch repository"
        >
          <svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
          </svg>
          <span class="max-w-32 truncate font-medium">{{ currentRepo()!.name }}</span>
        </button>

        <!-- Branch dropdown trigger -->
        <div class="relative" #branchDropdownRef>
          <button
            (click)="toggleBranchDropdown()"
            class="toolbar-btn flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-bg-tertiary border border-border text-xs font-medium text-text-primary hover:border-accent transition-colors min-w-0"
            [class.border-accent]="branchDropdownOpen()"
            title="Switch branch"
          >
            <!-- branch icon -->
            <svg class="w-3.5 h-3.5 text-accent shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
            </svg>
            <span class="font-mono max-w-36 truncate">{{ currentBranch() || '…' }}</span>
            @if (switchingBranch()) {
              <svg class="w-3 h-3 spin text-accent shrink-0" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            } @else {
              <svg class="chevron-icon w-3 h-3 text-text-secondary shrink-0" [class.open]="branchDropdownOpen()" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            }
          </button>

          <!-- Branch dropdown panel -->
          @if (branchDropdownOpen()) {
            <div class="branch-dropdown absolute top-full left-0 mt-1.5 w-64 rounded-lg bg-bg-secondary border border-border shadow-2xl overflow-hidden">
              <!-- Search -->
              <div class="p-2 border-b border-border">
                <div class="flex items-center gap-2 px-2.5 py-1.5 rounded bg-bg-tertiary border border-border">
                  <svg class="w-3.5 h-3.5 text-text-secondary shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                  </svg>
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
                    <svg class="w-4 h-4 spin text-accent" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                    </svg>
                  </div>
                } @else if (filteredBranches().length === 0) {
                  <p class="text-xs text-text-secondary text-center py-5">No branches found</p>
                } @else {
                  <!-- Local branches -->
                  @if (localBranches().length > 0) {
                    <div class="px-3 pt-1.5 pb-1">
                      <span class="text-[10px] font-semibold uppercase tracking-widest text-text-secondary/50">Local</span>
                    </div>
                    @for (branch of localBranches(); track branch.name) {
                      <button
                        (click)="selectBranch(branch)"
                        class="branch-item w-full flex items-center gap-2.5 pl-4 pr-3 py-2 text-left hover:bg-bg-hover"
                        [class.is-current]="branch.isCurrent"
                      >
                        <svg class="w-3.5 h-3.5 shrink-0" [class]="branch.isCurrent ? 'text-accent' : 'text-text-secondary/50'" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                        </svg>
                        <span class="text-xs font-mono truncate flex-1" [class]="branch.isCurrent ? 'text-accent font-semibold' : 'text-text-primary'">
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
                      <span class="text-[10px] font-semibold uppercase tracking-widest text-text-secondary/50">Remote</span>
                    </div>
                    @for (branch of remoteBranches(); track branch.name) {
                      <button
                        (click)="selectBranch(branch)"
                        class="branch-item w-full flex items-center gap-2.5 pl-4 pr-3 py-2 text-left hover:bg-bg-hover"
                      >
                        <svg class="w-3.5 h-3.5 text-text-secondary/40 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0 1 12 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 0 1 3 12c0-1.605.42-3.113 1.157-4.418" />
                        </svg>
                        <span class="text-xs font-mono truncate flex-1 text-text-secondary">{{ branch.name }}</span>
                      </button>
                    }
                  }
                }
              </div>
            </div>
          }
        </div>

        <!-- Spacer -->
        <div class="flex-1"></div>

        <!-- Pull action -->
        <button
          class="toolbar-btn flex items-center gap-1.5 px-3 py-1 rounded-md bg-bg-tertiary border border-border text-xs font-medium text-text-primary hover:border-accent/60 hover:text-text-primary transition-colors"
          [class.action-loading]="pullingBranch()"
          (click)="onPull()"
          title="Pull from remote"
        >
          @if (pullingBranch()) {
            <svg class="w-3.5 h-3.5 spin text-accent" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          } @else {
            <svg class="w-3.5 h-3.5 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
            </svg>
          }
          Pull
        </button>

        <!-- Push action -->
        <button
          class="toolbar-btn flex items-center gap-1.5 px-3 py-1 rounded-md bg-bg-tertiary border border-border text-xs font-medium text-text-primary hover:border-accent/60 hover:text-text-primary transition-colors"
          [class.action-loading]="pushingBranch()"
          (click)="onPush()"
          title="Push to remote"
        >
          @if (pushingBranch()) {
            <svg class="w-3.5 h-3.5 spin text-accent" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
          } @else {
            <svg class="w-3.5 h-3.5 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
          }
          Push
        </button>

      } @else {
        <!-- No repo: just spacer + hint -->
        <div class="flex-1"></div>
        <span class="text-xs text-text-secondary/40 select-none">No repository open</span>
      }
    </header>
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

  filteredBranches = computed(() => {
    const q = this.branchSearch().toLowerCase();
    return q
      ? this.branches().filter(b => b.name.toLowerCase().includes(q))
      : this.branches();
  });

  localBranches = computed(() => this.filteredBranches().filter(b => !b.isRemote));
  remoteBranches = computed(() => this.filteredBranches().filter(b => b.isRemote));

  constructor(
    private repoService: RepoService,
    private branchService: GitBranchCommandsService,
    private router: Router,
    private elRef: ElementRef,
  ) {
    this.currentRepo = this.repoService.currentRepo;

    effect(() => {
      const repo = this.currentRepo();
      this.repoService.branchVersion();
      if (repo) {
        this.loadCurrentBranch();
      } else {
        this.currentBranch.set('');
        this.branchDropdownOpen.set(false);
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
      this.repoService.branchVersion.update(v => v + 1);
    } catch {
      // silently ignore – branch already handled in branches view
    } finally {
      this.switchingBranch.set(false);
    }
  }

  onBranchSearch(event: Event): void {
    this.branchSearch.set((event.target as HTMLInputElement).value);
  }

  onPull(): void {
    // Pull is a UI affordance — wired up here for future IPC integration
    this.pullingBranch.set(true);
    setTimeout(() => this.pullingBranch.set(false), 1500);
  }

  onPush(): void {
    // Push is a UI affordance — wired up here for future IPC integration
    this.pushingBranch.set(true);
    setTimeout(() => this.pushingBranch.set(false), 1500);
  }

  goToRepositories(): void {
    this.router.navigate(['/repositories']);
  }
}
