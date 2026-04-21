import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';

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

  notifyBranchChanged(): void {
    this.branchVersion.update(v => v + 1);
  }

  notifySyncChanged(): void {
    this.syncVersion.update(v => v + 1);
  }

  constructor(private router: Router) {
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
