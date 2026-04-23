import { ipcMain, dialog, app } from 'electron';
import { exec } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

interface RepoInfo {
  path: string;
  name: string;
  lastOpened: number;
}

export class GitService {
  private currentRepoPath: string | null = null;
  private recentReposPath: string;
  private currentRepoStorePath: string;

  constructor() {
    this.recentReposPath = path.join(app.getPath('userData'), 'recent-repos.json');
    this.currentRepoStorePath = path.join(app.getPath('userData'), 'current-repo.json');

    // Restore last opened repo
    this.restoreLastOpenedRepo();

    this.registerRepoHandlers();
    this.registerGitHandlers();
    this.registerConflictHandlers();
  }

  private restoreLastOpenedRepo(): void {
    try {
      if (fs.existsSync(this.currentRepoStorePath)) {
        const saved = JSON.parse(fs.readFileSync(this.currentRepoStorePath, 'utf-8'));
        if (saved && saved.path && fs.existsSync(saved.path)) {
          this.currentRepoPath = saved.path;
          return;
        }
      }
    } catch {
      // ignore
    }

    // Fallback to most recent if current-repo.json is missing/invalid
    const recent = this.loadRecentRepos();
    if (recent.length > 0 && fs.existsSync(recent[0].path)) {
      this.currentRepoPath = recent[0].path;
    }
  }

  private saveCurrentRepo(repoPath: string | null): void {
    try {
      if (repoPath) {
        fs.writeFileSync(this.currentRepoStorePath, JSON.stringify({ path: repoPath }, null, 2));
      } else if (fs.existsSync(this.currentRepoStorePath)) {
        fs.unlinkSync(this.currentRepoStorePath);
      }
    } catch {
      // ignore
    }
  }

