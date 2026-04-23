import { Injectable, signal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastService } from './toast.service';

export interface RepoInfo {
  path: string;
  name: string;
  lastOpened?: number;
}

@Injectable({
  providedIn: 'root',
})
export class RepoService {
  currentRepo = signal<RepoInfo | null>(null);
  branchVersion = signal(0);
  syncVersion = signal(0);
  
  private router = inject(Router);
  private toastService = inject(ToastService);

  notifyBranchChanged(): void {
    this.branchVersion.update(v => v + 1);
  }

  notifySyncChanged(): void {
    this.syncVersion.update(v => v + 1);
  }

  constructor() {
    this.restoreCurrent();
  }

  private async restoreCurrent(): Promise<void> {
    try {
      const repo = await window.api.getCurrentRepo();
      if (repo) {
        this.currentRepo.set(repo);
        this.router.navigate(['/changes']);
      }
    } catch {
      // ignore
    }
  }

  async openFolder(): Promise<void> {
    const folderPath: string | null = await window.api.openFolder();
    if (!folderPath) return;
    await this.openRepo(folderPath);
  }

  async openRepo(repoPath: string): Promise<boolean> {
    const result = await window.api.openRepo(repoPath);
    if (result.success) {
      this.currentRepo.set({ path: result.path, name: result.name });
      this.router.navigate(['/changes']);
      return true;
    } else if (result.error === 'SAFE_DIRECTORY_ERROR') {
      this.toastService.error('Git security: This directory is owned by another user.', {
        label: 'Fix It',
        callback: async () => {
          const fixResult = await window.api.addSafeDirectory(repoPath);
          if (fixResult.success) {
            this.toastService.success('Directory added to safe list.');
            await this.openRepo(repoPath);
          } else {
            this.toastService.error('Failed to fix: ' + fixResult.error);
          }
        }
      });
    } else {
      this.toastService.error(result.error || 'Failed to open repository');
    }
    return false;
  }

  async getRecentRepos(): Promise<RepoInfo[]> {
    return window.api.getRecentRepos();
  }

  async removeRecentRepo(repoPath: string): Promise<RepoInfo[]> {
    return window.api.removeRecentRepo(repoPath);
  }
}
