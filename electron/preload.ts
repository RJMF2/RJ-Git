import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  gitStatus: () => ipcRenderer.invoke('git:status'),
  gitCommit: (message: string) => ipcRenderer.invoke('git:commit', message),
  gitAdd: (files: string[]) => ipcRenderer.invoke('git:add', files),
  gitReset: (files: string[]) => ipcRenderer.invoke('git:reset', files),
  gitDiff: (files: string[]) => ipcRenderer.invoke('git:diff', files),
  gitLog: (branch: string) => ipcRenderer.invoke('git:log', branch),
  gitBranch: () => ipcRenderer.invoke('git:branch'),
  gitCheckout: (branch: string) => ipcRenderer.invoke('git:checkout', branch),
  gitBranchCreate: (branch: string) => ipcRenderer.invoke('git:branch:create', branch),
  gitBranchDelete: (branch: string) => ipcRenderer.invoke('git:branch:delete', branch),
  gitBranchSwitch: (branch: string) => ipcRenderer.invoke('git:branch:switch', branch),
  gitBranchSearch: (branch: string) => ipcRenderer.invoke('git:branch:search', branch),
  gitMerge: (branch: string) => ipcRenderer.invoke('git:merge', branch),
  gitCherryPick: (commit: string) => ipcRenderer.invoke('git:cherry-pick', commit),
  gitRevert: (commit: string) => ipcRenderer.invoke('git:revert', commit),
  gitStash: () => ipcRenderer.invoke('git:stash'),
  gitPop: () => ipcRenderer.invoke('git:pop'),
  gitApply: (stash: string) => ipcRenderer.invoke('git:apply', stash),
  gitDrop: (stash: string) => ipcRenderer.invoke('git:drop', stash),
});
