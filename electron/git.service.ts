import { ipcMain } from 'electron';
import { exec } from 'child_process';

export class GitService {
  constructor() {
    this.gitStatus();
    this.gitCommit();
  }

  gitStatus() {
    ipcMain.handle('git:status', async () => {
      return new Promise((resolve, reject) => {
        exec('git status --porcelain', (err, stdout) => {
          if (err) reject(err);
          else resolve(stdout);
        });
      });
    });
  }

  gitCommit() {
    ipcMain.handle('git:commit', async (_event, message: string) => {
      return new Promise((resolve, reject) => {
        exec(`git commit -m "${message}"`, (err, stdout) => {
          if (err) reject(err);
          else resolve(stdout);
        });
      });
    });
  }
}
