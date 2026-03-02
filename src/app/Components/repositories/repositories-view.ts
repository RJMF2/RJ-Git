import { Component, OnInit, signal } from '@angular/core';
import { RepoInfo, RepoService } from '../../Services/repo.service';

@Component({
  selector: 'app-repositories-view',
  template: `
    <div class="flex flex-col h-full bg-bg-primary">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-border">
        <h1 class="text-base font-semibold text-text-primary">Repositories</h1>
        <button
          (click)="openFolder()"
          class="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-opacity"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Open Repository
        </button>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto p-4">
        @if (loading()) {
          <div class="flex items-center justify-center h-32">
            <svg class="w-6 h-6 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
          </div>
        } @else if (recentRepos().length === 0) {
          <!-- Empty state -->
          <div class="flex flex-col items-center justify-center h-full min-h-64 text-center">
            <svg class="w-16 h-16 mx-auto text-text-secondary/30 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1">
              <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
            </svg>
            <h2 class="text-base font-semibold text-text-primary mb-1">No repositories yet</h2>
            <p class="text-sm text-text-secondary mb-4">Open a folder to get started</p>
            <button
              (click)="openFolder()"
              class="flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-bg-tertiary border border-border text-text-primary hover:bg-bg-hover transition-colors"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 0 0-1.883 2.542l.857 6a2.25 2.25 0 0 0 2.227 1.932H19.05a2.25 2.25 0 0 0 2.227-1.932l.857-6a2.25 2.25 0 0 0-1.883-2.542m-16.5 0V6A2.25 2.25 0 0 1 6 3.75h3.879a1.5 1.5 0 0 1 1.06.44l2.122 2.12a1.5 1.5 0 0 0 1.06.44H18A2.25 2.25 0 0 1 20.25 9v.776" />
              </svg>
              Browse for folder
            </button>
          </div>
        } @else {
          <!-- Recent repos list -->
          <div class="mb-3">
            <h2 class="text-xs font-semibold text-text-secondary uppercase tracking-wider px-2 mb-2">Recent Repositories</h2>
            <div class="flex flex-col gap-1">
              @for (repo of recentRepos(); track repo.path) {
                <div
                  class="group flex items-center gap-3 px-3 py-3 rounded-lg bg-bg-secondary border border-border hover:border-accent/50 cursor-pointer transition-all"
                  (click)="openRepo(repo)"
                >
                  <!-- Repo icon -->
                  <div class="flex-shrink-0 w-9 h-9 rounded-md bg-bg-tertiary border border-border flex items-center justify-center">
                    <svg class="w-4 h-4 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
                    </svg>
                  </div>

                  <!-- Repo info -->
                  <div class="flex-1 min-w-0">
                    <div class="text-sm font-medium text-text-primary truncate">{{ repo.name }}</div>
                    <div class="text-xs text-text-secondary truncate mt-0.5">{{ repo.path }}</div>
                    @if (repo.lastOpened) {
                      <div class="text-xs text-text-secondary/60 mt-0.5">{{ formatDate(repo.lastOpened) }}</div>
                    }
                  </div>

                  <!-- Remove button -->
                  <button
                    class="flex-shrink-0 opacity-0 group-hover:opacity-100 p-1 rounded text-text-secondary hover:text-red-400 hover:bg-bg-tertiary transition-all"
                    (click)="removeRepo($event, repo.path)"
                    title="Remove from list"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              }
            </div>
          </div>
        }

        @if (errorMessage()) {
          <div class="mt-3 px-3 py-2 rounded-md bg-red-500/10 border border-red-500/20 text-sm text-red-400">
            {{ errorMessage() }}
          </div>
        }
      </div>
    </div>
  `,
})
export class RepositoriesViewComponent implements OnInit {
  recentRepos = signal<RepoInfo[]>([]);
  loading = signal(true);
  errorMessage = signal('');

  constructor(private repoService: RepoService) {}

  async ngOnInit(): Promise<void> {
    await this.loadRecentRepos();
  }

  private async loadRecentRepos(): Promise<void> {
    this.loading.set(true);
    try {
      const repos = await this.repoService.getRecentRepos();
      this.recentRepos.set(repos);
    } finally {
      this.loading.set(false);
    }
  }

  async openFolder(): Promise<void> {
    this.errorMessage.set('');
    await this.repoService.openFolder();
    await this.loadRecentRepos();
  }

  async openRepo(repo: RepoInfo): Promise<void> {
    this.errorMessage.set('');
    const success = await this.repoService.openRepo(repo.path);
    if (!success) {
      this.errorMessage.set(`Could not open "${repo.name}". The folder may have moved or is not a git repository.`);
      await this.loadRecentRepos();
    }
  }

  async removeRepo(event: MouseEvent, repoPath: string): Promise<void> {
    event.stopPropagation();
    const updated = await this.repoService.removeRecentRepo(repoPath);
    this.recentRepos.set(updated);
  }

  formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return date.toLocaleDateString();
  }
}
