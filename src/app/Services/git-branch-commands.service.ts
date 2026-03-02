import { Injectable } from '@angular/core';
import { DiffLineData } from '../Components/shared/diff-viewer';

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
      const name = line.trim();
      if (!name || name.includes('->')) continue;

      const isRemote = name.startsWith('origin/');
      branches.push({
        name,
        isRemote,
        isCurrent: !isRemote && name === currentBranch,
      });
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

  async mergeBranch(name: string): Promise<string> {
    return await window.api.gitMerge(name);
  }

  async getLog(branch: string): Promise<CommitInfo[]> {
    const raw: string = await window.api.gitLog(branch);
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

  filterBranches(branches: BranchInfo[], query: string): BranchInfo[] {
    if (!query) return branches;
    const lower = query.toLowerCase();
    return branches.filter(b => b.name.toLowerCase().includes(lower));
  }
}
