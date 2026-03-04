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

  constructor() {
    this.recentReposPath = path.join(app.getPath('userData'), 'recent-repos.json');
    this.registerRepoHandlers();
    this.registerGitHandlers();
  }

  private run(command: string, cwd?: string): Promise<string> {
    return new Promise((resolve, reject) => {
      exec(command, { cwd: cwd ?? this.currentRepoPath ?? undefined, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (err) reject(stderr || err.message);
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
        return { success: true, path: repoPath, name: path.basename(repoPath) };
      } catch {
        return { success: false, error: 'Not a valid git repository' };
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
      return this.run(`git rebase "${branch}"`);
    });

    ipcMain.handle('git:pull', async (_event, branch: string) => {
      return this.run(`git pull origin "${branch}"`);
    });

    ipcMain.handle('git:push', async (_event, branch: string) => {
      return this.run(`git push origin "${branch}"`);
    });

    ipcMain.handle('git:merge', async (_event, branch: string) => {
      return this.run(`git merge "${branch}"`);
    });

    ipcMain.handle('git:cherry-pick', async (_event, commit: string) => {
      return this.run(`git cherry-pick "${commit}"`);
    });

    ipcMain.handle('git:revert', async (_event, commit: string) => {
      return this.run(`git revert "${commit}" --no-edit`);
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
}
