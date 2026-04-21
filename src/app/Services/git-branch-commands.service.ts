import { Injectable } from '@angular/core';
import { DiffLineData } from '../Components/shared/diff-viewer';
import { ConflictOperationResult } from '../Models/conflict.models';

export interface BranchInfo {
  name: string;
  isRemote: boolean;
  isCurrent: boolean;
}

export interface CommitInfo {
  hash: string;
  shortHash: string;
  author: string;
  email: string;
  date: string;
  subject: string;
}

export interface CommitFileInfo {
  status: string;
  path: string;
  name: string;
}

@Injectable({
  providedIn: 'root',
})
export class GitBranchCommandsService {
  async getBranches(): Promise<BranchInfo[]> {
    const [raw, currentBranch] = await Promise.all([
      window.api.gitBranch() as Promise<string>,
      this.getCurrentBranch(),
    ]);

    const branches: BranchInfo[] = [];

    for (const line of raw.split('\n')) {
      const refname = line.trim();
      if (!refname) continue;

      if (refname.startsWith('refs/heads/')) {
        const name = refname.slice('refs/heads/'.length);
        branches.push({ name, isRemote: false, isCurrent: name === currentBranch });
      } else if (refname.startsWith('refs/remotes/')) {
        const name = refname.slice('refs/remotes/'.length);
        if (name.endsWith('/HEAD')) continue;
        branches.push({ name, isRemote: true, isCurrent: false });
      }
    }

    return branches;
  }

  async getCurrentBranch(): Promise<string> {
    return (await window.api.gitGetCurrentBranch()).trim();
  }

  async createBranch(name: string): Promise<void> {
    await window.api.gitBranchCreate(name);
  }

  async deleteBranch(name: string): Promise<void> {
    await window.api.gitBranchDelete(name);
  }

  async switchBranch(name: string): Promise<void> {
    await window.api.gitBranchSwitch(name);
  }

  async checkoutRemoteBranch(name: string): Promise<void> {
    await window.api.gitBranchCheckoutRemote(name);
  }

  async renameBranch(oldName: string, newName: string): Promise<void> {
    await window.api.gitBranchRename(oldName, newName);
  }

  async rebaseBranch(branch: string): Promise<ConflictOperationResult> {
    return await window.api.gitRebase(branch);
  }

  async pullBranch(branch: string): Promise<ConflictOperationResult> {
    return await window.api.gitPull(branch);
  }

  async pushBranch(branch: string): Promise<{ success: boolean; message: string }> {
    return await window.api.gitPush(branch);
  }

  async forcePushBranch(branch: string): Promise<{ success: boolean; message: string }> {
    return await window.api.gitForcePush(branch);
  }

  async mergeBranch(name: string): Promise<ConflictOperationResult> {
    return await window.api.gitMerge(name);
  }

  async cherryPick(hash: string): Promise<ConflictOperationResult> {
    return await window.api.gitCherryPick(hash);
  }

  async revertCommit(hash: string): Promise<ConflictOperationResult> {
    return await window.api.gitRevert(hash);
  }

  async resetToCommit(hash: string, mode: 'soft' | 'mixed' | 'hard'): Promise<string> {
    return await window.api.gitResetToCommit(hash, mode);
  }

  async checkoutRevision(hash: string): Promise<string> {
    return await window.api.gitCheckoutRevision(hash);
  }

  async getLog(branch: string, skip = 0): Promise<CommitInfo[]> {
    const raw: string = await window.api.gitLog(branch, skip);
    if (!raw) return [];
    return raw.split('\n').filter(l => l.trim()).map(line => {
      const [hash, shortHash, author, email, date, subject] = line.split('\x1f');
      return { hash, shortHash, author, email, date, subject };
    });
  }

  async getCommitFiles(hash: string): Promise<CommitFileInfo[]> {
    const raw: string = await window.api.gitShowFiles(hash);
    if (!raw) return [];
    const seen = new Set<string>();
    const files: CommitFileInfo[] = [];
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      const [status, filePath] = line.split('\t');
      if (!filePath || seen.has(filePath)) continue;
      seen.add(filePath);
      files.push({ status, path: filePath, name: filePath.split('/').pop() ?? filePath });
    }
    return files;
  }

  async getCommitFileDiff(hash: string, filePath: string): Promise<DiffLineData[]> {
    const raw: string = await window.api.gitShowFileDiff(hash, filePath);
    return this.parseDiff(raw);
  }

  private parseDiff(raw: string): DiffLineData[] {
    if (!raw) return [];
    const lines: DiffLineData[] = [];
    let oldLine = 0;
    let newLine = 0;
    for (const line of raw.split('\n')) {
      if (
        line.startsWith('diff --git') ||
        line.startsWith('index ') ||
        line.startsWith('--- ') ||
        line.startsWith('+++ ') ||
        line.startsWith('new file') ||
        line.startsWith('deleted file') ||
        line.startsWith('Binary files') ||
        line.startsWith('similarity index') ||
        line.startsWith('rename ')
      ) continue;
      if (line.startsWith('@@')) {
        const match = line.match(/@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
        if (match) {
          oldLine = parseInt(match[1]) - 1;
          newLine = parseInt(match[2]) - 1;
        }
        lines.push({ type: 'header', content: line });
        continue;
      }
      if (line.startsWith('+')) {
        newLine++;
        lines.push({ type: 'add', lineNumNew: newLine, content: line.slice(1) });
      } else if (line.startsWith('-')) {
        oldLine++;
        lines.push({ type: 'remove', lineNumOld: oldLine, content: line.slice(1) });
      } else {
        oldLine++;
        newLine++;
        lines.push({ type: 'context', lineNumOld: oldLine, lineNumNew: newLine, content: line.slice(1) });
      }
    }
    return lines;
  }

  async getSyncStatus(): Promise<{ ahead: number; behind: number }> {
    return window.api.gitSyncStatus();
  }

  async fetchPrune(): Promise<{ success: boolean; message: string }> {
    return await window.api.gitFetchPrune();
  }

  filterBranches(branches: BranchInfo[], query: string): BranchInfo[] {
    if (!query) return branches;
    const lower = query.toLowerCase();
    return branches.filter(b => b.name.toLowerCase().includes(lower));
  }
}
