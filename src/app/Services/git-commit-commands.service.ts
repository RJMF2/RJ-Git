import { Injectable } from '@angular/core';
import { FileEntry } from '../Components/changes/file-item/file-item';
import { DiffLineData } from '../Components/shared/diff-viewer';

export interface StashEntry {
  ref: string;
  index: number;
  message: string;
  date: string;
}

@Injectable({
  providedIn: 'root',
})
export class GitCommitCommandsService {
  async getStatus(): Promise<{ staged: FileEntry[]; unstaged: FileEntry[] }> {
    const raw: string = await window.api.gitStatus();
    return this.parseStatus(raw);
  }

  async stageFiles(files: string[]): Promise<void> {
    if (files.length === 0) return;
    await window.api.gitAdd(files);
  }

  async unstageFiles(files: string[]): Promise<void> {
    if (files.length === 0) return;
    await window.api.gitReset(files);
  }

  async commit(message: string): Promise<void> {
    await window.api.gitCommit(message);
  }

  async stash(message?: string): Promise<void> {
    await window.api.gitStash(message);
  }

  async stashList(): Promise<StashEntry[]> {
    const raw: string = await window.api.gitStashList();
    if (!raw) return [];
    return raw.split('\n').filter(l => l.trim()).map(line => {
      const [ref, message, date] = line.split('\x1f');
      const indexMatch = ref?.match(/stash@\{(\d+)\}/);
      return {
        ref: ref ?? '',
        index: indexMatch ? parseInt(indexMatch[1]) : 0,
        message: message ?? '',
        date: date ?? '',
      };
    });
  }

  async stashPop(): Promise<void> {
    await window.api.gitPop();
  }

  async stashApply(ref: string): Promise<void> {
    await window.api.gitApply(ref);
  }

  async stashDrop(ref: string): Promise<void> {
    await window.api.gitDrop(ref);
  }

  async stashShowFiles(ref: string): Promise<{ status: string; path: string; name: string }[]> {
    const raw: string = await window.api.gitStashShowFiles(ref);
    if (!raw) return [];
    const files: { status: string; path: string; name: string }[] = [];
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      const [status, filePath] = line.split('\t');
      if (!filePath) continue;
      files.push({ status, path: filePath, name: filePath.split('/').pop() ?? filePath });
    }
    return files;
  }

  filterStashes(stashes: StashEntry[], query: string): StashEntry[] {
    if (!query) return stashes;
    const lower = query.toLowerCase();
    return stashes.filter(s =>
      s.ref.toLowerCase().includes(lower) ||
      s.message.toLowerCase().includes(lower)
    );
  }

  async stashFileDiff(ref: string, filePath: string): Promise<DiffLineData[]> {
    const raw: string = await window.api.gitStashFileDiff(ref, filePath);
    return this.parseDiff(raw);
  }

  async getDiff(file: string, staged: boolean): Promise<DiffLineData[]> {
    const raw: string = staged
      ? await window.api.gitDiffStaged([file])
      : await window.api.gitDiff([file]);
    return this.parseDiff(raw);
  }

  private parseStatus(raw: string): { staged: FileEntry[]; unstaged: FileEntry[] } {
    const staged: FileEntry[] = [];
    const unstaged: FileEntry[] = [];

    if (!raw) return { staged, unstaged };

    for (const line of raw.split('\n')) {
      if (line.length < 3) continue;

      const x = line[0]; // staged status char
      const y = line[1]; // unstaged status char
      const filePart = line.slice(3);
      // Renames have format: "old -> new"
      const filePath = filePart.includes(' -> ') ? filePart.split(' -> ')[1] : filePart;
      // Strip trailing slash (untracked directories) before extracting name
      const cleanPath = filePath.endsWith('/') ? filePath.slice(0, -1) : filePath;
      const name = cleanPath.split('/').pop() ?? cleanPath;

      if (x !== ' ' && x !== '?') {
        staged.push({ name, path: filePath, status: this.mapStatus(x), checked: true });
      }

      if (y !== ' ') {
        // y='?' means untracked (new file not in index)
        unstaged.push({ name, path: filePath, status: this.mapStatus(y), checked: false });
      }
    }

    return { staged, unstaged };
  }

  private mapStatus(code: string): FileEntry['status'] {
    switch (code) {
      case 'M': return 'M';
      case 'A': case '?': return 'A';
      case 'D': return 'D';
      case 'R': case 'C': return 'R';
      default: return 'U';
    }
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
      ) {
        continue;
      }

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
}