  private run(command: string, cwd?: string): Promise<string> {
    const executionCwd = cwd ?? this.currentRepoPath ?? undefined;
    // console.log(`Executing: ${command} in ${executionCwd}`);
    return new Promise((resolve, reject) => {
      exec(command, { cwd: executionCwd, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err) {
          // console.error(`Command failed: ${command}\nError: ${err.message}\nStderr: ${stderr}`);
          reject(stderr || err.message);
        }
        else resolve(stdout.trimEnd());
      });
    });
  }

  private loadRecentRepos(): RepoInfo[] {
    try {
      if (fs.existsSync(this.recentReposPath)) {
        return JSON.parse(fs.readFileSync(this.recentReposPath, 'utf-8'));
      }
    } catch {
      // ignore
    }
    return [];
  }

  private saveRecentRepos(repos: RepoInfo[]): void {
    fs.writeFileSync(this.recentReposPath, JSON.stringify(repos, null, 2));
  }

  private addToRecentRepos(repoPath: string): void {
    const repos = this.loadRecentRepos().filter(r => r.path !== repoPath);
    repos.unshift({
      path: repoPath,
      name: path.basename(repoPath),
      lastOpened: Date.now(),
    });
    this.saveRecentRepos(repos.slice(0, 20));
  }

  private registerRepoHandlers(): void {
    ipcMain.handle('dialog:openFolder', async (event) => {
      const win = require('electron').BrowserWindow.fromWebContents(event.sender);
      const result = await dialog.showOpenDialog(win!, {
        properties: ['openDirectory'],
        title: 'Open Repository',
      });
      if (result.canceled || result.filePaths.length === 0) return null;
      return result.filePaths[0];
    });

    ipcMain.handle('repo:open', async (_event, repoPath: string) => {
      try {
        await this.run('git rev-parse --git-dir', repoPath);
        this.currentRepoPath = repoPath;
        this.addToRecentRepos(repoPath);
        this.saveCurrentRepo(repoPath);
        return { success: true, path: repoPath, name: path.basename(repoPath) };
      } catch (error: any) {
        console.error('Failed to open repo at', repoPath, ':', error);
        const errorStr = String(error);
        if (errorStr.includes('safe.directory')) {
          return { 
            success: false, 
            error: 'SAFE_DIRECTORY_ERROR', 
            message: errorStr,
            path: repoPath 
          };
        }
        return { success: false, error: 'Not a valid git repository' };
      }
    });

    ipcMain.handle('repo:addSafeDirectory', async (_event, repoPath: string) => {
      try {
        // Use global config to add the safe directory
        await this.run(`git config --global --add safe.directory "${repoPath.replace(/\\/g, '/')}"`, process.cwd());
        return { success: true };
      } catch (error) {
        console.error('Failed to add safe directory:', error);
        return { success: false, error: String(error) };
      }
    });

    ipcMain.handle('repo:getCurrent', () => {
      if (!this.currentRepoPath) return null;
      return { path: this.currentRepoPath, name: path.basename(this.currentRepoPath) };
    });

    ipcMain.handle('repo:getRecentRepos', () => {
      return this.loadRecentRepos();
    });

    ipcMain.handle('repo:removeRecentRepo', (_event, repoPath: string) => {
      const repos = this.loadRecentRepos().filter(r => r.path !== repoPath);
      this.saveRecentRepos(repos);
      if (this.currentRepoPath === repoPath) {
        this.currentRepoPath = null;
        this.saveCurrentRepo(null);
      }
      return repos;
    });
  }

  private registerGitHandlers(): void {
    ipcMain.handle('git:status', async () => {
      if (!this.currentRepoPath) return '';
      return this.run('git status --porcelain');
    });

    ipcMain.handle('git:commit', async (_event, message: string) => {
      return this.run(`git commit -m "${message.replace(/"/g, '\\"')}"`);
    });

    ipcMain.handle('git:add', async (_event, files: string[]) => {
      const fileArgs = files.map(f => `"${f}"`).join(' ');
      return this.run(`git add -- ${fileArgs}`);
    });

    ipcMain.handle('git:reset', async (_event, files: string[]) => {
      const fileArgs = files.map(f => `"${f}"`).join(' ');
      return this.run(`git reset HEAD -- ${fileArgs}`);
    });

    ipcMain.handle('git:diff', async (_event, files: string[]) => {
      const fileArgs = files.length > 0 ? files.map(f => `"${f}"`).join(' ') : '';
      return this.run(`git diff -- ${fileArgs}`);
    });

    ipcMain.handle('git:diff:staged', async (_event, files: string[]) => {
      const fileArgs = files.length > 0 ? files.map(f => `"${f}"`).join(' ') : '';
      return this.run(`git diff --cached -- ${fileArgs}`);
    });

    ipcMain.handle('git:log', async (_event, branch: string, skip: number = 0) => {
      const branchArg = branch ? `"${branch}"` : 'HEAD';
      return this.run(
        `git log ${branchArg} --pretty=format:"%H%x1f%h%x1f%an%x1f%ae%x1f%ai%x1f%s" --max-count=100 --skip=${skip}`
      );
    });

    ipcMain.handle('git:branch', async () => {
      return this.run('git for-each-ref --format="%(refname)" refs/heads/ refs/remotes/');
    });

    ipcMain.handle('git:getCurrentBranch', async () => {
      return this.run('git rev-parse --abbrev-ref HEAD');
    });

    ipcMain.handle('git:checkout', async (_event, branch: string) => {
      return this.run(`git checkout "${branch}"`);
    });

    ipcMain.handle('git:branch:create', async (_event, branch: string) => {
      return this.run(`git checkout -b "${branch}"`);
    });

    ipcMain.handle('git:branch:delete', async (_event, branch: string) => {
      return this.run(`git branch -d "${branch}"`);
    });

    ipcMain.handle('git:branch:switch', async (_event, branch: string) => {
      return this.run(`git switch "${branch}"`);
    });

    ipcMain.handle('git:branch:checkout-remote', async (_event, remoteBranch: string) => {
      return this.run(`git checkout --track "${remoteBranch}"`);
    });

    ipcMain.handle('git:branch:search', async (_event, query: string) => {
      const result = await this.run('git branch -a --format="%(refname:short)"');
      return result
        .split('\n')
        .filter(b => b.toLowerCase().includes(query.toLowerCase()))
        .join('\n');
    });

    ipcMain.handle('git:branch:rename', async (_event, oldName: string, newName: string) => {
      return this.run(`git branch -m "${oldName}" "${newName}"`);
    });

    ipcMain.handle('git:rebase', async (_event, branch: string) => {
      try {
        const result = await this.run(`git rebase "${branch}"`);
        return { success: true, message: result || 'Rebase completed successfully.', hasConflicts: false };
      } catch (e: unknown) {
        const hasConflicts = await this.hasOngoingConflict();
        return { success: false, message: String(e), hasConflicts };
      }
    });

    ipcMain.handle('git:pull', async (_event, branch: string) => {
      try {
        const result = await this.run(`git pull origin "${branch}"`);
        return { success: true, message: result || 'Pull completed successfully.', hasConflicts: false };
      } catch (e: unknown) {
        const hasConflicts = await this.hasOngoingConflict();
        return { success: false, message: String(e), hasConflicts };
      }
    });

    ipcMain.handle('git:push', async (_event, branch: string) => {
      try {
        const result = await this.run(`git push origin "${branch}"`);
        return { success: true, message: result || 'Push completed successfully.' };
      } catch (e: unknown) {
        return { success: false, message: String(e) };
      }
    });

    ipcMain.handle('git:push:force', async (_event, branch: string) => {
      try {
        const result = await this.run(`git push origin "${branch}" --force-with-lease`);
        return { success: true, message: result || 'Force push completed successfully.' };
      } catch (e: unknown) {
        return { success: false, message: String(e) };
      }
    });

    ipcMain.handle('git:sync:status', async () => {
      try {
        const out = await this.run('git rev-list --left-right --count HEAD...@{upstream}');
        const parts = out.trim().split(/\s+/);
        if (parts.length !== 2) return { ahead: 0, behind: 0 };
        return { ahead: parseInt(parts[0], 10) || 0, behind: parseInt(parts[1], 10) || 0 };
      } catch {
        return { ahead: 0, behind: 0 };
      }
    });

    ipcMain.handle('git:fetch:prune', async () => {
      try {
        const result = await this.run('git fetch --prune');
        return { success: true, message: result || 'Fetch completed successfully.' };
      } catch (e: unknown) {
        return { success: false, message: String(e) };
      }
    });

    ipcMain.handle('git:merge', async (_event, branch: string) => {
      try {
        const result = await this.run(`git merge "${branch}"`);
        return { success: true, message: result || 'Merge completed successfully.', hasConflicts: false };
      } catch (e: unknown) {
        const hasConflicts = await this.hasOngoingConflict();
        return { success: false, message: String(e), hasConflicts };
      }
    });

    ipcMain.handle('git:cherry-pick', async (_event, commit: string) => {
      try {
        const result = await this.run(`git cherry-pick "${commit}"`);
        return { success: true, message: result || 'Cherry-pick completed successfully.', hasConflicts: false };
      } catch (e: unknown) {
        const hasConflicts = await this.hasOngoingConflict();
        return { success: false, message: String(e), hasConflicts };
      }
    });

    ipcMain.handle('git:revert', async (_event, commit: string) => {
      try {
        const result = await this.run(`git revert "${commit}" --no-edit`);
        return { success: true, message: result || 'Revert completed successfully.', hasConflicts: false };
      } catch (e: unknown) {
        const hasConflicts = await this.hasOngoingConflict();
        return { success: false, message: String(e), hasConflicts };
      }
    });

    ipcMain.handle('git:reset:commit', async (_event, hash: string, mode: string) => {
      return this.run(`git reset --${mode} "${hash}"`);
    });

    ipcMain.handle('git:checkout:revision', async (_event, hash: string) => {
      return this.run(`git checkout "${hash}"`);
    });

    ipcMain.handle('git:stash', async (_event, message?: string) => {
      const cmd = message?.trim() ? `git stash push -m "${message.trim()}"` : 'git stash';
      return this.run(cmd);
    });

    ipcMain.handle('git:stash:list', async () => {
      return this.run('git stash list --pretty=format:"%gd%x1f%s%x1f%ai"');
    });

    ipcMain.handle('git:pop', async () => {
      return this.run('git stash pop');
    });

    ipcMain.handle('git:apply', async (_event, stash: string) => {
      return this.run(`git stash apply "${stash}"`);
    });

    ipcMain.handle('git:drop', async (_event, stash: string) => {
      return this.run(`git stash drop "${stash}"`);
    });

    ipcMain.handle('git:stash:show-files', async (_event, stash: string) => {
      return this.run(`git stash show --name-status "${stash}"`);
    });

    ipcMain.handle('git:stash:file-diff', async (_event, stash: string, filePath: string) => {
      return this.run(`git diff "${stash}^1" "${stash}" -- "${filePath}"`);
    });

    ipcMain.handle('git:discard', async (_event, files: string[]) => {
      const fileArgs = files.map(f => `"${f}"`).join(' ');
      return this.run(`git checkout -- ${fileArgs}`);
    });

    ipcMain.handle('git:show:files', async (_event, commitHash: string) => {
      return this.run(`git diff-tree --no-commit-id --root -m -r --name-status "${commitHash}"`);
    });

    ipcMain.handle('git:show:file-diff', async (_event, commitHash: string, filePath: string) => {
      return this.run(`git show "${commitHash}" --format="" -m -- "${filePath}"`);
    });
  }

  private async hasOngoingConflict(): Promise<boolean> {
    if (!this.currentRepoPath) return false;
    const gitDir = path.join(this.currentRepoPath, '.git');
    return (
      fs.existsSync(path.join(gitDir, 'MERGE_HEAD')) ||
      fs.existsSync(path.join(gitDir, 'rebase-merge')) ||
      fs.existsSync(path.join(gitDir, 'rebase-apply')) ||
      fs.existsSync(path.join(gitDir, 'CHERRY_PICK_HEAD')) ||
      fs.existsSync(path.join(gitDir, 'REVERT_HEAD'))
    );
  }

  private detectOperation(): 'merge' | 'rebase' | 'cherry-pick' | 'revert' | null {
    if (!this.currentRepoPath) return null;
    const gitDir = path.join(this.currentRepoPath, '.git');
    if (fs.existsSync(path.join(gitDir, 'MERGE_HEAD'))) return 'merge';
    if (fs.existsSync(path.join(gitDir, 'rebase-merge')) || fs.existsSync(path.join(gitDir, 'rebase-apply'))) return 'rebase';
    if (fs.existsSync(path.join(gitDir, 'CHERRY_PICK_HEAD'))) return 'cherry-pick';
    if (fs.existsSync(path.join(gitDir, 'REVERT_HEAD'))) return 'revert';
    return null;
  }

  private parseUnmergedFiles(porcelainOutput: string): { path: string; name: string; statusCode: string }[] {
    const files: { path: string; name: string; statusCode: string }[] = [];
    for (const line of porcelainOutput.split('\n')) {
      if (!line.trim()) continue;
      const xy = line.substring(0, 2);
      // Unmerged statuses: UU, AA, DD, AU, UA, DU, UD
      if (xy.includes('U') || xy === 'AA' || xy === 'DD') {
        const filePath = line.substring(3);
        files.push({
          path: filePath,
          name: filePath.split('/').pop() ?? filePath,
          statusCode: xy,
        });
      }
    }
    return files;
  }

  private registerConflictHandlers(): void {
    ipcMain.handle('git:conflict:getMergeState', async () => {
      if (!this.currentRepoPath) return { inProgress: false, operation: 'merge', sourceBranch: '', targetBranch: '', conflictedFiles: [] };

      const operation = this.detectOperation();
      if (!operation) {
        return { inProgress: false, operation: 'merge', sourceBranch: '', targetBranch: '', conflictedFiles: [] };
      }

      let sourceBranch = '';
      let targetBranch = '';
      try {
        targetBranch = await this.run('git rev-parse --abbrev-ref HEAD');
      } catch { /* ignore */ }

      const gitDir = path.join(this.currentRepoPath, '.git');
      if (operation === 'merge') {
        try {
          const mergeHead = fs.readFileSync(path.join(gitDir, 'MERGE_HEAD'), 'utf-8').trim();
          try {
            sourceBranch = await this.run(`git name-rev --name-only "${mergeHead}"`);
          } catch {
            sourceBranch = mergeHead.substring(0, 7);
          }
        } catch { /* ignore */ }
      } else if (operation === 'rebase') {
        try {
          const headName = path.join(gitDir, 'rebase-merge', 'head-name');
          if (fs.existsSync(headName)) {
            sourceBranch = fs.readFileSync(headName, 'utf-8').trim().replace('refs/heads/', '');
          }
          const onto = path.join(gitDir, 'rebase-merge', 'onto');
          if (fs.existsSync(onto)) {
            const ontoHash = fs.readFileSync(onto, 'utf-8').trim();
            try {
              targetBranch = await this.run(`git name-rev --name-only "${ontoHash}"`);
            } catch {
              targetBranch = ontoHash.substring(0, 7);
            }
          }
        } catch { /* ignore */ }
      } else if (operation === 'cherry-pick') {
        try {
          const cpHead = fs.readFileSync(path.join(gitDir, 'CHERRY_PICK_HEAD'), 'utf-8').trim();
          sourceBranch = cpHead.substring(0, 7);
        } catch { /* ignore */ }
      } else if (operation === 'revert') {
        try {
          const rvHead = fs.readFileSync(path.join(gitDir, 'REVERT_HEAD'), 'utf-8').trim();
          sourceBranch = rvHead.substring(0, 7);
        } catch { /* ignore */ }
      }

      let conflictedFiles: { path: string; name: string; statusCode: string; resolved: boolean }[] = [];
      try {
        const statusOutput = await this.run('git status --porcelain');
        conflictedFiles = this.parseUnmergedFiles(statusOutput).map(f => ({ ...f, resolved: false }));
      } catch { /* ignore */ }

      return { inProgress: true, operation, sourceBranch, targetBranch, conflictedFiles };
    });

    ipcMain.handle('git:conflict:getFileVersions', async (_event, filePath: string) => {
      let base = '', ours = '', theirs = '', merged = '';
      try { base = await this.run(`git show ":1:${filePath}"`); } catch { base = ''; }
      try { ours = await this.run(`git show ":2:${filePath}"`); } catch { ours = ''; }
      try { theirs = await this.run(`git show ":3:${filePath}"`); } catch { theirs = ''; }
      try {
        merged = fs.readFileSync(path.join(this.currentRepoPath!, filePath), 'utf-8');
      } catch { merged = ''; }
      return { base, ours, theirs, merged };
    });

    ipcMain.handle('git:conflict:writeResolved', async (_event, filePath: string, content: string) => {
      fs.writeFileSync(path.join(this.currentRepoPath!, filePath), content, 'utf-8');
      return { success: true };
    });

    ipcMain.handle('git:conflict:markResolved', async (_event, filePath: string) => {
      await this.run(`git add -- "${filePath}"`);
      return { success: true };
    });

    ipcMain.handle('git:conflict:abort', async (_event, operation: string) => {
      switch (operation) {
        case 'merge':
          await this.run('git merge --abort');
          break;
        case 'rebase':
          await this.run('git rebase --abort');
          break;
        case 'cherry-pick':
          await this.run('git cherry-pick --abort');
          break;
        case 'revert':
          await this.run('git revert --abort');
          break;
      }
      return { success: true };
    });

    ipcMain.handle('git:conflict:continue', async (_event, operation: string) => {
      switch (operation) {
        case 'merge':
          await this.run('git commit --no-edit');
          break;
        case 'rebase':
          await this.run('git rebase --continue');
          break;
        case 'cherry-pick':
          await this.run('git cherry-pick --continue');
          break;
        case 'revert':
          await this.run('git revert --continue');
          break;
      }
      return { success: true };
    });

    ipcMain.handle('git:conflict:acceptFile', async (_event, filePath: string, side: 'ours' | 'theirs') => {
      await this.run(`git checkout --${side} -- "${filePath}"`);
      await this.run(`git add -- "${filePath}"`);
      return { success: true };
    });
  }
}
