import { app, BrowserWindow, shell } from 'electron';
import * as path from 'path';
import * as url from 'url';
import { GitService } from './git.service';

let mainWindow: BrowserWindow | null = null;

const isDev = !app.isPackaged;

if (isDev) {
  app.commandLine.appendSwitch('disable-http-cache');
}

async function createWindow(): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    titleBarStyle: 'hiddenInset',
    show: false,
  });

  if (isDev) {
    // Clear any residual cache so dev changes are always picked up
    await mainWindow.webContents.session.clearCache();
    mainWindow.loadURL('http://localhost:4200');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load the built Angular app
    mainWindow.loadURL(
      url.format({
        pathname: path.join(__dirname, '../dist/rj-git/browser/index.html'),
        protocol: 'file:',
        slashes: true,
      }),
    );
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Open external links in the default browser instead of Electron
  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    shell.openExternal(targetUrl);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  await createWindow();
  new GitService();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
