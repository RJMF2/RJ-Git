import { Component, OnInit, signal } from '@angular/core';
import { RepoInfo, RepoService } from '../../Services/repo.service';
import { SvgIconComponent } from '../shared/svg-icon/svg-icon';

@Component({
  selector: 'app-repositories-view',
  imports: [SvgIconComponent],
  template: `
    <div class="flex flex-col h-full bg-bg-primary">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-5 border-b border-border">
        <h1 class="text-base font-semibold text-text-primary">Repositories</h1>
        <button
          (click)="openFolder()"
          class="flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-all"
        >
          <app-svg-icon name="plus" class="w-4 h-4" />
          Open Repository
        </button>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto p-5">
        @if (loading()) {
          <div class="flex items-center justify-center h-32">
            <app-svg-icon name="spinner" class="w-6 h-6 animate-spin text-accent" />
          </div>
        } @else if (recentRepos().length === 0) {
          <!-- Empty state -->
          <div class="flex flex-col items-center justify-center h-full min-h-64 text-center">
            <app-svg-icon name="folder" class="w-16 h-16 mx-auto text-text-secondary/30 mb-4 drop-shadow-[0_0_8px_rgba(168,85,247,0.2)]" />
            <h2 class="text-base font-semibold text-text-primary mb-1">No repositories yet</h2>
            <p class="text-sm text-text-secondary mb-4">Open a folder to get started</p>
            <button
              (click)="openFolder()"
              class="flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium bg-bg-tertiary border border-border text-text-primary hover:bg-bg-hover transition-colors"
            >
              <app-svg-icon name="folder-open" class="w-4 h-4" />
              Browse for folder
            </button>
          </div>
        } @else {
          <!-- Recent repos list -->
          <div class="mb-3">
            <h2 class="text-xs font-semibold text-text-secondary uppercase tracking-wider px-2 mb-2">Recent Repositories</h2>
            <div class="flex flex-col gap-3">
              @for (repo of recentRepos(); track repo.path) {
                <div
                  class="group flex items-center gap-3 px-4 py-3.5 rounded-lg bg-bg-secondary border border-border neon-hover cursor-pointer"
                  (click)="openRepo(repo)"
                >
                  <!-- Repo icon -->
                  <div class="flex-shrink-0 w-9 h-9 rounded-md bg-bg-tertiary border border-border flex items-center justify-center">
                    <app-svg-icon name="folder" class="w-4 h-4 text-accent" />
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
                    <app-svg-icon name="close" class="w-4 h-4" />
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
