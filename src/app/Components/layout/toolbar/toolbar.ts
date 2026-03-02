import { Component, OnInit, signal, effect } from '@angular/core';
import { Router } from '@angular/router';
import { RepoService } from '../../../Services/repo.service';

@Component({
  selector: 'app-toolbar',
  template: `
    <header class="flex items-center h-12 px-4 bg-bg-secondary border-b border-border gap-3">
      <!-- App name -->
      <span class="text-sm font-semibold text-text-primary mr-2">RJGit</span>

      @if (currentRepo()) {
        <!-- Branch selector -->
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm cursor-pointer hover:border-accent transition-colors">
          <svg class="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
          </svg>
          <span class="text-text-primary">{{ currentBranch() || '...' }}</span>
          <svg class="w-3 h-3 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </div>

        <!-- Repo selector -->
        <div
          class="flex items-center gap-2 px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm cursor-pointer hover:border-accent transition-colors"
          (click)="goToRepositories()"
        >
          <svg class="w-4 h-4 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
          </svg>
          <span class="text-text-primary max-w-40 truncate">{{ currentRepo()!.name }}</span>
          <svg class="w-3 h-3 text-text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
          </svg>
        </div>
      } @else {
        <!-- No repo open -->
        <button
          (click)="goToRepositories()"
          class="flex items-center gap-2 px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm text-text-secondary hover:border-accent hover:text-text-primary transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
          </svg>
          Open Repository
        </button>
      }

      <!-- Spacer -->
      <div class="flex-1"></div>

      @if (currentRepo()) {
        <!-- Action buttons -->
        <button class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium text-white accent-gradient hover:opacity-90 transition-opacity">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
          Commit
        </button>

        <button class="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm text-text-primary hover:bg-bg-hover transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
          </svg>
          Pull
        </button>

        <button class="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-bg-tertiary border border-border text-sm text-text-primary hover:bg-bg-hover transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Push
        </button>
      }
    </header>
  `,
})
export class ToolbarComponent implements OnInit {
  currentRepo;
  currentBranch = signal<string>('');

  constructor(
    private repoService: RepoService,
    private router: Router,
  ) {
    this.currentRepo = this.repoService.currentRepo;

    effect(() => {
      const repo = this.currentRepo();
      this.repoService.branchVersion(); // re-run when branches change
      if (repo) {
        this.loadCurrentBranch();
      } else {
        this.currentBranch.set('');
      }
    });
  }

  ngOnInit(): void {}

  private async loadCurrentBranch(): Promise<void> {
    try {
      const branch = await window.api.gitGetCurrentBranch();
      this.currentBranch.set(branch);
    } catch {
      this.currentBranch.set('unknown');
    }
  }

  goToRepositories(): void {
    this.router.navigate(['/repositories']);
  }
}
